// Scripts for AppleCat
// Copyright (C) 2026 Jeremiah Ticket
//
// This program is free software: you can redistribute it and/or modify it under
// the terms of the GNU General Public License as published by the Free Software
// Foundation, either version 3 of the License, or (at your option) any later
// version.
//
// This program is distributed in the hope that it will be useful, but WITHOUT ANY
// WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A
// PARTICULAR PURPOSE. See the GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License along with
// this program. If not, see <https://www.gnu.org/licenses/>.
//
// SPDX-License-Identifier: GPL-3.0-or-later
using AppleCat.Core;
using AppleCat.Core.Tests;

namespace AppleCat.Scripts.Tests;

public sealed partial class ScriptTests
{
    [Fact]
    public void What_blackjack_cannot_do_is_told() => Commands_answer("blackjack", "/blackjack", "^This is for a channel", isDone: false);

    /// <summary>Its window works in a terminal too, where the buttons are numbers.</summary>
    [Fact]
    public void Blackjack_alone_opens_a_window() => OneThread.Run(async () =>
    {
        await using var t = App();
        Install(t, "blackjack");
        Assert.True(await Type(t, "/blackjack alone"));
        Assert.Contains(t.App.Conversations.SelectMany(c => c.Lines), l => l.PlainText.Contains("You have ", StringComparison.Ordinal) && l.PlainText.Contains("The dealer shows ", StringComparison.Ordinal));
        Assert.Empty(t.Failures);
    });

    /// <summary>A channel with a game in it. Each round has the cards that <c>/deck</c> was told, first two for each player in turn, then two for the dealer.</summary>
    private async Task WithBlackjack(Func<TestApp, ScriptedServer, Conversation, Func<string, Task>, Task> play, string timers = "time > 0 ? 100 : 0.01", string people = "alice bob carol", TimeProvider? clock = null, bool waitsForJoin = false)
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server, clock);
        Install(t, "blackjack", $$"""
            const real = applecat.after;
            let atTable;
            applecat.after = (time, run) => {
              if ({{(waitsForJoin ? "true" : "false")}} && time === 20) {
                atTable = run;
                return 0;
              }

              return real({{timers}}, run);
            };
            applecat.command("deal", () => { atTable(); });
            let passed = 0;
            const start = Date.now();
            Date.now = () => start + passed;
            applecat.command("pass", text => { passed += Number(text) * 1000; });
            const decks = [];
            const cardsOf = text => text.split(" ").map(c => c.split(":")).map(([rank, suit = "clubs"]) => ({ rank, suit }));
            applecat.command("deck", text => { decks.push(cardsOf(text)); });
            newDeck = () => decks.shift();
            applecat.command("believe", (_, where) => { applecat.network = () => ({ isConnected: true, nick: "me", find: () => ({ person: () => ({}), say: text => where.say(text) }) }); });
            globalThis.fetch = async () => { throw new Error("No site is asked"); };
            """);
        await t.Network.ConnectAsync();
        await server.Accept();
        await server.Expect("JOIN");
        await server.Send(":me!u@h JOIN #cats", $":s 353 me = #cats :@me {people}", ":s 366 me #cats :End");
        await Until(t, () => t.Network.Find("#cats")?.People.Count == people.Split(' ').Length + 1, "the channel");
        var cats = t.Conversation("#cats");
        t.App.Current = cats;
        await play(t, server, cats, async expected =>
        {
            var next = server.Expect("PRIVMSG");
            await Until(t, () => next.IsCompleted, expected);
            Assert.Matches($"PRIVMSG #cats :?{expected}$", await next);
        });
        Assert.Empty(t.Failures);
    }

    private const string BlackjackStart = @"Blackjack! Get closer to 21 than the dealer, but not over it\. Say in to join me\. The cards come in 20 seconds\. For help, say: blackjack help\.";

    /// <summary>Waits until the ones at the table are these, since nothing answers someone who joins.</summary>
    private static async Task AtTable(TestApp t, Conversation cats, string who) => await Until(t, () =>
    {
        _ = Type(t, "/blackjack again", cats);
        return Last(t).StartsWith(who, StringComparison.Ordinal);
    }, who);

    /// <summary>Also on a slow computer, where a move said too early must not count once the turn has come.</summary>
    [Theory]
    [InlineData("0.01")]
    [InlineData("0.2")]
    public void A_channel_plays_blackjack(string answer) => OneThread.Run(() => WithBlackjack(async (t, server, cats, says) =>
    {
        foreach (var wrong in new[] { "stop", "again", "next", "hit", "stay", "what", "time", "time 9", "time 301", "0", "21", "3 time", "help me" })
        {
            Assert.False(await Type(t, "/blackjack " + wrong, cats));
        }

        Assert.True(await Type(t, "/deck 8 5 9 2 king 6 10 9 4 10 3", cats));
        Assert.True(await Type(t, "/deck ace king ace 6 10 9 ace", cats));
        Assert.True(await Type(t, "/blackjack 2", cats));
        await says(BlackjackStart);
        Assert.False(await Type(t, "/blackjack", cats));
        Assert.False(await Type(t, "/blackjack hit", cats));

        // Talk is nothing to it, nor what not everyone sees.
        await server.Send(":carol!c@h PRIVMSG @#cats :in", ":carol!c@h PRIVMSG #cats :\u0001ACTION in\u0001", ":carol!c@h NOTICE #cats :in");
        await Said(t, server, cats, "carol I'm in the garden", "alice in", "bob In!", "alice in");
        await AtTable(t, cats, "me, alice and bob are at the table. The cards come in 20 seconds.");
        Assert.True(await Type(t, "/blackjack next", cats));
        await says(@"Round 1 of 2\. The dealer shows 10 of clubs\. me has 8 of clubs and 5 of clubs, 13\. alice has 9 of clubs and 2 of clubs, 11\. bob has king of clubs and 6 of clubs, 16\. me, you have 13\. Hit or stay\?");

        // Only whose turn it is can choose.
        await Said(t, server, cats, "bob hit", "carol stay");
        Assert.True(await Type(t, "/blackjack hit", cats));
        await says(@"me gets 4 of clubs and has 17\. Hit or stay\?");
        await Said(t, server, cats, "alice stay");
        Assert.True(await Type(t, "/blackjack stay", cats));
        await says(@"me stays with 17\. alice, you have 11\. Hit or stay\?");
        Assert.False(await Type(t, "/blackjack hit", cats));
        Assert.Equal("It isn't your turn", Last(t)[^"It isn't your turn".Length..]);
        await Said(t, server, cats, "alice hit");
        await says(@"alice gets 10 of clubs and has 21\. bob, you have 16\. Hit or stay\?");
        Assert.True(await Type(t, "/blackjack again", cats));
        Assert.Contains("The dealer shows 10 of clubs. me has 8 of clubs, 5 of clubs and 4 of clubs, 17.", Last(t), StringComparison.Ordinal);
        Assert.Contains("It is bob's turn.", Last(t), StringComparison.Ordinal);
        await Said(t, server, cats, "carol in", "bob stand");
        await says(@"bob stays with 16\. The dealer has 10 of clubs and 9 of clubs, 19\. alice wins\. me and bob lose\. Round 2 comes in 10 seconds\. Say in to join, or out to leave\.");

        // Someone new has a place, and who leaves hasn't.
        await Said(t, server, cats, "alice out", "bob out");
        await AtTable(t, cats, "me and carol are at the table. The cards come in 10 seconds. Points: alice 1.");
        Assert.True(await Type(t, "/blackjack next", cats));
        await says(@"Round 2 of 2\. The dealer shows 10 of clubs\. me has ace of clubs and king of clubs, blackjack\. carol has ace of clubs and 6 of clubs, 7 or 17\. carol, you have 7 or 17\. Hit or stay\?");
        await Said(t, server, cats, "carol hit");
        await says(@"carol gets ace of clubs and has 8 or 18\. Hit or stay\?");
        await server.Send(":carol!c@h NICK caro");
        await Said(t, server, cats, "caro stay");
        await says(@"caro stays with 18\. The dealer has 10 of clubs and 9 of clubs, 19\. me wins with blackjack, for 2 points\. caro loses\. The game is over\. Points: me 2 and alice 1\.");
        Assert.False(await Type(t, "/blackjack stop", cats));
    }, "time > 0 ? 100 : " + answer));

    /// <summary>Who is behind a bridge isn't in the channel, and would only take a place from someone who can play.</summary>
    [Fact]
    public void Who_is_behind_a_bridge_takes_no_place_in_blackjack() => OneThread.Run(() => WithBlackjack(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/bridge relay", cats));
        Assert.True(await Type(t, "/deck 10 9 5 6 10 7 10 2", cats));
        Assert.True(await Type(t, "/blackjack 1", cats));
        await says(BlackjackStart);
        await server.Send("@draft/relaymsg=relay :dave/d!u@h PRIVMSG #cats :in");
        await Said(t, server, cats, "alice in", "relay <carol> in");
        await AtTable(t, cats, "me and alice are at the table.");
        Assert.True(await Type(t, "/blackjack next", cats));
        await says(@".*me, you have 19\. Hit or stay\?");
        Assert.True(await Type(t, "/blackjack stay", cats));
        await says(@"me stays with 19\. alice, you have 11\. Hit or stay\?");
        await Said(t, server, cats, "relay <alice> stay", "alice hit");
        await says(@"alice gets 10 of clubs and has 21\..*");
    }, people: "alice bob carol relay"));

    [Theory]
    [InlineData("out")]
    [InlineData("before")]
    [InlineData("after")]
    public void A_player_who_is_out_is_not_asked_for_a_move(string back) => WithGame("blackjack", async (t, cats, game, answer, taken) =>
    {
        async Task Say(string nick, string text)
        {
            t.Network.Handle(In("#cats", nick, text));
            await Js(t, cats, "rig.settle()");
        }

        await Say("alice", "in");
        await Say("bob", "in");
        Assert.True(await Type(t, "/blackjack next", cats));
        Assert.Equal("me", await Js(t, cats, "rigGame().turn.nick"));
        await Say("alice", "out");
        if (back == "before")
        {
            await Say("alice", "in");
        }

        Assert.True(await Type(t, "/blackjack stay", cats));
        Assert.Equal(back == "before" ? "alice" : "bob", await Js(t, cats, "rigGame().turn.nick"));
        if (back == "after")
        {
            await Say("alice", "in");
            Assert.True(await Type(t, "/blackjack next", cats));
            Assert.Equal("pause", await Js(t, cats, "rigGame().phase"));
            Assert.Equal("true", await Js(t, cats, "rigGame().players.some(p => p.nick === 'alice')"));
        }
    }, "\nnewDeck = () => '8 5 9 2 10 6 10 7'.split(' ').map(rank => ({ rank, suit: 'clubs' }));");

    [Fact]
    public void Blackjack_goes_on_without_who_does_not_answer() => OneThread.Run(() => WithBlackjack(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/deck 8 5 9 2 10 6 10", cats));
        Assert.True(await Type(t, "/set blackjack.suits off", cats));
        Assert.True(await Type(t, "/blackjack 2 time 45", cats));
        await says(BlackjackStart);
        await Said(t, server, cats, "alice in");
        await AtTable(t, cats, "me and alice are at the table.");
        Assert.True(await Type(t, "/deal", cats));
        await says(@"Round 1 of 2\. The dealer shows 10\. me has 8 and 5, 13\. alice has 9 and 2, 11\. me, you have 13\. Hit or stay\?");
        await says("me, 10 seconds left. Hit or stay.");
        await says(@"me didn't answer, stays with 13, and leaves the table after this round\. alice, you have 11\. Hit or stay\?");
        await says("alice, 10 seconds left. Hit or stay.");
        await says(@"alice didn't answer, stays with 11, and leaves the table after this round\. The dealer has 10 and 6, 16, takes 10, and goes over with 26\. me and alice win\. Round 2 .*");
        await says(@"Nobody is at the table, so the game is over\. Points: me 1 and alice 1\.");
        Assert.False(await Type(t, "/blackjack again", cats));
    }, "time > 15 ? 0.6 : time > 0 ? 0.1 : 0.01", waitsForJoin: true));

    [Fact]
    public void Who_is_gone_does_not_hold_up_blackjack() => OneThread.Run(() => WithBlackjack(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/deck 8 5 9 2 10 6 10 7", cats));
        Assert.True(await Type(t, "/deck 8 5 ace queen", cats));
        Assert.True(await Type(t, "/blackjack 3", cats));
        await says(BlackjackStart);
        await Said(t, server, cats, "alice in", "bob in", "carol in", "carol out");
        await AtTable(t, cats, "me, alice and bob are");
        Assert.True(await Type(t, "/blackjack next", cats));
        await says(@"Round 1 of 3\. .* me, you have 13\. Hit or stay\?");
        await server.Send(":alice!a@h PART #cats");
        await Until(t, () => cats.People.Count == 3, "alice to be gone");
        Assert.True(await Type(t, "/blackjack next", cats));
        await says(@"me stays with 13\. bob, you have 16\. Hit or stay\?");
        await Said(t, server, cats, "bob out");
        await says(@"bob stays with 16, and leaves the table after this round\. The dealer has 10 of clubs and 7 of clubs, 17\. me, alice and bob lose\. Round 2 .*");
        await AtTable(t, cats, "me is at the table.");

        // A dealer with blackjack ends the round before anyone has to choose.
        Assert.True(await Type(t, "/blackjack next", cats));
        await says(@"Round 2 of 3\. The dealer shows ace of clubs\. me has 8 of clubs and 5 of clubs, 13\. The dealer has ace of clubs and queen of clubs, blackjack\. me loses\. Round 3 .*");
        Assert.True(await Type(t, "/blackjack stop", cats));
        await says(@"The game was stopped\.");
    }));

    [Fact]
    public void The_table_of_blackjack_has_six_places() => OneThread.Run(() => WithBlackjack(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/blackjack 1", cats));
        await says(BlackjackStart);
        await Said(t, server, cats, "p1 in", "p2 in", "p3 in", "p4 in", "p5 in", "p6 in", "p7 in");
        await says(@"The table is full, with 6 players\.");
        await Said(t, server, cats, "p1 out", "p6 in");
        await AtTable(t, cats, "me, p2, p3, p4, p5 and p6 are");
        Assert.True(await Type(t, "/blackjack stop", cats));
        await says(@"The game was stopped\.");
    }, people: "bob p1 p2 p3 p4 p5 p6 p7"));

    [Fact]
    public void Blackjack_does_not_begin_when_nobody_can_hear_it() => OneThread.Run(() => WithBlackjack(async (t, _, cats, _) =>
    {
        // The script believes that all is well, but nothing can be sent.
        Assert.True(await Type(t, "/believe", cats));
        await t.Network.DisconnectAsync();
        await Until(t, () => !t.Network.IsConnected, "the end of the connection");
        Assert.False(await Type(t, "/blackjack", cats));
        Assert.False(await Type(t, "/blackjack stop", cats));
        Assert.Equal("There is no game here", Last(t));
    }));

    [Fact]
    public void Blackjack_tells_how_to_play_it() => OneThread.Run(() => WithBlackjack(async (t, server, cats, says) =>
    {
        t.App.Current = t.Network.Server;
        Assert.True(await Type(t, "/blackjack help", t.Network.Server));
        Assert.Contains("# How to play Blackjack", t.Network.Server.Lines.Select(l => l.PlainText));
        t.App.Current = cats;

        // Nobody else gets an answer while there is no game.
        const string Help = @"How to play Blackjack: .{100,370} for 2\.";
        await Said(t, server, cats, "bob blackjack help");
        Assert.True(await Type(t, "/blackjack help channel", cats));
        await says(Help);
        Assert.True(await Type(t, "/blackjack", cats));
        await says(BlackjackStart);
        await Said(t, server, cats, "bob Blackjack  help?", "alice blackjack help");
        await says(Help);
        Assert.True(await Type(t, "/pass 31", cats));
        PassHelpLimit(t);
        await Said(t, server, cats, "bob blackjack help");
        await says(Help);
        Assert.True(await Type(t, "/set blackjack.helps off", cats));
        Assert.True(await Type(t, "/pass 31", cats));
        PassHelpLimit(t);
        await Said(t, server, cats, "bob blackjack help");
        Assert.True(await Type(t, "/blackjack stop", cats));
        await says(@"The game was stopped\.");
    }, clock: new HelpClock()));

    /// <summary>What a piece of the script gives, as JSON.</summary>
    private async Task<string> InBlackjack(string run)
    {
        await using var t = App();
        Install(t, "blackjack", $$"""
            applecat.command("look", async (_, where) => {
              const of = text => text.split(" ").map(rank => ({ rank, suit: "clubs" }));
              where.print(`known ${JSON.stringify(await (async () => { {{run}} })())}`);
            });
            """);
        _ = Type(t, "/look");
        await Until(t, () => t.Failures.Count > 0 || (t.Listener.Said.Count > 0 && Last(t).StartsWith("known", StringComparison.Ordinal)), "the answer");
        Assert.Empty(t.Failures);
        return Last(t)["known ".Length..];
    }

    [Fact]
    public void Cards_of_blackjack_count_as_they_should() => OneThread.Run(async () =>
    {
        Assert.Equal("[\"blackjack\",\"21\",\"2 or 12\",\"12\",\"20\",\"30\",\"21\"]", await InBlackjack("""
            return ["ace king", "7 7 7", "ace ace", "ace ace king", "jack queen", "jack queen king", "10 ace king"].map(c => worthOf(of(c)));
            """));
        Assert.Equal("[2,0,-1,-1,-1,1,1,0,-1]", await InBlackjack("""
            return [["ace king", "10 9"], ["ace king", "10 ace"], ["7 7 7", "ace 10"], ["10 9 5", "10 9"], ["10 9 5", "10 6 10"], ["2 3", "10 6 10"], ["10 9", "10 8"], ["10 8", "9 9"], ["10 7", "10 8"]].map(([mine, its]) => pointsOf(of(mine), of(its)));
            """));

        // It stops at 17, also with an ace, and takes nothing when nobody is left to beat.
        Assert.Equal("[\"The dealer has ace of clubs and 6 of clubs, 17.\",\"The dealer has 2 of clubs and 3 of clubs, 5, takes 10 of clubs and 4 of clubs, and has 19.\",\"The dealer has 2 of clubs and 3 of clubs, 5.\"]", await InBlackjack("""
            return [dealerTurn(of("ace 6"), of("2"), true), dealerTurn(of("2 3"), of("10 4 2"), true), dealerTurn(of("2 3"), of("10 4 2"), false)];
            """));

        // Every card once, in another order each time, with enough of them for the longest round.
        Assert.Equal("[52,52,true,true]", await InBlackjack("""
            const [one, other] = [newDeck(), newDeck()].map(d => d.map(nameOf));
            return [one.length, new Set(one).size, one.join() !== other.join(), one.slice().sort().join() === other.slice().sort().join()];
            """));
    });

    [Fact]
    public void Long_news_of_blackjack_goes_into_several_messages() => OneThread.Run(async () =>
        Assert.Equal("[2,true,true]", await InBlackjack("""
            const said = [];
            const all = Array.from({ length: 9 }, (_, i) => `${i}${"x".repeat(60)}.`);
            tell({ say: text => { said.push(text); return true; } }, ["", ...all]);
            return [said.length, said.every(s => s.length <= 390), said.join(" ") === all.join(" ")];
            """)));

    [Fact]
    public void Blackjack_can_be_played_alone() => OneThread.Run(async () =>
        Assert.Equal("""
            ["You have 8 of clubs and 5 of clubs, 13. The dealer shows 10 of clubs. Hit or stay?","!This round isn't over. Choose Hit or Stay","You get 4 of clubs and have 17. The dealer shows 10 of clubs.","You stay with 17. The dealer has 10 of clubs and 6 of clubs, 16, takes king of clubs, and goes over with 26. You win!","!This round is over. New cards starts another","You have ace of clubs and king of clubs, blackjack. The dealer shows 2 of clubs. The dealer has 2 of clubs and 3 of clubs, 5. You win with blackjack, for 2 points!","You have 10 of clubs and 6 of clubs, 16. The dealer shows 2 of clubs. Hit or stay?","You get 9 of clubs and go over 21, with 25. The dealer has 2 of clubs and 3 of clubs, 5. You lose.","3 points. 2 won, 0 tied, 1 lost.",["_Hit","_Stay","_New cards"]]
            """, await InBlackjack("""
            const seen = [];
            applecat.speak = text => seen.push(`!${text}`);
            const decks = ["8 5 10 6 4 king", "ace king 2 3", "10 6 2 3 9"].map(of);
            newDeck = () => decks.shift();
            let parts;
            const press = name => { parts[0].buttons[name](); };
            const now = () => seen.push(parts[0].text);
            table.show = p => { parts = p; now(); };
            show(begin());
            for (const button of ["_New cards", "_Hit", "_Stay", "_Hit", "_New cards", "_New cards", "_Hit"]) {
              press(button);
            }

            return [...seen, parts[1].text, Object.keys(parts[0].buttons)];
            """)));

    /// <summary>The words are the same with colors and without, as many people listen to a channel.</summary>
    [Fact]
    public void Blackjack_can_be_seen_in_color() => OneThread.Run(() => WithBlackjack(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/set blackjack.colors on", cats));
        Assert.True(await Type(t, "/deck 8:hearts 5 10:spades 9:diamonds 3:diamonds", cats));
        Assert.True(await Type(t, "/blackjack 1", cats));
        await says(BlackjackStart);
        Assert.True(await Type(t, "/blackjack next", cats));
        await says("The dealer shows \u000301,0010 of spades\u000f\\. me has \u000304,008 of hearts\u000f and \u000301,005 of clubs\u000f, 13\\. me, you have 13\\. Hit or stay\\?");
        Assert.True(await Type(t, "/blackjack hit", cats));
        await says("me gets \u000304,003 of diamonds\u000f and has 16\\. Hit or stay\\?");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.EndsWith("me gets 3 of diamonds and has 16. Hit or stay?", StringComparison.Ordinal)), "the same words");
        Assert.DoesNotContain(t.Listener.Said, s => s.Contains('\u0003', StringComparison.Ordinal));
    }));
}

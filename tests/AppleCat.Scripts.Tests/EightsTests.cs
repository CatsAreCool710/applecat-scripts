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
using AppleCat.Irc.Session;

namespace AppleCat.Scripts.Tests;

public sealed partial class ScriptTests
{
    [Theory]
    [InlineData("/eights", "^This is for a channel")]
    [InlineData("/eights play 7 of hearts", "^There is no game here")]
    [InlineData("/eights draw", "^There is no game here")]
    public void What_eights_cannot_do_is_told(string typed, string expected) => Commands_answer("eights", typed, expected, isDone: false);

    /// <summary>
    /// A channel with a game in it, whose server sends back what we say. <c>/deck</c> has the cards of each player in turn,
    /// then the first one on the table, then those to take.
    /// </summary>
    private async Task WithEights(Func<TestApp, ScriptedServer, Conversation, Func<string, string, Task>, Task> play, string timers = "time > 0 ? 100 : 0.01", string people = "alice bob carol", TimeProvider? clock = null)
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server, clock);
        Install(t, "eights", $$"""
            const real = applecat.after;
            const running = new Map();
            applecat.after = (time, run) => {
              const id = real({{timers}}, run);
              if (time > 0) {
                running.set(id, time);
              }

              return id;
            };
            const stop = applecat.stop;
            applecat.stop = id => {
              running.delete(id);
              return stop(id);
            };
            applecat.command("running", (_, where) => where.print(`runs ${[...running.values()].join() || "none"}`));
            let passed = 0;
            const start = Date.now();
            Date.now = () => start + passed;
            applecat.command("pass", text => { passed += Number(text) * 1000; });
            let deck = "";
            const cardsOf = text => text.split(" ").map(c => parse(c.replace(/^a(?=.$)/, "ace ")));
            applecat.command("deck", text => { deck = text; });
            newDeck = () => cardsOf(deck);
            shuffle = cards => cards;
            applecat.command("reverse", () => { shuffle = list => [...list].reverse(); });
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
        await play(t, server, cats, async (to, expected) =>
        {
            var next = server.Expect(to == "#cats" ? "PRIVMSG" : "NOTICE");
            await Until(t, () => next.IsCompleted, expected);
            Assert.Matches(to == "#cats" ? $"PRIVMSG #cats :?{expected}$" : $"NOTICE {to} :Crazy Eights in #cats: {expected}$", await next);

            // A server with echo-message sends it back.
            await server.Send(":me!u@h " + await next);
        });
        Assert.Empty(t.Failures);
    }

    private const string EightsStart = @"Crazy Eights! Be the first to get rid of all your cards\. Say in to join me\. The cards come in 20 seconds\. For help, say: eights help\.";

    private static async Task EightsHas(TestApp t, Conversation cats, string who) => await Until(t, () =>
    {
        _ = Type(t, "/eights again", cats);
        return Last(t).StartsWith(who, StringComparison.Ordinal);
    }, who);

    /// <summary>Also on a slow computer, where a card said too early must not count once the turn has come.</summary>
    [Theory]
    [InlineData("0.01")]
    [InlineData("0.2")]
    public void A_channel_plays_eights(string answer) => OneThread.Run(() => WithEights(async (t, server, cats, says) =>
    {
        foreach (var wrong in new[] { "stop", "again", "next", "cards", "draw", "play", "what", "time", "time 4", "time 601", "join 0", "join 301", "pause 4", "warning 301", "pass 3", "time", "time x", "5", "help me", "chain time 4", "chains", "last", "all what", "alone time 60" })
        {
            Assert.False(await Type(t, "/eights " + wrong, cats));
        }

        Assert.True(await Type(t, "/deck 7c kh 3c 9c qs 8c 2s 3s 4s kc 5d 6d 9d 10d jd 7h 4c jh 2d", cats));
        Assert.True(await Type(t, "/eights", cats));
        await says("#cats", EightsStart);
        Assert.False(await Type(t, "/eights", cats));
        Assert.False(await Type(t, "/eights cards", cats));
        await server.Send(":carol!c@h PRIVMSG @#cats :in", ":carol!c@h PRIVMSG #cats :\u0001ACTION in\u0001", ":carol!c@h NOTICE #cats :in");
        await Said(t, server, cats, "alice in", "bob In!", "carol I'm in the garden", "alice in");
        await EightsHas(t, cats, "me, alice and bob play. The cards come in 20 seconds");
        Assert.True(await Type(t, "/eights next", cats));
        await says("alice", @"Your cards\. Spades: 2, 3 and 4\. Clubs: king\. 1 eight\.|Your cards\. Clubs: king\. Spades: 2, 3 and 4\. 1 eight\.");
        await says("bob", @"Your cards\. Diamonds: 5, 6, 9, 10 and jack\.");
        await says("#cats", @"me, alice and bob each have 5 cards\. The first card is 7 of hearts\. me, your turn on 7 of hearts\.");

        // The user's own cards are only shown here.
        await Until(t, () => cats.Lines.Any(l => l.PlainText == "You can play 7 of clubs and king of hearts. The others don't fit. Clubs: 3 and 9. Spades: queen."), "the user's cards");

        // Only whose turn it is can play, and only what they have and what fits.
        await Said(t, server, cats, "alice 8 spades", "carol draw");
        Assert.False(await Type(t, "/eights play", cats));
        Assert.False(await Type(t, "/eights play 9 of clubs", cats));
        Assert.EndsWith("9 of clubs doesn't fit. It takes hearts, another 7, or an 8", Last(t), StringComparison.Ordinal);
        Assert.False(await Type(t, "/eights play ace", cats));
        Assert.EndsWith("You don't have an ace", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/eights play 7", cats));
        await says("#cats", @"me plays 7 of clubs, with 4 cards left\. alice, your turn on 7 of clubs\.");
        await says("alice", @"You can play king of clubs and 8\. The others don't fit\. Spades: 2, 3 and 4\.");
        Assert.False(await Type(t, "/eights play 3 of clubs", cats));
        await Said(t, server, cats, "alice hello", "alice 2 spades");
        await says("alice", @"2 of spades doesn't fit\. It takes clubs, another 7, or an 8\.");
        await Said(t, server, cats, "alice 8 spades");
        await says("#cats", @"alice plays an 8 and chooses spades, with 4 cards left\. bob, your turn on spades\.");
        await says("bob", @"None of your cards fits spades\. Say draw\. Diamonds: 5, 6, 9, 10 and jack\.");

        // What doesn't fit is kept, and the next one goes on.
        await Said(t, server, cats, "bob draw");
        await says("bob", @"You get 4 of clubs, which doesn't fit\.");
        await says("#cats", @"bob takes a card and passes\. me, your turn on spades\.");
        Assert.True(await Type(t, "/eights again", cats));
        Assert.Contains("An 8 is on top, and it takes spades. me has 4 cards, alice has 4 cards and bob has 6 cards. It's your turn. Your cards. Clubs: 3 and 9. Hearts: king. Spades: queen.", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/eights play q spades", cats));
        await says("#cats", @"me plays queen of spades, with 3 cards left\. alice, your turn on queen of spades\.");
        await says("alice", @"You can play 2 of spades, 3 of spades and 4 of spades\. The others don't fit\. Clubs: king\.");
        await server.Send(":alice!a@h NICK al");
        await Said(t, server, cats, "al 4s");
        await says("#cats", @"al plays 4 of spades, with 3 cards left\. bob, your turn on 4 of spades\.");
        await says("bob", @"You can play 4 of clubs\. .*");
        await Said(t, server, cats, "bob draw");
        await says("bob", @"You get jack of hearts, which doesn't fit\.");
        await says("#cats", @"bob takes a card and passes\. me, .*");

        // Of those who leave, only what matters is told.
        await Said(t, server, cats, "bob out");
        await says("#cats", @"bob leaves the game\.");
        await Said(t, server, cats, "al out");
        await says("#cats", @"al leaves the game\. me wins!");
        Assert.False(await Type(t, "/eights stop", cats));

        // Nobody's cards but one's own were seen here.
        Assert.DoesNotContain(t.App.Conversations.SelectMany(c => c.Lines), l => l.PlainText.Contains("Crazy Eights in", StringComparison.Ordinal) || l.PlainText.Contains("king of clubs", StringComparison.Ordinal));
        Assert.DoesNotContain(t.Listener.Said, s => s.Contains("Diamonds", StringComparison.Ordinal));
        Assert.Null(t.Network.Find("alice"));
    }, "time > 0 ? 100 : " + answer));

    [Fact]
    public void Eights_leaves_time_for_the_cards_to_arrive() => OneThread.Run(async () =>
        Assert.Equal("[40,10,60]", await InEights("""
            const times = [];
            applecat.after = time => times.push(time);
            applecat.stop = () => {};
            const game = { place: "cats", players: ["me", "ann", "bob", "cat", "dan", "eve"], turn: {}, times: { time: 5, pass: 5, warning: 0 } };
            games.set("cats", game);
            wait(game);
            game.turn.hasDrawn = true;
            wait(game);
            game.turn.hasDrawn = false;
            game.times.time = 60;
            wait(game);
            game.times.time = 0;
            wait(game);
            return times;
            """)));

    [Fact]
    public void Whoever_starts_eights_need_not_play_first() => OneThread.Run(() => WithEights(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/reverse", cats));
        Assert.True(await Type(t, "/deck 7c kh 3c 9c qs jh 2c 2s 3s 4s kc 5d 6d 9d 7h 4c 5c", cats));
        Assert.True(await Type(t, "/eights", cats));
        await says("#cats", EightsStart);
        await Said(t, server, cats, "alice in");
        await EightsHas(t, cats, "me and alice play. The cards come in 20 seconds");
        Assert.True(await Type(t, "/eights next", cats));
        await says("#cats", @"alice and me each have 7 cards\. The first card is 7 of hearts\. alice, your turn on 7 of hearts\.");
        await says("alice", "You can play .*");
    }));

    [Fact]
    public void AppleCat_plays_eights_when_nobody_else_does() => OneThread.Run(() => WithEights(async (t, _, cats, says) =>
    {
        Assert.True(await Type(t, "/deck 2h 3h 4h 5h 6h 9h 10h 2c 3c 4c 5c 6c 9c 8c 8s jh 7s ah qh kh jd ad", cats));
        Assert.True(await Type(t, "/eights", cats));
        await says("#cats", EightsStart);
        Assert.True(await Type(t, "/eights next", cats));

        // The first card is never an 8.
        await says("#cats", @"Nobody else joined, so AppleCat plays too\. me and AppleCat each have 7 cards\. The first card is jack of hearts\. me, your turn on jack of hearts\.");
        Assert.True(await Type(t, "/eights play 2h", cats));
        await says("#cats", @"me plays 2 of hearts, with 6 cards left\. AppleCat plays 2 of clubs, with 6 cards left\. me, your turn on 2 of clubs\.");
        Assert.True(await Type(t, "/eights draw", cats));
        await says("#cats", @"me takes a card\.");
        Assert.True(await Type(t, "/eights draw", cats));
        await says("#cats", @"me passes\. AppleCat plays 3 of clubs, with 5 cards left\. me, your turn on 3 of clubs\.");

        Assert.True(await Type(t, "/eights stop", cats));
        await says("#cats", @"The game was stopped\.");
    }));

    /// <summary>Who is behind a bridge isn't in the channel, and can't get cards of their own.</summary>
    [Fact]
    public void Who_is_behind_a_bridge_takes_no_place_in_eights() => OneThread.Run(() => WithEights(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/bridge relay", cats));
        Assert.True(await Type(t, "/deck 7c kh 3c 9c qs jh 2c 2s 3s 4s kc 5d 6d 9d 7h 4c 5c", cats));
        Assert.True(await Type(t, "/eights", cats));
        await says("#cats", EightsStart);
        await server.Send("@draft/relaymsg=relay :dave/d!u@h PRIVMSG #cats :in");
        await Said(t, server, cats, "alice in", "relay <carol> in");
        await EightsHas(t, cats, "me and alice play. The cards come in 20 seconds");
        Assert.True(await Type(t, "/eights next", cats));
        await says("alice", "Your cards.*");
        await says("#cats", ".*me, your turn on 7 of hearts\\.");
        Assert.True(await Type(t, "/eights play kh", cats));
        await says("#cats", ".*alice, your turn on king of hearts\\.");
        await says("alice", "You can play king of clubs\\..*");
        await Said(t, server, cats, "relay <alice> draw", "alice kc");
        await says("#cats", "alice plays king of clubs, with 6 cards left\\..*");
    }, people: "alice bob carol relay"));

    [Fact]
    public void A_past_change_of_nick_does_not_redirect_cards() => WithGame("eights", async (t, cats, game, answer, taken) =>
    {
        t.Network.Handle(In("#cats", "alice", await answer()));
        Assert.Equal(1, await taken());
        t.Network.Handle(new NickChangedEvent("alice", "other", ["#cats"], false) { IsHistory = true });
        await Js(t, cats, "whisper(rigGame(), rigGame().players[1], ['Your cards'])");
        Assert.Equal("alice", await Js(t, cats, "rig.to.join()"));
    }, "\nrig.to = []; networks.whisper = async nick => { rig.to.push(nick); return true; };");

    [Fact]
    public void Buttons_in_eights_wait_for_the_channel() => WithGame("eights", async (t, cats, game, answer, taken) =>
    {
        t.Network.Handle(In("#cats", "alice", await answer()));
        Assert.Equal(1, await taken());
        await Js(t, cats, "shuffle = players => players");
        Assert.True(await Type(t, "/eights next", cats));
        await Js(t, cats, "viewed = rigGame(); rig.online = false; applecat.speak = text => rig.printed.push(text)");
        Assert.Equal("true", await Js(t, cats, "viewed.turn.isYou"));
        await Js(t, cats, "mine(() => rig.moved = true)");
        Assert.Equal("You aren't in this channel now", await Js(t, cats, "rig.printed.at(-1)"));
        Assert.Equal("false", await Js(t, cats, "Boolean(rig.moved)"));
        await Js(t, cats, "rig.online = true; mine(() => rig.moved = true)");
        Assert.Equal("true", await Js(t, cats, "rig.moved"));
    });

    /// <summary>A server cuts off what is longer than a message, and AppleCat doesn't send what is far too long.</summary>
    [Fact]
    public void Many_cards_of_eights_go_into_several_notices() => OneThread.Run(async () =>
        Assert.Equal("[true,true,true]", await InEights("""
            const all = `You can play ${join(newDeck().map(nameOf))}.`;
            const parts = applecat.messages(["Your cards.", all], 300);
            return [parts.length > 2, parts.every(p => p.length <= 300), parts.join(" ") === `Your cards. ${all}`];
            """)));

    /// <summary>What happens is spoken, and has to be there to read too.</summary>
    [Fact]
    public void What_happens_in_eights_can_be_read() => OneThread.Run(async () =>
        Assert.Equal("""
            [["2 of hearts","3 of clubs, doesn't fit","jack of hearts is on top. AppleCat has 2 cards.","Your turn."],["3 of clubs, doesn't fit","9 of hearts is on top. AppleCat has 1 card.","You play 2 of hearts, with 1 card left. AppleCat plays 9 of hearts, with 1 card left. Your turn on 9 of hearts. None of your cards fits, so draw."],"9 of hearts is on top. AppleCat has 1 card."]
            """, (await InEights("""
            const said = [];
            applecat.speak = text => said.push(text);
            const you = { nick: "You", isYou: true, cards: of("2h 3c") };
            const its = { nick: bot, isBot: true, cards: of("9h 9d") };
            const game = { place: placeAlone, isAlone: true, phase: "play", heard: ["Your turn."], last: "", players: [you, its], deck: of("3d 4d"), used: [], stuck: 0, penalty: 0, rules: {}, top: of("jh")[0], suit: "hearts", turn: you };
            games.set(placeAlone, game);
            viewed = game;
            refresh(game);
            const texts = () => hand.rows.map(r => r.text);
            const seen = [texts()];
            game.heard = [];
            mine(game => move(game, of("2h")[0]));
            return [...seen, texts(), hand.rows.at(-2).text];
            """))));

    [Fact]
    public void Eights_goes_on_without_who_does_not_answer() => OneThread.Run(() => WithEights(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/deck 2h 3h 4h 5h 6h 9h 10h 2c 3c 4c 5c 6c 9c 10c jh 7s 7d qh kh jd ad", cats));
        Assert.True(await Type(t, "/eights time 60", cats));
        await says("#cats", EightsStart);
        await Said(t, server, cats, "alice in");
        await says("alice", @"Your cards\. .*");
        await says("#cats", @"me and alice each have 7 cards\. .* me, your turn on jack of hearts\.");
        await says("#cats", @"me, 15 seconds left\. Play a card, or say draw\.");
        await says("#cats", @"me didn't answer, takes a card and passes\. alice, your turn on jack of hearts\.");
        await says("alice", @"None of your cards fits jack of hearts\. .*");
        await says("#cats", @"alice, 15 seconds left\. .*");
        await says("alice", @"You didn't answer in time, and get 7 of diamonds\.");
        await says("#cats", @"alice didn't answer, .* me, your turn .*");
        await says("#cats", @"me, 15 seconds left\. .*");
        await says("#cats", @"me didn't answer again, and leaves the game\. alice wins!");
        Assert.False(await Type(t, "/eights again", cats));
    }, "time >= 20 ? 0.6 : time > 0 ? 0.1 : 0.01"));

    [Fact]
    public void Who_is_gone_does_not_hold_up_eights() => OneThread.Run(() => WithEights(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/deck 2h 3h 4h 5h 6h 2c 3c 4c 5c 6c 2d 3d 4d 5d 6d jh 7h 7d qh kh jd ad", cats));
        Assert.True(await Type(t, "/eights", cats));
        await says("#cats", EightsStart);
        await Said(t, server, cats, "alice in", "bob in", "carol in", "carol out");
        await EightsHas(t, cats, "me, alice and bob play");
        Assert.True(await Type(t, "/eights next", cats));
        await says("alice", ".*");
        await says("bob", ".*");
        await says("#cats", @".* me, your turn on jack of hearts\.");
        await server.Send(":alice!a@h PART #cats");
        await Until(t, () => cats.People.Count == 3, "alice to be gone");

        // A card that fits can be kept.
        Assert.True(await Type(t, "/eights draw", cats));
        await says("#cats", @"me takes a card\.");
        await Until(t, () => cats.Lines.Any(l => l.PlainText == "You get 7 of hearts, which fits. Say 7 of hearts to play it, or pass to keep it."), "the card");
        Assert.True(await Type(t, "/eights draw", cats));
        await says("#cats", @"me passes\. alice is gone\. bob, your turn on jack of hearts\.");
        await says("bob", ".*");
        await Said(t, server, cats, "bob out");
        await says("#cats", @"bob leaves the game\. me wins!");
    }));

    /// <summary>Otherwise anyone could have AppleCat send notices until the server throws it out.</summary>
    [Fact]
    public void Wrong_moves_of_eights_get_few_answers() => OneThread.Run(async () =>
        Assert.Equal("[1,2,\"d.\"]", await InEights("""
            const said = [];
            const player = { nick: "alice", cards: [] };
            const network = { nick: "me", isConnected: true, find: () => where, same: (one, other) => one === other, whisper: async (_, text) => said.push(text) };
            const where = { name: "#cats", network, person: () => player };
            applecat.network = () => network;
            const game = { place: "x", players: [player] };
            games.set("x", game);
            const waiting = [];
            applecat.after = (time, run) => waiting.push(run);
            ["a", "b", "c", "d"].forEach(p => correct(game, player, p));
            const first = said.length;
            waiting.forEach(run => run());
            return [first, said.length, player.problem ?? said[1].split(": ")[1]];
            """)));

    [Fact]
    public void Eights_has_room_for_six() => OneThread.Run(() => WithEights(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/eights", cats));
        await says("#cats", EightsStart);
        await Said(t, server, cats, "p1 in", "p2 in", "p3 in", "p4 in", "p5 in", "p6 in", "p7 in");
        await says("#cats", @"There is room for 6 players, and they are all here\.");
        await Said(t, server, cats, "p1 out", "p6 in");
        await EightsHas(t, cats, "me, p2, p3, p4, p5 and p6 play");
        Assert.True(await Type(t, "/eights stop", cats));
        await says("#cats", @"The game was stopped\.");
    }, people: "bob p1 p2 p3 p4 p5 p6 p7"));

    [Fact]
    public void Eights_does_not_begin_when_nobody_can_hear_it() => OneThread.Run(() => WithEights(async (t, _, cats, _) =>
    {
        // The script believes that all is well, but nothing can be sent.
        Assert.True(await Type(t, "/believe", cats));
        await t.Network.DisconnectAsync();
        await Until(t, () => !t.Network.IsConnected, "the end of the connection");
        Assert.False(await Type(t, "/eights", cats));
        Assert.False(await Type(t, "/eights stop", cats));
        Assert.Equal("There is no game here", Last(t));
    }));

    [Fact]
    public void Help_for_eights_does_not_promise_a_turn_too_short_for_the_cards() => OneThread.Run(() => WithEights(async (t, _, cats, says) =>
    {
        Assert.True(await Type(t, "/set eights.seconds 5", cats));
        Assert.True(await Type(t, "/eights help channel", cats));
        await says("#cats", @"How to play Crazy Eights: (?!.*You have 5 seconds).+ to leave\.");
    }));

    [Fact]
    public void Eights_tells_how_to_play_it() => OneThread.Run(() => WithEights(async (t, server, cats, says) =>
    {
        t.App.Current = t.Network.Server;
        Assert.True(await Type(t, "/eights help", t.Network.Server));
        Assert.Contains("# How to play Crazy Eights", t.Network.Server.Lines.Select(l => l.PlainText));
        t.App.Current = cats;

        // Nobody else gets an answer while there is no game.
        const string Help = @"How to play Crazy Eights: .{100,370} to leave\.";
        await Said(t, server, cats, "bob eights help");
        Assert.True(await Type(t, "/eights help channel", cats));
        await says("#cats", Help);
        Assert.True(await Type(t, "/eights", cats));
        await says("#cats", EightsStart);
        await Said(t, server, cats, "bob Eights  help?", "alice eights help");
        await says("#cats", Help);
        Assert.True(await Type(t, "/pass 31", cats));
        PassHelpLimit(t);
        await Said(t, server, cats, "bob eights help");
        await says("#cats", Help);
        Assert.True(await Type(t, "/set eights.helps off", cats));
        Assert.True(await Type(t, "/pass 31", cats));
        PassHelpLimit(t);
        await Said(t, server, cats, "bob eights help");
        Assert.True(await Type(t, "/eights stop", cats));
        await says("#cats", @"The game was stopped\.");
    }, clock: new HelpClock()));

    /// <summary>What a piece of the script gives, as JSON.</summary>
    private async Task<string> InEights(string run)
    {
        await using var t = App();
        Install(t, "eights", $$"""
            applecat.command("look", async (_, where) => {
              const of = text => text.split(" ").map(c => parse(c.replace(/^a(?=.$)/, "ace ")));
              where.print(`known ${JSON.stringify(await (async () => { {{run}} })())}`);
            });
            """);
        _ = Type(t, "/look");
        await Until(t, () => t.Failures.Count > 0 || (t.Listener.Said.Count > 0 && Last(t).StartsWith("known", StringComparison.Ordinal)), "the answer");
        Assert.Empty(t.Failures);
        return Last(t)["known ".Length..];
    }

    [Fact]
    public void Cards_of_eights_can_be_said_in_several_ways() => OneThread.Run(async () =>
    {
        Assert.Equal("[\"7 hearts\",\"7 hearts\",\"7 hearts\",\"queen spades\",\"king clubs\",\"10 diamonds\",\"ace hearts\",\"8 spades\",\"8 \",\"queen \",\"draw\",\"draw\"]", await InEights("""
            return ["7 of hearts", "7h", "Play the 7 Hearts!", "qs", "k of clubs", "\"10d\".", "ace of hearts", "8 spade", "8", "queen", "Draw.", "pass"].map(t => parse(t)).map(c => c.isDraw ? "draw" : `${c.rank} ${c.suit ?? ""}`);
            """));
        Assert.Equal("[]", await InEights("""
            return ["k", "ah", "as", "q", "a", "11", "1", "7 hearts please", "hearts", "7?", "drawing", "77", "7 of", "hearts 7", "10 cats", ""].filter(t => parse(t));
            """));

        // Every card once, in another order each time.
        Assert.Equal("[52,52,true,true]", await InEights("""
            const [one, other] = [newDeck(), newDeck()].map(d => d.map(c => c.rank + c.suit));
            return [one.length, new Set(one).size, one.join() !== other.join(), one.slice().sort().join() === other.slice().sort().join()];
            """));
    });

    [Fact]
    public void Eights_uses_the_cards_again_and_ends_when_nobody_can_go_on() => OneThread.Run(async () =>
    {
        Assert.Equal("[\"2 of clubs\",1,0,null,1]", await InEights("""
            const game = { deck: [], used: of("2c 3c"), stuck: 3, penalty: 0, rules: {} };
            shuffle = cards => cards;
            const player = { cards: [] };
            const first = nameOf(take(game, player));
            const [left, stuck] = [game.deck.length, game.stuck];
            take(game, player);
            return [first, left, stuck, take(game, player) ?? null, game.stuck];
            """));
        Assert.Equal("[\"You can't take a card, and pass. AppleCat can't take a card, and passes. Nobody can go on. AppleCat has the fewest cards. AppleCat wins! You have won 0 of 1 game.\",[]]", await InEights("""
            const you = { nick: "You", isYou: true, cards: of("2c 3c 4c") };
            const its = { nick: bot, isBot: true, cards: of("5c 6c") };
            const game = { place: placeAlone, isAlone: true, phase: "play", heard: [], players: [you, its], deck: [], used: [], stuck: 0, penalty: 0, rules: {}, top: of("jh")[0], suit: "hearts", turn: you };
            games.set(placeAlone, game);
            viewed = game;
            draw(game);
            return [game.heard.join(" "), rowsOf(game)];
            """));
    });

    /// <summary>The computer has nothing to say when it never ends, so many whole games are played. A script may only use so much memory at once.</summary>
    [Trait("Run", "Alone")]
    [Theory]
    [InlineData("", "good ? { rank: good.rank, suit: good.suit } : { isDraw: true }")]
    [InlineData("chain", "good ? { rank: good.rank, suit: good.suit } : { isDraw: true }")]
    [InlineData("chain", "good ? { rank: good.rank, isAll: true } : { isDraw: true }")]
    [InlineData("all", "good ? { rank: good.rank, isAll: true, saysLast: moves % 3 > 0 } : { isDraw: true }")]
    [InlineData("all", "good ? { rank: good.rank, suit: good.suit, saysLast: true } : { isDraw: true }")]
    public void Every_game_of_eights_comes_to_an_end(string rules, string choice) => OneThread.Run(async () =>
    {
        // With all rules a game can be long, so only two of them are in one run.
        for (var run = 0; run < (rules == "all" ? 4 : 1); run++)
        {
            Assert.Equal("[50,true,true]", await InEights($$$"""
                applecat.speak = () => {};
                applecat.after = () => 0;
                hand.show = () => {};
                const games_ = "{{{rules}}}" === "all" ? 2 : 50;
                let [most, all] = [0, true];
                for (let i = 0; i < games_; i++) {
                  begin(rulesOf(["{{{rules}}}"]));
                  const game = games.get(placeAlone);
                  for (let moves = 0; isPlaying(game); moves++) {
                    const cards = [...game.players.flatMap(p => p.cards), ...game.deck, ...game.used, game.top];
                    all &&= cards.length === 52 && new Set(cards).size === 52;
                    const good = game.turn.cards.find(c => fits(game, c));
                    const problem = move(game, {{{choice}}});
                    if (problem || moves > 2000) {
                      return [problem, moves];
                    }

                    most = Math.max(most, moves);
                  }
                }

                return [score.played === games_ ? 50 : score.played, games_ < 50 || (score.won > 0 && score.won < 50), all];
                """));
        }
    });

    [Fact]
    public void Eights_can_have_chains() => OneThread.Run(() => WithEights(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/deck 7c 7d 2h kh 9s 2s 2c 5c 6c 9c 3s 4s 5s 6s 10s 7h 3d 4d 5d 6d 8d qd", cats));
        Assert.True(await Type(t, "/eights chain time 60", cats));
        await says("#cats", @"Crazy Eights with extra rules! .* help\. Cards with the same number can go together: say 7h 7c, or all 7\. The last one counts\. After a 2, .* for the one after\.");
        await Said(t, server, cats, "alice in", "bob in");
        await EightsHas(t, cats, "me, alice and bob play");
        Assert.True(await Type(t, "/eights next", cats));
        await says("alice", @"Your cards\. .*");
        await says("bob", @"Your cards\. .*");
        await says("#cats", @".* me, your turn on 7 of hearts\.");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.Contains("Together: 7 of diamonds and 7 of clubs.", StringComparison.Ordinal) || l.PlainText.Contains("Together: 7 of clubs and 7 of diamonds.", StringComparison.Ordinal)), "what goes together");
        Assert.False(await Type(t, "/eights play 7c 9s", cats));
        Assert.EndsWith("Cards that go together have the same number", Last(t), StringComparison.Ordinal);
        Assert.False(await Type(t, "/eights play 7c 7s", cats));
        Assert.EndsWith("You don't have the 7 of spades", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/eights play 7d and 7c", cats));
        await says("#cats", @"me plays 7 of diamonds and 7 of clubs, with 3 cards left\. alice, your turn on 7 of clubs\.");
        await says("alice", @"You can play .* Together: 2 of clubs and 2 of spades\..*");
        await Said(t, server, cats, "alice 2s 2c");
        await says("alice", @"2 of clubs is the only one that fits, so it comes first\.");

        // Nobody waits for bob, who has no 2.
        await Said(t, server, cats, "alice 2c, 2s");
        await says("bob", @"You get 3 of diamonds, 4 of diamonds, 5 of diamonds and 6 of diamonds\.");
        await says("#cats", @"alice plays 2 of clubs and 2 of spades, with 3 cards left\. bob takes 4 cards and misses a turn\. me, your turn on 2 of spades\.");
        Assert.True(await Type(t, "/eights play 2h", cats));
        await says("alice", @"You get 8 and queen of diamonds\.");
        await says("#cats", @"me plays 2 of hearts, with 2 cards left\. alice takes 2 cards and misses a turn\. bob, your turn on 2 of hearts\.");
        await says("bob", @"None of your cards fits .*");
        Assert.True(await Type(t, "/eights stop", cats));
        await says("#cats", @"The game was stopped\.");
    }));

    [Fact]
    public void Eights_can_have_every_rule() => OneThread.Run(() => WithEights(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/deck qh ah 2h 3c 4c kh qs 5s 6s 7s 9h 10h jh 5d 6d 7h 3d 4d 5c 6c 7c kd kc", cats));
        Assert.True(await Type(t, "/eights all time 60", cats));
        await says("#cats", @"Crazy Eights with extra rules! .*");
        await says("#cats", @"After a queen, .* and the first with 100 wins\.");
        await Said(t, server, cats, "alice in", "bob in");
        await EightsHas(t, cats, "me, alice and bob play");
        Assert.True(await Type(t, "/eights next", cats));
        await says("alice", ".*");
        await says("bob", ".*");
        await says("#cats", @".* me, your turn on 7 of hearts\.");

        // The next one is passed over, and then everything goes the other way.
        Assert.False(await Type(t, "/eights last", cats));
        Assert.EndsWith("You have 5 cards", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/eights play qh", cats));
        await says("#cats", @"me plays queen of hearts, with 4 cards left\. alice misses a turn\. bob, your turn on queen of hearts\.");
        await says("bob", ".*");
        await Said(t, server, cats, "alice last card", "bob 9h");
        await says("alice", @"You have 5 cards\.");
        await says("#cats", @"bob plays 9 of hearts, with 4 cards left\. me, your turn on 9 of hearts\.");
        Assert.True(await Type(t, "/eights play ah", cats));
        await says("#cats", @"me plays ace of hearts, with 3 cards left\. Now it goes the other way\. bob, your turn on ace of hearts\.");
        await says("bob", ".*");
        await Said(t, server, cats, "bob 10h");
        await says("#cats", @"bob plays 10 of hearts, .* alice, your turn on 10 of hearts\.");
        await says("alice", ".*");
        await Said(t, server, cats, "alice kh");
        await says("#cats", @"alice plays king of hearts, .* me, your turn on king of hearts\.");

        // Cards are drawn until one fits.
        Assert.True(await Type(t, "/eights draw", cats));
        await says("#cats", @"me takes 6 cards\.");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.Contains("7 of clubs and king of diamonds. The last one fits. Say king of diamonds to play it", StringComparison.Ordinal)), "the cards");
        Assert.True(await Type(t, "/eights stop", cats));
        await says("#cats", @"The game was stopped\.");
    }));

    [Fact]
    public void Eights_can_go_on_for_points() => OneThread.Run(() => WithEights(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/deck 7c 7d 7s 7h 2c 2d 2s 8c 8d 3h 4h 5h 6h 9h jd 3d 4d 5d", cats));
        Assert.True(await Type(t, "/eights chain points calling", cats));
        await says("#cats", @"Crazy Eights with extra rules! .*");
        await says("#cats", @"With one card left, .*");
        await Said(t, server, cats, "alice in");
        await EightsHas(t, cats, "me and alice play");
        Assert.True(await Type(t, "/eights next", cats));
        await says("alice", ".*");
        await says("#cats", @".* me, your turn on jack of diamonds\.");
        Assert.True(await Type(t, "/eights play 7d 7h 7s 7c", cats));
        await says("#cats", @"me plays 7 of diamonds, 7 of hearts, 7 of spades and 7 of clubs, .* alice, your turn on 7 of clubs\.");
        await says("alice", ".*");
        await Said(t, server, cats, "alice 8 clubs");
        await says("#cats", @"alice plays an 8 and chooses clubs, .* me, your turn on clubs\.");
        Assert.True(await Type(t, "/eights play all 2", cats));

        // 3, 4, 5, 6, 9 and an 8, and the six that the twos were for don't come any more.
        await says("#cats", @"me plays 2 of clubs, .*2 of (diamonds|spades)\. me wins this round and gets 77 points\. me has 77 points and alice has 0 points\. The next cards come in 10 seconds\.");
        await EightsHas(t, cats, "alice and me play. The cards come in 10 seconds");
        await Said(t, server, cats, "bob in");
        await EightsHas(t, cats, "alice, me and bob play");
        Assert.True(await Type(t, "/deck 9c 9d 9s 9h 10c 3c 3d 3s 3h 4c kc kd ks kh jc jd 4d 5d", cats));
        Assert.True(await Type(t, "/eights next", cats));
        await says("#cats", @"alice, me and bob each have 5 cards\. The first card is jack of diamonds\. alice, your turn on jack of diamonds\.");
    }));

    [Fact]
    public void The_last_card_of_eights_has_to_be_called() => OneThread.Run(() => WithEights(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/deck 7c 7d 7s 7h 2c 2d 2s 3c 3d 3s 3h 5h 6h 9h jd kd kc 10d 10h 10s", cats));
        Assert.True(await Type(t, "/eights together calling", cats));
        await says("#cats", @"Crazy Eights with extra rules! .*");
        await Said(t, server, cats, "alice in");
        await EightsHas(t, cats, "me and alice play");
        Assert.True(await Type(t, "/eights next", cats));
        await says("alice", ".*");
        await says("#cats", @".* me, your turn on jack of diamonds\.");
        Assert.True(await Type(t, "/eights play 2d 2s 2c", cats));
        await says("#cats", @"me plays 2 .* alice, your turn on 2 of clubs\.");
        await says("alice", ".*");
        await Said(t, server, cats, "alice 3s 3h 3d 3c", "alice 3c 3h 3s 3d");
        await says("alice", @"None of them fits.*|3 of clubs is the only one.*");
        await says("#cats", @"alice plays 3 of clubs, .* me, your turn on 3 of diamonds\.");
        Assert.True(await Type(t, "/eights play 7d 7h 7s", cats));
        await says("#cats", @"me plays 7 .*, with 1 card left\. alice, your turn on 7 of spades\.");
        await says("alice", ".*");
        await Said(t, server, cats, "alice draw");
        await says("alice", @"You get king of diamonds, which doesn't fit\.");
        await says("#cats", @"alice takes a card and passes\. me, your turn on 7 of spades\.");
        Assert.True(await Type(t, "/eights play 7c", cats));
        await says("#cats", @"me didn't say last card, takes 2 cards and keeps the card\. alice, your turn on 7 of spades\.");
        await says("alice", ".*");
    }));

    [Fact]
    public void Extra_rules_of_eights_go_together() => OneThread.Run(async () => Assert.Equal("""
        [["ann plays queen of hearts, with 1 card left.",1,0],["ann plays queen of hearts and queen of spades, with 1 card left.",1,5],["ann plays queen of spades, with 1 card left.",0,5],["ann plays ace of hearts, with 1 card left. Now it goes the other way.",0,0],["ann plays ace of hearts and ace of clubs, with 1 card left.",0,0],["cat","bob"],["ann plays ace of hearts, with 1 card left.",1,0],[50,10,1,7]]
        """, await InEights("""
        const some = (cards, many = 3) => {
          const players = ["ann", "bob", "cat"].slice(0, many).map(nick => ({ nick, cards: of("3c") }));
          players[0].cards = [...of(cards), ...of("3d")];
          return { players, used: [], stuck: 0, penalty: 0, skips: 0, rules: rulesOf(["all"]), top: of("jh")[0], suit: "hearts" };
        };
        const after = (cards, many) => {
          const game = some(cards, many);
          return [put(game, game.players[0], game.players[0].cards.slice(0, -1)), game.skips, game.penalty];
        };
        const back = some("ah");
        const first = nextOf({ ...back, isBack: true }, back.players[0]).nick;
        return [after("qh"), after("qh qs"), after("qs"), after("ah"), after("ah ac"), [first, nextOf(back, back.players[0]).nick], after("ah", 2), of("8c jc ac 7c").map(worth)];
        """)));

    /// <summary>What a word does for one game, its setting does for all of them.</summary>
    [Theory]
    [InlineData("together", "several", "on")]
    [InlineData("twos", "twos", "on")]
    [InlineData("queens", "queens", "on")]
    [InlineData("aces", "aces", "on")]
    [InlineData("drawing", "drawing", "on")]
    [InlineData("calling", "calling", "on")]
    [InlineData("nasty", "nasty", "on")]
    [InlineData("points", "points", "100")]
    public void Rules_of_eights_are_settings_and_words(string word, string setting, string value) => OneThread.Run(async () =>
    {
        await using var t = App();
        Install(t, "eights", """
            applecat.command("rules", (text, where) => {
              const rules = rulesOf(text.split(" ").filter(w => w));
              where.print(`with ${Object.keys(rules).filter(r => rules[r]).map(r => `${r} ${rules[r]}`).join()}`);
            });
            """);
        await Type(t, "/rules");
        Assert.Equal("with ", Last(t));
        await Type(t, "/rules " + word);
        var one = Last(t);
        Assert.Matches($"^with {setting} (true|100)$", one);
        Assert.True(await Type(t, $"/set eights.{setting} {value}"));
        await Type(t, "/rules");
        Assert.Equal(one, Last(t));
        await Type(t, "/rules all");
        Assert.Equal(7, Last(t).Count(c => c == ','));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Times_of_eights_can_be_set_for_a_game_and_during_it() => OneThread.Run(() => WithEights(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/deck 2h 3h 4h 5h 6h 9h 10h 2c 3c 4c 5c 6c 9c 10c jh 7h 7d qh kh jd ad", cats));
        Assert.True(await Type(t, "/eights join 40 time 0 pass 30 warning 0", cats));
        await says("#cats", @"Crazy Eights! .* The cards come in 40 seconds\. .*");
        await Said(t, server, cats, "alice in");
        await EightsHas(t, cats, "me and alice play. The cards come in 40 seconds");
        Assert.True(await Type(t, "/eights join 60", cats));
        await says("#cats", @"The cards come in 60 seconds\.");
        Assert.False(await Type(t, "/eights chain time 60", cats));
        Assert.True(await Type(t, "/eights next", cats));
        await says("alice", ".*");
        await says("#cats", @".* me, your turn on jack of hearts\.");
        Assert.False(await Type(t, "/eights join 60", cats));

        // Without a limit nothing happens by itself, but there is one after drawing.
        Assert.True(await Type(t, "/running", cats));
        Assert.Equal("runs none", Last(t));
        Assert.True(await Type(t, "/eights draw", cats));
        await says("#cats", @"me takes a card\.");
        Assert.True(await Type(t, "/running", cats));
        Assert.Equal("runs 30", Last(t));
        Assert.True(await Type(t, "/eights time 90 pass 0 warning 20", cats));
        await says("#cats", @"There are 90 seconds for each turn now\. After drawing there is as much time as for a turn\. You are told when 20 seconds are left\.");
        Assert.True(await Type(t, "/running", cats));
        Assert.Equal("runs 70", Last(t));
        Assert.True(await Type(t, "/eights time 0", cats));
        await says("#cats", @"There is no time limit for a turn now\.");
        Assert.True(await Type(t, "/running", cats));
        Assert.Equal("runs none", Last(t));
        Assert.True(await Type(t, "/eights stop", cats));
        await says("#cats", @"The game was stopped\.");
        Assert.False(await Type(t, "/eights alone time 60", cats));

        // The settings do the same for all games.
        foreach (var set in new[] { "joining 50", "seconds 100", "passing 25", "pause 30", "warning 5" })
        {
            Assert.True(await Type(t, "/set eights." + set, cats));
        }

        Assert.True(await Type(t, "/eights", cats));
        await says("#cats", @"Crazy Eights! .* The cards come in 50 seconds\. .*");
        Assert.True(await Type(t, "/running", cats));
        Assert.Equal("runs 50", Last(t));
    }));

    [Fact]
    public void Several_cards_of_eights_can_be_said_at_once() => OneThread.Run(async () =>
    {
        Assert.Equal("[\"7 hearts+7 clubs\",\"7 hearts+7 clubs\",\"7 hearts+7 clubs+7 spades\",\"8 +8 spades\",\"7 +7 \",\"all 7 \",\"all 8 spades\",\"all queen hearts\",\"7 hearts+9 clubs\"]", await InEights("""
            const name = c => `${c.rank} ${c.suit ?? ""}`;
            return ["7h 7c", "7 of hearts and 7 of clubs", "7 hearts, 7 clubs + 7s", "8 8 spades", "7 7", "all 7s", "All my 8s spades!", "all queens hearts", "7h 9c"].map(t => parse(t)).map(c => c.isAll ? `all ${name(c)}` : c.cards.map(name).join("+"));
            """));
        Assert.Equal("[]", await InEights("""
            return ["10 9 8", "7 and", "all", "all of them", "7 8", "2 cats and 2 dogs", "7h please 7c", ","].filter(t => parse(t));
            """));
    });

    [Fact]
    public void Chains_of_eights_go_on_until_someone_has_no_two() => OneThread.Run(async () =>
    {
        const string Game = """
            const said = [];
            applecat.speak = text => said.push(text);
            shuffle = cards => cards;
            const gameOf = (yours, its, deck, top, rules) => {
              const you = { nick: "You", isYou: true, cards: of(yours) };
              const game = { place: placeAlone, isAlone: true, phase: "play", heard: [], players: [you, { nick: bot, isBot: true, cards: of(its) }], deck: of(deck), used: [], stuck: 0, penalty: 0, rules, top: of(top)[0], suit: of(top)[0].suit, turn: you };
              games.set(placeAlone, game);
              viewed = game;
              return game;
            };
            const texts = game => rowsOf(game).map(r => r.text);

            """;

        // Two, two, and two again. Not even an 8 helps, and the cards are taken at once by who has no 2.
        Assert.Equal("""
            [["2 of clubs","Together: 2 of clubs and 2 of hearts","8, and then clubs","8, and then diamonds","8, and then hearts","8, and then spades","2 of hearts, doesn't fit","king of hearts, doesn't fit"],"You play 2 of clubs, with 3 cards left. AppleCat plays 2 of spades, with 2 cards left. Play a 2, or draw 4 cards. 1 of your 3 cards fits.",["2 of hearts","8, doesn't fit","king of hearts, doesn't fit"],"8 doesn't fit. It takes a 2","You take 4 cards, 3 of clubs, 4 of clubs, 5 of clubs and 6 of clubs, and miss a turn. AppleCat plays 9 of spades, with 1 card left. Your turn on 9 of spades. 1 of your 7 cards fits."]
            """, await InEights(Game + """
            const game = gameOf("2c 2h kh 8d", "2s 9s jd", "3c 4c 5c 6c", "9c", rulesOf(["chain"]));
            const seen = [texts(game)];
            mine(game => move(game, parse("2c")));
            seen.push(said.pop(), texts(game));
            mine(game => applecat.speak(move(game, parse("8 spades"))));
            seen.push(said.pop());
            mine(draw);
            return [...seen, said.pop()];
            """));

        // Without the rules it is a 2 like any other, and one card at a time.
        Assert.Equal("""
            ["Only one card at a time in this game","You play 2 of clubs, with 3 cards left. AppleCat plays 2 of spades, with 2 cards left. Your turn on 2 of spades. 2 of your 3 cards fit."]
            """, await InEights(Game + """
            const game = gameOf("2c 2h kh 8d", "2s 9s jd", "3c 4c 5c 6c", "9c", rulesOf());
            mine(game => applecat.speak(move(game, parse("2c 2h"))));
            mine(game => move(game, parse("2c")));
            return said;
            """));

        // Many eights together don't help either.
        Assert.Equal("""
            ["2 of clubs","8, doesn't fit","8, doesn't fit"]
            """, await InEights(Game + """
            const game = gameOf("2c 8d 8s", "9s jd", "3c", "2h", rulesOf(["chain"]));
            game.penalty = 2;
            return texts(game);
            """));

        // All at once, with the best suit last, and all eights.
        Assert.Equal("""
            ["You play 7 of clubs, 7 of spades and 7 of hearts, with 3 cards left. AppleCat takes a card and passes. Your turn on 7 of hearts. 3 of your 3 cards fit.",["king of hearts","All 2 eights, and then clubs"],"You play 2 eights and choose spades, with 1 card left. AppleCat takes a card and passes. Your turn on spades. None of your cards fits, so draw."]
            """, await InEights(Game + """
            const game = gameOf("7c 7s 7h kh 8d 8s", "3d 4d 5d", "6d 9d", "9c", rulesOf(["chain"]));
            mine(game => move(game, parse("all 7")));
            const seen = [said.pop(), texts(game).slice(0, 2)];
            mine(game => move(game, parse("all 8s spades")));
            return [...seen, said.pop()];
            """));
    });

    [Fact]
    public void Eights_can_be_played_alone() => OneThread.Run(async () =>
        Assert.Equal("""
            [["7 of hearts","8, and then clubs","8, and then diamonds","8, and then hearts","8, and then spades","2 of clubs, doesn't fit"],"5 of clubs doesn't fit. It takes hearts, another jack, or an 8","You play 7 of hearts, with 2 cards left. AppleCat plays 7 of spades, with 1 card left. Your turn on 7 of spades. 1 of your 2 cards fits.","You play an 8 and choose clubs, with 1 card left. AppleCat takes a card and passes. Your turn on clubs. Your last card fits.","You play 2 of clubs. You win! You have won 1 of 1 game.",[],"There is no game now. New game starts one against AppleCat"]
            """, (await InEights("""
            const said = [];
            applecat.speak = text => said.push(text);
            const you = { nick: "You", isYou: true, cards: of("7h 8c 2c") };
            const its = { nick: bot, isBot: true, cards: of("7s 9d") };
            const game = { place: placeAlone, isAlone: true, phase: "play", heard: [], players: [you, its], deck: of("3d 4d"), used: [], stuck: 0, penalty: 0, rules: {}, top: of("jh")[0], suit: "hearts" };
            games.set(placeAlone, game);
            viewed = game;
            game.turn = you;
            const seen = [rowsOf(game).map(r => r.text)];
            you.cards.push(...of("5c"));
            mine(game => applecat.speak(move(game, of("5c")[0])));
            you.cards.pop();
            for (const card of ["7h", "8c", "2c"]) {
              mine(game => move(game, of(card)[0]));
            }

            mine(draw);
            return [...seen, ...said.slice(0, 4), rowsOf(game), said[4]];
            """))));

    [Fact]
    public void Winning_eights_before_the_hand_is_read_cancels_the_reminder() => OneThread.Run(async () =>
    {
        await using var t = App();
        Install(t, "eights", """
            const after = applecat.after;
            const waiting = [];
            applecat.after = (time, run) => time === 1 ? waiting.push(run) : after(time, run);
            applecat.command("second", (_, where) => {
              const calls = waiting.splice(0);
              calls.forEach(run => run());
              where.print("reminders " + calls.length);
            });
            applecat.command("lastone", () => {
              const game = games.get(placeAlone);
              game.turn.cards = [parse("7h")];
              game.top = parse("3h");
              game.suit = "hearts";
            });
            """);
        Assert.True(await Type(t, "/eights alone"));
        Assert.True(await Type(t, "/second"));
        Assert.True(await Type(t, "/lastone"));
        Assert.True(await Type(t, "/eights alone"));
        Assert.True(await Type(t, "/eights play 7h"));
        Assert.Contains(t.Listener.Said, s => s.Contains("You win!", StringComparison.Ordinal));
        Assert.True(await Type(t, "/second"));
        Assert.Equal("reminders 1", Last(t));
        Assert.Empty(t.Failures);
    });

    /// <summary>Its window works in a terminal too.</summary>
    [Fact]
    public void Eights_alone_goes_with_commands_too() => OneThread.Run(async () =>
    {
        await using var t = App();
        Install(t, "eights");
        Assert.True(await Type(t, "/eights alone"));
        Assert.True(await Type(t, "/eights draw"));
        Assert.Contains(t.Listener.Said, s => s.Contains("You get ", StringComparison.Ordinal));
        Assert.True(await Type(t, "/eights alone"));
        Assert.True(await Type(t, "/eights alone chain"));
        Assert.True(await Type(t, "/eights alone all"));
        foreach (var rule in new[] { "several", "twos", "queens", "aces", "drawing", "calling", "nasty" })
        {
            Assert.True(await Type(t, $"/set eights.{rule} on"));
        }

        Assert.True(await Type(t, "/set eights.points 200"));
        Assert.Empty(t.Failures);
    });

    /// <summary>The words are the same with colors and without, as many people listen to a channel.</summary>
    [Fact]
    public void Eights_can_be_seen_in_color() => OneThread.Run(() => WithEights(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/set eights.colors on", cats));
        Assert.True(await Type(t, "/deck 7c kh 3c 9c qs 8c 2s 3s 4s kc 5d 6d 9d 10d jd 7h 4c jh 2d", cats));
        Assert.True(await Type(t, "/eights", cats));
        await says("#cats", EightsStart);
        await Said(t, server, cats, "alice in", "bob in");
        await EightsHas(t, cats, "me, alice and bob play");
        Assert.True(await Type(t, "/eights next", cats));
        await says("alice", "Your cards\\. .*\u000301,00Spades: 2, 3 and 4\u000f\\..*");
        await says("bob", "Your cards\\. \u000304,00Diamonds: 5, 6, 9, 10 and jack\u000f\\.");
        await says("#cats", ".*The first card is \u000304,007 of hearts\u000f\\. me, your turn on \u000304,007 of hearts\u000f\\.");
        Assert.True(await Type(t, "/eights play kh", cats));
        await says("#cats", "me plays \u000304,00king of hearts\u000f, with 4 cards left\\. alice, your turn on \u000304,00king of hearts\u000f\\.");
        await says("alice", "You can play .*");
        await Said(t, server, cats, "alice 8 spades");
        await says("#cats", "alice plays an 8 and chooses \u000301,00spades\u000f, with 4 cards left\\. bob, your turn on \u000301,00spades\u000f\\.");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.EndsWith("alice plays an 8 and chooses spades, with 4 cards left. bob, your turn on spades.", StringComparison.Ordinal)), "the same words");
        Assert.DoesNotContain(t.Listener.Said, s => s.Contains('\u0003', StringComparison.Ordinal));
    }));
}

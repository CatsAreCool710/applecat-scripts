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
using AppleCat.Core.Extensions;
using AppleCat.Core.Tests;

namespace AppleCat.Scripts.Tests;

public sealed partial class ScriptTests
{
    [Theory]
    [InlineData("/lastcard", "^This is for a channel")]
    [InlineData("/lastcard play red 5", "^There is no game here")]
    [InlineData("/lastcard draw", "^There is no game here")]
    [InlineData("/lastcard stop", "^This is for a channel")]
    [InlineData("/lastcard alone foo", "^foo is no rule of Last Card")]
    [InlineData("/lastcard alone stacking", "^stacking can be off, same, up or any$")]
    [InlineData("/lastcard alone others 10", "^others can be from 1 to 9$")]
    [InlineData("/lastcard alone time 60", "^There is no time limit")]
    [InlineData("/lastcard party time 4", "^This is for a channel")]
    public void What_lastcard_cannot_do_is_told(string typed, string expected) => Commands_answer("lastcard", typed, expected, isDone: false);

    /// <summary>
    /// A channel with a game in it, whose server sends back what we say. <c>/deck</c> has the cards of each player in turn,
    /// then the first one on the table, then those to take.
    /// </summary>
    private async Task WithLastcard(Func<TestApp, ScriptedServer, Conversation, Func<string, string, Task>, Task> play, string timers = "time > 0 ? 100 : 0.01", string people = "alice bob carol")
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server);
        Install(t, "lastcard", $$"""
            const real = applecat.after;
            applecat.after = (time, run) => real({{timers}}, run);
            let deck = "";
            applecat.command("deck", text => { deck = text; });
            newDeck = () => deck.split(" ").map(c => (({ kind, color }) => ({ kind, color: color ?? null }))(parse(c.replaceAll("_", " "))));
            shuffle = cards => cards;
            applecat.command("known", (_, where) => where.print(JSON.stringify([...games.values()].map(g => g.seats.map(p => p.nick)))));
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
            Assert.Matches(to == "#cats" ? $"PRIVMSG #cats :?{expected}$" : $"NOTICE {to} :Last Card in #cats: {expected}$", await next);

            // A server with echo-message sends it back.
            await server.Send(":me!u@h " + await next);
        });
        Assert.Empty(t.Failures);
    }

    private const string LastcardStart = @"Last Card! Be the first to get rid of all your cards\. Say in to join me\. The cards come in 20 seconds\.";

    [Fact]
    public void A_channel_plays_lastcard() => OneThread.Run(() => WithLastcard(async (t, server, cats, says) =>
    {
        foreach (var wrong in new[] { "stop", "again", "next", "cards", "draw", "play red 5", "what", "time", "time 4", "time 601", "join 0", "join 301", "pause 4", "warning 301", "limit 16", "others 0", "call", "catch", "challenge", "help me" })
        {
            Assert.False(await Type(t, "/lastcard " + wrong, cats));
        }

        Assert.True(await Type(t, "/deck r5 r9 +4 b1 b2 g3 y4 b3 r1 r+2 r7 blue_skip r2 g9 y9 b8 g8 y6", cats));
        Assert.True(await Type(t, "/set lastcard.deal 4"));
        Assert.True(await Type(t, "/lastcard", cats));
        await says("#cats", LastcardStart + " Extra.*|" + LastcardStart + @" For help, say: last card help\.");
        Assert.False(await Type(t, "/lastcard", cats));
        Assert.False(await Type(t, "/lastcard cards", cats));
        await server.Send(":carol!c@h PRIVMSG @#cats :in", ":carol!c@h PRIVMSG #cats :\u0001ACTION in\u0001", ":carol!c@h NOTICE #cats :in");
        await Said(t, server, cats, "alice in", "bob In!", "carol I'm in the garden", "alice in");
        await Until(t, () =>
        {
            _ = Type(t, "/lastcard again", cats);
            return Last(t).StartsWith("Me, alice and bob play", StringComparison.Ordinal) || Last(t).StartsWith("me, alice and bob play", StringComparison.Ordinal);
        }, "the players");
        Assert.True(await Type(t, "/lastcard next", cats));

        // me: r5 r9 +4 b1, alice: b2 g3 y4 b3, bob: r1 r+2 r7 blue skip, and red 2 lies on the table.
        await says("alice", @"Your cards\. Yellow: 4\. Green: 3\. Blue: 2 and 3\.");
        await says("bob", @"Your cards\. Red: 1, 7 and draw two\. Blue: skip\.");
        await says("#cats", @"[Mm]e, alice and bob each have 4 cards\. The first card is red 2\. me, your turn on red 2\.");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.StartsWith("You can play red 5, red 9 and wild draw four. The others don't fit. Blue: 1.", StringComparison.Ordinal)), "the user's cards");

        // Only whose turn it is can play, and only what they have and what fits.
        await Said(t, server, cats, "alice b2", "carol draw");
        Assert.False(await Type(t, "/lastcard play blue 1", cats));
        Assert.EndsWith("Blue 1 doesn't fit. It takes red, another 2, or a wild", Last(t), StringComparison.Ordinal);
        Assert.False(await Type(t, "/lastcard play 7", cats));
        Assert.EndsWith("You don't have a 7", Last(t), StringComparison.Ordinal);

        // A wild draw four with a red card in the hand can be challenged.
        Assert.True(await Type(t, "/lastcard play +4 blue", cats));
        await says("#cats", @"me plays a wild draw four and chooses blue, with 3 cards left\. alice, say challenge, or draw 4 cards\.");
        await says("alice", @"Your cards\. .*");
        await Said(t, server, cats, "alice b2");
        await says("alice", @"You can draw 4 cards, or challenge\.");
        await Said(t, server, cats, "alice Challenge!");
        await says("#cats", @"alice challenges me\. me had red\. me takes 4 cards\. alice, your turn on blue\.");
        await says("alice", @"You can play blue 2 and blue 3\. The others don't fit\. Yellow: 4\. Green: 3\.");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.StartsWith("You get green 9, yellow 9, blue 8 and green 8.", StringComparison.Ordinal)), "the cards to take");
        await Said(t, server, cats, "alice 5 4 3", "alice blue 2");
        await says("#cats", @"alice plays blue 2, with 3 cards left\. bob, your turn on blue 2\.");
        await says("bob", @"You can play blue skip\. The others don't fit\. Red: 1, 7 and draw two\.");
        await server.Send(":bob!b@h NICK bobby");
        await Said(t, server, cats, "bobby skip");
        await says("#cats", @"bobby plays blue skip, with 3 cards left\. me misses a turn\. alice, your turn on blue skip\.");
        await says("alice", ".*");
        await Said(t, server, cats, "alice blue 3");
        await says("#cats", @"alice plays blue 3, with 2 cards left\. bobby, your turn on blue 3\.");
        await says("bobby", @"None of your cards fits blue 3\. Say draw\. Your cards\. .*");
        await Said(t, server, cats, "bobby draw");
        await says("bobby", @"You get yellow 6, which doesn't fit\.");
        await says("#cats", @"bobby takes a card and passes\. me, your turn on blue 3\.");
        Assert.True(await Type(t, "/lastcard play blue 1", cats));
        await says("#cats", @"me plays blue 1, with \d cards left\. alice, your turn on blue 1\.");
        await says("alice", ".*");
        await Said(t, server, cats, "alice out");
        await says("#cats", @"alice leaves the game\. bobby, your turn on blue 1\.");
        await says("bobby", ".*");
        await Said(t, server, cats, "bobby out");
        await says("#cats", @"bobby leaves the game\. me wins!");
        Assert.False(await Type(t, "/lastcard stop", cats));

        // Nobody's cards but one's own were seen here.
        Assert.DoesNotContain(t.App.Conversations.SelectMany(c => c.Lines), l => l.PlainText.Contains("Last Card in", StringComparison.Ordinal) || l.PlainText.Contains("yellow 6", StringComparison.Ordinal));
        Assert.DoesNotContain(t.Listener.Said, s => s.Contains("Yellow: 4", StringComparison.Ordinal));
    }));

    [Fact]
    public void Who_forgets_lastcard_in_a_channel_can_be_caught() => OneThread.Run(() => WithLastcard(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/set lastcard.deal 3"));
        Assert.True(await Type(t, "/deck r5 r9 g1 r2 r3 g4 r1 y1 y2 y3 y4 y5 y6 y7 y8", cats));
        Assert.True(await Type(t, "/lastcard", cats));
        await says("#cats", LastcardStart + ".*");
        await Said(t, server, cats, "alice in");
        await Until(t, () => { _ = Type(t, "/known", cats); return Last(t) == "[[\"me\",\"alice\"]]"; }, "alice");
        Assert.True(await Type(t, "/lastcard next", cats));
        await says("alice", ".*");
        await says("#cats", @".*your turn on red 1\.");
        Assert.True(await Type(t, "/lastcard play r5", cats));
        await says("#cats", ".*alice, your turn on red 5\\.");
        await says("alice", ".*");
        await Said(t, server, cats, "alice r2");
        await says("#cats", ".*me, your turn on red 2\\.");

        // Said with the card, it counts, and nobody can be caught.
        Assert.True(await Type(t, "/lastcard play red 9 last card", cats));
        await says("#cats", @"me plays red 9, with 1 card left\. me says last card! alice, your turn on red 9\.");
        await says("alice", ".*");
        await Said(t, server, cats, "alice catch");
        await says("alice", @"Nobody forgot to say last card\.");
        await Said(t, server, cats, "alice r3");
        await says("#cats", @"alice plays red 3, with 1 card left\. me, your turn on red 3\.");
        Assert.True(await Type(t, "/lastcard catch", cats));
        await says("alice", @"You get yellow 1 and yellow 2\.");
        await says("#cats", @"me catches alice, who forgot to say last card\. alice takes 2 cards\.");
        Assert.False(await Type(t, "/lastcard catch alice", cats));
        Assert.True(await Type(t, "/lastcard stop", cats));
        await says("#cats", @"The game was stopped\.");
    }));

    [Fact]
    public void Lastcard_goes_on_without_who_does_not_answer() => OneThread.Run(() => WithLastcard(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/set lastcard.deal 3"));
        Assert.True(await Type(t, "/deck b5 b9 g1 b2 b3 g4 r1 y1 y2 y3 y4 y5 y6 y7 y8", cats));
        Assert.True(await Type(t, "/lastcard time 60", cats));
        await says("#cats", LastcardStart + ".*");
        await Said(t, server, cats, "alice in");
        await says("alice", ".*");
        await says("#cats", @".* me, your turn on red 1\.");
        await says("#cats", @"me, 15 seconds left\. Play a card, or say draw\.");
        await says("#cats", @"me didn't answer, takes a card and passes\. alice, your turn on red 1\.");
        await says("alice", ".*");
        await says("#cats", @"alice, 15 seconds left\. .*");
        await says("alice", @"You didn't answer in time, and get yellow 2\.");
        await says("#cats", @"alice didn't answer, .* me, your turn .*");
        await says("#cats", @"me, 15 seconds left\. .*");
        await says("#cats", @"me didn't answer again, and leaves the game\. alice wins!");
        Assert.False(await Type(t, "/lastcard again", cats));
    }, "time >= 20 ? 0.6 : time > 0 ? 0.1 : 0.01"));

    /// <summary>A place belongs to a person. Whoever takes the nick of a player who left doesn't get their cards.</summary>
    [Fact]
    public void A_nick_of_someone_who_left_lastcard_keeps_no_cards() => OneThread.Run(() => WithLastcard(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/set lastcard.deal 3"));
        Assert.True(await Type(t, "/deck r5 r9 g1 b2 b3 b4 r1 r2 y4 r6 y5 y6 y7 y8", cats));
        Assert.True(await Type(t, "/lastcard", cats));
        await says("#cats", LastcardStart + ".*");
        await Said(t, server, cats, "alice in", "bob in");
        await Until(t, () => { _ = Type(t, "/known", cats); return Last(t) == "[[\"me\",\"alice\",\"bob\"]]"; }, "alice and bob");
        Assert.True(await Type(t, "/lastcard next", cats));
        await says("alice", @"Your cards\. Blue: 2, 3 and 4\.");
        await says("bob", @"Your cards\. Red: 1 and 2\. Yellow: 4\.");
        await says("#cats", ".*me, your turn on red 6\\.");
        await server.Send(":alice!a@h PART #cats", ":bob!b@h NICK alice");
        await says("#cats", @"bob is now alice\. The earlier player called alice has left the game\.");
        await Until(t, () => { _ = Type(t, "/known", cats); return Last(t) == "[[\"me\",\"alice\"]]"; }, "one alice");
        Assert.True(await Type(t, "/lastcard play red 5", cats));
        await says("#cats", @"me plays red 5, with 2 cards left\. alice, your turn on red 5\.");
        await says("alice", @"You can play red 1 and red 2\. The others don't fit\. Yellow: 4\.");
    }));

    /// <summary>With many players there is time for the notices, whatever the settings say.</summary>
    [Fact]
    public void A_turn_of_lastcard_leaves_time_for_notices() => OneThread.Run(async () => Assert.Equal("[20,30,60,0,10,20]", await InLastcard("""
        const people = n => Array.from({ length: n }, () => ({ isBot: false }));
        const its = (n, time, pass = 0) => ({ times: { time, pass }, seats: [...people(n), { isBot: true }] });
        return [turnSeconds(its(2, 10)), turnSeconds(its(4, 20)), turnSeconds(its(10, 45)), turnSeconds(its(3, 0)), passSeconds(its(2, 45, 5)), passSeconds(its(2, 45, 20))];
        """)));

    /// <summary>Others can only start a game when the settings say so.</summary>
    [Fact]
    public void Others_can_start_lastcard_when_they_may() => OneThread.Run(() => WithLastcard(async (t, server, cats, says) =>
    {
        const string Cards = "/deck r5 r9 g1 r2 r3 g4 r1 y1 y2 y3 y4 y5 y6 y7 y8";
        Assert.True(await Type(t, "/set lastcard.deal 3"));
        await Said(t, server, cats, "alice last card start", "carol last card help");
        Assert.True(await Type(t, "/set lastcard.starters known"));
        await Said(t, server, cats, "alice last card start", "alice how do I make last card start?");

        // The first thing that is said comes from this.
        Assert.True(await Type(t, Cards, cats));
        Assert.True(await Type(t, "/lastcard", cats));
        await says("#cats", LastcardStart + ".*");
        await Said(t, server, cats, "alice last card start");
        Assert.True(await Type(t, "/lastcard stop", cats));
        await says("#cats", @"The game was stopped\.");

        // The user isn't in the game of someone else, unless they say so.
        await server.Send(":alice!a@h PRIVMSG @#cats :last card start", ":alice!a@h NOTICE #cats :last card start");
        await Said(t, server, cats, "alice last card start!", "bob last card start");
        await says("#cats", @"Last Card! Be the first to get rid of all your cards\. Say in to join alice\. The cards come in 20 seconds\..*");
        Assert.False(await Type(t, "/lastcard", cats));
        Assert.EndsWith("There is a game here already. Say in to join", Last(t), StringComparison.Ordinal);
        await Said(t, server, cats, "bob in");
        await Until(t, () => { _ = Type(t, "/known", cats); return Last(t) == "[[\"alice\",\"bob\"]]"; }, "alice and bob");
        Assert.True(await Type(t, "/lastcard next", cats));
        await says("bob", ".*");
        await says("#cats", @"[Aa]lice and bob each have 3 cards\. .*alice, your turn on red 1\.");
        await says("alice", ".*");
        Assert.False(await Type(t, "/lastcard cards", cats));
        Assert.False(await Type(t, "/lastcard draw", cats));
        await Said(t, server, cats, "alice red 5");
        await says("#cats", @"alice plays red 5, .*bob, your turn on red 5\.");
        await says("bob", ".*");
        await Said(t, server, cats, "bob out");
        await says("#cats", @"bob leaves the game\. alice wins!");
        await Said(t, server, cats, "bob last card start");

        // Once in half a minute is enough, so nothing came of that.
        await Until(t, () => { _ = Type(t, "/known", cats); return Last(t) == "[]"; }, "no game");
        Assert.True(await Type(t, "/lastcard", cats));
        await says("#cats", LastcardStart + ".*");
    }));

    /// <summary>Colors are only for the eye. What is heard and what can be typed stays the same.</summary>
    [Fact]
    public void Lastcard_can_show_its_cards_in_color() => OneThread.Run(() => WithLastcard(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/set lastcard.deal 3"));
        Assert.True(await Type(t, "/set lastcard.colors on"));
        Assert.True(await Type(t, "/deck +4 r9 g1 r2 b3 wild r1 y1 y2 y3 y4 y5 y6 y7 y8", cats));
        Assert.True(await Type(t, "/lastcard", cats));
        await says("#cats", LastcardStart + ".*");
        await Said(t, server, cats, "alice in");
        await Until(t, () => { _ = Type(t, "/known", cats); return Last(t) == "[[\"me\",\"alice\"]]"; }, "alice");
        Assert.True(await Type(t, "/lastcard next", cats));
        await says("alice", "Your cards\\. \u000300,04Red: 2\\.\u000f \u000300,02Blue: 3\\.\u000f \u000300,01Wild: plain\\.\u000f");
        await says("#cats", "[Mm]e and alice each have 3 cards\\. The first card is \u000300,04red 1\u000f\\. me, your turn on \u000300,04red 1\u000f\\.");
        Assert.True(await Type(t, "/lastcard play +4 yellow", cats));
        await says("#cats", "me plays a \u000300,01wild draw four\u000f and chooses \u000301,08yellow\u000f, with 2 cards left\\. alice, say challenge, or draw 4 cards\\.");
        await says("alice", ".*");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.EndsWith("me plays a wild draw four and chooses yellow, with 2 cards left. alice, say challenge, or draw 4 cards.", StringComparison.Ordinal)), "the same words without colors");
        Assert.DoesNotContain(t.Listener.Said, s => s.Contains('\u0003', StringComparison.Ordinal));
    }));

    /// <summary>AppleCat plays with a channel too, when nobody else does or when the settings say so.</summary>
    [Fact]
    public void AppleCat_fills_the_places_of_lastcard() => OneThread.Run(() => WithLastcard(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/deck r5 r9 r2 r3 g4 g5 r1 g7 y2 y3 y4", cats));
        Assert.True(await Type(t, "/lastcard deal 3 sevens jump", cats));
        await says("#cats", LastcardStart + @" Extra rules: jumping in and 7 swaps hands\. .*");
        Assert.True(await Type(t, "/lastcard next", cats));
        await says("#cats", @"Nobody else joined, so AppleCat plays too\. [Mm]e and AppleCat each have 3 cards\. .*me, your turn on red 1\.");
        Assert.True(await Type(t, "/lastcard time 90", cats));
        await says("#cats", @"There are 90 seconds for each turn now\.");
        Assert.True(await Type(t, "/lastcard stop", cats));
        await says("#cats", @"The game was stopped\.");

        // Not with a name that someone in the channel has.
        Assert.True(await Type(t, "/set lastcard.fill 4"));
        Assert.True(await Type(t, "/deck r5 r9 r2 r3 g4 g5 b1 b2 b3 b4 b5 b6 r1 g7 y2 y3 y4", cats));
        Assert.True(await Type(t, "/lastcard deal 3", cats));
        await says("#cats", LastcardStart + ".*");
        Assert.True(await Type(t, "/lastcard next", cats));
        await says("#cats", @"AppleCat, Leo and Nina are played by AppleCat\..*");
        Assert.True(await Type(t, "/lastcard stop", cats));
        await says("#cats", @"The game was stopped\.");
    }, people: "alice Mia"));

    /// <summary>Everything in the settings is a check box or a list to choose from, with a name of its own, and so is each choice.</summary>
    [Fact]
    public void Every_setting_of_lastcard_has_a_name_and_a_list() => OneThread.Run(async () =>
    {
        await using var t = App();
        var its = Install(t, "lastcard");
        Assert.True(its.OwnSettings.Count > 45);
        Assert.All(its.OwnSettings, s =>
        {
            // Only one's own words for a card can't be in a list.
            Assert.True(s.Kind == ExtensionSettingKind.Switch || s.Choices.Length > 1 || s.Name == "words", s.Name);
            Assert.Equal(s.Choices.Length, s.ChoiceLabels.Length);
            Assert.All(s.ChoiceLabels, l => Assert.False(string.IsNullOrWhiteSpace(l), s.Name));
            Assert.Equal(s.ChoiceLabels.Length, s.ChoiceLabels.Distinct().Count());
            Assert.True(s.Label.Length > 4 && s.Label != s.Name, s.Name);
            Assert.True(s.Tab.Length > 0, s.Name);
        });
        Assert.Equal(its.OwnSettings.Count, its.OwnSettings.Select(s => s.Label).Distinct().Count());

        // Each choice can be made, and a game begins with it.
        foreach (var setting in its.OwnSettings)
        {
            foreach (var choice in setting.Kind == ExtensionSettingKind.Switch ? ["on", "off"] : setting.Name == "words" ? ["Everyone sings."] : setting.Choices)
            {
                Assert.True(await Type(t, $"/set lastcard.{setting.Name} {choice}"), $"{setting.Name} {choice}");
            }
        }

        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Cards_of_lastcard_can_be_said_in_several_ways() => OneThread.Run(async () =>
    {
        Assert.Equal("""["red 5","red 5","red 5","blue draw two","draw two","wild draw four green","wild draw four","wild blue","wild","green skip","blue reverse","red 7 ann","7 ann","wild swap hands blue ann","red skip everyone","all 5","all red 5","red 5+blue 5","red 5 last card","wild roulette red"]""", await InLastcard("""
            return ["red 5", "r5", "Play the red 5!", "blue +2", "draw two", "+4 green", "wild draw four", "wild blue", "wild", "g skip", "reverse blue", "red 7 ann", "7 with ann", "wild swap hands blue ann", "red skip all", "all my 5", "all red 5", "r5 and b5", "red 5, last card", "wild roulette red"]
              .map(text => parse(text, name => name === "ann")).map(c => !c ? "?" : c.cards ? c.cards.map(d => `${d.color} ${d.kind}`).join("+") : [c.isAll ? "all" : "", c.color, c.kind, c.chosen, c.target, c.saysLast ? "last card" : ""].filter(w => w).join(" "));
            """));
        Assert.Equal("""["orange 5","teal 5","pink 5","purple draw five","orange draw five","red flip","red flip","wild task pink","wild purple"]""", await InLastcard("""
            return ["o5", "t5", "pink 5", "purple draw five", "o+5", "red flip", "flip red", "wild task pink", "wild purple"].map(text => parse(text)).map(c => [c?.color, c?.kind, c?.chosen].filter(w => w).join(" "));
            """));
        Assert.Equal("""["draw","draw","last card","challenge","catch","catch"]""", await InLastcard("""
            return ["Draw.", "pass", "LAST CARD!", "challenge", "catch", "catch ann"].map(text => parse(text, name => name === "ann")).map(c => c.isDraw ? "draw" : c.isLastCard ? "last card" : c.isChallenge ? "challenge" : c.isCatch ? "catch" : "?");
            """));
        Assert.Equal("[]", await InLastcard("""
            return ["red", "5 4 3", "red 5 please", "catch you later", "wildlife", "15", "red 55", "skip it", "5?", "draw me a cat", "last card momento", "all", "all good", "blue", "red 7 bob", "+", ""].filter(text => parse(text, name => name === "ann"));
            """));
    });

    /// <summary>Everything in the window can be chosen with Enter. What else there is to choose is asked for with a list.</summary>
    [Fact]
    public void Lastcard_is_played_in_its_window() => OneThread.Run(async () =>
    {
        const string Start = """
            applecat.after = () => 0;
            const said = [];
            applecat.speak = text => said.push(text);
            const asked = [];
            let answer = null;
            applecat.ask = async (title, fields) => { asked.push(title, ...Object.values(fields).flatMap(f => [f.about, Object.values(f.choices ?? {}).join("|")])); return typeof answer === "function" ? answer() : answer; };
            newDeck = () => of("r7 wild g1 b2 b3 b4 g5 g6 g8 r5 y1 y2 y3 y4 y5 y6 y7 y8 y9");
            shuffle = cards => cards;
            random = () => 0.99;
            const texts = () => hand.rows.map(r => r.text);
            """;

        // Each color of a wild card is a row, and a 7 asks whose cards one wants.
        Assert.Equal("""
            [["red 7, and swap hands","wild, and then red","wild, and then yellow","wild, and then green","wild, and then blue","green 1, doesn't fit","Red 5 is on top. AppleCat has 3 cards and Mia has 3 cards."],["Last Card, 7","Swap hands with","AppleCat, with 3 cards|Mia, with 3 cards"],"You swap hands with Mia.",["green 5","green 6"]]
            """.Trim(), await InLastcard(Start + """
            const game = alone("sevens deal 3 others 2 easy");
            game.heard = [];
            game.last = "";
            refresh(game);
            const rows = texts();
            const row = hand.rows[0];
            await playRow(row);
            const isSame = game.top.kind === "5";
            answer = { target: "Mia" };
            await playRow(row);
            const you = youIn(game);
            return isSame ? [rows, asked.slice(0, 3), /You swap hands with Mia\./.exec(game.last)?.[0] ?? game.last, you.cards.slice(0, 2).map(nameOf)] : "played without an answer";
            """));

        // Or a window asks for the color.
        Assert.Equal("""
            [["wild, and choose a color"],["Last Card, wild","Color","Red|Yellow|Green|Blue"],"blue","The game went on without you, so nothing was played"]
            """.Trim(), await InLastcard(Start + """
            const game = alone("deal 3 others 1");
            const rows = texts().filter(r => r.startsWith("wild"));
            const row = hand.rows.find(r => r.asksColor);
            answer = () => { game.top = { ...game.top }; return { chosen: "red" }; };
            await playRow(row);
            const late = said.at(-1);
            answer = { chosen: "blue" };
            let color = "";
            await playRow(row);
            color = /chooses? (\w+)|choose (\w+)/.exec(game.last ?? "")?.slice(1).find(c => c) ?? "";
            return [rows, asked.slice(0, 3), color, late];
            """, "lastcard.choosing ask"));

        // After the end there is a row for a new game, and one with other rules asks which.
        Assert.Equal("""
            [["New game with the same rules","*"],"3 cards","New game of Last Card","Rules","How many play against you","How well AppleCat plays",5]
            """.Trim(), await InLastcard(Start + """
            const game = alone("deal 3 others 1 stacking any");
            drop(game);
            refresh(game);
            const rows = texts().map((r, i) => i === 1 ? "*" : r);
            hand.rows[0].run ? await playRow(hand.rows[0]) : null;
            const next = games.get(placeAlone);
            const cards = `${youIn(next).cards.length} cards`;
            drop(next);
            answer = { mode: "classic", others: "4", level: "hard", points: "0", deal: "5", places: true, teams: false };
            newDeck = () => of("r1 r2 r3 r4 r5 b1 b2 b3 b4 b5 g1 g2 g3 g4 g5 y1 y2 y3 y4 y5 r1 r2 r3 r4 r5 r9 r8 r7 b1 b2 b3");
            await askNew();
            return [rows, next.rules.stacking === "any" ? cards : "other rules", asked[0], asked[1], asked[3], asked[5], games.get(placeAlone).seats.length];
            """));
    });

    /// <summary>What has to do with rounds: points, who is out for some time, and who comes first.</summary>
    [Fact]
    public void Rounds_of_lastcard_give_points() => OneThread.Run(async () =>
    {
        // The last card makes the next one take cards, and these count.
        Assert.Equal("You play red draw two. AppleCat takes 2 cards. You win this round and get 59 points. You have 59 points and AppleCat has 0 points. New cards.", await One("points 100", "r1 r+2 b5 b8 r5 wild r7 y1 y2 y3 y4 y5", "You play red draw two\\..*New cards\\."));
        Assert.Equal("You play red draw two. AppleCat takes 2 cards. You win this round. Everyone gets points for their cards. You have 0 points and AppleCat has 59 points. New cards.", await One("points 100 scoring each", "r1 r+2 b5 b8 r5 wild r7 y1 y2 y3 y4 y5", "You play red draw two\\..*New cards\\."));
        Assert.Equal("You play red 2. You win! You have won 1 of 1 game.", await One("", "r1 r2 b5 b8 r5 y9 r7 y1 y2 y3 y4 y5", "You play red 2\\..*"));
        async Task<string> One(string rules, string deck, string pattern) => System.Text.Json.JsonSerializer.Deserialize<string>(await InLastcard($$"""
            applecat.after = () => 0;
            shuffle = cards => cards;
            random = () => 0.99;
            newDeck = () => of("{{deck}}");
            const game = alone("deal 3 others 1 calling off {{rules}}");
            // Two cards each are enough.
            game.players.forEach((p, i) => { p.cards = of("{{deck}}").slice(i * 2, i * 2 + 2); });
            game.deck = of("b5 wild y1 y2 y3 y4 y5 y6");
            Object.assign(game, { top: of("r7")[0], color: "red" });
            game.players[1].cards = of("b5 b8");
            move(game, game.turn, parse("red 1"));
            Object.assign(game, { top: of("r7")[0], color: "red" });
            game.players[1].cards = of("5 5").map((c, i) => ({ kind: i ? "3" : "5", color: "green" }));
            game.heard = [];
            move(game, game.turn, parse(game.turn.cards.some(c => c.kind === "2") ? "red 2" : "red draw two"));
            const told = game.heard.join(" ");
            return /{{pattern}}/.exec(told)?.[0] ?? told;
            """))!;
    });

    /// <summary>Cards that were turned over and back before the user's turn aren't told again.</summary>
    [Fact]
    public void Cards_of_lastcard_that_are_turned_back_are_not_told() => OneThread.Run(async () => Assert.Equal("[false,true,false,true]", await InLastcard("""
        applecat.after = () => 0;
        const game = alone("flip");
        const you = youIn(game);
        const isTold = (times, isOther) => {
          game.heard = [];
          for (let i = 0; i < times; i++) turnOver(game);
          if (isOther) newHands(game, [you]);
          ask(game, you, []);
          return /turned over\. [A-Z]|other cards now/.test(game.heard.join(" "));
        };
        return [isTold(2), isTold(1), isTold(0), isTold(2, true)];
        """)));

    /// <summary>AppleCat's players play each other to the end, with one move at a time.</summary>
    [Theory]
    [InlineData("classic others 1")]
    [InlineData("party flips 1 others 3 easy points 100")]
    [InlineData("all others 2 hard places")]
    [InlineData("harsh others 3 teams")]
    public void Lastcard_can_be_watched(string words) => OneThread.Run(async () =>
    {
        await using var t = App();
        Install(t, "lastcard", """
            const said = [];
            applecat.speak = text => said.push(text);
            const waits = [];
            applecat.after = (time, run) => { waits.push([time, run]); return waits.length; };
            applecat.stop = () => {};
            let moves = 0;
            applecat.command("goon", (_, where) => {
              const game = games.get(placeWatched);
              for (let i = 0; i < 20 && game && isPlaying(game); i++) {
                moves++;
                said.length = 0;
                const [time, run] = waits.pop();
                if (time !== 6) throw new Error(`It waits ${time}`);
                const turn = game.turn.nick;
                run();
                if (isPlaying(game) && said.length !== 1) throw new Error(`After ${turn} it said ${JSON.stringify(said)}`);
                if (/undefined|null|NaN|  |\.\./.test(said.join(" "))) throw new Error(said.join(" "));
                if (hand.rows[0].text !== (isPlaying(game) ? "Next move" : "Watch another game with the same rules")) throw new Error(hand.rows[0].text);
              }
              if (moves > 6000) throw new Error("It has no end");
              where.print(game && isPlaying(game) ? "on" : `over ${said.join(" ")}`);
            });
            applecat.command("clear", () => { waits.length = 0; const g = games.get(placeWatched); waits.push([6, () => nextMove(g)]); });
            """);
        Assert.True(await Type(t, "/set lastcard.explains on"));
        Assert.True(await Type(t, "/lastcard watch " + words));
        Assert.False(await Type(t, "/lastcard draw"));
        Assert.True(await Type(t, "/clear"));
        do
        {
            Assert.True(await Type(t, "/goon"));
            Assert.Empty(t.Failures);
        }
        while (Last(t) == "on");
        Assert.Matches("^over .* wins?( the game)?!$", Last(t));
        Assert.DoesNotContain("You have won", Last(t), StringComparison.Ordinal);
    });

    /// <summary>A game against AppleCat is there again after a restart, when the setting for that is on.</summary>
    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public void Lastcard_goes_on_after_a_restart(bool isKept) => OneThread.Run(async () =>
    {
        await using var t = App();
        Install(t, "lastcard", """
            applecat.after = (time, run) => { run(); return 0; };
            applecat.command("known", (_, where) => where.print(games.has(placeAlone) ? stateOf(games.get(placeAlone)) : "none"));
            """);
        Assert.True(await Type(t, "/set lastcard.keeps " + (isKept ? "on" : "off")));
        Assert.True(await Type(t, "/lastcard alone flip others 3"));
        await Type(t, "/lastcard draw");
        await Type(t, "/lastcard draw");
        await Type(t, "/known");
        var before = Last(t);
        Assert.Contains("On their other side. ", before, StringComparison.Ordinal);
        Assert.True(await Type(t, "/script reload lastcard"));
        await Type(t, "/known");
        Assert.Equal(isKept ? before : "none", Last(t));
        Assert.True(await Type(t, "/set lastcard.keeps off"));
        Assert.True(await Type(t, "/script reload lastcard"));
        await Type(t, "/known");
        Assert.Equal("none", Last(t));
        Assert.Empty(t.Failures);
    });

    /// <summary>What was kept by another version, or changed by hand, is left alone.</summary>
    [Fact]
    public void A_kept_game_of_lastcard_that_does_not_fit_is_not_used() => OneThread.Run(async () => Assert.Equal("[true,false,false,false,false,false,false,true]", await InLastcard("""
        const one = () => JSON.parse(JSON.stringify(keptOf(alone("others 2"))));
        return [one(), null, {}, "x", { ...one(), version: 2 }, { ...one(), turn: 7 }, { ...one(), top: { color: "red", kind: "11" } }, { ...one(), rules: { deal: 7 } }].map(kept => Boolean(revive(kept)));
        """)));

    [Fact]
    public void Lastcard_has_sounds_that_are_off_at_first() => OneThread.Run(async () =>
    {
        const string Play = """
            const played = [];
            applecat.play = name => played.push(name);
            applecat.after = () => 0;
            shuffle = cards => cards;
            random = () => 0.99;
            const go = (rules, deck, ...moves) => {
              newDeck = () => of(deck);
              const game = alone(`deal 3 others 1 ${rules}`);
              speakNow(game);
              for (const said of moves) { move(game, game.turn, parse(said)); speakNow(game); }
              played.push("-");
            };
            go("", "r1 r2 r3 r+2 g5 y5 r9 b1 b2 b3 b4 b6 b7", "red 1");
            go("", "r1 r2 r3 red_skip g5 y5 r9 b1 b2 b3 b4 b6 b7", "red 1");
            go("calling catch", "r1 r2 r3 b8 g8 y8 r9 b5 b6 b7 b4 b3 g7", "red 1", "red 2 last card", "red 3");
            return played;
            """;
        Assert.Equal("""["-","-","-"]""", await InLastcard(Play));
        Assert.Equal("""["draw.wav","-","skip.wav","-","call.wav","won.wav","-"]""", await InLastcard(Play, "lastcard.sounds some"));
        Assert.Equal("""["turn.wav","draw.wav","-","turn.wav","skip.wav","-","turn.wav","turn.wav","call.wav","won.wav","-"]""", await InLastcard(Play, "lastcard.sounds all"));
        foreach (var name in new[] { "turn", "skip", "draw", "call", "won", "lost" })
        {
            Assert.StartsWith("RIFF", System.Text.Encoding.ASCII.GetString(await File.ReadAllBytesAsync(PathOf("lastcard", Path.Combine("lastcard", name + ".wav")))), StringComparison.Ordinal);
        }
    });

    [Theory]
    [InlineData("", "r1 b6 g3 r8 g8 g9 r5 y1", "", "AppleCat would play red 1, since nothing else fits.")]
    [InlineData("", "r1 r2 g3 r8 g8 g9 r5 y1", "", "AppleCat would play red 2, since it keeps the color with the most cards.")]
    [InlineData("", "b1 g2 g3 r8 g8 g9 r5 y1 y2", "", "Nothing fits, so draw.")]
    [InlineData("", "wild b2 b3 r8 g8 g9 r5 y1", "", "AppleCat would play a wild and choose blue, since nothing else fits.")]
    [InlineData("together number", "r5 b5 g1 r8 g8 g9 r3 y1", "", "AppleCat would play blue 5 and red 5, since 2 cards go at once. Say last card first.|AppleCat would play red 5*")]
    [InlineData("sevens", "r1 r7 g3 r8 g8 g9 r5 y1", "", "AppleCat would play red 1, *|AppleCat would play red 7, *")]
    public void Lastcard_gives_a_hint(string rules, string deck, string set, string expected) => OneThread.Run(async () =>
    {
        var told = System.Text.Json.JsonSerializer.Deserialize<string>(await InLastcard($$"""
            applecat.after = () => 0;
            newDeck = () => of("{{deck}}");
            shuffle = cards => cards;
            const game = alone("deal 3 others 1 easy {{rules}}");
            return hintOf(game, youIn(game));
            """, set))!;
        Assert.Contains(expected.Split('|'), e => e.EndsWith('*') ? told.StartsWith(e[..^1], StringComparison.Ordinal) : told == e);
    });

    /// <summary>A flip shows the other side of every card, and the wild cards and what can be said go with it.</summary>
    [Fact]
    public void A_flip_turns_all_cards_of_lastcard_over() => OneThread.Run(async () => Assert.Equal("""
        [["The colors are red, yellow, green and blue now","You play red flip, with 2 cards left. All cards are turned over, and the colors are orange, teal, pink and purple now. Pink 5 is on top. AppleCat takes a card and passes. Your turn on pink 5. Your cards are turned over. Pink: 9. Wild: plain. 2 of your 2 cards fit. Say last card before you play."],["pink 9","wild, and then orange","wild, and then teal","wild, and then pink","wild, and then purple"],"Your cards. Pink: 9. Wild: plain. On their other side. Green: 2. Blue: 3.","The colors are orange, teal, pink and purple now","You play a wild and choose teal, with 1 card left.",true]
        """.Trim(), await InLastcard("""
        applecat.after = () => 0;
        shuffle = cards => cards;
        random = () => 0.99;
        const deck = of("red_flip g2 b3 y1 y2 y3 r9 g7 g8 g9 g1");
        const backs = of("pink_5 pink_9 wild o1 t2 o3 t9 o4 o6 o7 o8");
        deck.forEach((c, i) => { c.back = backs[i]; });
        newDeck = () => deck;
        const game = alone("deal 3 others 1");
        game.heard = [];
        const wrong = move(game, game.turn, parse("wild teal"));
        move(game, game.turn, parse("red flip"));
        const heard = game.heard.join(" ");
        const rows = rowsOf(game).filter(r => !r.text.endsWith("fit")).map(r => r.text);
        const state = /Your cards.*/.exec(stateOf(game))[0].replace(/ Extra rules.*/, "");
        const other = move(game, game.turn, parse("wild blue"));
        game.heard = [];
        move(game, game.turn, parse("wild teal"));
        return [[wrong, heard], rows, state, other, /You play a wild[^.]*\./.exec(game.heard.join(" "))[0], game.isDark];
        """)));

    [Fact]
    public void Cards_of_lastcard_can_be_in_another_order() => OneThread.Run(async () =>
    {
        const string Rows = """
            applecat.after = () => 0;
            newDeck = () => of("b2 r7 y2 r1 g1 g2 g3 g4 y7 y8 r9 y1");
            shuffle = cards => cards;
            random = () => 0.99;
            return rowsOf(alone("deal 5 others 1")).map(r => r.text.replace(", doesn't fit", ""));
            """;
        Assert.Equal("""["red 1","red 7","yellow 2","green 1","blue 2"]""", await InLastcard(Rows));
        Assert.Equal("""["red 1","red 7","yellow 2","green 1","blue 2"]""", await InLastcard(Rows, "lastcard.order color"));
        Assert.Equal("""["red 1","green 1","yellow 2","blue 2","red 7"]""", await InLastcard(Rows, "lastcard.order kind"));
    });

    [Fact]
    public void Lastcard_can_ask_something_with_a_card() => OneThread.Run(async () =>
    {
        const string Task = """
            applecat.after = () => 0;
            newDeck = () => of("wild_task r1 g1 r8 g8 g9 r5 y1 y2 y3");
            shuffle = cards => cards;
            const game = alone("deal 3 others 1");
            game.heard = [];
            move(game, game.turn, parse("wild task red"));
            return /with 2 cards left\. (.*?) (?=AppleCat)/.exec(game.heard.join(" "))[1];
            """;
        Assert.Equal("\"Everyone says something nice about someone here.\"", await InLastcard(Task));
        Assert.Equal("\"Whoever played this tells a joke.\"", await InLastcard(Task, "lastcard.task joke"));
        Assert.Equal("\"Sing.\"", await InLastcard(Task, "lastcard.words Sing", "lastcard.task own"));
    });

    /// <summary>Who has won is remembered for each channel, when the setting for that is on.</summary>
    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public void Wins_of_lastcard_are_remembered(bool isOn) => OneThread.Run(() => WithLastcard(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/set lastcard.deal 3"));
        Assert.True(await Type(t, "/set lastcard.calling off"));
        Assert.True(await Type(t, "/set lastcard.scores " + (isOn ? "on" : "off")));
        Assert.True(await Type(t, "/deck r1 r2 r3 r7 r8 r9 r4 y1 y2 y3 y4", cats));
        Assert.True(await Type(t, "/lastcard", cats));
        await says("#cats", LastcardStart + ".*");
        await Said(t, server, cats, "alice in");
        await Until(t, () => { _ = Type(t, "/known", cats); return Last(t) == "[[\"me\",\"alice\"]]"; }, "alice");
        Assert.True(await Type(t, "/lastcard next", cats));
        await says("alice", ".*");
        await says("#cats", ".*me, your turn on red 4\\.");
        foreach (var (mine, hers) in new[] { ("red 1", "red 7"), ("red 2", "red 8") })
        {
            Assert.True(await Type(t, "/lastcard play " + mine, cats));
            await says("#cats", ".*alice, your turn on .*");
            await says("alice", ".*");
            await Said(t, server, cats, "alice " + hers);
            await says("#cats", ".*me, your turn on .*");
        }

        Assert.False(await Type(t, "/lastcard hint", cats));
        Assert.True(await Type(t, "/lastcard play red 3", cats));
        await says("#cats", @"me plays red 3\. me wins!");
        await Type(t, "/lastcard scores", cats);
        if (isOn)
        {
            await says("#cats", @"Most games of Last Card won in #cats: me 1\.");
        }
        else
        {
            Assert.Contains("The setting lastcard.scores is off", Last(t), StringComparison.Ordinal);
        }

        Assert.True(await Type(t, "/lastcard scores alone", cats));
        Assert.EndsWith("You have won 0 of 0 games against AppleCat.", Last(t), StringComparison.Ordinal);
    }));

    /// <summary>With that choice, operators can start a game and others can't.</summary>
    [Fact]
    public void Operators_can_start_lastcard() => OneThread.Run(() => WithLastcard(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/set lastcard.starters ops"));
        await Said(t, server, cats, "bob last card start", "alice last card start");
        await says("#cats", @"Last Card! .* Say in to join alice\. .*");
    }, people: "@alice +bob carol"));

    /// <summary>One game for each rule, that says what it does.</summary>
    [Theory]
    [InlineData("stacking any", "r+2 r1 r2 b+2 b1 b2 r5 y1 y2 y3 y4 y5 y6", "r+2", "You play red draw two, with 2 cards left. AppleCat plays blue draw two, with 2 cards left. That makes 4 cards. You take 4 cards, yellow 1, yellow 2, yellow 3 and yellow 4, and miss a turn. AppleCat plays blue *")]
    [InlineData("bounce", "r+2 r1 r2 red_reverse b1 b2 r5 y1 y2 y3 y4 y5 y6", "r+2", "You play red draw two, with 2 cards left. AppleCat plays red reverse, with 2 cards left. The 2 cards go back. You take 2 cards, *")]
    [InlineData("dodge", "r+2 r1 r2 red_skip b1 b2 r5 y1 y2 y3 y4 y5 y6", "r+2", "You play red draw two, with 2 cards left. AppleCat plays red skip, with 2 cards left. You take 2 cards, *")]
    [InlineData("after", "r+2 r1 r2 b1 b2 b3 r5 r3 y2 y3 y4 y5 y6", "r+2", "You play red draw two, with 2 cards left. AppleCat takes 2 cards. AppleCat plays red 3, with 4 cards left. *")]
    [InlineData("zeros", "r0 r1 b2 r8 g8 g9 r5 y1 y2 y3", "r0", "You play red 0, with 2 cards left. Everyone passes their hand on. You have 3 and AppleCat has 2 now. AppleCat plays red 1, with 1 card left. *")]
    [InlineData("sevens", "r7 r1 b2 r8 g8 g9 r5 y1 y2 y3", "r7", "You play red 7, with 2 cards left. You swap hands with AppleCat. You have 3 cards and AppleCat has 2 cards now. AppleCat plays red 1, with 1 card left. *")]
    [InlineData("together number", "r5 b5 g1 b8 g8 g9 r3 y1 y2 y3", "all_5", "You play red 5 and blue 5, with 1 card left. *")]
    [InlineData("together same", "r5 r5 g1 r8 g8 g9 r3 y1 y2 y3", "all_red_5", "You play red 5 and red 5, with 1 card left. *")]
    [InlineData("together number", "g1 g2 g3 b1 b2 b3 r5 r1 y2 y3 y4", "draw r7_r7", "You get red 1, which fits. * Problem: You don't have such cards")]
    [InlineData("together same", "r5 r5 g1 b8 g8 g9 r3 y1 y2 y3", "all_blue_5", "Problem: You don't have such cards")]
    [InlineData("everyones 2", "red_skip_everyone r1 g1 r8 g8 g9 r3 y1 y2 y3", "red_skip_everyone", "You play red skip everyone, with 2 cards left. Everyone else misses a turn. Your turn on red skip everyone. *")]
    [InlineData("discards 2", "red_discard_all r1 r2 g1 r8 g8 g9 g7 r3 y1 y2 y3", "red_discard_all", "You play red discard all, with 1 card left. 2 other cards of that color go too. *")]
    [InlineData("sixes 2", "+6 r1 r2 b1 b2 b3 r3 y1 y2 y3 y4 y5 y6 y7", "+6_green", "You play a wild draw six and choose green, with 2 cards left. AppleCat takes 6 cards and misses a turn. *")]
    [InlineData("roulettes 2", "wild_roulette r1 r2 b1 b2 b3 r3 y1 y2 g3 y4 y5 y6 y7", "wild_roulette_green", "You play a wild roulette and choose green, with 2 cards left. AppleCat takes 3 cards until one is green, and misses a turn. *")]
    [InlineData("shuffles 2", "wild_shuffle_hands r1 r2 b1 b2 b3 r3 y1 y2 g3", "wild_shuffle_hands_red", "You play a wild shuffle hands and choose red, with 2 cards left. All hands are shuffled and dealt again. You have 2 and AppleCat has 3 now. *")]
    [InlineData("calling always", "r1 r2 g3 b8 r9 r3 y1 y2 g3 g4 g5", "r1 r2", "* You forgot to say last card. You take 2 cards, *")]
    [InlineData("draws until", "g1 g2 g3 b1 b2 b3 r5 y1 y2 r3 y4 y5 r6", "draw", "You get yellow 1, yellow 2 and red 3. The last one fits. Play it, or choose Draw or pass to keep it.")]
    [InlineData("drawn must", "g1 g2 g3 b1 b2 b3 r5 r1 y2 y3 y4", "draw", "You get red 1. You play red 1, with 3 cards left. *")]
    [InlineData("drawn keep", "g1 g2 g3 b1 b2 b3 r5 r1 y2 y3 y4", "draw", "You get red 1, and pass. *")]
    [InlineData("jump others 2", "g1 g2 r8 b1 b2 b3 r8 b5 b6 r5 y1 y2 y3 y4", "r8", "You play red 8, with 2 cards left. Mia jumps in! Mia plays red 8, with 2 cards left. *")]
    [InlineData("teams", "g1 g2 r8 r8 b2 b3 r5 y1 y2 y3 y4", "r8", "You play red 8, *")]
    public void Each_rule_of_lastcard_does_what_it_says(string rule, string deck, string moves, string expected) => OneThread.Run(async () =>
    {
        var told = System.Text.Json.JsonSerializer.Deserialize<string>(await InLastcard($$"""
            newDeck = () => of("{{deck}}");
            shuffle = cards => cards;
            random = () => 0;
            const game = alone("{{rule}} deal {{(rule.StartsWith("discards", StringComparison.Ordinal) ? 4 : 3)}} hard {{(rule.Contains("others", StringComparison.Ordinal) ? "" : "others 1")}}");
            game.heard = [];
            for (const said of "{{moves}}".split(" ")) {
              const problem = move(game, game.turn, parse(said.replaceAll("_", " ")));
              if (problem) game.heard.push(`Problem: ${problem}`);
            }
            return game.heard.join(" ");
            """))!;
        Assert.Matches("^" + System.Text.RegularExpressions.Regex.Escape(expected).Replace("\\*", ".*", StringComparison.Ordinal).Replace("*", ".*", StringComparison.Ordinal).Replace("..*", ".*", StringComparison.Ordinal) + "$", told);
    });

    private async Task<string> InLastcard(string run, params string[] sets)
    {
        await using var t = App();
        Install(t, "lastcard", $$"""
            applecat.command("look", async (_, where) => {
              const of = text => text.split(" ").filter(c => c).map(c => (({ kind, color }) => ({ kind, color: color ?? null }))(parse(c.replaceAll("_", " "))));
              const alone = (words = "") => {
                const wanted = wantedOf(words.split(" ").filter(w => w));
                begin(wanted);
                return games.get(placeAlone);
              };
              where.print(`known ${JSON.stringify(await (async () => { {{run}} })())}`);
            });
            """);
        foreach (var set in sets.Where(s => s.Length > 0))
        {
            Assert.True(await Type(t, "/set " + set));
        }

        _ = Type(t, "/look");
        await Until(t, () => t.Failures.Count > 0 || (t.Listener.Said.Count > 0 && Last(t).StartsWith("known", StringComparison.Ordinal)), "the answer");
        Assert.Empty(t.Failures);
        return Last(t)["known ".Length..];
    }

    /// <summary>
    /// AppleCat's players against one who does something that is allowed, by chance. Every game has to come to an end, with
    /// each card there once. A script can only use some memory at a time, so each game is played in parts, as it would be by someone.
    /// </summary>
    [Theory]
    [InlineData("classic")]
    [InlineData("party")]
    [InlineData("harsh")]
    [InlineData("all")]
    [InlineData("chance")]
    [InlineData("flip")]
    [InlineData("party flips 1 tasks 2 swaps 2 zeros bounce")]
    [InlineData("draws until drawn must must stacking up bounce four free finish number twos 4 fours 4 tens 3 roulettes 2 decks 2")]
    public void Games_of_lastcard_come_to_an_end(string rules) => OneThread.Run(async () =>
    {
        await using var t = App();
        Install(t, "lastcard", """
            applecat.speak = () => {};
            applecat.after = () => 0;
            const by = list => list[Math.floor(Math.random() * list.length)];
            const chance = () => Object.entries(rules).filter(() => Math.random() < 0.4).map(([rule, { choices }]) => choices ? `${rule} ${by(Object.keys(choices))}` : rule).join(" ");
            let words = "";
            let moves = 0;
            let game = null;
            applecat.command("begin", (text, where) => {
              words = `${text === "chance" ? chance() : text} others ${by([1, 2, 3, 5, 9])} ${by(["easy", "normal", "hard"])} ${by(["", "points 100", "places", "teams"])}`;
              const wanted = wantedOf(words.split(" ").filter(w => w));
              wanted.rules.points = Math.min(wanted.rules.points, 200);
              game = { place: placeAlone, isAlone: true, wanted, heard: [], last: "", seats: [], players: [], places: [], used: [], stuck: 0, penalty: 0, rules: wanted.rules, level: wanted.level };
              games.set(placeAlone, game);
              seat(game, "you", "You", { isYou: true });
              seatBots(game, wanted.others + 1);
              deal(game);
              moves = 0;
            });
            const step = () => {
              // Now and then AppleCat is closed, and the game goes on from what was kept.
              if (Math.random() < 0.1) {
                const again = revive(JSON.parse(JSON.stringify(keptOf(game))));
                if (!again) return "it can't go on from what was kept";
                if (stateOf(again) !== stateOf(game) || JSON.stringify(keptOf(again)) !== JSON.stringify(keptOf(game))) return `it isn't the same: ${stateOf(again)} was ${stateOf(game)}`;
                game = again;
                games.set(placeAlone, game);
              }

              const you = game.turn;
              if (!you?.isYou) return "it is nobody's turn";
              if (!hintOf(game, you) || /undefined|null/.test(hintOf(game, you))) return `the hint is ${hintOf(game, you)}`;
              const all = [game.top, ...game.deck, ...game.used, ...game.players.flatMap(p => p.cards)];
              if (new Set(all).size !== all.length) return "a card is there twice";
              game.heard = [];
              const rows = rowsOf(game);
              if (new Set(rows.map(r => r.key)).size !== rows.length) return `two rows are the same: ${rows.map(r => r.key)}`;
              if (rows.some(r => !r.text)) return "a row has no text";
              const good = rows.filter(r => !r.text.endsWith("doesn't fit"));
              const other = Math.random();
              if (other < 0.1) move(game, you, { isLastCard: true });
              if (other > 0.9) move(game, you, { isCatch: true });
              if (!isPlaying(game) || game.turn !== you) return "";
              const before = `${nameOf(game.top)} with ${namesOf(you.cards)}`;
              const wanted = game.bluff && Math.random() < 0.5 ? { isChallenge: true } : good.length > 0 && Math.random() < 0.9 ? by(good).wanted : { isDraw: true };
              let problem = move(game, you, wanted);
              if (problem && wanted.isDraw && game.rules.must) problem = move(game, you, by(good).wanted);
              const told = [...game.heard, isPlaying(game) ? stateOf(game) : ""].join(" ");
              return problem ? `${problem} after ${JSON.stringify(wanted)} on ${before}` : /undefined|null|NaN|\[object|  |,,|\.\.|,\.|^ /.test(told) ? `this was told: ${told}` : "";
            };
            applecat.command("go", (_, where) => {
              for (let i = 0; i < 20 && isPlaying(game); i++) {
                moves++;
                const wrong = step() || (moves > 4000 ? "it has no end" : "");
                if (wrong) {
                  where.print(`wrong, ${words}: ${wrong}`);
                  return;
                }
              }
              where.print(isPlaying(game) ? "on" : "over");
            });
            """);
        for (var game = 0; game < 10; game++)
        {
            await Type(t, "/begin " + rules);
            do
            {
                await Type(t, "/go");
                Assert.Empty(t.Failures);
                Assert.True(Last(t) is "on" or "over", Last(t));
            }
            while (Last(t) == "on");
        }
    });
}

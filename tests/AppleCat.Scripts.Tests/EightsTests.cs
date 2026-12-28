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
    [Theory]
    [InlineData("/eights", "^This is for a channel")]
    [InlineData("/eights play 7 of hearts", "^There is no game here")]
    [InlineData("/eights draw", "^There is no game here")]
    public void What_eights_cannot_do_is_told(string typed, string expected) => Commands_answer("eights", typed, expected, isDone: false);

    /// <summary>
    /// A channel with a game in it, whose server sends back what we say. <c>/deck</c> has the cards of each player in turn,
    /// then the first one on the table, then those to take.
    /// </summary>
    private async Task WithEights(Func<TestApp, ScriptedServer, Conversation, Func<string, string, Task>, Task> play, string timers = "time > 0 ? 100 : 0.01", string people = "alice bob carol")
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server);
        Install(t, "eights", $$"""
            const real = applecat.after;
            applecat.after = (time, run) => real({{timers}}, run);
            let passed = 0;
            const start = Date.now();
            Date.now = () => start + passed;
            applecat.command("pass", text => { passed += Number(text) * 1000; });
            let deck = "";
            const cardsOf = text => text.split(" ").map(c => parse(c));
            applecat.command("deck", text => { deck = text; });
            newDeck = () => cardsOf(deck);
            shuffle = cards => cards;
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

    [Fact]
    public void A_channel_plays_eights() => OneThread.Run(() => WithEights(async (t, server, cats, says) =>
    {
        foreach (var wrong in new[] { "stop", "again", "next", "cards", "draw", "play", "what", "time", "time 14", "time 301", "5", "help me" })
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
        Assert.True(await Type(t, "/set eights.helps off", cats));
        Assert.True(await Type(t, "/pass 31", cats));
        await Said(t, server, cats, "bob eights help");
        Assert.True(await Type(t, "/eights stop", cats));
        await says("#cats", @"The game was stopped\.");
    }));

    /// <summary>What a piece of the script gives, as JSON.</summary>
    private async Task<string> InEights(string run)
    {
        await using var t = App();
        Install(t, "eights", $$"""
            applecat.command("look", async (_, where) => {
              const of = text => text.split(" ").map(c => parse(c));
              where.print(`known ${JSON.stringify(await (async () => { {{run}} })())}`);
            });
            """);
        await Type(t, "/look");
        await Until(t, () => t.Failures.Count > 0 || Last(t).StartsWith("known", StringComparison.Ordinal), "the answer");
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
            const game = { deck: [], used: of("2c 3c"), stuck: 3 };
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
            const game = { place: placeAlone, isAlone: true, phase: "play", heard: [], players: [you, its], deck: [], used: [], stuck: 0, top: of("jh")[0], suit: "hearts", turn: you };
            games.set(placeAlone, game);
            viewed = game;
            draw(game);
            return [game.heard.join(" "), rowsOf(game)];
            """));
    });

    /// <summary>The computer has nothing to say when it never ends, so many whole games are played.</summary>
    [Fact]
    public void Every_game_of_eights_comes_to_an_end() => OneThread.Run(async () =>
        Assert.Equal("[300,true,true]", await InEights("""
            applecat.speak = () => {};
            applecat.after = () => 0;
            hand.show = () => {};
            let [most, all] = [0, true];
            for (let i = 0; i < 300; i++) {
              begin();
              const game = games.get(placeAlone);
              for (let moves = 0; isPlaying(game); moves++) {
                const cards = [...game.players.flatMap(p => p.cards), ...game.deck, ...game.used, game.top];
                all &&= cards.length === 52 && new Set(cards).size === 52;
                const good = game.turn.cards.find(c => fits(game, c));
                const problem = move(game, good ? { rank: good.rank, suit: good.suit } : { isDraw: true });
                if (problem || moves > 2000) {
                  return [problem, moves];
                }

                most = Math.max(most, moves);
              }
            }

            return [score.played, score.won > 60 && score.won < 240, all];
            """)));

    [Fact]
    public void Eights_can_be_played_alone() => OneThread.Run(async () =>
        Assert.Equal("""
            [["7 of hearts","8, and then clubs","8, and then diamonds","8, and then hearts","8, and then spades","2 of clubs, doesn't fit"],"5 of clubs doesn't fit. It takes hearts, another jack, or an 8","You play 7 of hearts, with 2 cards left. AppleCat plays 7 of spades, with 1 card left. Your turn on 7 of spades. 1 of your 2 cards fits.","You play an 8 and choose clubs, with 1 card left. AppleCat takes a card and passes. Your turn on clubs. Your last card fits.","You play 2 of clubs. You win! You have won 1 of 1 game.",[],"There is no game now. New game starts one against AppleCat"]
            """, (await InEights("""
            const said = [];
            applecat.speak = text => said.push(text);
            const you = { nick: "You", isYou: true, cards: of("7h 8c 2c") };
            const its = { nick: bot, isBot: true, cards: of("7s 9d") };
            const game = { place: placeAlone, isAlone: true, phase: "play", heard: [], players: [you, its], deck: of("3d 4d"), used: [], stuck: 0, top: of("jh")[0], suit: "hearts" };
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
        Assert.Empty(t.Failures);
    });
}

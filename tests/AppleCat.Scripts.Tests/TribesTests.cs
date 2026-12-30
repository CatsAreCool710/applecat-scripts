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
using AppleCat.Irc.Session;

namespace AppleCat.Scripts.Tests;

public sealed partial class ScriptTests
{
    /// <summary>What a piece of tribes gives, as JSON.</summary>
    private async Task<string> InTribes(string run, string? set = null)
    {
        await using var t = App();
        Install(t, "tribes", $$"""
            applecat.command("look", async (_, where) => where.print(`known ${JSON.stringify(await (async () => { {{run}} })())}`));
            """);
        if (set is not null)
        {
            Assert.True(await Type(t, "/set " + set));
        }

        _ = Type(t, "/look");
        await Until(t, () => t.Failures.Count > 0 || (t.Listener.Said.Count > 0 && Last(t).StartsWith("known", StringComparison.Ordinal)), "the answer");
        Assert.Empty(t.Failures);
        return Last(t)["known ".Length..];
    }

    /// <summary>Play a few moves per call so even a whole game on a busy computer stays within the script's time limit.</summary>
    private Task<string> GameOfTribes(string level, string run) => GameOfTribes(Players(level) + run, 300);

    private async Task<string> GameOfTribes(string run, int calls)
    {
        await using var t = App();
        Install(t, "tribes", run);
        for (var i = 0; i < calls; i++)
        {
            t.Listener.Take();
            Assert.True(await Type(t, "/look"));
            Assert.Empty(t.Failures);
            Assert.NotEmpty(t.Listener.Said);
            if (Last(t) != "more turns")
            {
                break;
            }
        }

        Assert.StartsWith("known ", Last(t), StringComparison.Ordinal);
        return Last(t)["known ".Length..];
    }

    /// <summary>Players for whole games: one who thinks a little, one who does anything, and one who only gathers food.</summary>
    private static string Players(string level) => "const LEVEL = \"" + level + "\";\n" + """
        const find = key => choicesOf(game).find(c => c.key === key);
        const can = key => {
          const c = find(key);
          return c && missing(game, c.costs).length === 0 && !(key === "town" && game.people < 4) ? c : null;
        };
        const thinks = () => {
          const skill = Object.keys(skills).map(s => can(`learn ${s}`)).find(c => c);
          const danger = game.rivals.find(r => r.coming > 0);
          const food = game.food + incomeOf(game).food * 2;
          return (game.question ? choicesOf(game).find(c => missing(game, c.costs).length === 0) : null) ?? skill
            ?? (danger && can(`gift ${danger.name}`))
            ?? (danger && can("soldiers"))
            ?? (food < 4 ? can("farm") ?? can("buy food") ?? can("food") : null)
            ?? can("ship") ?? Object.keys(works).map(w => can(`work ${w}`)).find(c => c) ?? can("library")
            ?? (game.farm < 2 * game.towns.length ? can("farm") : null)
            ?? can("market") ?? can("town") ?? can("workshop")
            ?? (game.soldiers < game.turn / 6 ? can("soldiers") : null)
            ?? can("farm") ?? can("wall")
            ?? (game.gold < 20 ? game.rivals.map(r => can(`trade ${r.name}`)).find(c => c) : null)
            ?? can(game.food < game.wood ? "food" : "wood");
        };
        const fights = () => {
          const weak = game.rivals.find(r => strengthOf(game) > homeOf(r) * 1.3);
          return (game.question ? choicesOf(game).find(c => missing(game, c.costs).length === 0) : null) ?? ["bronze", "iron", "stonework", "gunpowder", "pottery"].map(s => can(`learn ${s}`)).find(c => c)
            ?? (weak ? can(`attack ${weak.name}`) : null)
            ?? (incomeOf(game).food < 2 ? can("farm") : null) ?? can("soldiers") ?? (game.workshop < 2 ? can("workshop") : null) ?? can(game.food < game.wood ? "food" : "wood");
        };
        const anything = () => pick(choicesOf(game).filter(c => problemOf(game, c) === ""));
        const play = (how, result, first = newGame()) => {
          game = Object.assign(first, { level: LEVEL });
          let moves = 0;
          applecat.command("look", (_, where) => {
            const stop = Math.min(moves + 10, 3000);
            for (; moves < stop && !game.over; moves++) {
              const problem = act(how());
              if (problem || goods.some(kind => game[kind] < 0) || game.people < 0 || game.soldiers < 0) {
                throw new Error(problem || JSON.stringify(game));
              }
            }

            where.print(game.over || moves === 3000 ? `known ${JSON.stringify(result(game))}` : "more turns");
          });
        };

        """;

    /// <summary>Whoever plays, and however: nothing is ever below 0, and it comes to an end.</summary>
    [Trait("Run", "Alone")]
    [Theory]
    [InlineData("easy", "thinks")]
    [InlineData("normal", "thinks")]
    [InlineData("hard", "thinks")]
    [InlineData("normal", "anything")]
    [InlineData("hard", "anything")]
    [InlineData("normal", "fights")]
    [InlineData("hard", "() => adviceOf(game).choice")]
    [InlineData("hard", "() => can(\"food\") ?? choicesOf(game).at(-1)")]
    public void Every_game_of_tribes_comes_to_an_end(string level, string how) => OneThread.Run(async () =>
    {
        Assert.Equal("[true,true,true,true]", await GameOfTribes(level, $$"""
            store.set = () => {};
            play({{how}}, g => [
              ["stars", "alone", "time", "lost"].includes(g.over),
              g.turn <= g.turns + 1,
              rowsOf(g).length === 11 && rowsOf(g).every(r => !r.choice),
              /point/.test(g.news),
            ]);
            """));
    });

    [Trait("Run", "Alone")]
    [Fact]
    public void Who_plays_tribes_well_gets_to_the_stars() => OneThread.Run(async () =>
    {
        Assert.Equal("[\"stars\",1,true]", await GameOfTribes("normal", """
            store.set = () => {};
            play(thinks, g => [g.over, rankOf(g), g.news.includes("Your ship flies to the stars. You win!")]);
            """));

        // Whoever does nothing but gather food is last, or loses their only town before the end.
        Assert.Equal("[4,true]", await GameOfTribes("normal", """
            store.set = () => {};
            play(() => can("food") ?? choicesOf(game).at(-1),
              g => [rankOf(g), g.over === "lost" || (g.over === "time" && g.news.includes("You are number 4 of 4."))]);
            """));
    });

    [Fact]
    public void Tribes_can_be_played_with_commands_and_goes_on_later() => OneThread.Run(async () =>
    {
        await using var t = App();
        const string Fixed = "\nrandom = () => 0.5;\napplecat.confirm = async () => true;\n";
        Install(t, "tribes", Fixed + "applecat.command(\"names\", (_, where) => where.print(`kept ${kept.map(nameOf).join()}`));");
        Assert.True(await Type(t, "/set tribes.events off"));
        Assert.True(await Type(t, "/set tribes.choices off"));
        foreach (var wrong in new[] { "status", "peoples", "last", "undo", "tell", "do gather food", "what", "do", "play x", "delete x", "new cats", "vote", "together", "next", "again", "stop" })
        {
            Assert.False(await Type(t, "/tribes " + wrong));
        }

        // Without a window, there is the same to choose from.
        Assert.True(await Type(t, "/tribes new"));
        Assert.True(await Type(t, "/tribes new mixed"));
        await Until(t, () => t.App.Conversations.SelectMany(c => c.Lines).Any(l => l.PlainText.Contains("Your people settle in Windmere, in the year 4000 BC. ", StringComparison.Ordinal)), "the window");
        Assert.True(await Type(t, "/tribes status"));
        Assert.Equal("Turn 1 of 80, the year 4000 BC, in the Stone Age. You have 4 people with room for 4, 2 soldiers, and 1 town: Windmere. Food 12, 2 more each turn. Wood 10, 2 more each turn. Gold 5, 1 more each turn. Knowledge 0, 2 more each turn. Buildings: 1 farm. 11 points.", Last(t));

        // The first words are enough, and what can't be done takes no turn.
        Assert.True(await Type(t, "/tribes do build a farm"));
        Assert.Equal("You build a farm. 17 food, 5 wood, 6 gold and 2 knowledge.", Last(t));
        Assert.False(await Type(t, "/tribes do learn pottery"));
        Assert.EndsWith("You need 12 more knowledge", Last(t), StringComparison.Ordinal);
        Assert.False(await Type(t, "/tribes do build a library"));
        Assert.False(await Type(t, "/tribes do trade"));
        Assert.Contains("Which one? Trade with ", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/tribes do gather wood"));
        Assert.True(await Type(t, "/tribes last"));
        Assert.Equal("You gather 6 wood. 22 food, 13 wood, 7 gold and 4 knowledge.", Last(t));
        Assert.True(await Type(t, "/tribes do buy food"));
        Assert.StartsWith("You buy 10 food. 32 food, 13 wood, 1 gold", Last(t), StringComparison.Ordinal);

        // It can be taken back, one after the other.
        Assert.True(await Type(t, "/tribes undo"));
        Assert.Equal("You take that back. Turn 3 of 80. 22 food, 13 wood, 7 gold and 4 knowledge.", Last(t));
        Assert.True(await Type(t, "/tribes undo"));
        Assert.StartsWith("You take that back. Turn 2 of 80. ", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/tribes undo"));
        Assert.False(await Type(t, "/tribes undo"));
        Assert.True(await Type(t, "/tribes do farm"));
        Assert.True(await Type(t, "/tribes do gather wood"));

        // A new game keeps the old one, and each can go on.
        Assert.True(await Type(t, "/tribes new farmers hard"));
        Assert.True(await Type(t, "/tribes status"));
        Assert.Contains("You lead farmers: 1 more food from each farm. ", Last(t), StringComparison.Ordinal);
        Assert.DoesNotContain("Windmere", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/tribes do gather food"));
        Assert.True(await Type(t, "/tribes play wind"));
        Assert.True(await Type(t, "/tribes status"));
        Assert.StartsWith("Turn 3 of 80,", Last(t), StringComparison.Ordinal);
        Assert.False(await Type(t, "/tribes undo"));
        Assert.True(await Type(t, "/names"));
        var other = Last(t)["kept ".Length..];
        Assert.True(await Type(t, "/tribes delete " + other));
        Assert.True(await Type(t, "/names"));
        Assert.Equal("kept ", Last(t));

        // It is still there when the script is loaded again.
        Assert.Null(t.App.Extensions.Load("tribes", isPlugin: false));
        Assert.True(await Type(t, "/tribes status"));
        Assert.StartsWith("Turn 3 of 80,", Last(t), StringComparison.Ordinal);

        // So is what can be taken back.
        Assert.True(await Type(t, "/tribes do gather food 4 times"));
        Assert.StartsWith("Gather food, 4 times. 70 food, ", Last(t), StringComparison.Ordinal);
        Assert.False(await Type(t, "/tribes do gather food 21 times"));
        Assert.Null(t.App.Extensions.Load("tribes", isPlugin: false));
        Assert.True(await Type(t, "/tribes status"));
        Assert.StartsWith("Turn 7 of 80,", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/tribes undo"));
        Assert.StartsWith("You take that back. Turn 3 of 80. ", Last(t), StringComparison.Ordinal);
        Assert.False(await Type(t, "/tribes undo"));
        Assert.True(await Type(t, "/tribes advice"));
        Assert.Matches("^[A-Z].+, because .+[a-z]\\.$", Last(t));

        // What is chosen for the next game stays after a restart, until the setting is another one.
        Assert.True(await Type(t, "/tribes level hard"));
        Assert.EndsWith("How hard your next game is: hard", Last(t), StringComparison.Ordinal);
        Assert.False(await Type(t, "/tribes level harder"));
        Assert.Null(t.App.Extensions.Load("tribes", isPlugin: false));
        Assert.True(await Type(t, "/tribes level"));
        Assert.EndsWith("How hard your next game is: easy", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/set tribes.level hard"));
        Assert.True(await Type(t, "/tribes level"));
        Assert.EndsWith("How hard your next game is: easy", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/tribes happiness on"));
        Assert.True(await Type(t, "/tribes army"));
        Assert.EndsWith("Archers and riders in your next game: on", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/set tribes.level normal"));
        Assert.True(await Type(t, "/tribes story"));
        Assert.True(await Type(t, "/tribes goals"));
        Assert.True(await Type(t, "/set tribes.totals off"));
        Assert.True(await Type(t, "/tribes do gather food"));
        Assert.StartsWith("You gather 7 food.", Last(t), StringComparison.Ordinal);
        Assert.DoesNotContain("knowledge", Last(t), StringComparison.Ordinal);
        Assert.Empty(t.Failures);
    });

    /// <summary>What the window shows, and that a row stays the same one when its text changes.</summary>
    [Fact]
    public void The_window_of_tribes_lists_what_can_be_done() => OneThread.Run(async () =>
        Assert.Equal("""
            ["Build a farm: 3 more food each turn. Costs 7 wood","Learn pottery: room for 3 more people in each town. Costs 14 knowledge. Not enough yet",true,"Build a farm: 3 more food each turn. Costs 8 wood. Not enough yet",true]
            """, await InTribes("""
            store.set = () => {};
            random = () => 0.5;
            const said = [];
            applecat.speak = text => said.push(text);
            game = newGame();
            view.show(rowsOf(game));
            const row = key => view.rows.find(r => r.key === key);
            const [farm, pottery] = [row("farm").text, row("learn pottery").text];
            act(row("farm").choice);
            return [farm, pottery, new Set(view.rows.map(r => r.key)).size === view.rows.length, row("farm").text, row("news").text === game.news];
            """)));

    [Fact]
    public void Enemies_in_tribes_are_told_of_before_they_come() => OneThread.Run(async () =>
    {
        // They come in 2 turns, and a gift sends them home.
        Assert.Equal("[true,true,true,0,true]", await InTribes("""
            store.set = () => {};
            game = newGame();
            const [fox] = game.rivals = [{ ...game.rivals[0], character: "loyal", mood: -3, power: 40 }];
            const turn = () => act(choicesOf(game).find(c => c.key === "food"));
            random = () => 0.13;
            turn();
            // Not at the very start.
            const isQuiet = fox.coming === 0;
            game.turn = 20;
            turn();
            const isTold = game.news.includes("gather soldiers to attack you in 2 turns");
            random = () => 0.5;
            turn();
            const isNear = game.news.includes("come next turn");
            game.gold = 50;
            act(choicesOf(game).find(c => c.key.startsWith("gift")));
            return [isQuiet, isTold, isNear, fox.coming, game.news.includes("Their soldiers go home.")];
            """));

        // Without one, a town is lost, or everything with the last people.
        Assert.Equal("[1,3,2,\"lost\",0,true]", await InTribes("""
            store.set = () => {};
            random = () => 0.5;
            game = newGame();
            Object.assign(game, { towns: ["One", "Two"], farm: 6, people: 6 });
            const fox = game.rivals[0];
            Object.assign(fox, { mood: -5, power: 100, coming: 1 });
            const turn = () => act(choicesOf(game).find(c => c.key === "food"));
            turn();
            const [towns, farms] = [game.towns.length, game.farm];
            const left = game.people = 2;
            // The other one comes in the same turn, when someone is already gone.
            game.people = 1;
            Object.assign(fox, { mood: -5, power: 100, coming: 1 });
            Object.assign(game, { farm: 0, food: 0 });
            act(choicesOf(game).find(c => c.key === "wood"));
            return [towns, farms, left, game.over, game.people, game.news.includes("Your last people leave One.")];
            """));

        // Winning takes a town, and the last one ends the game.
        Assert.Equal("[2,1,\"alone\",3]", await InTribes("""
            store.set = () => {};
            random = () => 0.5;
            game = newGame();
            game.rivals.length = 1;
            game.soldiers = 100;
            const war = () => act(choicesOf(game).find(c => c.key.startsWith("attack")));
            war();
            const seen = [game.towns.length, game.rivals[0].towns];
            war();
            return [...seen, game.over, game.towns.length];
            """));
    });

    [Fact]
    public void Tribes_asks_what_to_do_and_every_answer_works() => OneThread.Run(async () =>
        // Only the answers are there then, one of them is free, and none leaves anything below 0. After it, the turn goes on.
        Assert.Equal("[15,[],0]", await InTribes("""
            store.set = () => {};
            const wrong = [];
            let below = 0;
            for (const name of Object.keys(questions)) {
              for (const chance of [0.01, 0.5, 0.99]) {
                for (const i of [0, 1]) {
                  random = () => 0.5;
                  game = newGame();
                  Object.assign(game, { food: 20, wood: 20, gold: 20, farm: 2 });
                  game.question = { name, them: game.rivals[0].name };
                  const all = choicesOf(game);
                  random = () => chance;
                  const turn = game.turn;
                  const isAsked = askOf(game).length > 10 && all.length === 2 && all.some(c => Object.keys(c.costs).length === 0);
                  const problem = act(all[i]);
                  if (problem || !isAsked || game.question || game.turn !== turn || /undefined|NaN|\.\./.test(game.news)) {
                    wrong.push([name, i, problem, game.news]);
                  }

                  below += goods.filter(kind => game[kind] < 0).length;
                }
              }
            }

            return [Object.keys(questions).length, wrong, below];
            """)));

    [Fact]
    public void Peoples_in_tribes_differ_and_great_works_are_there_once() => OneThread.Run(async () =>
    {
        Assert.Equal("[3,4,1,11,14,\"Train 3 soldiers\",6,5]", await InTribes("""
            store.set = () => {};
            random = () => 0.5;
            const of = who => newGame(who, "normal");
            const income = (who, more) => incomeOf(Object.assign(of(who), more));
            return [
              income("farmers").food, income("traders", { market: 1 }).gold - 1, income("scholars", { library: 1 }).knowledge - income("mixed", { library: 1 }).knowledge,
              tradeOf(of("traders")), skillCost(of("mixed"), "pottery"), choicesOf(of("fighters")).find(c => c.key === "soldiers").text, costOf(of("builders"), "workshop"), costOf(of("builders"), "farm"),
            ];
            """));

        // Another people finishes one, and then nobody else can.
        Assert.Equal("[true,\"the Great Library\",false,5,true]", await InTribes("""
            store.set = () => {};
            random = () => 0.5;
            game = newGame();
            Object.assign(game, { skills: ["writing", "the plow"], wood: 200 });
            const before = incomeOf(game).knowledge;
            const isThere = choicesOf(game).some(c => c.key === "work the Great Library");
            const other = structuredCloneOf(game);
            random = () => 0.001;
            other.rivals.length = 1;
            Object.assign(other.rivals[0], { skills: 6, mood: 3 });
            endTurn(other);
            random = () => 0.5;
            step(game, choicesOf(game).find(c => c.key === "work the Great Library"), false);
            return [isThere, Object.keys(other.works)[0], choicesOf(other).some(c => c.key === "work the Great Library"), incomeOf(game).knowledge - before, worksOf(game).length === 1];
            """.Replace("structuredCloneOf(game)", "JSON.parse(JSON.stringify(game))", StringComparison.Ordinal)));

        // Two deals tell how a people is.
        Assert.Equal("[false,true,true]", await InTribes("""
            store.set = () => {};
            random = () => 0.5;
            game = newGame();
            Object.assign(game, { wood: 50 });
            game.rivals[0].character = "greedy";
            const trade = () => act(choicesOf(game).find(c => c.key.startsWith("trade")));
            trade();
            const first = game.news.includes("greedy");
            trade();
            return [first, game.news.includes("You know them better now: they are greedy."), peoplesOf(game).includes("They are greedy.")];
            """));
    });

    /// <summary>A game from before there were choices, great works and characters goes on.</summary>
    [Fact]
    public void An_older_game_of_tribes_goes_on() => OneThread.Run(async () =>
        Assert.Equal("[true,\"mixed\",true,null]", await InTribes("""
            store.set = () => {};
            const old = newGame();
            for (const name of ["folk", "works", "question"]) {
              delete old[name];
            }

            old.rivals.forEach(r => { delete r.character; delete r.deals; delete r.works; });
            game = fitting(JSON.parse(JSON.stringify(old)));
            const problem = act(choicesOf(game).find(c => c.key === "food"));
            return [problem === "", game.folk, !/undefined|NaN/.test(statusOf(game) + peoplesOf(game)), fitting({ kind: 7 })];
            """)));

    /// <summary>A channel in which tribes can be played, where chance is always the same and nobody waits.</summary>
    private async Task WithTribes(Func<TestApp, ScriptedServer, Conversation, Func<string, string, Task>, Task> play, string timers = "time > 0 ? 100 : 0.01")
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server);
        Install(t, "tribes", $$"""
            const real = applecat.after;
            applecat.after = (time, run) => real({{timers}}, run);
            random = () => 0.5;
            const fixedTime = Date.now();
            Date.now = () => fixedTime;
            globalThis.fetch = async () => { throw new Error("No site is asked"); };
            """);
        await t.Network.ConnectAsync();
        await server.Accept();
        await server.Expect("JOIN");
        await server.Send(":me!u@h JOIN #cats", ":s 353 me = #cats :@me alice bob carol", ":s 366 me #cats :End");
        await Until(t, () => t.Network.Find("#cats")?.People.Count == 4, "the channel");
        var cats = t.Conversation("#cats");
        t.App.Current = cats;
        Assert.True(await Type(t, "/set tribes.events off", cats));
        Assert.True(await Type(t, "/set tribes.choices off", cats));
        await play(t, server, cats, async (to, expected) =>
        {
            var next = server.Expect(to == "#cats" ? "PRIVMSG" : "NOTICE");
            await Until(t, () => next.IsCompleted, expected);
            Assert.Matches("^(PRIVMSG|NOTICE) " + to + " :?" + expected, await next);
        });
        Assert.Empty(t.Failures);
    }

    /// <summary>Also on a slow computer.</summary>
    [Theory]
    [InlineData("0.01")]
    [InlineData("0.2")]
    public void A_channel_leads_a_people_together_in_tribes(string answer) => OneThread.Run(() => WithTribes(async (t, server, cats, says) =>
    {
        foreach (var wrong in new[] { "next", "again", "stop", "vote 4", "vote 101", "vote cats", "vote time 9", "vote time 301", "together hard" })
        {
            Assert.False(await Type(t, "/tribes " + wrong, cats));
        }

        Assert.True(await Type(t, "/tribes vote 5 time 60 farmers", cats));
        await says("#cats", @"Tribes! This channel leads the farmers of Windmere together, for 5 turns\. There are 60 seconds for each choice, and most votes win\. .* live nearby\. For help, say ""tribes help""\. 12 food, 10 wood, 5 gold and 0 knowledge\. Turn 1 of 5\.");
        await says("#cats", @"1: .+\. 2: .+\. 3: .+\. Say 1, 2 or 3\.");
        Assert.False(await Type(t, "/tribes vote", cats));

        // Everyone has one vote, the last one they said, and talk is none.
        await server.Send(":carol!c@h PRIVMSG #cats :\u0001ACTION 1\u0001", ":carol!c@h NOTICE #cats :1");
        await Said(t, server, cats, "alice 1", "alice 2", "bob 2!", "carol 3 cats", "carol 1", "bob 4");
        Assert.True(await Type(t, "/tribes again", cats));
        Assert.Contains("3 votes so far. Time left: 60 seconds.", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/tribes next", cats));
        await says("#cats", @"2 wins with 2 votes\. .*Turn 2 of 5\. 1: ");

        // The user's own game has nothing to do with it.
        Assert.False(await Type(t, "/tribes status", cats));
        await Said(t, server, cats, "alice tribes help");
        await says("#cats", @"Tribes: this channel leads a people");
        await Said(t, server, cats, "bob tribes help");

        Assert.True(await Type(t, "/tribes next", cats));
        await says("#cats", @"Nobody chose, so it is \d\. ");
        Assert.True(await Type(t, "/tribes next", cats));
        await says("#cats", @"Nobody chose again, so the game is over at turn 3 of 5, with \d+ points\.");
        Assert.False(await Type(t, "/tribes next", cats));

        // The user's own game is only told of when they say so.
        Assert.True(await Type(t, "/tribes new scholars easy", cats));
        Assert.True(await Type(t, "/tribes tell", cats));
        await says("#cats", @"In Tribes, I lead the scholars of \w+: turn 1 of 80, in the Stone Age, with 1 town, \d+ people and \d+ points\.$");

        // It comes to an end by itself, and can be stopped.
        Assert.True(await Type(t, "/tribes vote", cats));
        await says("#cats", "Tribes! .* for 25 turns");
        await says("#cats", "1: ");
        Assert.True(await Type(t, "/tribes stop", cats));
        await says("#cats", @"The game was stopped\.");
    }, "time > 0 ? 100 : " + answer));

    [Fact]
    public void Everyone_leads_their_own_people_in_tribes() => OneThread.Run(() => WithTribes(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/tribes together 5", cats));
        await says("#cats", @"Tribes! Everyone leads their own people, for 5 turns\. Say ""in"" to join me\. It starts in 30 seconds\. For help, say ""tribes help""\.");
        await Said(t, server, cats, "alice in", "bob In!", "alice in", "carol I'm in");
        Assert.True(await Type(t, "/tribes again", cats));
        Assert.StartsWith("me, alice and bob play. It starts in 30 seconds.", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/tribes next", cats));
        await says("#cats", @"me, alice and bob each lead a people, for 5 turns\. .* Turn 1 of 5\.");
        await says("alice", @"Tribes in #cats: You lead the people of \w+\. 12 food, 10 wood, 5 gold and 0 knowledge\. 1: .+ 2: .+ 3: .+");
        await says("bob", @"Tribes in #cats: You lead the people of ");

        // The user sees their own choices, and not those of the others.
        await Until(t, () => cats.Lines.Any(l => l.PlainText.StartsWith("You lead the people of ", StringComparison.Ordinal)), "the user's choices");
        Assert.DoesNotContain(t.App.Conversations.SelectMany(c => c.Lines), l => l.PlainText.Contains("Tribes in #cats", StringComparison.Ordinal));

        // The turn is over when everyone has chosen. Carol has nothing to choose.
        await Said(t, server, cats, "alice 1", "carol 1", "bob 2");
        Assert.True(await Type(t, "3", cats));
        await says("#cats", "3$");
        await Said(t, server, cats);
        await says("#cats", @".*Turn 2 of 5\.");
        await says("alice", @"Tribes in #cats: .+ 1: ");
        await says("bob", @"Tribes in #cats: .+ 1: ");

        // Whoever changes nick keeps their people, and who doesn't answer twice leaves.
        await server.Send(":alice!a@h NICK alicia");
        await Said(t, server, cats, "alicia 1");
        Assert.True(await Type(t, "/tribes next", cats));
        await says("#cats", @".*Turn 3 of 5\.");
        await says("alicia", "Tribes in #cats: ");
        await says("bob", @"Tribes in #cats: You didn't choose in time\. You gather \d+ food\. ");
        await Said(t, server, cats, "alicia 2");
        Assert.True(await Type(t, "1", cats));
        await says("#cats", "1$");
        await Said(t, server, cats);
        Assert.True(await Type(t, "/tribes next", cats));
        await says("#cats", @".*bob didn't choose again, and leaves the game\. Turn 4 of 5\.");
        await says("alicia", "Tribes in #cats: ");
        await Said(t, server, cats, "alicia out");
        await says("#cats", @"alicia leaves the game\.");
        await says("#cats", @".*The game is over\. me wins! me has \d+ points\.");
        Assert.False(await Type(t, "/tribes again", cats));
    }));

    /// <summary>Whole games with a channel, which nothing stops before the end.</summary>
    [Fact]
    public void Games_of_tribes_with_a_channel_come_to_an_end() => OneThread.Run(async () =>
    {
        const string Channel = """
            const said = [];
            applecat.after = () => 0;
            applecat.stop = () => {};
            const place = { name: "#cats", key: "cats", person: () => ({}), say: m => { said.push(m); return true; }, print: () => {}, network: { nick: "me", same: (one, other) => one === other, whisper: async (_, m) => said.push(m) } };
            applecat.network = () => ({ isConnected: true, nick: "me", find: () => place });
            const base = { place: "cats", network: "n", channel: "#cats", seconds: 30, turns: 25, folk: "mixed", level: "normal", votes: new Map(), offers: [], players: [], news: [], missed: 0, helped: 0 };

            """;
        for (var i = 0; i < 4; i++)
        {
            Assert.Equal("[true,true,[]]", await InTribes(Channel + """
                const group = { ...base, kind: "vote", game: Object.assign(newGame(), { turns: 25 }) };
                groups.set("cats", group);
                askAll(group, []);
                for (let i = 0; i < 100 && isOn(group); i++) {
                  group.votes.set("a", Math.floor(random() * group.offers.length));
                  countVotes(group);
                }

                return [!isOn(group), /point/.test(said.at(-1)), said.filter(m => m.length > 380 || /undefined|NaN|\.\./.test(m))];
                """));
            Assert.Equal("[true,true,[],true]", await InTribes(Channel + """
                const group = { ...base, kind: "together", phase: "join" };
                groups.set("cats", group);
                ["ann", "bob", "cid", "dan"].forEach(n => seat(group, n, n, false));
                const names = group.players.map(p => nameOf(p.game));
                begin(group);
                for (let i = 0; i < 100 && isOn(group); i++) {
                  group.players.forEach(p => { p.vote = Math.floor(random() * p.offers.length); });
                  endRound(group);
                }

                return [!isOn(group), /The game is over\. .+ wins?!/.test(said.at(-1)), said.filter(m => m.length > 380 || /undefined|NaN|\.\./.test(m)), new Set(names).size === 4 && group.players.every(p => p.game.towns.length > 0)];
                """));
        }
    });

    [Fact]
    public void Tribes_has_sounds_that_are_off_at_first() => OneThread.Run(async () =>
    {
        const string Play = """
            store.set = () => {};
            random = () => 0.5;
            const played = [];
            applecat.play = file => played.push(file);
            game = newGame();
            Object.assign(game, { food: 90, wood: 90, knowledge: 90, people: 5 });
            const first = key => act(choicesOf(game).find(c => c.key === key));
            first("farm");
            first("food");
            first("learn pottery");
            game.turn = game.turns;
            game.rivals.forEach(r => Object.assign(r, { towns: 1, power: 0, skills: 0 }));
            first("food");
            return played;
            """;
        Assert.Equal("[]", await InTribes(Play));
        Assert.Equal("[\"built.wav\",\"learned.wav\",\"won.wav\"]", await InTribes(Play, "tribes.sounds on"));
        foreach (var name in new[] { "built", "learned", "warning", "won", "lost" })
        {
            Assert.StartsWith("RIFF", System.Text.Encoding.ASCII.GetString(await File.ReadAllBytesAsync(PathOf("tribes", Path.Combine("tribes", name + ".wav")))), StringComparison.Ordinal);
        }
    });

    [Fact]
    public void After_a_game_of_tribes_the_window_tells_how_it_ended_and_what_to_do() => OneThread.Run(async () =>
        Assert.Equal("[[\"new mixed\",\"new farmers\",\"new traders\",\"new builders\",\"new scholars\",\"new fighters\",\"level\",\"extras\",\"lesson\",\"undo\",\"ended\"],true,true,true,true,false,false,true,80]", await InTribes("""
            store.set = () => {};
            random = () => 0.5;
            game = newGame();
            game.turn = game.turns;
            game.rivals[0].coming = 2;
            view.show(rowsOf(game));
            act(choicesOf(game).find(c => c.key === "food"));
            const keys = view.rows.map(r => r.key);
            const text = view.rows.map(r => r.text).join(" ");
            const isEnded = statusOf(game).startsWith("The game ended in turn 80 of 80, in the Stone Age. You had ");
            const hasPoints = /You are number 4 of 4\. The .+ have \d+ points, the .+ \d+ and the .+ \d+\. You have \d+ points/.test(game.news);
            const hint = newsWith("And now?").endsWith(" And now?");
            const isListed = gameRows()[0].text.includes(", over, ");
            view.rows.find(r => r.key === "undo").run();
            return [keys, isEnded, hasPoints, hint, isListed, /each turn|come in/.test(text), gameRows()[0].text.includes("over"), view.rows.some(r => r.key === "food"), game.turn];
            """)));

    /// <summary>The way a user goes, with the real list and the real question: a finished game, Enter on the first row, and Start.</summary>
    [Fact]
    public void Enter_on_the_first_row_after_a_game_of_tribes_starts_another() => OneThread.Run(async () =>
    {
        await using var t = App();
        var program = new Windows();
        t.App.Client = program;
        t.App.Current = t.Network.Server;
        Install(t, "tribes", """
            random = () => 0.5;
            if (!game) {
              game = newGame();
              game.turn = game.turns;
              act(choicesOf(game).find(c => c.key === "food"));
              for (const name of ["folk", "works", "question"]) {
                delete game[name];
              }

              save();
            }

            applecat.command("finish", () => { game.turn = game.turns; });
            """);

        // A script can only say ten things in ten seconds, and nobody plays as fast as this.
        Assert.True(await Type(t, "/set speech_scripts_limit 0"));

        // As after a restart, with a game from before there were peoples to choose.
        t.App.Extensions.Unload(t.App.Extensions.Find("tribes")!);
        Assert.Null(t.App.Extensions.Load("tribes", isPlugin: false));
        Assert.True(await Type(t, "/tribes"));
        await Until(t, () => program.Shown is { IsOpen: true }, "the window");
        var list = program.Shown!;
        ListEntry Row(string key) => list.Rows.First(r => r.Key == key);
        void Enter(string key) => list.Use(list.Buttons[0], [Row(key)]);
        Assert.Equal(["new mixed", "new farmers", "new traders", "new builders", "new scholars", "new fighters", "level", "extras", "lesson", "undo", "ended"], list.Rows.Select(r => r.Key));
        await Until(t, () => t.Listener.Said.Count > 0 && Last(t).StartsWith("The game is over. Choose who you lead next", StringComparison.Ordinal), "what to do");

        // How hard it is changes in its row, and Enter on a people starts at once.
        Enter("level");
        Assert.Equal("How hard your next game is: hard. Enter or Alt+E changes it", Row("level").Text);
        Enter("level");
        Assert.Equal("How hard your next game is: easy. Enter or Alt+E changes it", Row("level").Text);
        Assert.Equal("More for your next game: nothing yet. Enter or Alt+X shows what there is", Row("extras").Text);

        // What else a game has is in a list of its own.
        Enter("extras");
        var extras = program.Shown!;
        Assert.NotSame(list, extras);
        Assert.Equal(["happiness", "army", "seasons", "disasters", "routes", "leaders", "rule", "names"], extras.Rows.Select(r => r.Key));
        Assert.Equal("CAF", string.Concat(extras.Buttons.Select(b => char.ToUpperInvariant(b.Title[b.Title.IndexOf('_', StringComparison.Ordinal) + 1]))));
        extras.Use(extras.Buttons[1], []);
        Assert.Equal("Everything here is on in your next game", Last(t));
        Assert.All(extras.Rows, r => Assert.Contains(": on. That is: ", r.Text, StringComparison.Ordinal));
        extras.Use(extras.Buttons[2], []);
        extras.Use(extras.Buttons[0], [extras.Rows[0]]);
        Assert.Equal("Happy and unhappy people in your next game: on", Last(t));
        extras.Use(extras.Buttons[0], [extras.Rows[1]]);
        Assert.StartsWith("Archers and riders: on. ", extras.Rows[1].Text, StringComparison.Ordinal);
        extras.Close();
        Assert.Equal("More for your next game: happy and unhappy people and archers and riders. Enter or Alt+X shows what there is", Row("extras").Text);
        Enter("new farmers");
        await Until(t, () => list.IsOpen && list.Rows.Any(r => r.Key == "food"), "the new game");
        Assert.True(await Type(t, "/tribes status"));
        Assert.Contains("You lead farmers", Last(t), StringComparison.Ordinal);
        Assert.Contains("Your people are content.", Last(t), StringComparison.Ordinal);
        Assert.Contains(list.Rows, r => r.Key == "riders");
        Enter("food");

        // Every button works, and has a key of its own.
        var keys = list.Buttons.Select(b => char.ToUpperInvariant(b.Title[b.Title.IndexOf('_', StringComparison.Ordinal) + 1])).ToList();
        Assert.Equal("DRAHOWUSLGNEXMBT", string.Concat(keys));
        list.Use(list.Buttons[1], [Row("food")]);
        Assert.Matches("^Gather food, ([2-5] times|once)\\. ", Last(t));
        list.Use(list.Buttons[11], []);
        Assert.Equal("How hard your next game is: normal", Last(t));
        list.Use(list.Buttons[12], []);
        Assert.True(extras.IsOpen);
        extras.Close();
        list.Use(list.Buttons[2], []);
        Assert.Contains(", because ", Last(t), StringComparison.Ordinal);

        // Another one can be chosen in the middle of a game, or not after all.
        Assert.True(await Type(t, "/tribes new"));
        await Until(t, () => list.IsOpen && list.Rows[0].Key == "new mixed", "who to lead");
        Enter("back");
        await Until(t, () => list.IsOpen && list.Rows.Any(r => r.Key == "food"), "the game again");
        list.Close();
        Assert.True(await Type(t, "/tribes new traders hard"));
        await Until(t, () => list.IsOpen && list.Rows.Any(r => r.Key == "food"), "the window of the next game");
        Assert.True(await Type(t, "/tribes status"));
        Assert.Contains("You lead traders", Last(t), StringComparison.Ordinal);

        // When the last turn is over, the same window tells so and has who to lead next.
        Assert.True(await Type(t, "/finish"));
        Enter("food");
        await Until(t, () => list.IsOpen && list.Rows[0].Key == "new mixed" && Last(t).EndsWith("Alt+U takes back your last turn.", StringComparison.Ordinal), "the end");
        Assert.Contains("The last turn is over.", Last(t), StringComparison.Ordinal);
        Enter("undo");
        await Until(t, () => list.IsOpen && list.Rows.Any(r => r.Key == "food") && Last(t).StartsWith("You take that back. Turn 80 of 80", StringComparison.Ordinal), "the turn before");
    });

    /// <summary>AppleCat keeps the user at a row by its key, so the first answer has to have the key of the row they pressed.</summary>
    [Fact]
    public void A_question_in_tribes_puts_the_user_at_its_first_answer() => OneThread.Run(async () =>
        Assert.Equal("[true,true,true,true,true,[]]", await InTribes("""
            store.set = () => {};
            random = () => 0.5;
            game = newGame();
            Object.assign(game, { food: 50, wood: 50, gold: 50, knowledge: 50 });
            view.show(rowsOf(game));
            const twice = [];
            const check = () => { if (new Set(view.rows.map(r => r.key)).size !== view.rows.length) { twice.push(view.rows.map(r => r.key)); } };
            const go = row => {
              press(row);
              check();
              return view.rows.findIndex(r => r.key === row.key);
            };
            const isAt = [];
            for (const key of ["farm", "wood"]) {
              game.question = null;
              refresh();
              const row = view.rows.find(r => r.choice?.key === key) ?? view.rows[3];
              // What a turn does by chance, done here on purpose.
              const run = row.choice.run;
              row.choice.run = () => { const said = run(); game.question = { name: "strangers", them: null }; return said; };
              isAt.push(go(row) === 0 && view.rows[0].choice.key === "answer 1");
              isAt.push(go(view.rows[1]) === 0 && !game.question && view.rows[0].choice.key === choicesOf(game)[0].key);
            }

            // A row that is still there stays where it is.
            const food = view.rows.find(r => r.choice?.key === "food");
            go(food);
            isAt.push(view.rows.find(r => r.choice?.key === "food").key === food.key);
            return [...isAt, twice];
            """, "tribes.events off")));

    [Fact]
    public void Doing_it_again_in_tribes_stops_when_something_happens() => OneThread.Run(async () =>
        Assert.Equal("[6,true,1,1,true,true,1,\"You need 5 more wood\"]", await InTribes("""
            store.set = () => {};
            random = () => 0.5;
            const find = key => choicesOf(game).find(c => c.key === key);
            game = newGame();
            game.knowledge = -100;
            repeat(find("wood"), 5);
            const after = game.turn;
            // Soldiers on their way, and enough knowledge for something new.
            Object.assign(game.rivals[0], { mood: -5, power: 1, coming: 3 });
            repeat(find("wood"), 5);
            const isTold = game.news.startsWith("Gather wood, once. The soldiers of ") && game.turn === after + 1;
            const back = history.length;
            undo();
            const left = history.length;
            game.rivals[0].coming = 0;
            game.knowledge = 13;
            repeat(find("wood"), 5);
            const canLearn = / You can learn \w+/.test(game.news) && game.turn === after + 1;
            // It ends too when it can't be done any more.
            Object.assign(game, { wood: 9, knowledge: 0, farm: 1, workshop: 0, people: 1 });
            const problem = repeat(find("workshop"), 5);
            const isShort = problem === "" && / You need \d+ more wood\. /.test(game.news);
            game.wood = 0;
            return [after, isTold, back - 1, left, canLearn, isShort, game.workshop, repeat({ ...find("food"), costs: { wood: 5 + game.wood } }, 5)];
            """, "tribes.events off")));

    [Fact]
    public void Scouts_in_tribes_find_something_or_meet_someone() => OneThread.Run(async () =>
    {
        Assert.Equal("[[],true,true,[4,4,4],[]]", await InTribes("""
            store.set = () => {};
            const [wrong, met, found] = [[], new Set(), new Set()];
            game = newGame();
            for (let i = 0; i < 400; i++) {
              const place = pick(Object.keys(places));
              Object.assign(game, { question: null, soldiers: pick([0, 3]), seen: { hills: 0, forest: 0, sea: 0 }, food: 20 });
              const said = explore(game, place);
              if (game.question) {
                met.add(game.question.name);
                if (!questions[game.question.name].at.includes(place)) {
                  wrong.push([place, game.question.name]);
                }
              } else {
                found.add(said.replace(/\d+/g, ""));
              }

              if (/undefined|NaN|\.\./.test(said) || game.soldiers < 0) {
                wrong.push(said);
              }
            }

            const all = Object.keys(questions).filter(q => questions[q].at);
            // After four times there is nothing new, and the sea needs sailing.
            game = Object.assign(newGame(), { skills: ["sailing"], food: 500, soldiers: 50 });
            for (let i = 0; i < 12; i++) {
              game.question = null;
              step(game, choicesOf(game).find(c => c.key.startsWith("scout ")), false);
            }

            game.question = null;
            return [wrong, all.every(q => met.has(q)), found.size > 8, Object.values(game.seen), choicesOf(game).filter(c => c.key.startsWith("scout "))];
            """));
    });

    [Fact]
    public void Peace_and_allies_in_tribes_keep_enemies_away() => OneThread.Run(async () =>
        Assert.Equal("[true,0,17,0,false,true,true,false,true,true]", await InTribes("""
            store.set = () => {};
            random = () => 0.5;
            game = newGame();
            const [fox, owl] = game.rivals;
            Object.assign(game, { turn: 5, soldiers: 30, gold: 100 });
            Object.assign(fox, { mood: -5, coming: 2, character: "loyal" });
            const find = key => choicesOf(game).find(c => c.key === key);
            const canAsk = Boolean(find(`peace ${fox.name}`));
            step(game, find(`peace ${fox.name}`), false);
            const [mood, truce] = [fox.mood, fox.truce];
            Object.assign(fox, { mood: -5, power: 500 });
            random = () => 0.13;
            endTurn(game);
            const { coming } = fox;
            random = () => 0.5;
            const again = Boolean(find(`peace ${fox.name}`));
            Object.assign(owl, { mood: 5, power: 100 });
            const alone = defenseOf(game);
            step(game, find(`ally ${owl.name}`), false);
            const helps = defenseOf(game) > alone + 20;
            const isListed = peoplesOf(game).includes("your allies");
            const canAttack = Boolean(find(`attack ${owl.name}`));
            Object.assign(fox, { power: 1, truce: 0, coming: 1 });
            const isHelped = endTurn(game).some(n => n.includes(`with the help of ${owl.name}`));
            owl.mood = 1;
            const isOver = endTurn(game).some(n => n.includes("aren't your allies any more")) && !owl.isAlly;
            return [canAsk, mood, truce, coming, again, helps, isListed, canAttack, isHelped, isOver];
            """, "tribes.events off")));

    [Fact]
    public void Happiness_and_an_army_in_tribes_are_there_when_the_user_wants_them() => OneThread.Run(async () =>
    {
        const string Look = """
            store.set = () => {};
            random = () => 0.5;
            game = newGame();
            Object.assign(game, { food: 90, wood: 90, gold: 90 });
            const find = key => choicesOf(game).find(c => c.key === key);
            """;
        Assert.Equal("[null,false,false,false]", await InTribes(Look + "return [game.joy, ...[\"festival\", \"archers\", \"riders\"].map(k => Boolean(find(k)))];"));
        Assert.Equal("[5,9,true,true,\"2 soldiers, 2 archers and 2 riders\",true,true,4]", await InTribes(Look + """
            game.joy = 6;
            const usual = incomeOf(Object.assign(game, { people: 10 })).wood;
            game.joy = 2;
            const bad = incomeOf(game).wood;
            step(game, find("festival"), false);
            step(game, find("festival"), false);
            step(game, find("festival"), false);
            const isHappy = game.joy === 10 && incomeOf(game).wood > usual;
            const [home, away] = [defenseOf(game), strengthOf(game)];
            step(game, find("archers"), false);
            const byArchers = [defenseOf(game) - home, strengthOf(game) - away];
            step(game, find("riders"), false);
            const byRiders = strengthOf(game) - away - byArchers[1];
            const all = troopsOf(game);
            const lost = lose(game, 4);
            return [usual, game.joy - 1, isHappy, byArchers[0] > byArchers[1], all, byRiders > 3, lost === 4 && armyOf(game) === 2, bad];
            """, "tribes.army on"));
    });

    [Trait("Run", "Alone")]
    [Fact]
    public void Whole_games_of_tribes_with_every_rule_come_to_an_end() => OneThread.Run(async () =>
    {
        foreach (var how in new[] { "() => adviceOf(game).choice", "anything" })
        {
            Assert.Equal("[true,true,[]]", await GameOfTribes("normal", $$"""
                store.set = () => {};
                const wrong = [];
                const how = {{how}};
                play(() => {
                  const text = `${game.news} ${adviceText(game)} ${statusOf(game)} ${peoplesOf(game)}`;
                  if (/undefined|NaN|\.\./.test(text) || game.joy < 0 || game.joy > 10 || game.archers < 0 || game.riders < 0) {
                    wrong.push(text);
                  }

                  return how();
                }, g => [g.over !== "", g.joy !== null && g.hasArmy && g.hasSeasons && g.hasDisasters && g.hasRoutes && g.hasLeaders, wrong.slice(0, 2)],
                newGame("mixed", LEVEL, [], Object.fromEntries(Object.keys(switches).map(name => [name, true]))));
                """));
        }
    });

    /// <summary>The lists of the game and the settings window change the same settings, and each hears of the other.</summary>
    [Theory, InlineData(ClientKind.Gui), InlineData(ClientKind.Cli)]
    public void Tribes_and_the_settings_window_tell_the_same(ClientKind kind) => OneThread.Run(async () =>
    {
        await using var t = App();
        t.App.Kind = kind;
        var program = new Windows();
        if (kind == ClientKind.Gui)
        {
            t.App.Client = program;
        }

        t.App.Current = t.Network.Server;
        Install(t, "tribes");
        List<string> opened = [];
        t.App.WindowAsked += (request, _, text) => opened.Add($"{request} {text}");
        var tribes = t.App.Extensions.Find("tribes")!;
        string Now(string name) => tribes.Read(tribes.OwnSettings.First(s => s.Name == name));
        Assert.Equal(["New game", "More for a new game", "While you play", "With a channel"], tribes.OwnSettings.Select(s => s.Tab).Distinct());

        // Every number has something to choose from. A list has them all, and with some of them any other can be typed too.
        ExtensionSetting One(string name) => tribes.OwnSettings.First(s => s.Name == name);
        Assert.Equal(["1", "2", "3", "4", "5"], One("rivals").Choices);
        foreach (var name in new[] { "turns", "repeats", "seconds", "joining", "rounds" })
        {
            Assert.All(One(name).Presets, p => Assert.Null(tribes.WhyNot(One(name), p.Value)));
            Assert.Contains(One(name).Presets, p => p.Value == Now(name));
            Assert.Null(tribes.WhyNot(One(name), name == "repeats" ? "7" : "55"));
            Assert.NotNull(tribes.WhyNot(One(name), "1000"));
        }

        Assert.True(await Type(t, "/set tribes.rivals 5"));
        Assert.True(await Type(t, "/set tribes.turns 55"));
        Assert.True(await Type(t, "/tribes new farmers"));
        Assert.True(await Type(t, "/tribes status"));
        Assert.StartsWith("Turn 1 of 55, ", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/tribes peoples"));
        Assert.Equal(5, Last(t).Split(" points").Length - 1);

        // What the game's commands choose is in the settings, and stays there.
        Assert.True(await Type(t, "/tribes seasons on"));
        Assert.True(await Type(t, "/tribes level hard"));
        Assert.Equal(("on", "hard"), (Now("seasons"), Now("level")));
        t.App.Extensions.Unload(tribes);
        Assert.Null(t.App.Extensions.Load("tribes", isPlugin: false));
        tribes = t.App.Extensions.Find("tribes")!;
        Assert.Equal(("on", "hard"), (Now("seasons"), Now("level")));

        Assert.True(await Type(t, "/tribes settings"));
        if (kind == ClientKind.Cli)
        {
            // Every setting is told of there.
            Assert.Empty(opened);
            Assert.All(tribes.OwnSettings, s => Assert.Contains(s.Name, Last(t), StringComparison.Ordinal));
            return;
        }

        Assert.Equal(["Settings " + tribes.Title], opened);

        // What the settings window changes is in an open list at once, as when the user presses OK there.
        Assert.True(await Type(t, "/tribes extras"));
        var extras = program.Shown!;
        ListEntry Row(string key) => extras.Rows.First(r => r.Key == key);
        Assert.StartsWith("Seasons: on. ", Row("seasons").Text, StringComparison.Ordinal);
        tribes.Change(tribes.OwnSettings.First(s => s.Name == "seasons"), "off");
        tribes.Change(tribes.OwnSettings.First(s => s.Name == "rule"), "on");
        await Until(t, () => Row("seasons").Text.StartsWith("Seasons: off. ", StringComparison.Ordinal) && Row("rule").Text.StartsWith("Ways to rule: on. ", StringComparison.Ordinal), "the new settings");
        extras.Use(extras.Buttons[1], []);
        Assert.All(extras.Rows, r => Assert.Equal("on", Now(r.Key)));
        Assert.Empty(t.Failures);
    });

    /// <summary>Over a year, farms bring what they bring without seasons, and winter is told of before it comes.</summary>
    [Fact]
    public void Tribes_has_seasons_when_the_user_wants_them() => OneThread.Run(async () =>
        Assert.Equal("[true,[0,2,2,-4],0,true,true,true,true]", await InTribes("""
            store.set = () => {};
            random = () => 0.5;
            const of = has => Object.assign(newGame("mixed", "normal", [], has), { farm: 2 });
            const usual = incomeOf(of({})).food;
            const at = turn => incomeOf(Object.assign(of({ seasons: true }), { turn })).food - usual;
            const year = Array.from({ length: 12 }, (_, i) => at(i + 1));
            game = of({ seasons: true });
            game.farm = 3;
            game.wood = -500;
            const heard = [];
            for (let i = 0; i < 12; i++) {
              act(choicesOf(game).find(c => c.key === "food"));
              heard.push(game.news);
            }

            // Doing it again goes on through a new season, and stops when winter is near.
            const other = game = of({ seasons: true });
            game.knowledge = -500;
            repeat(choicesOf(game).find(c => c.key === "wood"), 20);
            return [at(1) === 0, [1, 4, 7, 10].map(at), year.reduce((a, b) => a + b, 0),
              heard[2].includes("Summer comes, with 1 more food"), heard[6].includes("Winter is near. It begins in 2 turns") && heard[8].includes("Winter comes, "),
              statusOf(game).includes(" It is autumn."), other.turn === 8 && game.news.includes("Summer comes") === false && game.news.includes("Winter is near")];
            """, "tribes.events off")));

    /// <summary>A disaster comes some turns after a warning, and does little to who got ready. Nothing goes below 0.</summary>
    [Fact]
    public void Disasters_in_tribes_are_told_of_and_can_be_prepared_for() => OneThread.Run(async () =>
        Assert.Equal("[[],[\"drought\",\"plague\",\"volcano\"],true,false]", await InTribes("""
            store.set = () => {};
            const wrong = [];
            for (const kind of Object.keys(dangers)) {
              const after = [false, true].map(isReady => {
                random = () => 0.5;
                game = newGame("mixed", "normal", [], { disasters: true });
                Object.assign(game, { turn: 20, people: 9, towns: ["One", "Two"], farm: 3, library: 1, food: 60, wood: 60, gold: 60, disaster: { kind, turns: dangerTurns, isReady: false } });
                if (isReady && (act(choicesOf(game).find(c => c.key === "ready")) || !game.disaster.isReady || choicesOf(game).some(c => c.key === "ready"))) {
                  wrong.push([kind, "ready"]);
                }

                while (game.disaster) {
                  const isNext = game.disaster.turns === 2;
                  act(choicesOf(game).find(c => c.key === "food"));
                  if (isNext && game.news.includes("and you aren't ready") === isReady) {
                    wrong.push([kind, game.news]);
                  }
                }

                return { news: game.news, left: game.food + game.wood + 20 * game.people + 20 * (game.farm + game.library) };
              });
              if (after[1].left <= after[0].left || after.some(a => /undefined|NaN/.test(a.news))) {
                wrong.push([kind, after]);
              }

              // With next to nothing there is nothing to lose.
              const poor = Object.assign(newGame("mixed", "normal", [], { disasters: true }), { people: 1, food: 0, wood: 0, farm: 0, disaster: { kind, turns: 1, isReady: false } });
              dangers[kind].comes(poor);
              if (poor.people !== 1 || goods.some(g => poor[g] < 0)) {
                wrong.push([kind, "poor"]);
              }
            }

            // One comes in a game that has them, and in no other.
            const comes = has => {
              random = Math.random;
              const g = Object.assign(newGame("mixed", "normal", [], has), { turns: 300 });
              g.rivals = [{ ...g.rivals[0], mood: 5, character: "loyal" }];
              for (let i = 0; i < 250; i++) {
                Object.assign(g, { food: 99, people: 9, question: null });
                endTurn(g);
                if (g.disaster) {
                  return true;
                }
              }

              return false;
            };
            return [wrong, Object.keys(dangers), comes({ disasters: true }), comes({})];
            """)));

    /// <summary>What friends, great people and those who rule bring, and that it ends.</summary>
    [Fact]
    public void Routes_leaders_and_rules_in_tribes_help() => OneThread.Run(async () =>
    {
        Assert.Equal("[false,false,3,3,true,0,0]", await InTribes("""
            store.set = () => {};
            random = () => 0.5;
            const of = has => Object.assign(newGame("mixed", "normal", [], has), { wood: 200, gold: 200 });
            const isThere = g => choicesOf(g).some(c => c.key.startsWith("route "));
            const plain = of({});
            plain.rivals.forEach(r => { r.mood = 3; });
            const g = game = of({ routes: true });
            g.rivals.forEach(r => { r.mood = 0; });
            const isSoon = isThere(g);
            g.rivals.forEach(r => { r.mood = 3; });
            const before = incomeOf(g).gold;
            const [first] = g.rivals;
            act(choicesOf(g).find(c => c.key === `route ${first.name}`));
            const more = incomeOf(g).gold - before;
            for (const r of g.rivals.slice(1)) {
              act(choicesOf(g).find(c => c.key === `route ${r.name}`));
            }

            const many = routesOf(g).length;
            g.rivals.forEach(r => { r.mood = -3; r.truce = 99; });
            act(choicesOf(g).find(c => c.key === "food"));
            return [isThere(plain), isSoon, more, many, game.news.includes(`Your trade route to ${first.name} is over.`), routesOf(g).length, incomeOf(g).gold - before];
            """, "tribes.events off"));

        // Each great person does what is told of them, and goes after a while.
        Assert.Equal("[3,3,3,3,true,true,0,true]", await InTribes("""
            store.set = () => {};
            random = () => 0.5;
            const of = kind => Object.assign(newGame("mixed", "normal", [], { leaders: true }), { greats: kind ? [{ kind, name: "Mira", until: 5 }] : [] });
            const more = (kind, good) => incomeOf(of(kind))[good] - incomeOf(of(""))[good];
            const sick = Object.assign(of("healer"), { people: 20, disaster: { kind: "plague", turns: 1, isReady: false } });
            dangers.plague.comes(sick);
            const g = game = of("farmer");
            const isTold = statusOf(g).includes("Mira, a wise farmer, helps you for 5 more turns: 3 more food each turn.");
            for (let i = 0; i < 6; i++) {
              act(choicesOf(g).find(c => c.key === "food"));
            }

            return [more("farmer", "food"), more("inventor", "knowledge"), more("merchant", "gold"), costOf(of(""), "library") - costOf(of("builder"), "library"),
              strengthOf(of("general")) > strengthOf(of("")), sick.people === 20, g.greats.length, isTold];
            """, "tribes.events off"));

        // One way to rule at a time, and it can be another one later.
        Assert.Equal("[0,3,1,0,2,true,1,true]", await InTribes("""
            store.set = () => {};
            random = () => 0.5;
            const ways = g => choicesOf(g).filter(c => c.key.startsWith("rule ")).length;
            const none = ways(newGame("mixed", "normal", [], {}));
            const g = game = newGame("mixed", "normal", [], { rule: true });
            const before = incomeOf(g);
            const all = ways(g);
            act(choicesOf(g).find(c => c.key === "rule council"));
            const more = incomeOf(g).knowledge - before.knowledge;
            const now = ways(g);
            g.turn += ruleTurns;
            const later = ways(g);
            const strength = strengthOf(g);
            act(choicesOf(g).find(c => c.key === "rule king"));
            const isStronger = strengthOf(g) > strength;
            g.rule = "everyone";
            return [none, all, more, now, later, isStronger, incomeOf(g).gold - before.gold, statusOf(g).includes("Everyone together rule: ")];
            """, "tribes.events off"));
    });

    /// <summary>Names go everywhere, also where a turn is taken back to, and only words are taken.</summary>
    [Fact]
    public void Tribes_takes_names_from_the_user() => OneThread.Run(async () =>
    {
        await using var t = App();
        Install(t, "tribes", """
            random = () => 0.5;
            const asked = [];
            const answers = [{ people: "the Cat Folk", town: "Catville" }, { town: "New $& Town" }, { town: "Mousehole" }, null, { people: "", town1: "Purrton", town2: "Mousehole" }];
            applecat.ask = async (title, fields) => {
              asked.push(Object.keys(fields).join("+"));
              return answers.shift();
            };
            applecat.command("asked", (_, where) => where.print(asked.join(", ")));
            applecat.command("rich", () => { Object.assign(game, { food: 500, wood: 500, people: 9 }); });
            """);
        Assert.True(await Type(t, "/set tribes.events off"));
        Assert.True(await Type(t, "/set tribes.choices off"));
        Assert.False(await Type(t, "/tribes name people Cat Folk"));
        Assert.True(await Type(t, "/tribes new farmers names"));
        Assert.True(await Type(t, "/tribes last"));
        Assert.StartsWith("The Cat Folk settle in Catville, in the year 4000 BC.", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/rich"));

        // A name that can't be one is told of, and the town keeps the one it had.
        Assert.True(await Type(t, "/tribes do start a new town"));
        Assert.True(await Type(t, "/rich"));
        Assert.True(await Type(t, "/tribes do start a new town"));
        Assert.Contains("You start the town of Mousehole,", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/tribes undo"));
        Assert.True(await Type(t, "/tribes status"));
        Assert.Contains("You lead the Cat Folk, who are farmers: ", Last(t), StringComparison.Ordinal);
        Assert.DoesNotContain("$", Last(t), StringComparison.Ordinal);
        Assert.Contains("2 towns: Catville and ", Last(t), StringComparison.Ordinal);

        // By hand, with capitals as they are typed. Taking back a turn doesn't take back a name.
        Assert.True(await Type(t, "/tribes do gather food"));
        Assert.True(await Type(t, "/tribes name catville Old Mc Town"));
        Assert.StartsWith("You lead the Cat Folk of Old Mc Town and ", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/tribes name people The Dog Folk"));
        Assert.True(await Type(t, "/tribes undo"));
        Assert.True(await Type(t, "/tribes status"));
        Assert.Contains("You lead the Dog Folk, who are farmers", Last(t), StringComparison.Ordinal);
        Assert.Contains("Old Mc Town", Last(t), StringComparison.Ordinal);
        foreach (var wrong in new[] { "people", "people <b>", "people 1234567890123456789012345678901", "nowhere Catville", "old mc town a;b" })
        {
            Assert.False(await Type(t, "/tribes name " + wrong));
        }

        // Without an answer nothing changes, and with one all do.
        Assert.True(await Type(t, "/tribes name"));
        Assert.True(await Type(t, "/tribes name"));
        Assert.Equal("You lead the farmers of Purrton and Mousehole.", Last(t));
        Assert.True(await Type(t, "/asked"));
        Assert.Equal("people+town, town, town, people+town1+town2, people+town1+town2", Last(t));
        Assert.Empty(t.Failures);
    });

    /// <summary>Whoever does what the lesson says gets through it, always at the first row, and nothing happens by itself.</summary>
    [Fact]
    public void The_first_lesson_of_tribes_can_be_played_to_its_end() => OneThread.Run(async () =>
        Assert.Equal("[7,true,[],true,true,[],true,true]", await InTribes("""
            const kept = {};
            store.set = (key, value) => { kept[key] = value; };
            store.get = (key, usual) => kept[key] ?? usual;
            random = () => 0.01;
            game = null;
            teach();
            view.show(rowsOf(game));
            const wrong = [];
            let turns = 0;
            const isAsked = game.news.includes("so food comes first.");
            while (game.lesson !== null && turns < 20) {
              const row = view.rows[0];
              if (!lessons[game.lesson].fits(row.choice.key) || !adviceText(game).includes("because that is what the lesson")) {
                wrong.push(row.text);
              }

              press(row);
              turns++;
              // The user is at the first thing that can be done next.
              if (game.lesson !== null && view.rows.findIndex(r => r.key === row.key) !== 0) {
                wrong.push(`not at ${view.rows[0].text}`);
              }

              if (/undefined|soldiers to attack|\.\./.test(game.news)) {
                wrong.push(game.news);
              }
            }

            const isOver = game.news.includes("That was the lesson") && choicesOf(game).length > 10;
            // It can be taken back, and is no game that counts.
            undo();
            const isBack = game.lesson === lessons.length - 1;
            return [turns, isAsked, wrong, isOver, isBack, bestGames(), kept.goals === undefined || kept.goals.length === 0, gameRows()[0].text.includes("the first lesson")];
            """)));

    /// <summary>The ten best games, with the best first. One that is taken back isn't there any more.</summary>
    [Fact]
    public void Tribes_keeps_the_best_games() => OneThread.Run(async () =>
        Assert.Equal("[true,1,0,1,10,true,true,true,10]", await InTribes("""
            const kept = {};
            store.set = (key, value) => { kept[key] = JSON.stringify(value); };
            store.get = (key, usual) => key in kept ? JSON.parse(kept[key]) : usual;
            random = () => 0.5;
            const isNone = recordsPage().startsWith("There is no game here yet.");
            const end = gold => {
              game = newGame("farmers");
              Object.assign(game, { turn: game.turns, gold });
              act(choicesOf(game).find(c => c.key === "food"));
            };
            end(100);
            const one = bestGames().length;
            undo();
            const none = bestGames().length;
            repeat(choicesOf(game).find(c => c.key === "food"), 5);
            const again = bestGames().length;
            undo();
            end(100);
            for (let i = 1; i <= 11; i++) {
              end(100 + 50 * i);
            }

            const all = bestGames();
            const isSorted = all.every((r, i) => i === 0 || all[i - 1].score >= r.score);
            const isTold = game.news.includes("It is number 1 in the list of your best games.");
            const page = recordsPage();
            return [isNone, one, none, again, all.length, isSorted, isTold, /^1\. \d+ points: the farmers of [A-Z]\w+, normal, had the most points after 80 turns\n2\. /.test(page), page.split("\n").length];
            """)));

    /// <summary>Goals are told of once, and the story has what mattered. Both go back with a turn that is taken back.</summary>
    [Fact]
    public void Tribes_has_goals_and_a_story() => OneThread.Run(async () =>
        Assert.Equal("[true,false,1,true,0,true,true,false]", await InTribes("""
            const kept = {};
            store.set = (name, value) => { kept[name] = value; };
            store.get = (name, usual) => kept[name] ?? usual;
            random = () => 0.5;
            start("mixed", "normal");
            Object.assign(game, { food: 200, wood: 200, people: 9 });
            const town = () => act(choicesOf(game).find(c => c.key === "town"));
            town();
            const isTold = game.news.includes("You reach a goal: start a second town!");
            town();
            const isTwice = game.news.includes("You reach a goal");
            const many = kept.goals.length;
            const isWritten = /4000 BC, turn 1: Your people settled in .+\n- .+ You started the town of /.test(storyPage(game)) && goalsPage().includes("## Reached\n\n- Start a second town");
            undo();
            undo();
            const first = storyPage(game);
            town();
            return [isTold, isTwice, many, isWritten, first.includes("You started") ? 1 : 0, game.news.includes("You reach a goal"), Object.keys(goals).every(g => goalsPage().includes(goals[g].are)), /undefined|NaN/.test(first + goalsPage())];
            """, "tribes.events off")));

    [Fact]
    public void A_kept_game_of_tribes_waits_for_the_channel() => WithGame("tribes vote", async (t, cats, game, answer, taken) =>
    {
        Assert.Equal("1", await Js(t, cats, "paused().length"));
        await Js(t, cats, "rig.online = false; void (rig.saved = JSON.stringify(paused()))");
        Assert.False(await Type(t, "/tribes next", cats));
        Assert.Equal("true", await Js(t, cats, "rig.saved === JSON.stringify(paused())"));
        await Js(t, cats, "rig.online = true");
        Assert.True(await Type(t, "/tribes next", cats));
        Assert.Equal("1", await Js(t, cats, "paused().length"));
    });

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public void A_sixth_channel_does_not_take_another_game_away(bool joining) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "tribes", Rig);
        for (var i = 1; i <= 5; i++)
        {
            var channel = t.Network.Open("#game" + i, ConversationKind.Channel);
            channel.SetPeople([new(new("me"), ""), new(new("alice"), "")]);
            if (joining)
            {
                Assert.True(await Type(t, "/tribes together", channel));
            }
            else
            {
                Assert.True(await Type(t, "/tribes vote", channel));
                Assert.True(await Type(t, "/tribes pause", channel));
            }
        }

        Assert.Equal("5", await Js(t, cats, "paused().length + groups.size"));
        await Js(t, cats, "rig.said = []; void (rig.saved = JSON.stringify(paused()))");
        Assert.False(await Type(t, "/tribes vote", cats));
        for (var i = 1; i <= 5; i++)
        {
            Assert.Contains("#game" + i, Last(t), StringComparison.Ordinal);
        }

        Assert.Contains("/tribes stop", Last(t), StringComparison.Ordinal);
        Assert.Equal("0", await Js(t, cats, "rig.said.length"));
        Assert.Equal("true", await Js(t, cats, "rig.saved === JSON.stringify(paused())"));
    });

    [Fact]
    public void A_paused_game_keeps_each_players_place() => WithGame("tribes together", async (t, cats, game, answer, taken) =>
    {
        t.Network.Handle(In("#cats", "alice", await answer()));
        Assert.Equal(1, await taken());
        Assert.True(await Type(t, "/tribes next", cats));
        Assert.True(await Type(t, "/tribes pause", cats));
        await Js(t, cats, "rig.said = []; void (rig.saved = JSON.stringify(paused()))");
        t.Network.Handle(new PartedEvent("#cats", new("alice"), "", false));
        t.Network.Handle(new NickChangedEvent("me", "alice", ["#cats"], true));
        Assert.False(await Type(t, "/tribes resume", cats));
        Assert.Contains("alice", Last(t), StringComparison.Ordinal);
        Assert.Equal("0", await Js(t, cats, "rig.said.length"));
        Assert.Equal("true", await Js(t, cats, "rig.saved === JSON.stringify(paused())"));
    });

    /// <summary>Whoever leaves in the middle is told that the game is kept, nothing more is said there, and it goes on when they want.</summary>
    [Fact]
    public void A_game_of_tribes_is_kept_when_the_user_leaves() => OneThread.Run(() => WithTribes(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/tribes vote 9", cats));
        await says("#cats", "Tribes! .* for 9 turns");
        await says("#cats", "1: ");
        await server.Send(":me!m@h PART #cats");
        await Until(t, () => t.Listener.Said.Any(s => s.Contains("It is kept, and /tribes resume in #cats goes on with it.", StringComparison.Ordinal)), "the word that it is kept");
        Assert.Contains(t.Listener.Said, s => s.Contains("The game of Tribes in #cats is over, because you left.", StringComparison.Ordinal));
        await server.Send(":me!m@h JOIN #cats");
        await server.Send(":irc.example 353 me = #cats :me alice");
        await server.Send(":irc.example 366 me #cats :End");
        await Until(t, () => t.Network.Find("#cats")?.People.Count == 2, "the way back");
        var back = t.Network.Find("#cats")!;
        Assert.False(await Type(t, "/tribes next", back));
        Assert.True(await Type(t, "/tribes resume", back));
        await says("#cats", @"Tribes goes on! .*Turn 1 of 9\.");
        Assert.True(await Type(t, "/tribes stop", back));
        Assert.False(await Type(t, "/tribes resume", back));
    }));

    /// <summary>The key of a nick has small letters, and the nick in the name of a people may have others.</summary>
    [Fact]
    public void Great_works_in_tribes_go_along_with_a_new_nick() => OneThread.Run(async () =>
        Assert.Equal("[\"the people of Bo\",\"the people of Cid\"]", await InTribes("""
            applecat.network = () => ({ fold: n => n.toLowerCase() });
            const g = { works: { one: peopleOf("Ann"), two: peopleOf("Cid") } };
            renameWorks({ network: "n", players: [{ game: g }] }, "ann", "Bo");
            return [g.works.one, g.works.two];
            """)));

    [Fact]
    public void A_game_of_tribes_with_a_channel_goes_on_after_a_restart() => OneThread.Run(() => WithTribes(async (t, server, cats, says) =>
    {
        Assert.False(await Type(t, "/tribes resume", cats));
        Assert.False(await Type(t, "/tribes pause", cats));
        Assert.True(await Type(t, "/tribes vote 9 happiness army seasons disasters routes leaders rule", cats));
        await says("#cats", "Tribes! .* for 9 turns");
        await says("#cats", "1: ");
        await Said(t, server, cats, "alice 1");
        Assert.True(await Type(t, "/tribes next", cats));
        await says("#cats", @"1 wins with 1 vote\. .*Turn 2 of 9\.");

        // Nothing is said by itself, and no other game takes its place.
        Assert.Null(t.App.Extensions.Load("tribes", isPlugin: false));
        Assert.False(await Type(t, "/tribes next", cats));
        Assert.False(await Type(t, "/tribes vote", cats));
        Assert.True(await Type(t, "/tribes resume", cats));
        await says("#cats", @"Tribes goes on! .*Turn 2 of 9\.");
        if (!server.Received[^1].Contains("Turn 2 of 9. 1: ", StringComparison.Ordinal))
        {
            await says("#cats", "1: ");
        }

        Assert.False(await Type(t, "/tribes resume", cats));
        Assert.True(await Type(t, "/tribes pause", cats));
        await says("#cats", @"The game stops for now, and can go on later\.$");
        Assert.True(await Type(t, "/tribes stop", cats));
        Assert.False(await Type(t, "/tribes resume", cats));

        // When everyone leads their own, it needs everyone.
        Assert.True(await Type(t, "/tribes together 9", cats));
        await says("#cats", "Tribes! Everyone leads their own people");
        await Said(t, server, cats, "alice in");
        Assert.True(await Type(t, "/tribes next", cats));
        await says("alice", "Tribes in #cats: You lead the people of ");
        Assert.True(await Type(t, "/tribes pause", cats));
        await server.Send(":alice!a@h PART #cats");
        await Until(t, () => cats.People.Count == 3, "alice to leave");
        Assert.False(await Type(t, "/tribes resume", cats));
        Assert.Contains("alice isn't here now", Last(t), StringComparison.Ordinal);
        await server.Send(":alice!a@h JOIN #cats");
        await Until(t, () => cats.People.Count == 4, "alice to come back");
        Assert.True(await Type(t, "/tribes resume", cats));
        await says("#cats", ".*alice, say \"in\" within 60 seconds|The game stops for now");
        await Said(t, server, cats, "alice in");
        await says("alice", @"Tribes in #cats: .*1: ");
        Assert.True(await Type(t, "/tribes stop", cats));
        Assert.False(await Type(t, "/tribes resume", cats));
    }));

    /// <summary>What a big people loses when a few soldiers come, and what whoever wins against one gets.</summary>
    [Fact]
    public void Fights_in_tribes_are_as_big_as_who_takes_part() => OneThread.Run(async () =>
    {
        Assert.Equal("[true,true,true]", await InTribes("""
            store.set = () => {};
            random = () => 0.5;
            const after = soldiers => {
              game = newGame();
              game.soldiers = soldiers;
              const [them] = game.rivals;
              Object.assign(them, { power: 100, towns: 5 });
              choicesOf(game).find(c => c.key === `attack ${them.name}`).run();
              return them.power;
            };
            const [few, many] = [after(2), after(40)];
            return [few > 98, many < few, many >= 90];
            """));
        Assert.Equal("[\"*\",true,true]", await InTribes("""
            store.set = () => {};
            random = () => 0.5;
            game = newGame();
            const [them] = game.rivals;
            Object.assign(them, { power: 1, towns: 1 });
            game.soldiers = 50;
            game.works["the Great Library"] = them.name;
            const before = incomeOf(game).knowledge;
            const news = choicesOf(game).find(c => c.key === `attack ${them.name}`).run();
            return [game.works["the Great Library"], news.includes("The Great Library is yours now."), incomeOf(game).knowledge > before];
            """));
    });

    [Fact]
    public void Tribes_checks_the_rest_of_a_kept_game() => OneThread.Run(async () =>
        Assert.Equal("[true,[]]", await InTribes("""
            const old = newGame();
            for (const key of ["story", "greats", "seen"]) delete old[key];
            const broken = [{ story: null }, { story: [null] }, { story: [{ text: 3 }] },
              { greats: {} }, { greats: [null] }, { greats: [{ kind: "gone", name: "Joe", until: 3 }] },
              { seen: [] }, { seen: { hills: "far", forest: 1, sea: 0 } }, { rivals: [null] },
              { rivals: [{ name: "foxes" }] }, { rivals: [{ ...newGame().rivals[0], name: 7 }] }];
            return [fitting(old) !== null, broken.filter(part => fitting({ ...newGame(), ...part }) !== null).map(part => Object.keys(part)[0])];
            """)));

    [Theory]
    [InlineData("4 wood and 2 libraries")]
    [InlineData("You lose 1 archer and 1 rider.")]
    [InlineData("Your wells help.")]
    [InlineData("Throw food overboard")]
    public void Tribes_names_the_buildings_and_the_people_lost(string expected) => OneThread.Run(async () =>
    {
        var result = await InTribes("""
            const g = Object.assign(newGame(), { food: 0, wood: 10, library: 2, soldiers: 0, archers: 2, riders: 2, disaster: { isReady: false } });
            const damage = dangers.volcano.comes(g);
            const fight = attack(g, { name: "the foxes", towns: 2, power: 900 });
            g.disaster.isReady = true;
            return [damage, fight, dangers.drought.comes(g), questions.storm.answers(g)[0][0]];
            """);
        Assert.Contains(expected, result, StringComparison.Ordinal);
        Assert.DoesNotContain("0 food", result, StringComparison.Ordinal);
    });

    /// <summary>What is missing is told before the user tries, and what is kept has to be whole.</summary>
    [Fact]
    public void Tribes_tells_what_something_needs_and_leaves_out_broken_games() => OneThread.Run(async () =>
        Assert.Equal("[true,true,true,[null,null,null],0]", await InTribes("""
            store.set = () => {};
            random = () => 0.5;
            game = newGame();
            Object.assign(game, { people: 3, soldiers: 1, wood: 90, food: 90 });
            const text = key => rowsOf(game).find(r => r.key.startsWith(key)).text;
            const needs = [text("town").endsWith(". Needs 4 people"), text("attack").endsWith(". Needs 2 soldiers")];
            const whole = JSON.parse(JSON.stringify(newGame()));
            return [...needs, fitting(whole) !== null, [{ ...whole, towns: [] }, { ...whole, food: null }, { ...whole, rivals: 3 }].map(fitting), kept.length];
            """)));

    /// <summary>A gift given five times would only cost gold. And what is found out while doing something again isn't left out.</summary>
    [Fact]
    public void Doing_it_again_in_tribes_wastes_nothing_and_keeps_once() => OneThread.Run(async () =>
        Assert.Equal("[[-1,193,true],[true,1],[5,2]]", await InTribes("""
            random = () => 0.99;
            const find = key => choicesOf(game).find(c => c.key === key);
            start("mixed", "normal", { happiness: true });
            const [one, other] = game.rivals;
            Object.assign(game, { gold: 200, wood: 90, food: 300, knowledge: -500 });
            Object.assign(one, { mood: -3, coming: 2, character: "loyal" });
            repeat(find(`gift ${one.name}`), 5);
            const gift = [one.mood, game.gold, game.news.includes("Their soldiers go home.")];
            game.gold = 100;
            Object.assign(other, { mood: 0, deals: 1, character: "peaceful" });
            repeat(find(`trade ${other.name}`), 5);
            const trade = [game.news.includes(", once. You know them better now: they are peaceful. They only attack those who are at war with them."), other.deals - 1];
            let many = 0;
            const set = store.set;
            store.set = (...what) => { many++; set(...what); };
            const before = game.turn;
            repeat(find("wood"), 5);
            return [gift, trade, [game.turn - before, many]];
            """, "tribes.events off")));

    [Fact]
    public void A_trade_route_lasts_until_anger_or_an_attack() => OneThread.Run(async () =>
        Assert.Equal("[true,false,false]", await InTribes("""
            random = () => 0.5;
            return [[-1, 0], [-2, 0], [0, 2]].map(([mood, coming]) => {
              const g = game = newGame("mixed", "normal", [], { routes: true });
              const [r] = g.rivals;
              Object.assign(r, { mood, coming, truce: 99, hasRoute: true });
              act(choicesOf(g).find(c => c.key === "food"));
              return r.hasRoute;
            });
            """, "tribes.events off")));

    [Fact]
    public void Town_names_leave_the_counts_and_the_news_intact_after_undo() => OneThread.Run(async () =>
        Assert.Equal("[true,true,true,true,true,true,true,true,\"\",\"\",\"Old Mill\",\"Old Mill has 3 food.\"]", await InTribes("""
            start("mixed", "normal", {});
            const from = game.towns[0];
            const refused = ["3", "Food", "wood", "SOLDIERS", "libraries", "Part", "parts", "ship"].map(n => Boolean(callTown(game, from, n)));
            game.news = `${from} has 3 food.`;
            act(choicesOf(game).find(c => c.key === "food"));
            return [...refused, callTown(game, from, "Old Mill"), undo(), game.towns[0], game.news];
            """)));

    [Fact]
    public void A_longer_game_takes_longer_to_learn_except_in_an_old_save() => OneThread.Run(async () =>
        Assert.Equal("[7,14,27,51,27]", await InTribes("""
            const cost = g => skillCost(fitting(JSON.parse(JSON.stringify(g))), "pottery");
            const g = newGame();
            const costs = [40, 80, 160, 300].map(turns => cost({ ...g, turns }));
            const { longLearning, ...old } = g;
            return [...costs, cost({ ...old, turns: 300 })];
            """)));

    [Fact]
    public void The_other_peoples_of_tribes_use_the_games_chance() => OneThread.Run(async () =>
        Assert.Equal("[true,true]", await InTribes("""
            random = () => 0;
            const first = newGame().rivals[0].name;
            random = () => 0.999;
            return [first === peoples[1], newGame().rivals[0].name === peoples[0]];
            """)));

    private const string SixPlayers = """
            const kept = {};
            store.set = (key, value) => { kept[key] = JSON.stringify(value); };
            store.get = (key, usual) => key in kept ? JSON.parse(kept[key]) : usual;
            const [said, times, heard] = [[], [], []];
            applecat.after = time => times.push(time);
            applecat.stop = () => {};
            const network = { key: "n", nick: "me", isConnected: true, fold: n => n, same: (a, b) => a === b, whisper: async (n, m) => heard.push(m), find: () => place };
            const place = { key: "cats", name: "#cats", kind: "channel", network, person: nick => ({ account: nick }), say: m => { said.push(m); return true; }, print: m => heard.push(m) };
            applecat.network = () => network;
            const group = { place: "cats", network: "n", channel: "#cats", seconds: 10, turns: 25, folk: "mixed", level: "normal", votes: new Map(), offers: [], players: [], news: [], missed: 0, helped: 0, kind: "together", phase: "join" };
            groups.set("cats", group);
            ["me", "ann", "bob", "cat", "dan", "eve"].forEach(n => seat(group, n, n, n === "me"));
            begin(group);

            """;

    [Fact]
    public void A_turn_in_tribes_leaves_time_for_everyones_notice() => OneThread.Run(async () =>
        Assert.Equal("[40,true,40,40,true]", await InTribes(SixPlayers + """
            const told = () => said.join(" ").includes("With 6 players a turn has at least 40 seconds");
            const seen = [times.at(-1), told()];
            endRound(group);
            seen.push(times.at(-1));
            drop(group, true);
            said.length = 0;
            await resume(place);
            return [...seen, times.at(-1), told()];
            """)));

    [Fact]
    public void A_question_in_tribes_says_which_answer_it_will_take() => OneThread.Run(async () =>
        Assert.Equal("[true,true,true]", await InTribes(SixPlayers + """
            const me = group.players[0];
            me.game.question = { name: "flood" };
            heard.length = 0;
            giveChoices(group, me);
            const notice = heard[0];
            endRound(group);
            return [notice.includes("2: Build a dam."), notice.endsWith("Without an answer it is 2."), heard.some(m => m.includes("The dam holds."))];
            """, "tribes.events off")));

    [Fact]
    public void The_last_offer_in_tribes_is_a_careful_answer_that_can_be_given() => OneThread.Run(async () =>
        Assert.Equal("[]", await InTribes("""
            const wrong = [];
            const safe = { flood: "Build a dam", wolves: "Light big fires", bandits: "Give them 8 gold", storm: "Throw food overboard" };
            for (const name of Object.keys(questions)) {
              for (const have of [0, 20]) {
                const g = newGame();
                Object.assign(g, { food: have, gold: have, wood: have, question: { name, them: g.rivals[0].name } });
                const choice = offersOf(g).at(-1);
                const expected = have && safe[name] || answersOf(g).at(-1).text;
                if (!choice || problemOf(g, choice) || choice.text !== expected) wrong.push([name, have, choice?.text]);
              }
            }

            return wrong;
            """)));

    /// <summary>A town with another name is that everywhere, and nothing else is.</summary>
    [Fact]
    public void Another_name_for_a_town_of_tribes_changes_only_that_town() => OneThread.Run(async () =>
        Assert.Equal("[\"Catville,New Oakford,b\",\"You start New Oakford, and leave Catville. It has a farm.\",\"A town like b, and Catville\"]", await InTribes("""
            start("mixed", "normal", {});
            Object.assign(game, { towns: ["Oakford", "New Oakford", "x (1)"], news: "You start New Oakford, and leave Oakford. It has a farm." });
            game.story = [{ turn: 1, year: "1", text: "A town like x (1), and Oakford" }];
            callTown(game, "Oakford", "Catville");
            callTown(game, "x (1)", "b");
            return [game.towns.join(), game.news, game.story[0].text];
            """)));

    /// <summary>A kept game with something that this version doesn't know can still be opened, and words that aren't there are told of.</summary>
    [Fact]
    public void Tribes_opens_a_game_with_unknown_things_in_it() => OneThread.Run(async () =>
    {
        Assert.Equal("[null,null,null,\"\",null,\"mixed\",\"normal\",true]", await InTribes("""
            const with_ = more => fitting(JSON.parse(JSON.stringify({ ...newGame(), ...more })));
            const odd = with_({ question: { name: "gone" }, disaster: { kind: "fog", turns: 3 }, rule: "emperor", lesson: 99, folk: "constructor", level: "huge" });
            const nobody = with_({ question: { name: "child", them: "nobody" } });
            return [odd.question, nobody.question, odd.disaster, odd.rule, odd.lesson, odd.folk, odd.level, rowsOf(odd).length > 5 && adviceText(odd) !== "" && statusOf(odd) !== ""];
            """));
        await using var t = App();
        Install(t, "tribes");
        Assert.False(await Type(t, "/tribes new constructor"));
        Assert.False(await Type(t, "/tribes vote constructor"));
        Assert.Empty(t.Failures);
    });

    /// <summary>In a short game nobody can do much, and that goes for the other peoples too.</summary>
    [Fact]
    public void Other_peoples_in_tribes_are_no_further_in_a_short_game() => OneThread.Run(async () =>
        Assert.Equal("[true,true]", await GameOfTribes("""
            store.set = () => {};
            const perCall = 4;
            const points = turns => {
              let all = 0;
              for (let i = 0; i < perCall; i++) {
                const g = Object.assign(newGame("mixed", "hard"), { turns, food: 9999, soldiers: 9999 });
                while (g.turn <= 25) {
                  endTurn(g);
                }

                all += Math.max(...g.rivals.map(theirScore));
              }

              return all;
            };
            let shortTotal = 0, usualTotal = 0, games = 0;
            applecat.command("look", (_, where) => {
              shortTotal += points(25);
              usualTotal += points(80);
              games += perCall;
              if (games < 40) {
                where.print("more turns");
                return;
              }

              const [short, usual] = [shortTotal / 40, usualTotal / 40];
              where.print(`known ${JSON.stringify([short > 20, Math.abs(short - usual) < usual * 0.35])}`);
            });
            """, 10)));

    /// <summary>All choose at the same time, so nobody may be better off for who joined first.</summary>
    [Fact]
    public void Everyone_in_tribes_has_the_same_chances() => OneThread.Run(async () =>
    {
        const string Together = """
            const said = [];
            const real = applecat.after;
            const breathe = () => new Promise(done => real(0, done));
            applecat.after = () => 0;
            applecat.stop = () => {};
            const place = { name: "#cats", key: "cats", person: () => ({}), say: m => { said.push(m); return true; }, print: () => {}, network: { nick: "me", same: (one, other) => one === other, whisper: async (_, m) => said.push(m) } };
            applecat.network = () => ({ isConnected: true, nick: "me", find: () => place });
            const group = { place: "cats", network: "n", channel: "#cats", seconds: 30, turns: 25, folk: "mixed", level: "normal", votes: new Map(), offers: [], players: [], news: [], missed: 0, helped: 0, kind: "together", phase: "join" };
            groups.set("cats", group);
            ["ann", "bob"].forEach(n => seat(group, n, n, false));
            begin(group);
            const [ann, bob] = group.players;
            const choose = (player, key) => { player.offers = [choicesOf(player.game).find(c => c.key === key)]; player.vote = 0; };

            """;

        // Both build the same great work, and it isn't always the same one who gets it.
        Assert.Equal("[true,true,true]", await InTribes(Together + """
            const work = "the Great Library";
            const first = new Set();
            let isTold = true;
            for (let i = 0; i < 60; i++) {
              await breathe();
              for (const p of [ann, bob]) {
                Object.assign(p.game, { skills: ["writing"], wood: 200, gold: 200, food: 200, works: {}, turn: 2, question: null });
                choose(p, `work ${work}`);
              }

              said.length = 0;
              endRound(group);
              const [winner, other] = has(ann.game, work) ? [ann, bob] : [bob, ann];
              first.add(winner.nick);
              isTold &&= !has(other.game, work) && said.some(m => m.includes(`The people of ${winner.nick} were faster with ${work}.`));
            }

            return [first.size === 2, isTold, isOn(group)];
            """));

        // Two ships in the same turn are two winners.
        Assert.Equal("[true,false]", await InTribes(Together + """
            [ann, bob].forEach(p => { p.game.ship = shipParts; choose(p, "food"); });
            endRound(group);
            return [/The ships of ann and bob fly to the stars\. The game is over\. ann and bob win!/.test(said.at(-1)), isOn(group)];
            """));

        // Every town has a name of its own, whoever builds it.
        Assert.Equal("[true]", await InTribes(Together + """
            for (let i = 0; i < 12; i++) {
              await breathe();
              for (const p of [ann, bob]) {
                Object.assign(p.game, { people: 9, wood: 300, food: 300, question: null });
                step(p.game, choicesOf(p.game).find(c => c.key === "town"), true);
              }
            }

            const all = [...ann.game.towns, ...bob.game.towns];
            return [all.length > 20 && new Set(all).size === all.length];
            """));

        // Someone who left can't be traded with any more, and their choice is told.
        Assert.Equal("[true]", await InTribes(Together + """
            seat(group, "cid", "cid", false);
            const cid = group.players.at(-1);
            cid.game.turn = ann.game.turn;
            Object.assign(ann.game, { wood: 50 });
            ann.offers = [withOthers(group, ann).find(c => c.other === cid)];
            ann.vote = 0;
            choose(bob, "food");
            group.players = [ann, bob];
            endRound(group);
            return [said.some(m => m.includes("cid isn't in the game any more."))];
            """));
    });

    /// <summary>A connection that is gone for a moment doesn't end a game, and one that stays away does so with a word.</summary>
    [Fact]
    public void Tribes_waits_for_the_connection() => OneThread.Run(async () =>
        Assert.Equal("[true,0,true,\"I was away for a moment, and the game goes on. There are 30 seconds from now.\",30,false,\"The game of Tribes in #cats is over, because you aren't there any more.\"]", await InTribes("""
            const [said, printed, timers] = [[], [], []];
            applecat.after = (time, run) => timers.push({ time, run });
            applecat.stop = () => {};
            let isConnected = true;
            const place = { name: "#cats", key: "cats", person: () => ({}), say: m => { said.push(m); return true; }, print: m => printed.push(m) };
            applecat.network = () => ({ isConnected, nick: "me", find: () => place });
            const group = { place: "cats", network: "n", channel: "#cats", seconds: 30, turns: 25, folk: "mixed", level: "normal", votes: new Map(), offers: [], players: [], news: [], missed: 0, helped: 0, kind: "vote", game: newGame() };
            groups.set("cats", group);
            askAll(group, []);
            const next = () => timers.pop().run();
            isConnected = false;
            said.length = 0;
            next();
            next();
            const seen = [isOn(group), said.length];
            isConnected = true;
            next();
            seen.push(isOn(group), said[0], timers.at(-1).time);
            isConnected = false;
            for (let i = 0; i < 20 && timers.length > 0 && isOn(group); i++) {
              next();
            }

            return [...seen, isOn(group), printed[0]];
            """)));

    /// <summary>Games from the first version, and a game with a channel that goes on under another nick.</summary>
    [Fact]
    public void Tribes_goes_on_with_what_was_kept_before() => OneThread.Run(async () =>
    {
        Assert.Equal("[true,\"foxes\",[],false,0]", await InTribes("""
            const { story, joy, hasArmy, archers, riders, land, seen, wars, ...old } = newGame();
            const g = fitting({ ...old, works: { "the Great Library": "you", "the Lighthouse": "foxes" } });
            return [has(g, "the Great Library"), g.works["the Lighthouse"], g.story, g.hasArmy, g.riders];
            """));
        Assert.Equal("[true,\"the people of you\",\"*\",true,true,30]", await InTribes("""
            const kept = {};
            store.set = (key, value) => { kept[key] = JSON.stringify(value); };
            store.get = (key, usual) => key in kept ? JSON.parse(kept[key]) : usual;
            applecat.after = () => 0;
            applecat.stop = () => {};
            const network = { key: "n", nick: "me", isConnected: true, fold: n => n.toLowerCase(), same: (one, other) => one === other, whisper: async () => true, find: () => place };
            const place = { key: "cats", name: "#cats", kind: "channel", network, person: () => ({}), say: () => true, print: () => {} };
            applecat.network = () => network;
            const group = { place: "cats", network: "n", channel: "#cats", seconds: 30, turns: 25, folk: "mixed", level: "normal", votes: new Map(), offers: [], players: [], news: [], missed: 0, helped: 0, kind: "together", phase: "join" };
            groups.set("cats", group);
            seat(group, "me", "me", true);
            seat(group, "ann", "ann", false);
            begin(group);
            const work = "the Great Library";
            group.players[0].game.works[work] = mine;
            group.players[1].game.works[work] = peopleOf("me");
            keepGroup(group);
            drop(group, true);
            network.nick = "you";
            resume(place);
            takeChoice(groups.get("cats"), { text: "in", key: "ann", nick: "ann" });
            const [you, ann] = groups.get("cats").players;
            // Every town still gets a name of its own.
            for (let i = 0; i < 14; i++) {
              for (const p of [you, ann]) {
                p.game.towns.push(freeName(p.game));
              }
            }

            const towns = [...you.game.towns, ...ann.game.towns];
            return [you.nick === "you", ann.game.works[work], you.game.works[work], has(you.game, work), new Set(towns).size === towns.length, towns.length];
            """));
    });

    /// <summary>A program with windows, which answers every question the same way.</summary>
    private sealed class Windows : IClientActions
    {
        private readonly HashSet<ListContent> _known = [];

        public IReadOnlyList<ClientAction> Actions => [];

        public string Input { get; set; } = "";

        public ListContent? Shown { get; private set; }

        public bool Can(ClientAbility ability) => true;

        public string? Bind(string action, string? keys) => null;

        public bool ShowList(ListContent list)
        {
            // There can be two lists, and one can be shown again after the other.
            Shown = list;
            if (_known.Add(list))
            {
                list.Closing += list.WasClosed;
            }

            list.Opened();
            return true;
        }
    }

    /// <summary>The words are the same with colors and without, as many people listen to a channel.</summary>
    [Fact]
    public void Choices_of_tribes_can_be_seen_in_color() => OneThread.Run(() => WithTribes(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/set tribes.colors on", cats));
        Assert.True(await Type(t, "/tribes vote 5", cats));
        await says("#cats", "Tribes! ");
        await says("#cats", "\u000300,021: [^\u000f]+\\.\u000f \u000301,072: [^\u000f]+\\.\u000f \u000300,033: [^\u000f]+\\.\u000f Say 1, 2 or 3\\.");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.EndsWith(". Say 1, 2 or 3.", StringComparison.Ordinal) && !l.PlainText.Contains('\u000f', StringComparison.Ordinal)), "the same words");
        Assert.True(await Type(t, "/tribes stop", cats));
        await says("#cats", @"The game was stopped\.");
        Assert.DoesNotContain(t.Listener.Said, s => s.Contains('\u0003', StringComparison.Ordinal));
    }));
}

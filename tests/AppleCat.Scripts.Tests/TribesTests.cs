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

        await Type(t, "/look");
        await Until(t, () => t.Failures.Count > 0 || Last(t).StartsWith("known", StringComparison.Ordinal), "the answer");
        Assert.Empty(t.Failures);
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
        const anything = () => pick(choicesOf(game).filter(c => missing(game, c.costs).length === 0 && (c.key !== "town" || game.people >= 4) && (!c.key.startsWith("attack") || game.soldiers >= 2)));
        const play = how => {
          game = Object.assign(newGame(), { level: LEVEL });
          for (let i = 0; i < 3000 && !game.over; i++) {
            const problem = act(how());
            if (problem || goods.some(kind => game[kind] < 0) || game.people < 0 || game.soldiers < 0) {
              throw new Error(problem || JSON.stringify(game));
            }
          }

          return game;
        };

        """;

    /// <summary>Whoever plays, and however: nothing is ever below 0, and it comes to an end.</summary>
    [Theory]
    [InlineData("easy", "thinks")]
    [InlineData("normal", "thinks")]
    [InlineData("hard", "thinks")]
    [InlineData("normal", "anything")]
    [InlineData("hard", "anything")]
    [InlineData("normal", "fights")]
    [InlineData("hard", "() => can(\"food\") ?? choicesOf(game).at(-1)")]
    public void Every_game_of_tribes_comes_to_an_end(string level, string how) => OneThread.Run(async () =>
    {
        Assert.Equal("[true,true,true,true]", await InTribes(Players(level) + $$"""
            store.set = () => {};
            const g = play({{how}});
            return [
              ["stars", "alone", "time", "lost"].includes(g.over),
              g.turn <= g.turns + 1,
              rowsOf(g).length === 9 && rowsOf(g).every(r => !r.choice),
              /point/.test(g.news),
            ];
            """));
    });

    [Fact]
    public void Who_plays_tribes_well_gets_to_the_stars() => OneThread.Run(async () =>
    {
        Assert.Equal("[\"stars\",1,true]", await InTribes(Players("normal") + """
            store.set = () => {};
            const g = play(thinks);
            return [g.over, rankOf(g), g.news.includes("Your ship flies to the stars. You win!")];
            """));

        // Whoever does nothing but gather food is last, or loses their only town before the end.
        Assert.Equal("[4,true]", await InTribes(Players("normal") + """
            store.set = () => {};
            const g = play(() => can("food") ?? choicesOf(game).at(-1));
            return [rankOf(g), g.over === "lost" || (g.over === "time" && g.news.includes("You are number 4 of 4."))];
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
        Assert.False(await Type(t, "/tribes undo"));
        Assert.True(await Type(t, "/tribes status"));
        Assert.StartsWith("Turn 3 of 80,", Last(t), StringComparison.Ordinal);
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
        Assert.Equal("[8,[],0]", await InTribes("""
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
            const place = { name: "#cats", key: "cats", person: () => ({}), say: m => { said.push(m); return true; }, print: () => {}, network: { send: (_, to, m) => said.push(m) } };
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
        Assert.Equal("[[\"new mixed\",\"new farmers\",\"new traders\",\"new builders\",\"new scholars\",\"new fighters\",\"level\",\"undo\",\"ended\"],true,true,true,true,false,false,true,80]", await InTribes("""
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

        // As after a restart, with a game from before there were peoples to choose.
        t.App.Extensions.Unload(t.App.Extensions.Find("tribes")!);
        Assert.Null(t.App.Extensions.Load("tribes", isPlugin: false));
        Assert.True(await Type(t, "/tribes"));
        await Until(t, () => program.Shown is { IsOpen: true }, "the window");
        var list = program.Shown!;
        ListEntry Row(string key) => list.Rows.First(r => r.Key == key);
        void Enter(string key) => list.Use(list.Buttons[0], [Row(key)]);
        Assert.Equal(["new mixed", "new farmers", "new traders", "new builders", "new scholars", "new fighters", "level", "ended"], list.Rows.Select(r => r.Key));
        await Until(t, () => t.Listener.Said.Count > 0 && Last(t).StartsWith("The game is over. Choose who you lead next", StringComparison.Ordinal), "what to do");

        // How hard it is changes in its row, and Enter on a people starts at once.
        Enter("level");
        Assert.Equal("How hard it will be: hard. Enter changes it", Row("level").Text);
        Enter("level");
        Assert.Equal("How hard it will be: easy. Enter changes it", Row("level").Text);
        Enter("new farmers");
        await Until(t, () => list.IsOpen && list.Rows.Any(r => r.Key == "food"), "the new game");
        Assert.True(await Type(t, "/tribes status"));
        Assert.Contains("You lead farmers", Last(t), StringComparison.Ordinal);
        Enter("food");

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

    /// <summary>In a short game nobody can do much, and that goes for the other peoples too.</summary>
    [Fact]
    public void Other_peoples_in_tribes_are_no_further_in_a_short_game() => OneThread.Run(async () =>
        Assert.Equal("[true,true]", await InTribes("""
            store.set = () => {};
            const points = turns => {
              let all = 0;
              for (let i = 0; i < 40; i++) {
                const g = Object.assign(newGame("mixed", "hard"), { turns, food: 9999, soldiers: 9999 });
                while (g.turn <= 25) {
                  endTurn(g);
                }

                all += Math.max(...g.rivals.map(theirScore));
              }

              return all / 40;
            };
            const [short, usual] = [points(25), points(80)];
            return [short > 20, Math.abs(short - usual) < usual * 0.35];
            """)));

    /// <summary>All choose at the same time, so nobody may be better off for who joined first.</summary>
    [Fact]
    public void Everyone_in_tribes_has_the_same_chances() => OneThread.Run(async () =>
    {
        const string Together = """
            const said = [];
            applecat.after = () => 0;
            applecat.stop = () => {};
            const place = { name: "#cats", key: "cats", person: () => ({}), say: m => { said.push(m); return true; }, print: () => {}, network: { send: (_, to, m) => said.push(m) } };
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
        Assert.Equal("[true,0,true,\"I was away for a moment, and the game goes on. There are 30 seconds from now.\",30,false,\"The game of tribes in #cats is over, since you aren't there any more.\"]", await InTribes("""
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

    /// <summary>The notices to the players are hidden from the user, and nothing else that begins like them.</summary>
    [Fact]
    public void Only_the_notices_of_a_game_of_tribes_are_hidden() => OneThread.Run(async () =>
        Assert.Equal("[true,true,false,false]", await InTribes("""
            return ["Tribes in #cats: 1: Gather food.", "Tribes in ##my-cats: hello", "Tribes in general are nice", "Tribes in the north: who knows?"].map(text => isWhisper.test(text));
            """)));

    /// <summary>A program with windows, which answers every question the same way.</summary>
    private sealed class Windows : IClientActions
    {
        public IReadOnlyList<ClientAction> Actions => [];

        public string Input { get; set; } = "";

        public ListContent? Shown { get; private set; }

        public bool Can(ClientAbility ability) => true;

        public string? Bind(string action, string? keys) => null;

        public bool ShowList(ListContent list)
        {
            if (Shown != list)
            {
                Shown = list;
                list.Closing += list.WasClosed;
            }

            list.Opened();
            return true;
        }
    }
}

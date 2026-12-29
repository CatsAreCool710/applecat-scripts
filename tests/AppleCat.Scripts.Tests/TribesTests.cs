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

using AppleCat.Core.Tests;

namespace AppleCat.Scripts.Tests;

public sealed partial class ScriptTests
{
    /// <summary>What a piece of tribes gives, as JSON.</summary>
    private async Task<string> InTribes(string run)
    {
        await using var t = App();
        Install(t, "tribes", $$"""
            applecat.command("look", async (_, where) => where.print(`known ${JSON.stringify(await (async () => { {{run}} })())}`));
            """);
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
          return skill
            ?? (danger && can(`gift ${danger.name}`))
            ?? (danger && can("soldiers"))
            ?? (food < 4 ? can("farm") ?? can("buy food") ?? can("food") : null)
            ?? can("ship") ?? can("library")
            ?? (game.farm < 2 * game.towns.length ? can("farm") : null)
            ?? can("market") ?? can("town") ?? can("workshop")
            ?? (game.soldiers < game.turn / 6 ? can("soldiers") : null)
            ?? can("farm") ?? can("wall")
            ?? (game.gold < 20 ? game.rivals.map(r => can(`trade ${r.name}`)).find(c => c) : null)
            ?? can(game.food < game.wood ? "food" : "wood");
        };
        const fights = () => {
          const weak = game.rivals.find(r => strengthOf(game) > homeOf(r) * 1.3);
          return ["bronze", "iron", "stonework", "gunpowder", "pottery"].map(s => can(`learn ${s}`)).find(c => c)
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
    [InlineData("hard", "() => can(\"food\")")]
    public void Every_game_of_tribes_comes_to_an_end(string level, string how) => OneThread.Run(async () =>
    {
        Assert.Equal("[true,true,true,true]", await InTribes(Players(level) + $$"""
            store.set = () => {};
            const g = play({{how}});
            return [
              ["stars", "alone", "time", "lost"].includes(g.over),
              g.turn <= g.turns + 1,
              rowsOf(g).length === 3 && rowsOf(g).every(r => !r.choice),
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

        // Whoever does nothing but gather food is last.
        Assert.Equal("[\"time\",4,true]", await InTribes(Players("normal") + """
            store.set = () => {};
            const g = play(() => can("food"));
            return [g.over, rankOf(g), g.news.includes("You are number 4 of 4.")];
            """));
    });

    [Fact]
    public void Tribes_can_be_played_with_commands_and_goes_on_later() => OneThread.Run(async () =>
    {
        await using var t = App();
        const string Fixed = "\nrandom = () => 0.5;\n";
        Install(t, "tribes", Fixed);
        Assert.True(await Type(t, "/set tribes.events off"));
        foreach (var wrong in new[] { "status", "peoples", "last", "do gather food", "what", "do" })
        {
            Assert.False(await Type(t, "/tribes " + wrong));
        }

        Assert.True(await Type(t, "/tribes"));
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

        // It is still there when the script is loaded again.
        Assert.Null(t.App.Extensions.Load("tribes", isPlugin: false));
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
        Assert.Equal("[true,true,0,true]", await InTribes("""
            store.set = () => {};
            game = newGame();
            const [fox] = game.rivals = [{ ...game.rivals[0], mood: -3, power: 40 }];
            const turn = () => act(choicesOf(game).find(c => c.key === "food"));
            random = () => 0.13;
            turn();
            const isTold = game.news.includes("gather soldiers to attack you in 2 turns");
            random = () => 0.5;
            turn();
            const isNear = game.news.includes("come next turn");
            game.gold = 50;
            act(choicesOf(game).find(c => c.key.startsWith("gift")));
            return [isTold, isNear, fox.coming, game.news.includes("Their soldiers go home.")];
            """));

        // Without one, a town is lost, or everything with the last people.
        Assert.Equal("[1,3,2,\"lost\",true]", await InTribes("""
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
            Object.assign(fox, { mood: -5, power: 100, coming: 1 });
            Object.assign(game, { farm: 0, food: 0 });
            act(choicesOf(game).find(c => c.key === "wood"));
            return [towns, farms, left, game.over, game.news.includes("Your last people leave One.")];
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
}

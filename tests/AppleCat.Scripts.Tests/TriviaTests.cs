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
    [InlineData("/trivia", "^A quiz is held in a channel$")]
    [InlineData("/trivia add What is this?", "^Usage")]
    public void What_trivia_cannot_do_is_told(string typed, string expected) => Commands_answer("trivia", typed, expected, isDone: false);

    [Theory]
    [InlineData("trivia", "points", "points['here']")]
    [InlineData("unscramble", "points", "points['here']")]
    [InlineData("wordchain", "kept", "kept['here'].points")]
    public void Points_count_for_any_nick(string game, string all, string place) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        var kept = game == "wordchain" ? """{ longest: 3, points: old }""" : "old";
        Install(t, game, $$$"""
            applecat.command("give", (_, where) => {
              const old = JSON.parse('{"__proto__":{"nick":"__proto__","points":2},"ann":{"nick":"ann","points":1}}');
              store.set("{{{all}}}", { here: {{{kept}}} });
              {{{all}}} = store.get("{{{all}}}");
              upgrade();
              const scores = {{{place}}};
              scores["__proto__"] = { nick: "__proto__", points: scores["__proto__"].points + 1 };
              store.set("{{{all}}}", {{{all}}});
              {{{all}}} = store.get("{{{all}}}");
              upgrade();
              const fresh = bare();
              fresh["__proto__"] = { nick: "__proto__", points: 1 };
              where.print(`${ranked({{{place}}})}; ${ranked(fresh)}`);
            });
            """);
        Assert.True(await Type(t, "/give", cats));
        Assert.Equal("__proto__ 3, ann 1; __proto__ 1", Last(t));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void A_quiz_is_played() => OneThread.Run(async () =>
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server);
        Install(t, "trivia", """
            const usual = applecat.after;
            applecat.after = (time, run) => usual(time > 5 ? 3 : 0.01, run);
            questions.splice(0, questions.length, "Which pet purrs? = The Cat | Kitty");
            """);
        await t.Network.ConnectAsync();
        await server.Accept();
        await server.Expect("JOIN");
        await server.Send(":me!u@h JOIN #cats", ":s 353 me = #cats :@me alice bob", ":s 366 me #cats :End");
        await Until(t, () => t.Network.Find("#cats")?.People.Count == 3, "the channel");
        var cats = t.Conversation("#cats");
        t.App.Current = cats;
        async Task Says(string expected)
        {
            var next = server.Expect("PRIVMSG");
            await Until(t, () => next.IsCompleted, expected);
            Assert.EndsWith(":" + expected, await next, StringComparison.Ordinal);
        }

        Assert.False(await Type(t, "/trivia stop", cats));
        Assert.False(await Type(t, "/trivia scores", cats));
        Assert.False(await Type(t, "/trivia 0", cats));
        Assert.False(await Type(t, "/trivia what", cats));
        Assert.True(await Type(t, "/trivia 1", cats));
        await Says("Quiz time! 1 question, 30 seconds for each. Just say the answer: the first right one gets the point.");
        await Says("Question 1 of 1: Which pet purrs?");
        Assert.False(await Type(t, "/trivia", cats));
        await server.Send(":bob!b@h PRIVMSG #cats :a dog", ":alice!a@h PRIVMSG #cats :A CÁT!", ":bob!b@h PRIVMSG #cats :cat");
        await Says("alice is right: The Cat. That's 1 point.");
        await Says("That was the last question. Points: alice 1.");

        // Nobody knows it this time.
        Assert.True(await Type(t, "/trivia 1", cats));
        await Says("Quiz time! 1 question, 30 seconds for each. Just say the answer: the first right one gets the point.");
        await Says("Question 1 of 1: Which pet purrs?");
        await Says("Time's up. The answer was: The Cat.");
        await Says("That was the last question. Nobody got a point.");
        Assert.True(await Type(t, "/trivia scores", cats));
        await Says("Most points in #cats: alice 1.");

        Assert.True(await Type(t, "/trivia add What is 2 + 2 = ? = 4 | four", cats));
        Assert.Equal("Added. There is 1 question of your own", Last(t));
        Assert.True(await Type(t, "/trivia", cats));
        await Says("Quiz time! 2 questions, 30 seconds for each. Just say the answer: the first right one gets the point.");
        Assert.True(await Type(t, "/trivia stop", cats));
        var stopped = server.Expect("PRIVMSG");
        await Until(t, () => stopped.IsCompleted, "the end");
        Assert.False(await Type(t, "/trivia stop", cats));
    });

    [Fact]
    public void Every_question_of_the_quiz_has_an_answer()
    {
        var text = File.ReadAllText(PathOf("trivia", "trivia.js"));
        var questions = text.Split("const questions = `")[1].Split('`')[0].Trim().Split('\n');
        Assert.True(questions.Length > 50);
        Assert.All(questions, q => Assert.Matches(@"^[A-Z].+\? = \S.*$", q));
        Assert.Equal(questions.Length, questions.Distinct().Count());
    }
}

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
    [InlineData("/trivia", "^/trivia is for channels$")]
    [InlineData("/trivia add What is this?", "^Usage")]
    public void What_trivia_cannot_do_is_told(string typed, string expected) => Commands_answer("trivia", typed, expected, isDone: false);

    [Theory]
    [InlineData("trivia", "points", "old")]
    [InlineData("unscramble", "points", "old")]
    [InlineData("wordchain", "kept", "{ longest: 3, points: old }")]
    public void Points_count_for_any_nick_and_stay_with_an_update(string game, string key, string kept) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, game, $$$"""
            applecat.command("before", (_, where) => {
              const old = JSON.parse('{"__proto__":{"nick":"__proto__","points":2},"ann":{"nick":"ann","points":1}}');
              store.set("{{{key}}}", { [where.key]: {{{kept}}} });
            });
            """);
        Assert.True(await Type(t, "/before", cats));
        t.App.Extensions.Unload(t.App.Extensions.Find(game)!);
        Install(t, game, "applecat.current.constructor.prototype.say = async function (text) { this.print(text); return true; };");
        Assert.True(await Type(t, $"/{game} scores", cats));
        Assert.Contains("__proto__ 2, ann 1", Last(t), StringComparison.Ordinal);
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
        Assert.Equal("Added: What is 2 + 2 = ? = 4 | four. There is 1 question of your own", Last(t));
        Assert.True(await Type(t, "/trivia", cats));
        await Says("Quiz time! 2 questions, 30 seconds for each. Just say the answer: the first right one gets the point.");
        var question = server.Expect("PRIVMSG");
        await Until(t, () => question.IsCompleted, "the first of two questions");
        Assert.StartsWith("PRIVMSG #cats :Question 1 of 2: ", await question, StringComparison.Ordinal);
        Assert.True(await Type(t, "/trivia stop", cats));
        await Says("The quiz was stopped. Nobody got a point.");
        Assert.False(await Type(t, "/trivia stop", cats));
    });

    [Theory]
    [InlineData("minutes", "1,440")]
    [InlineData("minutes", "1440 minutes")]
    [InlineData("minutes", "one thousand four hundred and forty")]
    [InlineData("degrees", "360 degrees")]
    [InlineData("degrees", "three hundred sixty")]
    [InlineData("degrees", "three hundred and sixty")]
    public void A_number_in_trivia_can_be_said_in_words(string which, string said) => WithGame("trivia", async (t, cats, game, answer, taken) =>
    {
        await answer();
        await Js(t, cats, $"rigGame().asked = parse(questions.find(q => q.startsWith('How many {which} ')))");
        t.Network.Handle(In("#cats", "alice", "360 days"));
        Assert.Equal(0, await taken());
        t.Network.Handle(In("#cats", "alice", said));
        Assert.Equal(1, await taken());
    });

    [Theory]
    [InlineData("360")]
    [InlineData("360 degrees")]
    public void Trivia_still_takes_the_exact_answer_with_a_unit(string written) => WithGame("trivia", async (t, cats, game, answer, taken) =>
    {
        await answer();
        await Js(t, cats, $"rigGame().asked = parse('How many degrees? = {written}')");
        t.Network.Handle(In("#cats", "alice", "3,6,0"));
        Assert.Equal(0, await taken());
        t.Network.Handle(In("#cats", "alice", "360 degrees"));
        Assert.Equal(1, await taken());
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

    /// <summary>The words are the same with colors and without, as many people listen to a channel.</summary>
    [Fact]
    public void A_quiz_can_be_seen_in_color() => OneThread.Run(async () =>
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server);
        Install(t, "trivia", """
            const real = applecat.after;
            applecat.after = (time, run) => real(time > 5 ? 2 : 0.01, run);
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
            Assert.Matches($":{expected}$", await next);
        }

        Assert.True(await Type(t, "/set trivia.colors on", cats));
        Assert.True(await Type(t, "/trivia 1", cats));
        await Says("Quiz time! .*");
        await Says("Question 1 of 1: \u000300,02Which pet purrs\\?\u000f");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.EndsWith("Question 1 of 1: Which pet purrs?", StringComparison.Ordinal)), "the same words");
        await server.Send(":alice!a@h PRIVMSG #cats :cat");
        await Says("alice is right: \u000300,03The Cat\u000f\\. That's 1 point\\.");
        Assert.DoesNotContain(t.Listener.Said, s => s.Contains('\u0003', StringComparison.Ordinal));
        Assert.Empty(t.Failures);
    });
}

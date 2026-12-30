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
    [InlineData("/rather", "^Would You Rather is played in a channel")]
    [InlineData("/rather ask be a cat or be a dog", "^Would You Rather is played in a channel")]
    [InlineData("/rather add be a cat", "^Usage: /rather add")]
    [InlineData("/rather add", "^Usage: /rather add")]
    [InlineData("/rather add be a cat or be a CAT", "^Usage: /rather add")]
    [InlineData("/rather add one or two or three", "^Usage: /rather add")]
    [InlineData("/rather add Would you rather be able to fly or be able to breathe under water?", "^That question is in the game already")]
    [InlineData("/rather remove cat", "^You haven't added any questions")]
    public void What_rather_cannot_do_is_told(string typed, string expected) => Commands_answer("rather", typed, expected, isDone: false);

    /// <summary>A channel with a game in it, whose clock only goes on with /pass SECONDS.</summary>
    private async Task WithRather(Func<TestApp, ScriptedServer, Conversation, Func<string, Task>, Task> play, string timers = "time > 2 ? 100 : 0.01", TimeProvider? clock = null)
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server, clock);
        Install(t, "rather", $$"""
            const real = applecat.after;
            applecat.after = (time, run) => real({{timers}}, run);
            let passed = 0;
            const start = Date.now();
            Date.now = () => start + passed;
            applecat.command("pass", text => { passed += Number(text) * 1000; });
            read = async () => { known = ["fly | swim", "sing | dance", "run | sleep", "eat | drink"].map(parse); gross = ["sneeze custard | cry gravy", "eat a slug | eat a worm"].map(parse); };
            choose = (many, isGross) => (isGross ? gross : [...known, ...own]).slice(0, many);
            applecat.command("believe", (_, where) => { applecat.network = () => ({ isConnected: true, nick: "me", find: () => ({ person: () => ({}), say: text => where.say(text) }) }); });
            globalThis.fetch = async () => { throw new Error("No site is asked"); };
            """);
        await t.Network.ConnectAsync();
        await server.Accept();
        await server.Expect("JOIN");
        await server.Send(":me!u@h JOIN #cats", ":s 353 me = #cats :@me alice bob carol", ":s 366 me #cats :End");
        await Until(t, () => t.Network.Find("#cats")?.People.Count == 4, "the channel");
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

    /// <summary>Has people say something in the channel, and waits until all of it is there.</summary>
    private static async Task Said(TestApp t, ScriptedServer server, Conversation cats, params string[] messages)
    {
        var last = $"that was all {Guid.NewGuid():N}";
        foreach (var message in messages)
        {
            var (nick, text) = (message[..message.IndexOf(' ', StringComparison.Ordinal)], message[(message.IndexOf(' ', StringComparison.Ordinal) + 1)..]);
            // A new nick doesn't change where someone is from: alice!a@h becomes al!a@h.
            await server.Send($":{nick}!{nick[0]}@h PRIVMSG #cats :{text}");
        }

        await server.Send($":bob!b@h PRIVMSG #cats :{last}");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.Contains(last, StringComparison.Ordinal)), "what people said");
    }

    private const string RatherStart = @"Would You Rather! For help, say: rather help\. Question 1 of 3\. Would you rather 1, fly, or 2, swim\? Say 1 or 2\. You have 30 seconds";

    [Fact]
    public void A_channel_chooses_what_it_would_rather() => OneThread.Run(() => WithRather(async (t, server, cats, says) =>
    {
        foreach (var wrong in new[] { "stop", "again", "next", "what", "time", "time 9", "time 301", "0", "21", "3 time", "time 45x", "help me", "ask", "ask fly", "gross 21", "gross time 9", "grosser" })
        {
            Assert.False(await Type(t, "/rather " + wrong, cats));
        }

        Assert.True(await Type(t, "/rather 3", cats));
        await says(RatherStart);
        Assert.False(await Type(t, "/rather", cats));
        Assert.False(await Type(t, "/rather ask be a cat or be a dog", cats));

        // Talk, other numbers, and what not everyone sees are no answers. The last answer of each counts.
        await server.Send(":carol!c@h PRIVMSG @#cats :2", ":carol!c@h PRIVMSG #cats :\u0001ACTION 2\u0001", ":carol!c@h NOTICE #cats :2");
        await Said(t, server, cats, "carol 3", "carol 12", "carol +1", "carol 1 or 2", "carol 2 of us", "carol \u0434\u0430 2", "alice 2", "alice 1!", "bob One.");
        Assert.True(await Type(t, "/rather again", cats));
        Assert.Matches(@"^Would you rather 1, fly, or 2, swim\? 2 people answered\. 30 seconds left$", Last(t));
        Assert.True(await Type(t, "2", cats));
        await says("2");

        // One's own message is only counted once it is in the channel, which can be after the server has it.
        await Said(t, server, cats);
        Assert.True(await Type(t, "/rather next", cats));
        await says(@"The answers\. 1, fly: alice and bob\. 2, swim: me\. Most chose 1, 2 of 3\.");

        // What comes between two questions counts for neither.
        await Said(t, server, cats, "carol 1");
        Assert.True(await Type(t, "/rather again", cats));
        Assert.Equal("The next question comes in a moment", Last(t));
        Assert.True(await Type(t, "/rather next", cats));
        await says(@"Question 2 of 3\. Would you rather 1, sing, or 2, dance\? .*");
        await Said(t, server, cats, "alice 2", "bob two");
        Assert.True(await Type(t, "/rather next", cats));
        await says(@"The answers\. 1, sing: nobody\. 2, dance: alice and bob\. Everyone agrees!");
        Assert.True(await Type(t, "/rather next", cats));
        await says(@"Question 3 of 3\. .*");
        Assert.True(await Type(t, "/set rather.names off", cats));
        await Said(t, server, cats, "alice 1", "bob 2");
        Assert.True(await Type(t, "/rather next", cats));
        await says(@"The answers\. 1, run: 1 person\. 2, sleep: 1 person\. That's a tie\. That was the last question\.");
        Assert.False(await Type(t, "/rather stop", cats));
    }));

    [Fact]
    public void Rather_tells_who_is_most_alike() => OneThread.Run(() => WithRather(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/rather 3 time 45", cats));
        await says(@"Would You Rather! .* You have 45 seconds");
        foreach (var carol in new[] { "2", "1", "2" })
        {
            await Said(t, server, cats, "alice 1", "Bob 1", "carol " + carol);
            Assert.True(await Type(t, "/rather next", cats));
            await says(carol == "1" ? @"The answers\. .* Everyone agrees!" : @"The answers\. 1, \w+: alice and Bob\. 2, \w+: carol\. Most chose 1, 2 of 3\.( That was the last question\. alice and Bob are the most alike, with the same choice 3 of 3 times\.)?");
            if (await Type(t, "/rather next", cats))
            {
                await says(@"Question \d of 3\. .*");
            }
        }

        Assert.Equal("There is no game here", Last(t));
    }));

    [Fact]
    public void Rather_names_nobody_at_the_end_with_the_names_off() => OneThread.Run(() => WithRather(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/set rather.names off", cats));
        Assert.True(await Type(t, "/rather 3", cats));
        await says(RatherStart);
        for (var at = 1; at <= 3; at++)
        {
            await Said(t, server, cats, "alice 1", "bob 1", "carol 2");
            Assert.True(await Type(t, "/rather next", cats));
            await says($@"The answers\. 1, \w+: 2 people\. 2, \w+: 1 person\. Most chose 1, 2 of 3\.{(at == 3 ? @" That was the last question\." : "")}");
            if (at < 3)
            {
                Assert.True(await Type(t, "/rather next", cats));
                await says($@"Question {at + 1} of 3\. .*");
            }
        }
    }));

    [Fact]
    public void Who_changes_nick_has_one_answer_in_rather() => OneThread.Run(() => WithRather(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/rather 3", cats));
        await says(RatherStart);
        for (var at = 1; at <= 3; at++)
        {
            var (old, now) = at % 2 == 1 ? ("alice", "alice2") : ("alice2", "alice");
            await Said(t, server, cats, old + " 1", "bob 1", "carol " + (at == 2 ? "1" : "2"));
            await server.Send($":{old}!a@h NICK {now}");
            await Said(t, server, cats, now + " 1");
            Assert.True(await Type(t, "/rather next", cats));
            await says(at == 2 ? @"The answers\. .* Everyone agrees!" : $@"The answers\. 1, \w+: (bob and {now}|{now} and bob)\. 2, \w+: carol\. Most chose 1, 2 of 3\.{(at == 3 ? $@" That was the last question\. (bob and {now}|{now} and bob) are the most alike, with the same choice 3 of 3 times\." : "")}");
            if (at < 3)
            {
                Assert.True(await Type(t, "/rather next", cats));
                await says($@"Question {at + 1} of 3\. .*");
            }
        }
    }));

    [Fact]
    public void Rather_asks_a_question_of_the_user() => OneThread.Run(() => WithRather(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/rather ask Would you rather have tea or coffee | have water?", cats));
        await says(@"Would you rather 1, have tea or coffee, or 2, have water\? Say 1 or 2\. You have 30 seconds");
        await Said(t, server, cats, "alice 2");
        Assert.True(await Type(t, "/rather next", cats));
        await says(@"The answers\. 1, have tea or coffee: nobody\. 2, have water: alice\.");
        Assert.True(await Type(t, "/rather ask be a cat or be a dog", cats));
        await says(@"Would you rather 1, be a cat, or 2, be a dog\? .*");
        Assert.True(await Type(t, "/rather stop", cats));
        await says(@"The game was stopped\.");

        // Those that are kept are asked too.
        Assert.True(await Type(t, "/rather add be a cat or be a dog", cats));
        Assert.Equal("Added: Would you rather 1, be a cat, or 2, be a dog? There is 1 question of your own", Last(t));
        Assert.False(await Type(t, "/rather add Be a cat or be a dog?", cats));
        Assert.True(await Type(t, "/rather add be a cat or be a bird", cats));
        Assert.False(await Type(t, "/rather remove a cat", cats));
        Assert.StartsWith("2 questions of yours have that", Last(t), StringComparison.Ordinal);
        Assert.False(await Type(t, "/rather remove", cats));
        Assert.True(await Type(t, "/rather remove be a bird", cats));
        Assert.Equal("Removed: Would you rather 1, be a cat, or 2, be a bird? There is 1 question of your own", Last(t));
        Assert.True(await Type(t, "/rather list", cats));
        Assert.True(await Type(t, "/rather 5", cats));
        await says(@"Would You Rather! .* Question 1 of 5\. .*");
        for (var i = 2; i <= 5; i++)
        {
            Assert.True(await Type(t, "/rather next", cats));
            await says($@"Skipped\. Question {i} of 5\. .*" + (i == 5 ? @"1, be a cat, or 2, be a dog\? .*" : ""));
        }

        Assert.True(await Type(t, "/rather next", cats));
        await says(@"The answers\. Nobody answered, so the game is over\.");
    }));

    [Fact]
    public void Rather_has_games_with_gross_questions() => OneThread.Run(() => WithRather(async (t, _, cats, says) =>
    {
        const string Start = @"Would You Rather, with gross questions! For help, say: rather help\. Question 1 of 2\. Would you rather 1, sneeze custard, or 2, cry gravy\? .* You have ";
        foreach (var (typed, time) in new[] { ("/rather gross", "30 seconds"), ("/rather gross 2 time 45", "45 seconds"), ("/rather GROSS time 60", "60 seconds") })
        {
            Assert.True(await Type(t, typed, cats));
            await says(Start + time);
            Assert.True(await Type(t, "/rather stop", cats));
            await says(@"The game was stopped\.");
        }
    }));

    [Fact]
    public void Gross_questions_come_only_when_they_are_wanted() => OneThread.Run(async () =>
    {
        // Each line of theirs is a question that no other list has, and one kind doesn't make the other forget what was last.
        Assert.Equal("[40,40,[],0,20,30,true]", await InRather("""
            const lines = (await files.read("gross.txt")).split("\n").filter(l => l.trim());
            const odd = gross.filter(c => c.some(o => /[^a-z' ]/i.test(o) || /^(to|would)\b/.test(o)) || known.some(k => same(k, c)));
            const isGross = c => gross.includes(c);
            const usual = Array.from({ length: 10 }, () => choose(20)).flat();
            const before = store.get("recent").length;
            const asked = Array.from({ length: 30 }, () => choose(1, true)[0]);
            return [lines.length, new Set(gross.map(textOf)).size, odd, usual.filter(isGross).length, choose(20, true).filter(isGross).length, new Set(asked).size, store.get("recent").length === before];
            """));
        Assert.Equal("[true,true]", await InRather("""
            const asked = Array.from({ length: 10 }, () => choose(20)).flat();
            return [asked.some(c => gross.includes(c)), asked.some(c => known.includes(c))];
            """, "/set rather.gross on"));
    });

    [Fact]
    public void Rather_ends_when_nobody_answers() => OneThread.Run(() => WithRather(async (t, _, cats, says) =>
    {
        Assert.True(await Type(t, "/rather 3", cats));
        await says(RatherStart);
        await says("10 seconds left. 1, fly, or 2, swim");
        await says(@"Time's up\. Nobody answered\.");
        await says(@"Question 2 of 3\. .*");
        await says("10 seconds left. 1, sing, or 2, dance");
        await says(@"Time's up\. Nobody answered again, so the game is over\.");
        Assert.False(await Type(t, "/rather again", cats));
        Assert.True(await Type(t, "/set rather.warning 0", cats));
        Assert.True(await Type(t, "/rather 1", cats));
        await says(@"Would You Rather! For help, say: rather help\. Would you rather 1, fly.*");
        await says(@"Time's up\. Nobody answered\.");
        Assert.False(await Type(t, "/rather stop", cats));
    }, "0.05"));

    [Fact]
    public void Rather_does_not_begin_when_nobody_can_hear_it() => OneThread.Run(() => WithRather(async (t, _, cats, _) =>
    {
        // The script believes that all is well, but nothing can be sent.
        Assert.True(await Type(t, "/believe", cats));
        await t.Network.DisconnectAsync();
        await Until(t, () => !t.Network.IsConnected, "the end of the connection");
        Assert.False(await Type(t, "/rather", cats));
        Assert.False(await Type(t, "/rather stop", cats));
        Assert.Equal("There is no game here", Last(t));
    }));

    [Fact]
    public void Rather_tells_how_to_play_it() => OneThread.Run(() => WithRather(async (t, server, cats, says) =>
    {
        t.App.Current = t.Network.Server;
        Assert.True(await Type(t, "/rather help", t.Network.Server));
        Assert.Contains("# How to play Would You Rather", t.Network.Server.Lines.Select(l => l.PlainText));
        t.App.Current = cats;

        // Nobody else gets an answer while there is no game.
        const string Help = @"How to play Would You Rather: .* 30 seconds to answer.* who chose what\.";
        await Said(t, server, cats, "bob rather help");
        Assert.True(await Type(t, "/rather help channel", cats));
        await says(Help);
        Assert.True(await Type(t, "/rather 3", cats));
        await says(RatherStart);
        await Said(t, server, cats, "bob Rather  help?", "alice rather help");
        await says(Help);
        Assert.True(await Type(t, "/pass 31", cats));
        PassHelpLimit(t);
        await Said(t, server, cats, "bob rather help");
        await says(Help);
        Assert.True(await Type(t, "/set rather.helps off", cats));
        Assert.True(await Type(t, "/pass 31", cats));
        PassHelpLimit(t);
        await Said(t, server, cats, "bob rather help");
        Assert.True(await Type(t, "/rather stop", cats));
        await says(@"The game was stopped\.");
    }, clock: new HelpClock()));

    /// <summary>What a piece of the script gives, as JSON.</summary>
    private async Task<string> InRather(string run, string? first = null)
    {
        await using var t = App();
        Install(t, "rather", $$"""
            applecat.command("look", async (_, where) => {
              await read();
              where.print(`known ${JSON.stringify(await (async () => { {{run}} })())}`);
            });
            """);
        if (first is not null)
        {
            Assert.True(await Type(t, first));
        }

        _ = Type(t, "/look");
        await Until(t, () => t.Failures.Count > 0 || (t.Listener.Said.Count > 0 && Last(t).StartsWith("known", StringComparison.Ordinal)), "the answer");
        Assert.Empty(t.Failures);
        return Last(t)["known ".Length..];
    }

    [Fact]
    public void Every_question_of_rather_can_be_asked() => OneThread.Run(async () =>
    {
        // Each line is a question, none is there twice, and none comes again before most others did.
        Assert.Equal("[76,76,76,[],57,20]", await InRather("""
            const lines = (await files.read("questions.txt")).split("\n").filter(l => l.trim());
            const odd = known.filter(c => c.some(o => /[^a-z ]/i.test(o) || /^(to|would)\b/.test(o)));
            const asked = [];
            for (let i = 0; i < 57; i++) {
              asked.push(textOf(choose(1)[0]));
            }

            return [lines.length, known.length, new Set(known.map(textOf)).size, odd, new Set(asked).size, new Set(choose(20)).size];
            """));
    });

    [Fact]
    public void Rather_compares_the_fifty_who_answered_most_often() => OneThread.Run(async () =>
    {
        var result = await InRather("""
            const game = { people: new Map() };
            let compared = 0;
            for (let i = 0; i <= 50; i++) {
              const chosen = new Map([[0, 1], [1, 2], [2, 2]]);
              if (i > 0) chosen.set(3, 1);
              chosen.keys = () => { compared++; return Map.prototype.keys.call(chosen); };
              if (i === 0) chosen.keys = () => { throw Error("only three answers"); };
              game.people.set(i, { nick: "p" + i, chosen });
            }
            alike(game);
            return compared;
            """);
        Assert.Equal("1225", result);
    });

    [Fact]
    public void Rather_can_finish_even_if_the_comparison_fails() => OneThread.Run(async () =>
    {
        var result = await InRather("""
            let said = "";
            const where = { say: text => { said = text; return true; } };
            const game = { at: 2, asked: Array(3).fill(["fly", "swim"]), missed: 0, votes: new Map(),
              get people() { throw Error("cannot compare"); } };
            tell(where, game, "Time's up.");
            return said;
            """);
        Assert.Equal("\"Time's up. Nobody answered, so the game is over.\"", result);
    });

    [Fact]
    public void A_large_game_of_rather_reaches_the_end() => OneThread.Run(async () =>
    {
        var result = await InRather("""
            let said = "";
            const where = { say: text => { said = text; return true; } };
            const game = { at: 19, asked: Array(20).fill(["fly", "swim"]), people: new Map(), missed: 0, votes: new Map() };
            for (let i = 0; i < 300; i++) {
              const nick = "p" + i;
              game.people.set(nick, { nick, chosen: new Map(Array.from({ length: 19 }, (_, j) => [j, 1 + ((i >> (j % 8)) & 1)])) });
              game.votes.set(nick, { key: nick, nick, choice: 1 });
            }
            tell(where, game, "Time's up.");
            return said.includes("That was the last question.");
            """);
        Assert.Equal("true", result);
    });

    [Fact]
    public void What_rather_tells_fits_into_one_message() => OneThread.Run(async () =>
    {
        Assert.Equal("[true,\"Time's up. 1, fly: a1, a2, a3, a4, a5, a6, a7 and 3 others. 2, swim: nobody. Everyone agrees!\"]", await InRather("""
            const said = [];
            const where = { say: text => { said.push(text); return true; } };
            const game = (choices, nicks) => ({ at: 0, asked: [choices, choices], people: new Map(), missed: 0, votes: new Map(nicks.map(nick => [nick, { key: nick, nick, choice: 1 }])) });
            tell(where, game(["x".repeat(100), "y".repeat(100)], Array.from({ length: 10 }, (_, i) => "n".repeat(29) + i)), "Time's up.");
            tell(where, game(["fly", "swim"], Array.from({ length: 10 }, (_, i) => `a${i + 1}`)), "Time's up.");
            return [said[0].length < 390 && said[0].includes("10 people"), said[1]];
            """));
    });

    [Fact]
    public void Questions_of_rather_can_be_changed_in_its_window() => OneThread.Run(async () =>
    {
        Assert.Equal("[[\"be a cat or be a dog\"],[\"be a cow or be a pig or a hen\"],[\"That question is in the game already\",\"A question needs two choices of 100 letters at most\"],1]", await InRather("""
            const spoken = [];
            applecat.speak = text => spoken.push(text);
            const answers = [{ one: "be a cat", other: "be a dog?" }, { one: "Be a cat", other: "be a dog" }, { one: "be a cat", other: " " }, null];
            applecat.ask = async () => answers.shift();
            for (let i = 0; i < 4; i++) {
              await edit("Add a question");
            }

            const first = own.map(textOf);
            applecat.ask = async () => ({ one: "be a cow", other: "be a pig or a hen" });
            await edit("Change a question", own[0]);
            return [first, own.map(textOf), spoken, store.get("own").length];
            """));
    });

    /// <summary>The words are the same with colors and without, as many people listen to a channel.</summary>
    [Fact]
    public void Would_you_rather_can_be_seen_in_color() => OneThread.Run(() => WithRather(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/set rather.colors on", cats));
        Assert.True(await Type(t, "/rather 1", cats));
        await says(".*Would you rather \u000300,021, fly\u000f, or \u000301,072, swim\u000f\\? Say 1 or 2\\. .*");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.Contains("Would you rather 1, fly, or 2, swim? Say 1 or 2.", StringComparison.Ordinal)), "the same words");
        await Said(t, server, cats, "alice 1", "bob 2");
        Assert.True(await Type(t, "/rather next", cats));
        await says("The answers\\. \u000300,021, fly\u000f: alice\\. \u000301,072, swim\u000f: bob\\. That's a tie\\..*");
        Assert.DoesNotContain(t.Listener.Said, s => s.Contains('\u0003', StringComparison.Ordinal));
    }));
}

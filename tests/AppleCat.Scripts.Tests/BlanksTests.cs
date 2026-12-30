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
    [InlineData("/blanks", "^Blanks is played in a channel")]
    [InlineData("/blanks stop", "^Blanks is played in a channel")]
    [InlineData("/blanks help channel", "^Blanks is played in a channel")]
    public void What_blanks_cannot_do_is_told(string typed, string expected) => Commands_answer("blanks", typed, expected, isDone: false);

    /// <summary>A channel with a game in it, whose clock only goes on with /pass SECONDS.</summary>
    private async Task WithBlanks(Func<TestApp, ScriptedServer, Conversation, Func<string, Task>, Func<string, string, Task>, Task> play, string timers = "time > 5 ? 100 : 0.01", TimeProvider? clock = null)
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server, clock);
        Install(t, "blanks", $$"""
            const real = applecat.after;
            applecat.after = (time, run) => real({{timers}}, run);
            let passed = 0;
            const start = Date.now();
            Date.now = () => start + passed;
            applecat.command("pass", text => { passed += Number(text) * 1000; });
            Math.random = () => 0;
            read = async () => { stories = parse("The Picnic\nA {an animal} ate a {a food}.\n\"{a noise}\", said the {=1} in {a place}.").good; };
            applecat.command("believe", (_, where) => { applecat.network = () => ({ isConnected: true, nick: "me", find: () => ({ person: () => ({}), say: text => where.say(text) }) }); });
            globalThis.fetch = async () => { throw new Error("No site is asked"); };
            """);
        await t.Network.ConnectAsync();
        await server.Accept();
        await server.Expect("JOIN");
        await server.Send(":me!u@h JOIN #cats", ":s 353 me = #cats :@me alice bob", ":s 366 me #cats :End");
        await Until(t, () => t.Network.Find("#cats")?.People.Count == 3, "the channel");
        var cats = t.Conversation("#cats");
        t.App.Current = cats;
        await play(t, server, cats, async expected =>
        {
            var next = server.Expect("PRIVMSG");
            await Until(t, () => next.IsCompleted, expected);
            Assert.Matches($"PRIVMSG #cats :?{expected}$", await next);
        }, async (nick, text) =>
        {
            Assert.True(await Type(t, "/pass 3", cats));
            await server.Send($":{nick}!u@h PRIVMSG #cats :{text}");
        });
        Assert.Empty(t.Failures);
    }

    private const string BlanksStart = @"Blanks! .* 30 seconds for each\. For help, say: blanks help\. Word 1 of 4: an animal";

    [Fact]
    public void Words_from_a_channel_make_a_story() => OneThread.Run(() => WithBlanks(async (t, server, cats, says, answers) =>
    {
        foreach (var wrong in new[] { "stop", "again", "undo", "skip", "what", "time", "time 9", "time 301", "time 45x", "help me" })
        {
            Assert.False(await Type(t, "/blanks " + wrong, cats));
        }

        Assert.True(await Type(t, "/blanks", cats));
        await says(BlanksStart);
        Assert.False(await Type(t, "/blanks", cats));
        Assert.False(await Type(t, "/blanks undo", cats));

        // Too soon, talk, too long, links, commands, and what not everyone sees.
        await server.Send(":bob!b@h PRIVMSG #cats :hamster");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.Contains("hamster", StringComparison.Ordinal)), "the first word");
        await answers("bob", "LOL!");
        await server.Send(":bob!b@h PRIVMSG #cats :this is far too long", ":bob!b@h PRIVMSG #cats :https://example.org", ":bob!b@h PRIVMSG #cats :!goat", ":bob!b@h PRIVMSG #cats ::-)",
            ":bob!b@h PRIVMSG @#cats :snail", ":bob!b@h PRIVMSG #cats :\u0001ACTION dances\u0001", ":bob!b@h NOTICE #cats :notified", ":alice!a@h PRIVMSG #cats :\"An  Elephant!\"", ":bob!b@h PRIVMSG #cats :walrus");
        await says("An Elephant! Word 2 of 4: a food");
        Assert.True(await Type(t, "/blanks again", cats));
        Assert.Matches(@"^Word 2 of 4: a food\. \d+ seconds left$", Last(t));

        // Alone, one person can go on. With two, they take turns, until half the time is over.
        await answers("alice", "my old egg");
        await says("my old egg! Word 3 of 4: a noise, such as splat");
        Assert.True(await Type(t, "/blanks undo", cats));
        await says("my old egg was taken out. Word 2 of 4: a food");
        await answers("bob", "Orange \U0001F34A");
        await says("orange! Word 3 of 4: a noise, such as splat");
        await answers("bob", "boom");
        await says("Let someone else say this one, or wait a moment");
        await server.Send(":bob!b@h PRIVMSG #cats :boom");
        Assert.True(await Type(t, "/pass 13", cats));
        await server.Send(":bob!b@h PRIVMSG #cats :boom");
        await says("boom! Word 4 of 4: a place");

        // The user can play too, and names of places keep their capitals.
        Assert.True(await Type(t, "/pass 3", cats));
        Assert.True(await Type(t, "Paris", cats));
        await says("Paris");
        await says(@"Paris! That was the last word\. The story comes now\.\.\.");
        await says(@"The Picnic\. An Elephant ate an orange\.");
        await says("\"Boom\", said the Elephant in Paris\\.");
        await says(@"The end\. Words from: bob 2, alice 1, me 1\.");
        Assert.False(await Type(t, "/blanks stop", cats));
    }));

    [Fact]
    public void The_last_word_can_be_taken_out_too() => OneThread.Run(() => WithBlanks(async (t, server, cats, says, answers) =>
    {
        Assert.True(await Type(t, "/blanks", cats));
        await says(BlanksStart);
        foreach (var next in new[] { "Word 2 of 4: a food", "Word 3 of 4: a noise, such as splat", "Word 4 of 4: a place", @"That was the last word\. .*" })
        {
            Assert.True(await Type(t, "/blanks skip", cats));
            await says(@"Skipped\. AppleCat says: [\w ]+\. " + next);
        }

        Assert.False(await Type(t, "/blanks skip", cats));
        Assert.True(await Type(t, "/blanks again", cats));
        Assert.StartsWith("All words are there", Last(t), StringComparison.Ordinal);
        await answers("bob", "too late");
        Assert.True(await Type(t, "/blanks undo", cats));
        await says("the library was taken out. Word 4 of 4: a place");
        Assert.True(await Type(t, "/blanks stop", cats));
        await says(@"The game was stopped\.");
        Assert.True(await Type(t, "/blanks time 45", cats));
        await says("Blanks! .* 45 seconds for each.*");
    }, "time > 0 ? 100 : 0"));

    [Fact]
    public void Blanks_does_not_begin_when_nobody_can_hear_it() => OneThread.Run(() => WithBlanks(async (t, _, cats, _, _) =>
    {
        // The script believes that all is well, but nothing can be sent.
        Assert.True(await Type(t, "/believe", cats));
        await t.Network.DisconnectAsync();
        await Until(t, () => !t.Network.IsConnected, "the end of the connection");
        Assert.False(await Type(t, "/blanks", cats));
        Assert.False(await Type(t, "/blanks stop", cats));
        Assert.Equal("There is no game here", Last(t));
    }));

    [Fact]
    public void Blanks_goes_on_without_a_word_only_once() => OneThread.Run(() => WithBlanks(async (t, server, cats, says, _) =>
    {
        Assert.True(await Type(t, "/blanks", cats));
        await says(BlanksStart);
        await says("10 seconds left: an animal");
        await says(@"Time's up\. AppleCat says: penguin\. Word 2 of 4: a food");
        await says("10 seconds left: a food");
        await says(@"Nobody said a word, so the game is over\. /blanks starts another\.");
        Assert.False(await Type(t, "/blanks again", cats));
        Assert.True(await Type(t, "/set blanks.warning 0", cats));
        Assert.True(await Type(t, "/blanks", cats));
        await says(BlanksStart);
        await says(@"Time's up\. AppleCat says: penguin\. .*");
        await says("Nobody said a word.*");
    }, "time > 5 ? 0.5 : 0.01"));

    [Fact]
    public void Blanks_tells_how_to_play_it() => OneThread.Run(() => WithBlanks(async (t, server, cats, says, answers) =>
    {
        t.App.Current = t.Network.Server;
        Assert.True(await Type(t, "/blanks help", t.Network.Server));
        Assert.Contains("# How to play Blanks", t.Network.Server.Lines.Select(l => l.PlainText));
        t.App.Current = cats;

        // Nobody else gets an answer while there is no game.
        const string Help = @"How to play Blanks: .* 30 seconds for each\. .*";
        await server.Send(":bob!b@h PRIVMSG #cats :blanks help");
        await Until(t, () => cats.Lines.Any(l => l.Sender == "bob" && l.Text == "blanks help"), "the request before the game");
        Assert.True(await Type(t, "/blanks help channel", cats));
        await says(Help);
        Assert.True(await Type(t, "/blanks", cats));
        await says(BlanksStart);
        await answers("bob", "Blanks  help?");
        await Until(t, () => cats.Lines.Any(l => l.Sender == "bob" && l.Text == "Blanks  help?"), "Bob's request for help");
        await says(Help);
        await server.Send(":alice!a@h PRIVMSG #cats :blanks help");
        await Until(t, () => cats.Lines.Any(l => l.Sender == "alice" && l.Text == "blanks help"), "Alice's request for help");
        Assert.True(await Type(t, "/pass 31", cats));
        PassHelpLimit(t);
        await server.Send(":bob!b@h PRIVMSG #cats :blanks help");
        await says(Help);
        Assert.True(await Type(t, "/set blanks.helps off", cats));
        Assert.True(await Type(t, "/pass 31", cats));
        PassHelpLimit(t);
        await server.Send(":bob!b@h PRIVMSG #cats :blanks help", ":bob!b@h PRIVMSG #cats :this is the last one");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.Contains("the last one", StringComparison.Ordinal)), "the last message");
        Assert.True(await Type(t, "/blanks stop", cats));
        await says(@"The game was stopped\.");
    }, clock: new HelpClock()));

    /// <summary>What a piece of the script gives, as JSON.</summary>
    private async Task<string> InBlanks(string run, string? first = null)
    {
        await using var t = App();
        Install(t, "blanks", $$"""
            applecat.command("look", async (_, where) => {
              await read(where);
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
    public void Every_story_of_blanks_can_be_told() => OneThread.Run(async () =>
    {
        // Each blank has words of its own, no line is too long for one message, and nothing is left over.
        Assert.Equal("[24,24,[],[],18]", await InBlanks("""
            const all = parse(await files.read("stories.txt"));
            const odd = all.bad.map(b => b.title).concat(all.good.flatMap(s => s.asked).filter(a => !spare[a]));
            const told = [];
            for (const s of all.good) {
              await new Promise(done => applecat.after(0, done));
              for (let i = 0; i < 30; i++) {
                told.push(...fill(s, s.asked.map(spareOf)));
              }
            }

            const wrong = told.filter(l => l.length > 390 || /[{}=]|undefined|  |\ba [aeio]|\ban [^aeiou81h]|\b(an?|the|my|his|her|your|our) (an?|the) |[.!?] [a-z]/.test(l));
            const names = Array.from({ length: 18 }, () => nextStory().title);
            return [all.good.length, new Set(all.good.map(s => s.title)).size, odd, wrong.slice(0, 3), new Set(names).size];
            """));
    });

    [Theory]
    [InlineData("A {an animal} came.", "an animal", "owl", "An owl came.")]
    [InlineData("A {an animal} came.", "an animal", "the unicorn", "A unicorn came.")]
    [InlineData("See {something to wear}, my {=1}", "something to wear", "a hat", "See a hat, my hat")]
    [InlineData("He sat. {a number} ran.", "a number", "a million", "He sat. A million ran.")]
    [InlineData("In {a place}.", "a place", "The Hague", "In The Hague.")]
    [InlineData("A {a describing word} cat.", "a describing word", "uninvited", "An uninvited cat.")]
    [InlineData("A {a describing word} cat.", "a describing word", "unidentified", "An unidentified cat.")]
    [InlineData("A {a describing word} cat.", "a describing word", "unique", "A unique cat.")]
    [InlineData("A {a thing}.", "a thing", "\u00e9clair", "An \u00e9clair.")]
    [InlineData("A {a thing}.", "a thing", "ukulele", "A ukulele.")]
    [InlineData("A {a thing}.", "a thing", "useful hat", "A useful hat.")]
    public void Words_fit_into_the_text_of_blanks(string line, string asked, string word, string expected) => OneThread.Run(async () =>
        Assert.Equal($"\"{expected}\"", await InBlanks($$"""return fill({ lines: ["{{line}}"], asked: ["{{asked}}"] }, [wordOf("{{word}}", "{{asked}}")])[0];""")));

    [Theory]
    [InlineData("1.5", false)]
    [InlineData("0", false)]
    [InlineData(" 1", false)]
    [InlineData("1e0", false)]
    [InlineData("01", false)]
    [InlineData("3", false)]
    [InlineData("1", true)]
    [InlineData("2", true)]
    public void A_story_can_reuse_only_a_word_it_asked_for(string number, bool good) => OneThread.Run(async () =>
    {
        var result = await InBlanks("""return parse("Mine\n{a cat} and {a dog} and {=NUMBER}.").good.length;""".Replace("NUMBER", number, StringComparison.Ordinal));
        Assert.Equal(good ? "1" : "0", result);
    });

    [Fact]
    public void Blanks_takes_stories_of_the_user() => OneThread.Run(async () =>
    {
        Assert.Equal("[25,true,\"Mine\"]", await InBlanks("""
            stories = [];
            await files.write("mystories.txt", "Mine\r\nA {a kind of cheese}, and {=1}.\r\n\r\nNo blank\r\nNothing\r\n\r\nWrong\r\n{=1} {a food}");
            const heard = [];
            await read({ print: text => heard.push(text) });
            await files.remove("mystories.txt");
            return [stories.length, /^Left out of mystories.txt.*: No blank, Wrong$/.test(heard[0]), stories.at(-1).title];
            """));
    });

    [Fact]
    public void Blanks_can_be_played_alone() => OneThread.Run(async () =>
    {
        // What was left out or can't be a word is found for the user.
        Assert.Equal("[4,\"A noise, such as splat\",\"# T\\n\\nAn eel ate cheese. \\\"Splat\\\" in Rome.\\n\"]", await InBlanks("""
            Math.random = () => 0;
            stories = parse("T\nA {an animal} ate {a food}. \"{a noise}\" in {a place}.").good;
            let asked, page;
            applecat.ask = async (_, fields) => { asked = fields; return { word1: "Eel", word2: "", word3: "# *bang* [x](y)", word4: "Rome" }; };
            applecat.page = (_, text) => { page = text; };
            await alone();
            return [Object.keys(asked).length, asked.word3.about, page];
            """));
    });

    /// <summary>The words are the same with colors and without, as many people listen to a channel.</summary>
    [Fact]
    public void A_story_of_blanks_can_be_seen_in_color() => OneThread.Run(async () =>
    {
        const string Told = """
            return fill({ asked: ["an animal", "a food", "a place"], lines: ["A {an animal} ate a {a food}.", "{=1}! Off to {a place}."] }, ["elephant", "an old egg", "Paris"]);
            """;
        const string Seen = "[\"An \\u000300,06elephant\\u000f ate an \\u000300,06old egg\\u000f.\",\"\\u000300,06Elephant\\u000f! Off to \\u000300,06Paris\\u000f.\"]";
        Assert.Equal(Seen.Replace("\\u000300,06", "", StringComparison.Ordinal).Replace("\\u000f", "", StringComparison.Ordinal), await InBlanks(Told));
        Assert.Equal(Seen, await InBlanks(Told, "/set blanks.colors on"));
    });
}

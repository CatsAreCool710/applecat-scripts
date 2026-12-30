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
    [InlineData("/unscramble", "^Unscramble is played in a channel$")]
    [InlineData("/unscramble add", "^Usage")]
    [InlineData("/unscramble add puppy no", "^no can't be used. Usage")]
    [InlineData("/unscramble add aaaa", "^aaaa can't be used")]
    [InlineData("/unscramble add r2d2", "^r2d2 can't be used")]
    [InlineData("/unscramble add kitten, puppy", "^Those are all in the game already$")]
    [InlineData("/unscramble add Kitten", "^kitten is in the game already$")]
    public void What_unscramble_cannot_do_is_told(string typed, string expected) => Commands_answer("unscramble", typed, expected, isDone: false);

    [Fact]
    public void Words_are_unscrambled() => OneThread.Run(async () =>
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server);
        Install(t, "unscramble", """
            const real = applecat.after;
            applecat.after = (time, run) => real(time > 5 ? 2 : 0.01, run);
            lists.splice(0, lists.length, { kind: "an animal", words: ["ox\u00e9"] });
            """);
        await t.Network.ConnectAsync();
        await server.Accept();
        await server.Expect("JOIN");
        await server.Send(":me!u@h JOIN #cats", ":s 353 me = #cats :@me alice bob", ":s 366 me #cats :End");
        await Until(t, () => t.Network.Find("#cats")?.People.Count == 3, "the channel");
        var cats = t.Conversation("#cats");
        t.App.Current = cats;
        async Task<string> Says(string expected)
        {
            var next = server.Expect("PRIVMSG");
            await Until(t, () => next.IsCompleted, expected);
            Assert.Matches($":{expected}$", await next);
            return await next;
        }

        const string Start = @"Unscramble! 1 word, 30 seconds for each\. Put the letters in order and just say the word: the first to find it gets the point\. For help, say: unscramble help";
        const string Letters = "(?!O, X, É)[OXÉ], [OXÉ], [OXÉ]";
        foreach (var wrong in new[] { "stop", "again", "scores", "0", "51", "what", "3 4", "time", "time 9", "time 301", "help me", "3 time 4x", "about", "about <space>", "from", "from space", "from ftp://example.org", "from https://ann:pass@example.org" })
        {
            Assert.False(await Type(t, "/unscramble " + wrong, cats));
        }

        Assert.True(await Type(t, "/unscramble 1", cats));
        await Says(Start);
        var asked = await Says($@"Word 1 of 1, an animal, 3 letters: {Letters}\. You have 30 seconds");
        Assert.False(await Type(t, "/unscramble", cats));

        // Only the user hears them again.
        Assert.True(await Type(t, "/unscramble again", cats));
        Assert.Matches("^" + asked.Split(" :")[^1].Replace("You have 30 seconds", @"\d+ seconds left", StringComparison.Ordinal) + "$", Last(t));
        await server.Send(":bob!b@h PRIVMSG #cats :an ox?", ":bob!b@h PRIVMSG @#cats :oxe", ":alice!a@h PRIVMSG #cats :OXE!", ":bob!b@h PRIVMSG #cats :ox\u00e9");
        await Says(@"alice found it: oxé\. That's 1 point\.");
        await Says(@"That was the last word\. Points: alice 1\.");

        // Nobody finds it this time.
        Assert.True(await Type(t, "/unscramble 1", cats));
        await Says(Start);
        await Says($@"Word 1 of 1, an animal, 3 letters: {Letters}\. You have 30 seconds");
        await Says($@"Hint: it begins with O\. The letters are {Letters}\. 15 seconds left");
        await Says("10 seconds left");
        await Says(@"Time's up\. The word was: oxé\.");
        await Says(@"That was the last word\. Nobody got a point\.");
        Assert.True(await Type(t, "/unscramble scores", cats));
        await Says(@"Most points in #cats: alice 1\.");

        // Words of one's own, and no hints.
        Assert.True(await Type(t, "/unscramble add Lollipop", cats));
        Assert.Equal("Added lollipop. There is 1 word of your own", Last(t));
        Assert.False(await Type(t, "/unscramble add lollipop", cats));
        Assert.True(await Type(t, "/set unscramble.hints off", cats));
        Assert.False(await Type(t, "/set unscramble.separator stars", cats));
        Assert.True(await Type(t, "/set unscramble.separator dashes", cats));
        Assert.True(await Type(t, "/unscramble", cats));
        await Says(@"Unscramble! 2 words, .*");
        await Says(@"Word 1 of 2, (an animal, 3|any word, 8) letters: \w( - \w)+\. You have 30 seconds");
        Assert.True(await Type(t, "/set unscramble.separator spaces", cats));
        await Says("10 seconds left");
        await Says(@"Time's up\. .*");
        await Says(@"Word 2 of 2, (an animal, 3|any word, 8) letters: \w( \w)+\. You have 30 seconds");
        Assert.True(await Type(t, "/unscramble stop", cats));
        await Says(@"The game was stopped\. The word was: \w+\. Nobody got a point\.");
        Assert.False(await Type(t, "/unscramble stop", cats));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void The_time_to_unscramble_is_told_and_can_be_chosen() => OneThread.Run(async () =>
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server);
        Install(t, "unscramble", """
            const real = applecat.after;
            applecat.after = (time, run) => real(time > 5 ? 0.4 : 0.01, run);
            lists.splice(0, lists.length, { kind: "an animal", words: ["kitten", "puppy"] });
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

        // Another time for one game only. What would be told at nearly the same time as the hint isn't told twice.
        Assert.True(await Type(t, "/unscramble 1 time 20", cats));
        await Says(@"Unscramble! 1 word, 20 seconds for each\. .*");
        await Says("Word 1 of 1, .* You have 20 seconds");
        await Says("Hint: .* 10 seconds left");
        await Says(@"Time's up\. .*");
        await Says("That was the last word.*");
        Assert.True(await Type(t, "/set unscramble.seconds 90", cats));
        Assert.True(await Type(t, "/set unscramble.warning 60", cats));
        Assert.True(await Type(t, "/unscramble 1", cats));
        await Says(@"Unscramble! 1 word, 90 seconds for each\. .*");
        await Says("Word 1 of 1, .* You have 90 seconds");
        await Says("60 seconds left");
        await Says("Hint: .* 45 seconds left");
        await Says(@"Time's up\. .*");
        await Says("That was the last word.*");
        Assert.True(await Type(t, "/set unscramble.warning 0", cats));
        Assert.True(await Type(t, "/set unscramble.hints off", cats));
        Assert.True(await Type(t, "/unscramble time 10", cats));
        await Says(@"Unscramble! 2 words, 10 seconds for each\. .*");
        await Says("Word 1 of 2, .* You have 10 seconds");
        Assert.True(await Type(t, "/unscramble stop", cats));
        await Says("The game was stopped.*");
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Unscramble_tells_how_to_play_it() => OneThread.Run(async () =>
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server, new HelpClock());
        Install(t, "unscramble", """
            const real = applecat.after;
            applecat.after = (time, run) => real(time > 5 ? 100 : 0.01, run);
            let passed = 0;
            const now = Date.now;
            Date.now = () => now() + passed;
            applecat.command("pass", () => { passed += 31_000; });
            """);
        await t.Network.ConnectAsync();
        await server.Accept();
        await server.Expect("JOIN");
        await server.Send(":me!u@h JOIN #cats", ":s 353 me = #cats :@me alice bob", ":s 366 me #cats :End");
        await Until(t, () => t.Network.Find("#cats")?.People.Count == 3, "the channel");
        var cats = t.Conversation("#cats");
        async Task Says(string expected)
        {
            var next = server.Expect("PRIVMSG");
            await Until(t, () => next.IsCompleted, expected);
            Assert.Matches($"PRIVMSG #cats :{expected}$", await next);
        }

        // Only the user sees all of it, wherever they are.
        t.App.Current = t.Network.Server;
        Assert.True(await Type(t, "/unscramble help", t.Network.Server));
        var lines = t.Network.Server.Lines.Select(l => l.PlainText).ToList();
        Assert.Contains("# How to play Unscramble", lines);
        Assert.Contains(lines, l => l.Contains("/unscramble about music", StringComparison.Ordinal));
        Assert.False(await Type(t, "/unscramble help channel", t.Network.Server));
        t.App.Current = cats;

        // Nobody else gets an answer while there is no game.
        const string Help = @"How to play Unscramble: .* There are 30 seconds for each word, and a hint at half time\.";
        await server.Send(":bob!b@h PRIVMSG #cats :unscramble help");
        await Until(t, () => cats.Lines.Any(l => l.Sender == "bob" && l.Text == "unscramble help"), "the request before the game");
        Assert.True(await Type(t, "/unscramble help channel", cats));
        await Says(Help);

        // In a game anyone can ask, but not again and again, and not where only some see it.
        Assert.True(await Type(t, "/unscramble 1 time 45", cats));
        await Says("Unscramble! .* For help, say: unscramble help");
        await Says("Word 1 of 1, .*");
        await server.Send(":bob!b@h PRIVMSG @#cats :unscramble help", ":bob!b@h PRIVMSG #cats :!Unscramble  help?");
        await Until(t, () => cats.Lines.Any(l => l.Sender == "bob" && l.Text == "!Unscramble  help?"), "Bob's request for help");
        await Says(Help.Replace("30", "45", StringComparison.Ordinal));
        await server.Send(":alice!a@h PRIVMSG #cats :unscramble help");
        await Until(t, () => cats.Lines.Any(l => l.Sender == "alice" && l.Text == "unscramble help"), "Alice's request for help");
        Assert.False(await Type(t, "/unscramble scores", cats));
        Assert.True(await Type(t, "/pass", cats));
        PassHelpLimit(t);
        await server.Send(":alice!a@h PRIVMSG #cats :unscramble help me", ":alice!a@h PRIVMSG #cats :unscramble help");
        await Says(Help.Replace("30", "45", StringComparison.Ordinal));
        Assert.True(await Type(t, "/pass", cats));
        PassHelpLimit(t);
        Assert.True(await Type(t, "/set unscramble.helps off", cats));
        await server.Send(":bob!b@h PRIVMSG #cats :unscramble help", ":bob!b@h PRIVMSG #cats :that is all");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.Contains("that is all", StringComparison.Ordinal)), "the last message");
        Assert.True(await Type(t, "/unscramble stop", cats));
        await Says("The game was stopped.*");
        Assert.True(await Type(t, "/unscramble 1", cats));
        await Says(@"Unscramble! .* gets the point\.");
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Own_words_to_unscramble_can_be_removed_and_all_with_the_same_letters_are_right() => OneThread.Run(async () =>
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server);
        Install(t, "unscramble", """
            const real = applecat.after;
            applecat.after = (time, run) => real(time > 5 ? 100 : 0.01, run);
            lists.splice(0);
            """);
        await t.Network.ConnectAsync();
        await server.Accept();
        await server.Expect("JOIN");
        await server.Send(":me!u@h JOIN #cats", ":s 353 me = #cats :@me alice", ":s 366 me #cats :End");
        await Until(t, () => t.Network.Find("#cats")?.People.Count == 2, "the channel");
        var cats = t.Conversation("#cats");
        t.App.Current = cats;
        async Task Says(string expected)
        {
            var next = server.Expect("PRIVMSG");
            await Until(t, () => next.IsCompleted, expected);
            Assert.Contains(" :" + expected, await next, StringComparison.Ordinal);
        }

        Assert.False(await Type(t, "/unscramble remove rocket", cats));
        Assert.Equal("You haven't added any words", Last(t));
        Assert.True(await Type(t, "/unscramble add listen silent rocket", cats));
        Assert.False(await Type(t, "/unscramble remove", cats));
        Assert.EndsWith("Yours are listen, silent, rocket", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/unscramble remove Rocket kitten", cats));
        Assert.Equal("Removed rocket. There are 2 words of your own", Last(t));

        // Whichever of the two is asked, both are right.
        Assert.True(await Type(t, "/unscramble 1", cats));
        await Says("Unscramble! 1 word");
        await Says("Word 1 of 1");
        await server.Send(":alice!a@h PRIVMSG #cats :rocket", ":alice!a@h PRIVMSG #cats :silent");
        await Says("alice found it: silent. That's 1 point.");
        Assert.Empty(t.Failures);
    });

    /// <summary>Nothing real is asked: the script gets a site of the test's own.</summary>
    [Fact]
    public void Words_to_unscramble_come_from_anywhere() => OneThread.Run(async () =>
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server);
        Install(t, "unscramble", """
            const real = applecat.after;
            applecat.after = (time, run) => real(time > 5 ? 2 : 0.01, run);
            const asked = [];
            let isDown = false;
            const page = `<head><title>secret</title></head><script>const garbage = 1;</script><p class="purple">Berlin <b>listen</b> to&nbsp;it, don't-wander https://example.org/orange abc</p>`;
            globalThis.fetch = async address => {
              asked.push(address);
              return { ok: !isDown, status: isDown ? 503 : 200, text: async () => page };
            };
            applecat.command("asked", (_, where) => where.print(asked.splice(0).join(" ") || "none"));
            applecat.command("down", () => { isDown = true; });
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

        async Task<string> Asked()
        {
            await Type(t, "/asked", cats);
            return Last(t);
        }

        // Subjects have words of their own, under more than one name, and no site is asked.
        Assert.True(await Type(t, "/unscramble 1 about  The  Sea", cats));
        await Says(@"Unscramble! 1 word about the sea, 30 seconds for each\. .*");
        await Says("Word 1 of 1, about the sea, .*");
        Assert.True(await Type(t, "/unscramble stop", cats));
        await Says("The game was stopped.*");
        Assert.True(await Type(t, "/unscramble 50 about anything", cats));
        await Says(@"Unscramble! \d\d words about (?!anything).*");
        await Says("Word 1 of .*");
        Assert.True(await Type(t, "/unscramble stop", cats));
        await Says("The game was stopped.*");
        Assert.Equal("none", await Asked());

        // A page is the only one that is asked. Names, code and addresses in it are left out.
        Assert.True(await Type(t, "/set unscramble.source from https://example.org/a?b=1", cats));
        Assert.True(await Type(t, "/unscramble", cats));
        await Says(@"Unscramble! 1 word from example\.org, .*");
        await Says(@"Word 1 of 1, from example\.org, 6 letters: .*");

        // Another word with the same letters is right too.
        await server.Send(":bob!b@h PRIVMSG #cats :teslin", ":alice!a@h PRIVMSG #cats :Silent");
        await Says("alice found it: silent.*");
        await Says("That was the last word.*");
        Assert.Equal("https://example.org/a?b=1", await Asked());

        Assert.True(await Type(t, "/set unscramble.source music", cats));
        Assert.False(await Type(t, "/unscramble", cats));
        Assert.StartsWith("The setting for where words come from", Last(t), StringComparison.Ordinal);
        Assert.False(await Type(t, "/unscramble about nothing", cats));
        Assert.StartsWith("There are words about animals, art, ", Last(t), StringComparison.Ordinal);
        await Asked();
        Assert.True(await Type(t, "/set -default unscramble.source", cats));
        Assert.True(await Type(t, "/unscramble 2", cats));
        await Says("Unscramble! 2 words, .*");
        await Says("Word 1 of 2, .*");
        Assert.True(await Type(t, "/unscramble stop", cats));
        await Says("The game was stopped.*");
        Assert.Equal("none", await Asked());

        await Type(t, "/down", cats);
        Assert.False(await Type(t, "/unscramble from https://example.org", cats));
        Assert.Equal("The words couldn't be fetched: the site answered 503", Last(t));
        Assert.False(await Type(t, "/unscramble stop", cats));
        Assert.Empty(t.Failures);
    });

    /// <summary>A script that thinks for too long keeps the whole program waiting.</summary>
    [Trait("Run", "Alone")]
    [Theory]
    [InlineData("'<nav '.repeat(200000) + '>kitten'", "")]
    [InlineData("'<'.repeat(900000)", "")]
    [InlineData("'&a'.repeat(400000)", "")]
    [InlineData("'<p>puppies 1 < 2 and '.repeat(50000)", "puppies")]
    [InlineData("'<!DOCTYPE strange><!-- purple --><script>if (a < banana) {}</script><STYLE>orange</style >melons'", "melons")]
    public void No_page_keeps_unscramble_busy(string page, string words) => OneThread.Run(async () =>
    {
        await using var t = App();
        Install(t, "unscramble", $$"""
            globalThis.fetch = async () => ({ ok: true, status: 200, text: async () => {{page}} });
            applecat.command("found", async (_, where) => where.print(`found ${(await wordsFrom("")).join(" ")}.`));
            """);
        _ = Type(t, "/found");
        await Until(t, () => t.Failures.Count > 0 || t.Network.Server.Lines.Any(l => l.Text.StartsWith("found", StringComparison.Ordinal)), "the words");
        Assert.Empty(t.Failures);
        Assert.Equal($"found {words}.", Last(t));
    });

    [Fact]
    public void Words_not_to_suggest_are_not_alternate_answers()
    {
        var groups = File.ReadAllLines(Path.Combine(PathOf("unscramble", "unscramble"), "alike.txt"));
        Assert.Empty(groups.SelectMany(g => g.Split(' ')).Intersect(NotToSuggest, StringComparer.Ordinal));
        Assert.All(groups, g => Assert.Contains(' ', g));
    }

    [Fact]
    public void Only_the_player_who_says_the_word_gets_the_point() => OneThread.Run(async () =>
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server);
        Install(t, "unscramble", """
            const real = applecat.after;
            applecat.after = (time, run) => real(time > 5 ? 100 : 0.01, run);
            lists.splice(0, lists.length, { kind: "a spice", words: ["ginger"] });
            """);
        await t.Network.ConnectAsync();
        await server.Accept();
        await server.Expect("JOIN");
        await server.Send(":me!u@h JOIN #cats", ":s 353 me = #cats :@me alice bob", ":s 366 me #cats :End");
        await Until(t, () => t.Network.Find("#cats")?.People.Count == 3, "the channel");
        var cats = t.Conversation("#cats");
        t.App.Current = cats;
        async Task<string> NextLine()
        {
            var next = server.Expect("PRIVMSG");
            await Until(t, () => next.IsCompleted, "the next line");
            return await next;
        }

        Assert.True(await Type(t, "/unscramble 1", cats));
        Assert.Contains("Unscramble!", await NextLine(), StringComparison.Ordinal);
        Assert.Contains("Word 1 of 1", await NextLine(), StringComparison.Ordinal);
        var other = Assert.Single(NotToSuggest, word => word.Order().SequenceEqual("ginger".Order()));
        await server.Send($":bob!b@h PRIVMSG #cats :{other}", ":alice!a@h PRIVMSG #cats :ginger");
        Assert.Contains("alice found it: ginger. That's 1 point.", await NextLine(), StringComparison.Ordinal);
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Subjects_to_unscramble_have_enough_words_and_no_name_twice()
    {
        var subjects = File.ReadAllLines(Path.Combine(PathOf("unscramble", "unscramble"), "subjects.txt"));
        Assert.All(subjects, s => Assert.Matches("^[a-z]+( [a-z]+)*(, [a-z]+( [a-z]+)*)*:( [a-z]{5,13}){30,}$", s));
        var names = subjects.SelectMany(s => s.Split(": ")[0].Split(", ")).ToList();
        Assert.Equal(names.Count, names.Distinct().Count());
        var known = File.ReadAllLines(Path.Combine(PathOf("wordchain", "wordchain"), "words.txt")).ToHashSet();
        Assert.All(subjects.SelectMany(s => s.Split(": ")[1].Split(' ')), w => Assert.Contains(w, known));

        // Each group has the same letters, and all are different.
        var groups = File.ReadAllLines(Path.Combine(PathOf("unscramble", "unscramble"), "alike.txt"));
        Assert.All(groups, g => Assert.Single(g.Split(' ').Select(w => string.Concat(w.Order())).Distinct()));
        Assert.Equal(groups.Length, groups.Select(g => string.Concat(g.Split(' ')[0].Order())).Distinct().Count());
    }

    [Fact]
    public void Every_word_to_unscramble_can_be_told_from_the_others()
    {
        var lists = File.ReadAllText(PathOf("unscramble", "unscramble.js")).Split("const lists = `")[1].Split('`')[0].Trim().Split('\n');
        Assert.All(lists, l => Assert.Matches("^(an?|something) [a-z ]+: [a-z]{5,}( [a-z]{5,})+$", l));
        var words = lists.SelectMany(l => l.Split(": ")[1].Split(' ')).ToList();
        Assert.True(words.Count > 150);
        Assert.Equal(words.Count, words.Select(w => string.Concat(w.Order())).Distinct().Count());
    }

    /// <summary>The words are the same with colors and without, as many people listen to a channel.</summary>
    [Fact]
    public void Letters_to_unscramble_can_be_seen_as_tiles() => OneThread.Run(async () =>
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server);
        Install(t, "unscramble", """
            const real = applecat.after;
            applecat.after = (time, run) => real(time > 5 ? 2 : 0.01, run);
            lists.splice(0, lists.length, { kind: "an animal", words: ["ox\u00e9"] });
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

        Assert.True(await Type(t, "/set unscramble.colors on", cats));
        Assert.True(await Type(t, "/unscramble 1", cats));
        await Says("Unscramble! .*");
        const string Tile = "\u000301,08[OXÉ]\u000f";
        await Says($"Word 1 of 1, an animal, 3 letters: {Tile}, {Tile}, {Tile}\\. You have 30 seconds");
        await Until(t, () => cats.Lines.Any(l => System.Text.RegularExpressions.Regex.IsMatch(l.PlainText, "3 letters: [OXÉ], [OXÉ], [OXÉ]\\. You have")), "the same words");
        await server.Send(":alice!a@h PRIVMSG #cats :oxe");
        await Says("alice found it: \u000300,03oxé\u000f\\. That's 1 point\\.");
        Assert.DoesNotContain(t.Listener.Said, s => s.Contains('\u0003', StringComparison.Ordinal));
        Assert.Empty(t.Failures);
    });
}

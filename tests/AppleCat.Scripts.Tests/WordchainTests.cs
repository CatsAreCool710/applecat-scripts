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
    [InlineData("/wordchain", "^Word Chain is played in a channel$")]
    [InlineData("/wordchain stop", "^Word Chain is played in a channel$")]
    [InlineData("/wordchain help channel", "^Word Chain is played in a channel$")]
    public void What_wordchain_cannot_do_is_told(string typed, string expected) => Commands_answer("wordchain", typed, expected, isDone: false);

    /// <summary>A channel with a game in it, whose clock only goes on with /pass SECONDS.</summary>
    private async Task WithChain(Func<TestApp, ScriptedServer, Conversation, Func<string, Task>, Task> play, string timers = "time > 5 ? 100 : 0.01")
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server);
        Install(t, "wordchain", $$"""
            const real = applecat.after;
            applecat.after = (time, run) => real({{timers}}, run);
            let passed = 0;
            const now = Date.now;
            Date.now = () => now() + passed;
            applecat.command("pass", text => { passed += Number(text) * 1000; });
            starts.splice(0, starts.length, "kitten");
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
        });
        Assert.Empty(t.Failures);
    }

    private const string ChainStart = @"Word Chain! Say one word .* 30 seconds for each\. For help, say: wordchain help\. The first word is kitten\. Next letter: N";

    [Fact]
    public void Words_make_a_chain() => OneThread.Run(() => WithChain(async (t, server, cats, says) =>
    {
        foreach (var wrong in new[] { "stop", "again", "undo", "scores", "what", "time", "time 9", "time 301", "time 45x", "help me" })
        {
            Assert.False(await Type(t, "/wordchain " + wrong, cats));
        }

        Assert.True(await Type(t, "/wordchain", cats));
        await says(ChainStart);
        Assert.False(await Type(t, "/wordchain", cats));
        Assert.False(await Type(t, "/wordchain undo", cats));

        // Talk, another letter, too short, no word, and what not everyone sees.
        await server.Send(":bob!b@h PRIVMSG #cats :nice to see you", ":bob!b@h PRIVMSG #cats :tiger", ":bob!b@h PRIVMSG #cats :no", ":bob!b@h PRIVMSG #cats :nnnn",
            ":bob!b@h PRIVMSG #cats :n1ght", ":bob!b@h PRIVMSG @#cats :nest", ":alice!a@h PRIVMSG #cats :Night!", ":bob!b@h PRIVMSG #cats :nose");
        await says("night. Next letter: T");
        Assert.True(await Type(t, "/wordchain again", cats));
        Assert.Matches(@"^The last word is night\. Next letter: T\. \d+ seconds left$", Last(t));

        // Alone, one person can go on. Accents make no other letter, and the user can play too.
        await server.Send(":alice!a@h PRIVMSG #cats :touch\u00e9");
        await says("touché. Next letter: E");
        Assert.True(await Type(t, "elephant", cats));
        await says("elephant");
        await says("elephant. Next letter: T");

        // Now there are two, so they take turns, until half the time is over.
        await server.Send(":alice!a@h PRIVMSG #cats :tiger");
        await says("tiger. Next letter: R");
        await server.Send(":alice!a@h PRIVMSG #cats :rabbit");
        await says("Let someone else go first");
        Assert.True(await Type(t, "/pass 16", cats));
        await server.Send(":alice!a@h PRIVMSG #cats :rabbit");
        await says("rabbit. Next letter: T");
        await server.Send(":bob!b@h PRIVMSG #cats :TIGER");
        await says("tiger was used already");
        await server.Send(":bob!b@h PRIVMSG #cats :touche", ":bob!b@h PRIVMSG #cats :txt");
        await says("txt. Next letter: T");

        // What isn't a word can be taken away, but not said again.
        Assert.True(await Type(t, "/wordchain undo", cats));
        await says(@"txt doesn't count\. Back to rabbit\. Next letter: T");
        await server.Send(":bob!b@h PRIVMSG #cats :txt", ":bob!b@h PRIVMSG #cats :toast");
        await says("toast. Next letter: T");
        Assert.True(await Type(t, "/wordchain stop", cats));
        await says(@"The game was stopped\. The chain has 6 words, and the last was toast\. Points: alice 4, me 1, bob 1\.");
        Assert.False(await Type(t, "/wordchain stop", cats));
        Assert.True(await Type(t, "/wordchain scores", cats));
        await says(@"The longest chain in #cats has 6 words\. Most points: alice 4, me 1, bob 1\.");
    }));

    [Fact]
    public void A_chain_ends_when_the_time_is_up() => OneThread.Run(() => WithChain(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/wordchain", cats));
        await says(ChainStart);
        await says("10 seconds left for a word with N");
        await says(@"Time's up\. Nobody added a word\.");
        Assert.False(await Type(t, "/wordchain scores", cats));
        Assert.True(await Type(t, "/set wordchain.warning 0", cats));
        Assert.True(await Type(t, "/set wordchain.letters 5", cats));
        foreach (var (words, record) in new[] { ("night", ""), ("noise eagle", " It is the longest here so far!") })
        {
            Assert.True(await Type(t, "/wordchain time 45", cats));
            await says("Word Chain! .* 45 seconds .*");
            foreach (var word in words.Split(' '))
            {
                await server.Send($":bob!b@h PRIVMSG #cats :{word[..4]}", $":bob!b@h PRIVMSG #cats :{word}");
                await says(word + ". Next letter: .");
            }

            var total = words.Split(' ').Length;
            await says($@"Time's up\. The chain has {(total == 1 ? "1 word" : "2 words")}, and the last was \w+\.{record} Points: bob {total}\.");
        }

        Assert.Empty(t.Failures);
    }, "time > 5 ? 0.6 : 0.01"));

    [Fact]
    public void Quick_words_of_a_chain_are_told_together() => OneThread.Run(() => WithChain(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/wordchain", cats));
        await says(ChainStart);
        await server.Send(":alice!a@h PRIVMSG #cats :night", ":bob!b@h PRIVMSG #cats :tiger", ":alice!a@h PRIVMSG #cats :rabbit", ":bob!b@h PRIVMSG #cats :tiger");
        await says(@"night, tiger, rabbit\. Next letter: T\. tiger was used already");

        // What wasn't told yet comes before the end.
        await server.Send(":alice!a@h PRIVMSG #cats :that is all", ":bob!b@h PRIVMSG #cats :toast");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.Contains("toast", StringComparison.Ordinal)), "the last word");
        Assert.True(await Type(t, "/wordchain stop", cats));
        await says("toast. Next letter: T");
        await says(@"The game was stopped\. The chain has 4 words.*");
    }, "time > 5 ? 100 : time > 0 ? 0.4 : 0"));

    [Fact]
    public void Wordchain_tells_how_to_play_it() => OneThread.Run(() => WithChain(async (t, server, cats, says) =>
    {
        // Only the user sees all of it, wherever they are.
        t.App.Current = t.Network.Server;
        Assert.True(await Type(t, "/wordchain help", t.Network.Server));
        Assert.Contains("# How to play Word Chain", t.Network.Server.Lines.Select(l => l.PlainText));
        t.App.Current = cats;

        // Nobody else gets an answer while there is no game.
        const string Help = @"How to play Word Chain: .* for 30 seconds\.";
        await server.Send(":bob!b@h PRIVMSG #cats :wordchain help");
        Assert.True(await Type(t, "/wordchain help channel", cats));
        await says(Help);
        Assert.True(await Type(t, "/wordchain time 45", cats));
        await says("Word Chain! .*");
        await server.Send(":bob!b@h PRIVMSG @#cats :wordchain help", ":bob!b@h PRIVMSG #cats :!Word chain  help?", ":alice!a@h PRIVMSG #cats :wordchain help");
        await says(Help.Replace("30", "45", StringComparison.Ordinal));
        Assert.True(await Type(t, "/pass 31", cats));
        await server.Send(":alice!a@h PRIVMSG #cats :wordchain help");
        await says(Help.Replace("30", "45", StringComparison.Ordinal));
        Assert.True(await Type(t, "/pass 31", cats));
        Assert.True(await Type(t, "/set wordchain.helps off", cats));
        await server.Send(":bob!b@h PRIVMSG #cats :wordchain help", ":bob!b@h PRIVMSG #cats :that is all");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.Contains("that is all", StringComparison.Ordinal)), "the last message");
        Assert.True(await Type(t, "/wordchain stop", cats));
        await says("The game was stopped.*");
        Assert.True(await Type(t, "/wordchain", cats));
        await says(@"Word Chain! .* for each\. The first word is .*");
    }));
}

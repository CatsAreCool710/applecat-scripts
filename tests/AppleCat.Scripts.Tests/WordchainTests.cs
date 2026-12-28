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
    private async Task WithChain(Func<TestApp, ScriptedServer, Conversation, Func<string, Task>, Task> play, string timers = "time > 5 ? 100 : 0.01", string? site = null)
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
            {{site ?? "globalThis.fetch = async () => { throw new Error('nothing is asked'); };"}}
            """);
        await t.Network.ConnectAsync();
        await server.Accept();
        await server.Expect("JOIN");
        await server.Send(":me!u@h JOIN #cats", ":s 353 me = #cats :@me alice bob", ":s 366 me #cats :End");
        await Until(t, () => t.Network.Find("#cats")?.People.Count == 3, "the channel");
        var cats = t.Conversation("#cats");
        t.App.Current = cats;
        Assert.True(site is not null || await Type(t, "/set wordchain.checks off", cats));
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
        foreach (var wrong in new[] { "stop", "again", "undo", "allow", "allow wifi", "scores", "what", "time", "time 9", "time 301", "time 45x", "help me" })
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
        await server.Send(":bob!b@h PRIVMSG #cats :touche");
        await says("touche was used already");
        await server.Send(":bob!b@h PRIVMSG #cats :txt");
        await says("txt. Next letter: T");

        // What isn't a word can be taken away, but not said again.
        Assert.True(await Type(t, "/wordchain undo", cats));
        await says(@"txt doesn't count\. Back to rabbit\. Next letter: T");
        await server.Send(":bob!b@h PRIVMSG #cats :txt");
        await says("txt was used already");
        await server.Send(":bob!b@h PRIVMSG #cats :toast");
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
    }, "time > 5 ? 1.5 : 0.01"));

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
    }, "time > 5 ? 100 : time > 0 ? 1.5 : 0"));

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

    /// <summary>Stands in for the site: what it tells of each word, and what else it finds.</summary>
    private const string WordSite = """
        const facts = {
          night: { tags: ["f:145"], defs: ["n\tThe time when the Sun is down."] },
          tiger: { tags: ["f:5"], defs: ["n\tA large cat."] },
          rabbit: { tags: ["f:8"], defs: ["n\tA small mammal."] },
          rabid: { tags: ["f:1"], defs: ["adj\tFurious."] },
          rabat: { tags: ["n", "f:0.4"], defs: ["n\tA piece of cloth."] },
          rabbi: { tags: ["f:3"], defs: ["n\t(derogatory) Not the real meaning."] },
          rabit: { tags: ["N", "f:0.005"], defs: ["N\tA musician."], defHeadword: "Rabit" },
          recieve: { tags: ["f:0.03"], defs: ["v\tMisspelling of receive. [To get]"] },
          receive: { tags: ["f:40"], defs: ["v\tTo get."] },
          tigers: { tags: ["f:0.2"], defs: ["n\tA team."], defHeadword: "Tigers" },
          eeg: { tags: ["f:3"] },
          yodelled: { tags: ["f:0.0034"], defs: ["v\tTo sing in a way."], defHeadword: "yodel" },
        };
        const asked = [];
        let state = "";
        globalThis.fetch = async address => {
          asked.push(address.split(".com/")[1]);
          if (state === "slow") {
            await new Promise(() => {});
          }

          const word = /s[pl]?=([a-z]+)/.exec(address)[1];
          const list = address.includes("/sug?") ? [{ word: "rabbit" }, { word: "rabid dog" }, { word: "rabbi" }, { word: "tiger" }] : address.includes("sl=") ? [{ word: "rabid" }, { word: "rabat" }]
            : facts[word] ? [{ word, ...facts[word] }] : [{ word: "other", tags: ["f:50"] }];
          return { ok: state !== "down", status: state === "down" ? 503 : 200, json: async () => list };
        };
        applecat.command("asked", (_, where) => where.print(asked.splice(0).join(" ") || "none"));
        applecat.command("site", text => { state = text; });
        """;

    [Fact]
    public void Only_real_words_count_in_a_chain() => OneThread.Run(() => WithChain(async (t, server, cats, says) =>
    {
        async Task<string> Asked()
        {
            await Type(t, "/asked", cats);
            return Last(t);
        }

        Assert.True(await Type(t, "/wordchain time 120", cats));
        await says(@"Word Chain! .* 120 seconds for each\. Words are checked at datamuse\.com\. For help, .*");

        // Only words that could be next are sent, and nothing of who said them.
        await server.Send(":bob!b@h PRIVMSG #cats :nice to see you", ":bob!b@h PRIVMSG #cats :tiger", ":bob!b@h PRIVMSG #cats :night");
        await says("night. Next letter: T");
        await server.Send(":bob!b@h PRIVMSG #cats :tiger");
        await says("tiger. Next letter: R");
        Assert.Equal("words?sp=night&max=1&md=df words?sp=tiger&max=1&md=df", await Asked());

        // What was meant is told, without rude or rare words.
        await server.Send(":bob!b@h PRIVMSG #cats :rabit");
        await says(@"rabit isn't in the dictionary\. Did you mean rabbit or rabid\?");
        await Asked();
        await server.Send(":bob!b@h PRIVMSG #cats :recieve");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.Contains("recieve", StringComparison.Ordinal)), "the word");
        Assert.True(await Type(t, "/pass 6", cats));
        await says(@"recieve isn't in the dictionary\. Did you mean receive\?");
        Assert.Equal("words?sp=recieve&max=1&md=df words?sp=receive&max=1&md=df", await Asked());

        // One that isn't there can be let in, for this game.
        Assert.True(await Type(t, "/wordchain allow Rabit", cats));
        Assert.Equal("rabit counts in this game now, when someone says it", Last(t));
        Assert.False(await Type(t, "/wordchain allow", cats));
        Assert.False(await Type(t, "/wordchain allow two words", cats));
        await server.Send(":bob!b@h PRIVMSG #cats :rabit");
        await says("rabit. Next letter: T");

        // The site knows no accents, and isn't asked about them.
        await server.Send(":bob!b@h PRIVMSG #cats :touch\u00e9");
        await says("touché. Next letter: E");
        Assert.Equal("none", await Asked());

        // Without the site, the game goes on.
        await Type(t, "/site down", cats);
        await server.Send(":bob!b@h PRIVMSG #cats :eagley");
        await says("eagley. Next letter: Y");
        Assert.Contains(cats.Lines, l => l.PlainText.EndsWith("Words can't be checked now, so all of them count: the site answered 503", StringComparison.Ordinal));
        await server.Send(":bob!b@h PRIVMSG #cats :yyyx");
        await says("yyyx. Next letter: X");
        Assert.True(await Type(t, "/pass 61", cats));
        await Type(t, "/site slow", cats);
        await server.Send(":bob!b@h PRIVMSG #cats :xqz");
        await says("xqz. Next letter: Z");
        Assert.True(await Type(t, "/wordchain stop", cats));
        await says(@"The game was stopped\. .*");
    }, "time > 5 ? 100 : time === 3 && state !== 'slow' ? 30 : 0.01", WordSite));

    [Theory]
    [InlineData("night", true)]
    [InlineData("eeg", true)]
    [InlineData("tigers", true)]
    [InlineData("yodelled", true)]
    [InlineData("rabit", false)]
    [InlineData("recieve", false)]
    [InlineData("qwxy", false)]
    public void Real_words_are_told_from_mistakes(string word, bool isReal) => OneThread.Run(async () =>
    {
        await using var t = App();
        Install(t, "wordchain", WordSite + $$"""

            applecat.command("look", async (_, where) => where.print(`real ${(await look("{{word}}")).isReal}`));
            """);
        await Type(t, "/look");
        await Until(t, () => t.Failures.Count > 0 || Last(t).StartsWith("real", StringComparison.Ordinal), "the answer");
        Assert.Empty(t.Failures);
        Assert.Equal(isReal ? "real true" : "real false", Last(t));
    });
}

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
using AppleCat.Irc.Session;

namespace AppleCat.Scripts.Tests;

public sealed partial class ScriptTests
{
    [Theory]
    [InlineData("/wordchain", "^Word Chain is played in a channel$")]
    [InlineData("/wordchain stop", "^Word Chain is played in a channel$")]
    [InlineData("/wordchain help channel", "^Word Chain is played in a channel$")]
    public void What_wordchain_cannot_do_is_told(string typed, string expected) => Commands_answer("wordchain", typed, expected, isDone: false);

    [Fact]
    public void Undo_takes_the_point_from_the_name_that_earned_it() => WithGame("wordchain", async (t, cats, game, answer, taken) =>
    {
        t.Network.Handle(In("#cats", "alice", await answer()));
        Assert.Equal(1, await taken());
        t.Network.Handle(new NickChangedEvent("alice", "ally", ["#cats"], false));
        Assert.Equal("ally", await Js(t, cats, "rigGame().chain.at(-1).key"));
        Assert.Equal("alice", await Js(t, cats, "Object.keys(kept.get(rigGame().place).points).join()"));
        Assert.True(await Type(t, "/wordchain undo", cats));
        Assert.Equal("", await Js(t, cats, "Object.keys(rigGame().scores).join()"));
        Assert.Equal("", await Js(t, cats, "Object.keys(kept.get(rigGame().place).points).join()"));
    });

    [Fact]
    public void Undo_keeps_the_name_of_an_earlier_winner() => WithGame("wordchain", async (t, cats, game, answer, taken) =>
    {
        await Js(t, cats, "kept.change(rigGame().place, { longest: 2, points: scores() }, its => give(its.points, 'alice', 'alice', 3))");
        t.Network.Handle(In("#cats", "alice", await answer()));
        Assert.Equal(1, await taken());
        t.Network.Handle(new NickChangedEvent("alice", "ally", ["#cats"], false));
        Assert.True(await Type(t, "/wordchain undo", cats));
        Assert.Equal("alice,3", await Js(t, cats, "Object.values(kept.get(rigGame().place).points.alice).join()"));
    });

    /// <summary>A channel with a game in it, whose clock only goes on with /pass SECONDS.</summary>
    private async Task WithChain(Func<TestApp, ScriptedServer, Conversation, Func<string, Task>, Task> play, string timers = "time > 5 ? 100 : 0.01", bool checks = false, TimeProvider? clock = null)
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server, clock);
        Install(t, "wordchain", $$"""
            const real = applecat.after;
            applecat.after = (time, run) => real({{timers}}, run);
            let passed = 0;
            const now = Date.now;
            Date.now = () => now() + passed;
            applecat.command("pass", text => { passed += Number(text) * 1000; });
            Math.random = () => 0;
            const all = read;
            read = async () => { await all(); starts = ["kitten"]; };
            globalThis.fetch = async () => { throw new Error("No site is asked"); };
            // As if both had come at the same moment, however slow this computer is.
            applecat.command("both", text => {
              for (const word of text.split(" ")) {
                add([...games.values()][0], { word, written: word, nick: "bob", key: "bob" });
              }
            });
            """);
        await t.Network.ConnectAsync();
        await server.Accept();
        await server.Expect("JOIN");
        await server.Send(":me!u@h JOIN #cats", ":s 353 me = #cats :@me alice bob", ":s 366 me #cats :End");
        await Until(t, () => t.Network.Find("#cats")?.People.Count == 3, "the channel");
        var cats = t.Conversation("#cats");
        t.App.Current = cats;
        Assert.True(checks || await Type(t, "/set wordchain.checks off", cats));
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
        await Until(t, () => cats.Lines.Any(l => l.Sender == "bob" && l.Text == "wordchain help"), "the request before the game");
        Assert.True(await Type(t, "/wordchain help channel", cats));
        await says(Help);
        Assert.True(await Type(t, "/wordchain time 45", cats));
        await says("Word Chain! .*");
        await server.Send(":bob!b@h PRIVMSG @#cats :wordchain help", ":bob!b@h PRIVMSG #cats :!Word chain  help?");
        await Until(t, () => cats.Lines.Any(l => l.Sender == "bob" && l.Text == "!Word chain  help?"), "Bob's request for help");
        await says(Help.Replace("30", "45", StringComparison.Ordinal));
        await server.Send(":alice!a@h PRIVMSG #cats :wordchain help");
        await Until(t, () => cats.Lines.Any(l => l.Sender == "alice" && l.Text == "wordchain help"), "Alice's request for help");
        Assert.True(await Type(t, "/pass 31", cats));
        PassHelpLimit(t);
        await server.Send(":alice!a@h PRIVMSG #cats :wordchain help");
        await says(Help.Replace("30", "45", StringComparison.Ordinal));
        Assert.True(await Type(t, "/pass 31", cats));
        PassHelpLimit(t);
        Assert.True(await Type(t, "/set wordchain.helps off", cats));
        await server.Send(":bob!b@h PRIVMSG #cats :wordchain help", ":bob!b@h PRIVMSG #cats :that is all");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.Contains("that is all", StringComparison.Ordinal)), "the last message");
        Assert.True(await Type(t, "/wordchain stop", cats));
        await says("The game was stopped.*");
        Assert.True(await Type(t, "/wordchain", cats));
        await says(@"Word Chain! .* for each\. The first word is .*");
    }, clock: new HelpClock()));

    [Fact]
    public void Only_real_words_count_in_a_chain() => OneThread.Run(() => WithChain(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/wordchain", cats));
        await says(ChainStart);
        await server.Send(":bob!b@h PRIVMSG #cats :night");
        await says("night. Next letter: T");
        await server.Send(":bob!b@h PRIVMSG #cats :tiger");
        await says("tiger. Next letter: R");

        // What was meant is told, for the first of those that come quickly.
        Assert.True(await Type(t, "/both rabit rxyz", cats));
        await says(@"rabit isn't in the dictionary\. Did you mean rabbit or rabid\?");
        Assert.True(await Type(t, "/pass 6", cats));
        await server.Send(":bob!b@h PRIVMSG #cats :rqwzx");
        await says("rqwzx isn't in the dictionary");

        // One that isn't there can be let in, for this game.
        Assert.True(await Type(t, "/wordchain allow Rabit", cats));
        Assert.Equal("rabit counts in this game now, when someone says it", Last(t));
        Assert.False(await Type(t, "/wordchain allow", cats));
        Assert.False(await Type(t, "/wordchain allow two words", cats));
        await server.Send(":bob!b@h PRIVMSG #cats :rabit");
        await says("rabit. Next letter: T");

        // Accents make no difference, and the list has no words in other letters.
        await server.Send(":bob!b@h PRIVMSG #cats :touch\u00e9");
        await says("touché. Next letter: E");
        await server.Send(":bob!b@h PRIVMSG #cats :e\u044f\u044f");
        await says("e\u044f\u044f. Next letter: \u042f");
        Assert.True(await Type(t, "/wordchain stop", cats));
        await says(@"The game was stopped\. .*");
    }, checks: true));

    [Theory]
    [InlineData("rabbit", "true")]
    [InlineData("tigers", "true")]
    [InlineData("colour", "true")]
    [InlineData("color", "true")]
    [InlineData("yodelled", "true")]
    [InlineData("rabit", "false rabbit,rabid")]
    [InlineData("recieve", "false receive,relieve")]
    [InlineData("definately", "false definitely")]
    [InlineData("elefant", "false elephant")]
    [InlineData("kichen", "false kitchen")]
    [InlineData("shjt", "false shot,shut")]
    [InlineData("qwxy", "false")]
    public void Real_words_are_told_from_mistakes(string word, string expected) => OneThread.Run(async () =>
    {
        await using var t = App();
        Install(t, "wordchain", $$"""
            applecat.command("look", async (_, where) => {
              await read();
              where.print(`known ${words.has("{{word}}") || "false " + meant("{{word}}").join()}`.trim());
            });
            """);
        _ = Type(t, "/look");
        await Until(t, () => t.Failures.Count > 0 || (t.Listener.Said.Count > 0 && Last(t).StartsWith("known", StringComparison.Ordinal)), "the answer");
        Assert.Empty(t.Failures);
        Assert.Equal("known " + expected, Last(t));
    });

    private static readonly string[] NotToSuggest =
    [
        "arse", "arsed", "arses", "ass", "bastard", "bimbo", "booby", "brothel", "buggered", "bullshit",
        "castrate", "castration", "cocaine", "crap", "craps", "crotch", "crotches", "damned", "dopey", "dork",
        "dorky", "dumb", "dunce", "ejaculate", "ejaculation", "erections", "erotic", "erotically", "eroticism", "fart",
        "farted", "farting", "farts", "fetish", "fetishist", "genital", "genitals", "goddamn", "goddamned", "gonad",
        "gonads", "harlot", "heroin", "hooker", "horny", "idiot", "idiotic", "idiotically", "imbecile", "incest",
        "jackass", "jerk", "lewd", "loser", "losers", "milf", "milfs", "moron", "moronic", "motherfucker",
        "naked", "nigga", "niggaz", "nigger", "niggers", "nude", "nudes", "nudity", "orgy", "pee",
        "peed", "pees", "penis", "pervert", "perverted", "pimp", "piss", "pisses", "pubic", "puke",
        "rape", "raped", "rapes", "raping", "rapist", "retard", "retards", "schmuck", "scrota", "scum",
        "shit", "shite", "shites", "shittier", "slag", "slags", "slob", "slut", "sluts", "smut",
        "smuts", "smutty", "sperm", "spic", "stripper", "stupid", "stupidity", "stupidly", "tampon", "tampons",
        "testicle", "titillate", "tramp", "twat", "twats", "twit", "twits", "wankers", "wanks", "wetback",
        "whores", "wimp", "wimpy", "wop", "wops",
    ];

    [Fact]
    public void Words_that_a_player_can_say_need_not_be_suggested()
    {
        var parts = File.ReadAllText(Path.Combine(PathOf("wordchain", "wordchain"), "words.txt")).ReplaceLineEndings("\n").Trim().Split("\n\n");
        Assert.Equal(3, parts.Length);
        Assert.Empty(parts.Take(2).SelectMany(p => p.Split('\n')).Intersect(NotToSuggest, StringComparer.Ordinal));
    }

    [Fact]
    public void Chains_begin_with_many_words_that_people_can_go_on_from() => OneThread.Run(async () =>
    {
        await using var t = App();
        Install(t, "wordchain", """
            const said = [];
            applecat.command("look", async (_, where) => {
              await read();
              said.push(...Array.from({ length: 10 }, firstWord));
              if (said.length < 150) {
                where.print("more words");
                return;
              }

              const odd = starts.filter(w => !/^[a-z]{3,8}[^jquvxz]$/.test(w) || !words.has(w));
              where.print(`known ${words.size > 60_000} ${starts.length > 3_000} ${new Set(said).size} ${odd.join()} ${store.get("recent").length}`);
            });
            """);
        // Each first word writes the recent ones to disk. Spread the work over several script calls.
        using var limit = CancellationTokenSource.CreateLinkedTokenSource(TestContext.Current.CancellationToken);
        limit.CancelAfter(TimeSpan.FromSeconds(30));
        for (var i = 0; i < 15; i++)
        {
            t.Listener.Take();
            Assert.True(await Type(t, "/look").WaitAsync(limit.Token));
            Assert.Empty(t.Failures);
            if (i < 14)
            {
                Assert.Equal("more words", Last(t));
            }
        }

        await Until(t, () => t.Failures.Count > 0 || Last(t).StartsWith("known", StringComparison.Ordinal), "the answer");
        Assert.Empty(t.Failures);
        Assert.Equal("known true true 150  150", Last(t));
    });

    /// <summary>The words are the same with colors and without, as many people listen to a channel.</summary>
    [Fact]
    public void A_chain_of_words_can_be_seen_in_color() => OneThread.Run(() => WithChain(async (t, server, cats, says) =>
    {
        Assert.True(await Type(t, "/set wordchain.colors on", cats));
        Assert.True(await Type(t, "/wordchain", cats));
        await says("Word Chain! .* The first word is \u000300,02kitten\u000f\\. Next letter: \u000301,08N\u000f");
        await server.Send(":alice!a@h PRIVMSG #cats :night");
        await says("\u000300,02night\u000f\\. Next letter: \u000301,08T\u000f");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.EndsWith("night. Next letter: T", StringComparison.Ordinal)), "the same words");
        Assert.True(await Type(t, "/wordchain again", cats));
        Assert.Matches(@"^The last word is night\. Next letter: T\. \d+ seconds left$", Last(t));
        Assert.True(await Type(t, "/wordchain stop", cats));
        await says(".* The chain has 1 word, and the last was \u000300,02night\u000f\\..*");
        Assert.DoesNotContain(t.Listener.Said, s => s.Contains('\u0003', StringComparison.Ordinal));
    }));
}

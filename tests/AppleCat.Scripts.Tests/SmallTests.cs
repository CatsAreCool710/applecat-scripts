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
using Microsoft.Extensions.Time.Testing;

namespace AppleCat.Scripts.Tests;

/// <summary>The small scripts that answer or say one thing. No site is asked: each answer is made up here.</summary>
public sealed partial class ScriptTests
{
    [Theory]
    [InlineData("fuu", "/fuu", @"^F{4,9}U{8,16}$")]
    [InlineData("fuu", "/fuu 5 o'clock", @"^F+U+ 5 o'clock$")]
    [InlineData("fuu", "/freakout", @"^THIS IS RIDICULOUS!!! Sorry, I lost my cool\.$")]
    [InlineData("fuu", "/freakout 12,5 emails", @"^12,5 EMAILS!!! Sorry")]
    [InlineData("emotes", "/tableflip -at alice", @"^You'd better run, alice! \(╯°□°\)╯︵ ┻━┻$")]
    [InlineData("emotes", "/tableflip This table", @"^This table \(╯°□°\)╯︵ ┻━┻$")]
    [InlineData("emotes", "/face bear", @"^ʕ•ᴥ•ʔ$")]
    [InlineData("emotes", "/face bear Hello", @"^Hello ʕ•ᴥ•ʔ$")]
    [InlineData("emotes", "/face nobody", "^(Usage|There is|NAME)", false)]
    [InlineData("lookup", "/let_me how to boil an egg & more?", @"^https://letmegooglethat\.com/\?q=how\+to\+boil\+an\+egg\+%26\+more%3F$")]
    [InlineData("lookup", "/let_me -to alice -plain eggs", @"^alice: https://duckduckgo\.com/\?q=eggs$")]
    [InlineData("lookup", "/let_me", "^Usage", false)]
    [InlineData("wiki", "/wiki -s Guide dog", @"^https://en\.wikipedia\.org/wiki/Guide_dog$")]
    [InlineData("wiki", "/wiki -s [[Dog#Working dogs|dogs]]", @"^https://en\.wikipedia\.org/wiki/Dog#Working_dogs$")]
    [InlineData("wiki", "/wiki", "^Nobody named a page here lately", false)]
    [InlineData("wiki", "/wiki address wiki", @"^https://en\.wikipedia\.org/wiki/address_wiki$")]
    public void The_new_small_ones_answer(string name, string command, string expected, bool works = true) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, name, """
            for (const where of applecat.conversations) {
              where.tell = async text => { where.print(applecat.plain(text)); return true; };
            }
            globalThis.fetch = async () => { throw new Error("No site is asked"); };
            """);
        Assert.Equal(works, await Type(t, command, cats));
        Assert.Matches(expected, Last(t));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void A_link_added_by_wiki_is_shown_without_being_spoken() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "wiki");
        Assert.True(await Type(t, "/set wiki.links on", cats));
        t.Listener.Take();
        t.Network.Handle(In("#cats", "alice", "See [[Cat]]"));
        await Until(t, () => cats.Lines.Any(l => l.PlainText == "Cat: https://en.wikipedia.org/wiki/Cat"), "the address");
        Assert.DoesNotContain(t.Listener.Said, s => s.Contains("wikipedia", StringComparison.Ordinal));
        Assert.Contains(t.Listener.Said, s => s.Contains("[[Cat]]", StringComparison.Ordinal));
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData("Address book", "Address_book")]
    [InlineData("address", "")]
    public void A_wiki_page_can_begin_with_address(string page, string ending) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        var opened = new List<string>();
        t.App.WindowAsked += (_, _, address) => opened.Add(address);
        Install(t, "wiki");
        Assert.True(await Type(t, "/wiki " + page, cats));
        const string Wiki = "https://en.wikipedia.org/wiki/";
        if (ending.Length == 0)
        {
            Assert.Contains(Wiki, Last(t), StringComparison.Ordinal);
            Assert.Empty(opened);
        }
        else
        {
            Assert.Equal([Wiki + ending], opened);
        }

        Assert.Empty(t.Failures);
    });

    [Fact]
    public void A_wiki_can_be_chosen_for_a_channel() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        var opened = new List<string>();
        t.App.WindowAsked += (what, _, address) => opened.Add($"{what} {address}");
        Install(t, "wiki", "for (const where of applecat.conversations) { where.tell = async text => { where.print(text); return true; }; }");
        await Type(t, "/wiki address https://wiki.example.org/index.php?title=$1&action=view", cats);
        await Type(t, "/wiki -s Main Page", cats);
        Assert.Equal("https://wiki.example.org/index.php?title=Main_Page&action=view", Last(t));
        await Type(t, "/wiki Main Page", cats);
        Assert.Equal(["Browse https://wiki.example.org/index.php?title=Main_Page&action=view"], opened);

        // Another buffer keeps the one that all begin with.
        await Type(t, "/wiki Main Page");
        Assert.Equal("Browse https://en.wikipedia.org/wiki/Main_Page", opened[^1]);
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData("quote", "/quotes delete")]
    [InlineData("notes", "/note -delete dave")]
    [InlineData("follow", "/follow -x")]
    [InlineData("emotes", "/tableflip -at")]
    [InlineData("emotes", "/shrug -at bob")]
    [InlineData("lookup", "/let_me -to ann")]
    public void A_missing_word_or_a_misplaced_option_gives_the_usage(string name, string text) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, name, """for (const where of applecat.conversations) { where.tell = async () => { where.print("said"); return true; }; }""");
        Assert.False(await Type(t, text, cats));
        Assert.StartsWith("Usage: " + text.Split(' ')[0], Last(t), StringComparison.Ordinal);
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData("Dave, hello")]
    [InlineData("Dave: hello")]
    [InlineData("Dave one\ntwo")]
    public void A_message_for_later_belongs_to_the_nick_without_punctuation(string message) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "later");
        Assert.True(await Type(t, "/later " + message, cats));
        Assert.True(await Type(t, "/later", cats));
        Assert.StartsWith("For Dave, left ", Last(t), StringComparison.Ordinal);
        Assert.EndsWith(message.Contains('\n') ? "one two" : "hello", Last(t), StringComparison.Ordinal);
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData("define", "/define cat", "null")]
    [InlineData("define", "/define cat", "[{\"meanings\":[{\"definitions\":[{}]}]}]")]
    [InlineData("translate", "/tr cat", "{}")]
    [InlineData("translate", "/tr cat", "{\"translatedText\":12}")]
    public void An_unexpected_answer_from_a_site_is_told_in_words(string name, string command, string answer) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, name, $$"""globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({{answer}}) });""");
        if (name == "translate")
        {
            await Type(t, "/set translate.server https://t.test/translate/", cats);
        }

        Assert.False(await Type(t, command, cats));
        Assert.Contains("something else", Last(t), StringComparison.Ordinal);
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Turning_a_greeting_off_says_whether_there_was_one() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "greet");
        Assert.True(await Type(t, "/greet #cats off", cats));
        Assert.Equal("Nobody was greeted in #cats", Last(t));
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData("a) tea b) coffee", "a) tea b) coffee")]
    [InlineData("B) B-) b)", "😎 😎 b)")]
    [InlineData("\\:)", ":)")]
    public void A_list_is_not_a_smiley(string typed, string sent) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "smileys");
        Assert.Equal(sent, t.App.Extensions.OnTyped(cats, typed));
        Assert.True(await Type(t, "/help script smileys", cats));
        Assert.Contains(cats.Lines, l => l.PlainText.Contains("With \\ before it, as in \\:)", StringComparison.Ordinal));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Smileys_become_emoji_but_not_in_links_and_commands() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "smileys");
        string? Typed(string text) => t.App.Extensions.OnTyped(cats, text);
        Assert.Equal("🙂", Typed(":)"));
        Assert.Equal("Hi 🙂 there 😃.", Typed("Hi :-) there :D."));
        Assert.Equal("http://x.org/:)", Typed("http://x.org/:)"));
        Assert.Equal(":) 😛", Typed("\\:) :P"));
        Assert.Equal("/me waves 😉", Typed("/me waves ;)"));
        Assert.Equal("/topic :)", Typed("/topic :)"));
        Assert.Equal("a:) 8)", Typed("a:) 8)"));
        Assert.Equal("❤️ 💔", Typed("<3 </3"));
        Assert.Equal("//say :)", Typed("//say :)"));
        Assert.True(await Type(t, "/set smileys.nose off", cats));
        Assert.Equal("Hi :-) there 😃.", Typed("Hi :-) there :D."));
        Assert.True(await Type(t, "/smileys off", cats));
        Assert.Equal("Smileys are sent as you type them now", Last(t));
        Assert.Equal(":)", Typed(":)"));
        Assert.True(await Type(t, "/smileys on", cats));
        Assert.Equal("🙂", Typed(":)"));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void The_smileys_command_changes_what_reaches_the_server() => OneThread.Run(async () =>
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server);
        Install(t, "smileys");
        await t.Network.ConnectAsync();
        await server.Accept();
        await server.Expect("JOIN");
        await server.Send(":me!u@h JOIN #cats", ":s 353 me = #cats :@me", ":s 366 me #cats :End");
        await Until(t, () => t.Network.Find("#cats")?.People.Count == 1, "the channel");
        var cats = t.Conversation("#cats");
        t.App.Current = cats;
        foreach (var (choice, sent) in new[] { ("off", "hello :)"), ("on", "hello 🙂") })
        {
            Assert.True(await Type(t, "/smileys " + choice, cats));
            Assert.True(await Type(t, "hello :)", cats));
            Assert.Equal("PRIVMSG #cats :" + sent, await server.Expect("PRIVMSG"));
        }

        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData("reverse", "/reverse {alice:} hello you", "alice: uoy olleh")]
    [InlineData("reverse", "/reverse alice: hello", "olleh :ecila")]
    [InlineData("reverse", "/reverse abc {def ghi} jkl", "cba def ghi lkj")]
    [InlineData("reverse", "/reverse {all of it}", "all of it")]
    [InlineData("reverse", "/reverse a {b", "b{ a")]
    [InlineData("reverse", "/reverse a {} b", "b }{ a")]
    [InlineData("upsidedown", "/upsidedown {bob:} on", "bob: uo")]
    [InlineData("mock", "/mock {alice:} hello {hello}", "alice: hElLo hello")]
    [InlineData("smallcaps", "/smallcaps Cat {Cat}", "ᴄᴀᴛ Cat")]
    [InlineData("wide", "/wide {bob:} Hi 5", "bob: Ｈｉ\u3000５")]
    [InlineData("rainbow", "/rainbow {alice:} hi", "alice: \u000304h\u000307i\u000f")]
    [InlineData("rot13", "/rot13 {The end:} the butler", "The end: gur ohgyre")]
    [InlineData("braille", "/braille {alice:} cat", "alice: ⠉⠁⠞")]
    [InlineData("braille", "/braille_dots {hi is} hi", "hi is 125 24")]
    [InlineData("braille", "/braille_ascii {alice:} Hi", "alice: ,HI")]
    [InlineData("braille", "/braille_show {hi} a", "hi ⠁, dots hi 1")]
    public void Marked_words_stay_as_they_are(string name, string typed, string expected) => OneThread.Run(async () =>
    {
        await using var t = App();
        t.App.Current = t.Network.Server;
        Install(t, name);
        Assert.True(await Type(t, typed));
        Assert.Equal(expected, t.Network.Server.Lines[^1].Text);
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Unbraille_reads_the_newest_braille_of_the_channel() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "braille");
        Heard(t, In("#cats", "alice", "⠕⠇⠙"), In("#cats", "bob", "⠠⠠⠠⠍⠑⠑⠞ ⠍⠑ ⠁⠞⠠⠄ ⠼⠑⠒⠼⠉⠚, ok"), In("#cats", "alice", "no braille here"));
        Assert.True(await Type(t, "/unbraille", cats));
        Assert.Equal("bob: MEET ME AT 5:30, ok", Last(t));
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData("https://example.org/a https://example.org/b", "b")]
    [InlineData("https://example.org/a https://is.gd/b", "a")]
    [InlineData("https://is.gd/a https://example.org/b", "b")]
    [InlineData("https://example.org/Cat_(animal)", "Cat_(animal)")]
    [InlineData("(https://example.org/Cat_(animal)).", "Cat_(animal)")]
    [InlineData("(https://example.org/cat)", "cat")]
    public void Shorten_uses_the_last_whole_link(string text, string end) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "shorten", """
            globalThis.fetch = async address => {
              applecat.conversations.find(c => c.name === "#cats").print("Asked " + decodeURIComponent(address.split("&url=")[1]));
              return { ok: true, status: 200, text: async () => "https://is.gd/short" };
            };
            """);
        Heard(t, In("#cats", "alice", "https://example.org/older"), In("#cats", "bob", text));
        Assert.True(await Type(t, "/shorten", cats));
        Assert.Equal("Asked https://example.org/" + end, Assert.Single(cats.Lines, l => l.Text.StartsWith("Asked ", StringComparison.Ordinal)).Text);
        Assert.Equal("https://is.gd/short", Last(t));
    });

    [Fact]
    public void A_link_is_shortened_and_a_private_one_only_after_asking() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "shorten", """
            const asked = [];
            let answer = { ok: true, status: 200, text: async () => "https://is.gd/abc123\n" };
            let yes = false;
            applecat.confirm = async () => { asked.push("confirm"); return yes; };
            globalThis.fetch = async address => { asked.push(address); return answer; };
            applecat.command("asked", (_, where) => where.print(`asked ${asked.splice(0).join(" ")}`));
            applecat.command("yes", () => { yes = true; });
            applecat.command("bad", () => { answer = { ok: false, status: 400, text: async () => "Error: Please enter a valid URL to shorten" }; });
            for (const where of applecat.conversations) where.tell = async text => { where.print(`said ${text}`); return true; };
            """);
        async Task Asked(string expected)
        {
            await Type(t, "/asked", cats);
            Assert.Equal("asked " + expected, Last(t));
        }

        Assert.False(await Type(t, "/shorten", cats));
        Assert.StartsWith("Nobody said a link here lately", Last(t), StringComparison.Ordinal);
        Assert.False(await Type(t, "/shorten hello", cats));
        Assert.Equal("hello isn't the link of a website", Last(t));
        await Asked("");
        Assert.True(await Type(t, "/shorten https://example.org/a?b=c&d=1", cats));
        Assert.Equal("https://is.gd/abc123", Last(t));
        await Asked("https://is.gd/create.php?format=simple&url=https%3A%2F%2Fexample.org%2Fa%3Fb%3Dc%26d%3D1");
        Assert.True(await Type(t, "/shorten -s example.org/long", cats));
        Assert.Equal("said https://is.gd/abc123", Last(t));
        await Type(t, "/asked", cats);

        // One that lets someone in goes nowhere without a yes.
        Assert.False(await Type(t, "/shorten https://example.org/?access_token=abc", cats));
        Assert.Equal("The link wasn't sent anywhere", Last(t));
        await Asked("confirm");
        await Type(t, "/yes", cats);
        Assert.True(await Type(t, "/shorten https://example.org/?access_token=abc", cats));
        await Type(t, "/bad", cats);
        Assert.False(await Type(t, "/shorten https://example.org/", cats));
        Assert.Equal("is.gd couldn't make a short link: Please enter a valid URL to shorten", Last(t));
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData("february 29", true)]
    [InlineData("20", false)]
    [InlineData("2h", false)]
    [InlineData("9am", false)]
    public void Only_a_day_has_an_entry_in_history(string day, bool works) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "onthisday", """
            globalThis.fetch = async () => ({ ok: true, json: async () => ({ events: [{ year: 2000, text: "A day" }] }) });
            """);
        Assert.Equal(works, await Type(t, "/on_this_day " + day, cats));
        Assert.Equal(works ? "February 29, 2000: A day." : "Usage: /on_this_day july 20", Last(t));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void A_day_in_history_tells_something_else_each_time() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "onthisday", """
            const asked = [];
            const events = [{ year: 1969, text: "Apollo 11 lands on\nthe Moon." }, { year: -356, text: "Something old" }, { text: "no year" }];
            globalThis.fetch = async address => {
              asked.push(address.split("/onthisday/")[1]);
              return address.includes("births") ? { ok: true, status: 200, json: async () => ({ births: [] }) } : { ok: !address.includes("/01/01"), status: 503, json: async () => ({ events }) };
            };
            applecat.command("asked", (_, where) => where.print(`asked ${asked.join(" ")}`));
            """);
        Assert.True(await Type(t, "/on_this_day july 20", cats));
        var first = Last(t);
        Assert.True(await Type(t, "/on_this_day 20 july", cats));
        Assert.Equal(["July 20, 1969: Apollo 11 lands on the Moon.", "July 20, 356 BC: Something old."], new[] { first, Last(t) }.Order());
        Assert.False(await Type(t, "/on_this_day -births july 20", cats));
        Assert.Equal("Wikipedia has nothing for July 20", Last(t));
        Assert.False(await Type(t, "/on_this_day january 1", cats));
        Assert.Equal("The day couldn't be looked up: Wikipedia answered 503", Last(t));
        Assert.False(await Type(t, "/on_this_day whenever", cats));
        await Type(t, "/asked", cats);
        Assert.Equal("asked events/07/20 births/07/20 events/01/01", Last(t));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void A_rule_whose_words_start_with_off_is_not_an_off_copy() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "rules", """
            applecat.command("result", (_, where) => where.print(rules.all.map(textOf).join(" | ")));
            """);
        Assert.True(await Type(t, "/rules add hi = /echo hello", cats));
        Assert.True(await Type(t, "/rules add off hi = /echo hello", cats));
        Assert.False(await Type(t, "/rules off 1", cats));
        Assert.True(await Type(t, "/result", cats));
        Assert.Equal("hi = /echo hello | off hi = /echo hello", Last(t));
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData(1, "off", "")]
    [InlineData(2, "on", "hello")]
    public void A_rule_that_is_already_there_keeps_just_one_number(int number, string state, string expected) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "rules", """
            applecat.after = (_, run) => { run(); return 1; };
            let heard = "";
            applecat.command("heard", text => { heard += text; });
            applecat.command("result", (_, where) => where.print(rules.length + ":" + heard));
            """);
        Assert.True(await Type(t, "/rules add hi = /heard hello", cats));
        Assert.True(await Type(t, "/rules add -off hi = /heard hello", cats));
        Assert.True(await Type(t, $"/rules {state} {number}", cats));
        Assert.StartsWith($"Rule 1 is {state}:", Last(t), StringComparison.Ordinal);
        t.Network.Handle(In("#cats", "ann", "hi"));
        Assert.True(await Type(t, "/result", cats));
        Assert.Equal("1:" + expected, Last(t));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void A_split_ending_is_not_a_new_join_for_rules() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "rules", """
            applecat.after = (_, run) => { run(); return 1; };
            const heard = [];
            applecat.leadsTo = () => ["say"];
            applecat.command("heard", text => { heard.push(text); });
            applecat.command("result", (_, where) => where.print("heard " + heard.join(" ")));
            """);
        Assert.True(await Type(t, "/rules add -join * = /heard join-$nick", cats));
        Assert.True(await Type(t, "/rules add -new 5m hi = /heard new-$nick", cats));
        t.Network.Handle(new JoinedEvent("#cats", new UserInfo("ann"), false) { IsNetjoin = true });
        t.Network.Handle(In("#cats", "ann", "hi"));
        t.Network.Handle(new JoinedEvent("#cats", new UserInfo("carol"), false));
        t.Network.Handle(In("#cats", "carol", "hi"));
        Assert.True(await Type(t, "/result", cats));
        Assert.Equal("heard join-carol new-carol", Last(t));
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public void Rules_leave_bots_and_notices_alone(bool bot) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "rules", """
            applecat.after = (_, run) => { run(); return 1; };
            const heard = [];
            applecat.leadsTo = () => ["say"];
            applecat.command("heard", text => { heard.push(text); });
            applecat.command("result", (_, where) => where.print("heard " + heard.join(" ")));
            """);
        Assert.True(await Type(t, "/rules add hi = /heard $nick", cats));
        t.Network.Handle(In("#cats", "ann", "hi") with { IsFromBot = bot, Kind = bot ? MessageKind.Message : MessageKind.Notice });
        t.Network.Handle(In("#cats", "carol", "hi"));
        Assert.True(await Type(t, "/result", cats));
        Assert.Equal("heard carol", Last(t));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void After_five_answers_a_rule_waits_a_minute_for_that_person() => OneThread.Run(async () =>
    {
        var time = new FakeTimeProvider();
        await using var t = App(clock: time);
        var cats = Cats(t);
        Install(t, "rules", """
            let now = 1_000_000;
            Date.now = () => now;
            applecat.after = (_, run) => { run(); return 1; };
            const heard = [];
            applecat.leadsTo = () => ["say"];
            applecat.command("heard", text => { heard.push(text); });
            applecat.command("later", text => { now += Number(text) * 1000; });
            applecat.command("result", (_, where) => where.print(heard.join(" ")));
            """);
        Assert.True(await Type(t, "/rules add hi = /heard $nick", cats));
        for (var i = 0; i < 5; i++)
        {
            t.Network.Handle(In("#cats", "ann", "hi"));
            Assert.True(await Type(t, "/later 11", cats));
            time.Advance(TimeSpan.FromSeconds(11));
        }

        t.Network.Handle(In("#cats", "ANN", "hi"));
        Assert.True(await Type(t, "/later 21", cats));
        time.Advance(TimeSpan.FromSeconds(21));
        t.Network.Handle(In("#cats", "ann", "hi"));
        t.Network.Handle(In("#cats", "bob", "hi"));
        Assert.True(await Type(t, "/later 30", cats));
        time.Advance(TimeSpan.FromSeconds(30));
        t.Network.Handle(In("#cats", "ann", "hi"));
        Assert.True(await Type(t, "/result", cats));
        Assert.Equal("ann ann ann ann ann bob ann", Last(t));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Rules_run_commands_for_what_others_say_and_never_what_they_say() => OneThread.Run(async () =>
    {
        var time = new FakeTimeProvider();
        await using var t = App(clock: time);
        var cats = Cats(t);
        Install(t, "rules", """
            let clock = 1_000_000;
            Date.now = () => clock;
            applecat.after = (_, run) => { run(); return 1; };
            const network = applecat.conversations[0].network;
            const cats = applecat.conversation("#cats");
            const ran = [];
            applecat.command("ran", (_, where) => where.print(`ran ${ran.splice(0).join(" | ")}`));
            applecat.command("later", text => { clock += Number(text) * 1000; });
            const where = { key: cats.key, name: "#cats", run: text => ran.push(text) };
            const said = (nick, text) => follow(where, network, nick, text, false);
            applecat.command("others", text => { const [, nick, rest] = /^(\S+) (.*)$/.exec(text); said(nick, rest); });
            applecat.command("comes", text => { joined.set(keyOf(where, network, text), Date.now()); follow(where, network, text, "", true); });
            """);
        async Task Ran(string expected)
        {
            await Type(t, "/ran", cats);
            Assert.Equal("ran " + expected, Last(t));
        }

        foreach (var rule in new[] { "*free coins* = /kick $nick No advertising", "-in #dogs hello = /echo wrong", "-new 5m http = /echo link from $nick", "-join guest* = /notice $nick Welcome", "-from ann release = /msg me $nick in $channel: $text" })
        {
            Assert.True(await Type(t, "/rules add " + rule, cats), rule + ": " + Last(t));
        }

        await Type(t, "/others bob Get FREE COINS now", cats);
        await Ran("/kick bob No advertising");
        await Type(t, "/others bob hello", cats);
        await Type(t, "/others bob http://x.org", cats);
        await Ran("");
        await Type(t, "/comes guest12", cats);
        t.Network.Handle(new NickChangedEvent("guest12", "other", ["#cats"], false) { IsHistory = true });
        await Type(t, "/others guest12 http://x.org", cats);
        await Type(t, "/later 400", cats);
        time.Advance(TimeSpan.FromSeconds(400));
        await Type(t, "/others guest12 http://x.org", cats);
        await Ran("/notice guest12 Welcome | /echo link from guest12");

        // What someone says stays words: a variable in it isn't filled in, and it can't begin another command.
        await Type(t, "/others ann release $network $(1) ; /quit", cats);
        await Type(t, "/others bob release", cats);
        await Ran("/msg me ann in #cats: release network (1) ; /quit");

        // Nobody can have it flood a channel.
        for (var i = 0; i < 10; i++)
        {
            await Type(t, "/others bob free coins", cats);
        }

        await Ran("/kick bob No advertising | /kick bob No advertising | /kick bob No advertising");

        // Programs and commands of others' choosing aren't possible.
        Assert.False(await Type(t, "/rules add x = /exec echo $text", cats));
        Assert.Equal("This command can't have $nick, $text or $channel in it, since others choose what these are", Last(t));
        Assert.False(await Type(t, "/rules add x", cats));
        Assert.False(await Type(t, "/rules off 9", cats));
        Assert.Equal("You have 5 rules. /rules shows them", Last(t));
        Assert.True(await Type(t, "/rules off 1", cats));
        await Type(t, "/later 60", cats);
        time.Advance(TimeSpan.FromSeconds(60));
        await Type(t, "/others bob free coins", cats);
        await Ran("");
        Assert.True(await Type(t, "/rules on 1", cats));
        Assert.True(await Type(t, "/rules remove 1", cats));
        await Type(t, "/others bob free coins", cats);
        await Ran("");
        Assert.Empty(t.Failures);
    });
}

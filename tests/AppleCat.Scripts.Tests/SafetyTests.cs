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

/// <summary>What scripts must not send, run, lose or do for ever.</summary>
public sealed partial class ScriptTests
{
    private const string RulesRan = """
        const ran = [];
        applecat.after = (_, run) => { run(); return 1; };
        applecat.command("ran", (_, where) => where.print(`ran ${ran.splice(0).join(" | ")}`));
        applecat.command("others", (text, where) => {
          const [, nick, rest] = /^(.+?) says (.*)$/.exec(text);
          follow({ key: where.key, name: where.name, run: command => ran.push(command), print: (...line) => where.print(...line) }, where.network, nick, rest, false);
        });
        """;

    [Theory]
    [InlineData("/exec echo $nick", false)]
    [InlineData("/exec echo $channel", false)]
    [InlineData("/EXEC echo $TEXT", false)]
    [InlineData("/^exec echo $text", false)]
    [InlineData("/heard $text", false)]
    [InlineData("/twice $text", false)]
    [InlineData("/foreach server /exec echo $text", false)]
    [InlineData("/allserv /exec echo $text", false)]
    [InlineData("/allchan /exec echo $text", false)]
    [InlineData("/debug time /exec echo $text", false)]
    [InlineData("/load $text", false)]
    [InlineData("/timer a 1 1 $text", false)]
    [InlineData("/connect $text", false)]
    [InlineData("/$text", false)]
    [InlineData("/ran $text", false)]
    [InlineData("/nobody_has_this $text", false)]
    [InlineData("/exec echo hello", true)]
    [InlineData("/exec echo $network", true)]
    [InlineData("/kick $nick", true)]
    [InlineData("/k $nick $text", true)]
    [InlineData("/msg $nick $text", true)]
    [InlineData("/tell $nick $text", true)]
    [InlineData("/^notice $nick $text", true)]
    [InlineData("//exec $text", true)]
    public void A_rule_has_words_of_others_only_where_they_do_no_harm(string command, bool isFine) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        t.App.Settings.Aliases["heard"] = "/exec echo $*";
        t.App.Settings.Aliases["twice"] = "/echo $*;/heard $*";
        Install(t, "rules", RulesRan);
        Assert.Equal(isFine, await Type(t, "/rules add song = " + command, cats));
        await Type(t, "/others ann says my song & calc | more `x`", cats);
        await Type(t, "/ran", cats);
        Assert.Equal("ran " + (isFine ? command.Replace("$nick", "ann", StringComparison.Ordinal).Replace("$text", "my song & calc | more `x`", StringComparison.Ordinal).Replace("$network", t.Network.Title, StringComparison.Ordinal) : ""), Last(t));

        if (!isFine)
        {
            // Turned off it does nothing, and it can't be turned on.
            Assert.True(await Type(t, "/rules add -off song = " + command, cats));
            Assert.False(await Type(t, "/rules on 1", cats));
        }

        Assert.Empty(t.Failures);
    });

    [Fact]
    public void A_rule_stops_when_its_alias_leads_elsewhere() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        t.App.Settings.Aliases["heard"] = "/echo heard $*";
        Install(t, "rules", RulesRan);
        async Task Ran(string expected)
        {
            await Type(t, "/ran", cats);
            Assert.Equal("ran " + expected, Last(t));
        }

        Assert.True(await Type(t, "/rules add song = /heard $text", cats));
        await Type(t, "/others ann says song", cats);
        await Ran("/heard song");
        t.App.Settings.Aliases["heard"] = "/exec echo $*";
        await Type(t, "/others ann says song", cats);
        Assert.Equal("Rule 1 is off now: song = /heard $text. /heard leads to /exec, which can't have $nick, $text or $channel in it, since others choose what these are", Last(t));
        await Ran("");

        // It is said once, and it stays off until the alias is right again.
        var said = t.Listener.Said.Count;
        await Type(t, "/others ann says song", cats);
        Assert.Equal(said, t.Listener.Said.Count);
        Assert.False(await Type(t, "/rules on 1", cats));
        t.App.Settings.Aliases["heard"] = "/say $*";
        Assert.True(await Type(t, "/rules on 1", cats));
        await Type(t, "/others ann says song", cats);
        await Ran("/heard song");

        // Someone behind a bridge can be called anything, and is one word here.
        Assert.True(await Type(t, "/rules add bye = /kick $nick Bye", cats));
        await Type(t, "/others bob $(x) ann says bye", cats);
        await Ran("/kick bob_(x)_ann Bye");
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Rules_from_before_stay_and_are_told_about_once() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        const string Before = """
            { const all = [["one", "/kick $nick"], ["two", "/exec echo $nick"], ["three", "/exec echo hello"], ["four", "/set nick $text"]];
              store.set("rules", all.map(([words, command]) => ({ on: true, join: false, in: "", from: "", isNew: 0, words, command })));
              store.set("told", null); }
            """;
        var it = Install(t, "rules", Before);
        t.App.Extensions.Unload(it);
        t.App.Current = cats;
        t.Listener.Said.Clear();
        it = Install(t, "rules", RulesRan);
        Assert.StartsWith("Rules 2 and 4 can't run any more. ", Assert.Single(t.Listener.Said, s => s.Contains("any more", StringComparison.Ordinal)).TrimStart('!', ' '), StringComparison.Ordinal);
        await Type(t, "/others ann says one two three four", cats);
        await Type(t, "/ran", cats);
        Assert.Equal("ran /kick ann | /exec echo hello", Last(t));
        t.App.Extensions.Unload(it);
        t.Listener.Said.Clear();
        Install(t, "rules", RulesRan);
        Assert.DoesNotContain(t.Listener.Said, s => s.Contains("any more", StringComparison.Ordinal));
        Assert.False(await Type(t, "/rules on 2", cats));
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData("translate", "translate.server", "/tr bonjour", "tr")]
    [InlineData("imgpaste", "imgpaste.address", "/imgme cat.png", "img")]
    public void A_key_waits_until_the_user_says_where_it_goes(string name, string setting, string command, string word) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        const string Pretend = """
            let sent = "";
            globalThis.fetch = async (address, options) => {
              sent = `${JSON.stringify(options).includes("madeUpKey") ? "key" : "none"} ${address}`;
              const said = { translatedText: "x", detectedLanguage: { language: "ru", confidence: 9 }, upload: { file: "https://p.test/1" } };
              return { ok: true, status: 200, text: async () => JSON.stringify(said), json: async () => said };
            };
            let says = false;
            const asked = [];
            applecat.confirm = async (title, text) => { asked.push(/ is (\S+)\. /.exec(text)[1]); return says; };
            applecat.command("says_yes", () => { says = true; });
            applecat.command("sent", (_, where) => where.print(`sent ${sent.split("/").slice(0, 3).join("/")}, asked ${asked.join()}`));
            """;
        var it = Install(t, name, Pretend);
        async Task Sent(string expected)
        {
            await Type(t, command, cats);
            await Type(t, "/sent", cats);
            Assert.Equal("sent " + expected, Last(t));
        }

        async Task Asked(string expected) =>
            await Until(t, () => Commands.TypedAsync(t.App, cats, "/sent").IsCompleted && Last(t).EndsWith("asked " + expected, StringComparison.Ordinal), "asked " + expected);

        // The key is for two, whose address isn't saved yet.
        await Type(t, $"/set {setting} https://one.test/api", cats);
        await Type(t, $"/{word} signin madeUpKey1", cats);
        await Asked("https://one.test");
        await Sent("none https://one.test, asked https://one.test");

        // Nothing changes that by itself, not even loading the script again. The command asks, and Cancel stops it.
        t.App.Extensions.Unload(it);
        Install(t, name, Pretend);
        Assert.False(await Type(t, command, cats));
        Assert.StartsWith("Nothing was ", Last(t), StringComparison.Ordinal);
        await Type(t, "/sent", cats);
        Assert.Equal("sent , asked https://one.test", Last(t));
        await Sent("none https://one.test, asked https://one.test");
        await Type(t, "/says_yes", cats);
        await Type(t, $"/set {setting} https://two.test/api", cats);
        await Asked("https://one.test,https://two.test");
        await Sent("key https://two.test, asked https://one.test,https://two.test");
        await Type(t, $"/set {setting} https://one.test/api", cats);
        await Sent("none https://one.test, asked https://one.test,https://two.test");
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData("/me sings")]
    [InlineData("look at https://p.test/1")]
    [InlineData("https://p.test/1\n/quit")]
    [InlineData("ftp://p.test/1")]
    public void Only_a_link_is_said_after_an_upload(string answer) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "imgpaste", $$"""
            globalThis.fetch = async () => ({ ok: true, status: 200, text: async () => JSON.stringify({ upload: { file: {{System.Text.Json.JsonSerializer.Serialize(answer)}} } }) });
            """);
        Assert.False(await Type(t, "/img cat.png", cats));
        Assert.Equal("The upload failed: the site answered with something that isn't a link", Last(t));
    });

    [Fact]
    public void Enter_only_sends_what_was_put_back_there_and_soon() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        cats.TextWaiting += () => cats.Draft = string.Join(' ', new[] { cats.Draft, cats.TakeWaiting() }.Where(s => s.Length > 0));
        var dogs = t.Network.Open("#dogs", ConversationKind.Channel);
        Install(t, "slashguard", """
            applecat.confirm = async () => false;
            applecat.on("message", ({ text }) => { if (text === "much later") back.at -= 200_000; });
            """);
        string? Typed(string text, Conversation where) => t.App.Extensions.OnTyped(where, text);
        async Task PutBack(string text)
        {
            cats.Draft = "";
            Assert.Null(Typed(text, cats));
            await Until(t, () => cats.Draft == text, "it back in the box");
        }

        foreach (var text in new[] { "identify example", "msg alice hello" })
        {
            await PutBack(text);
            Assert.Null(Typed(text, dogs));

            // Something else in between.
            await PutBack(text);
            Assert.Equal("hello", Typed("hello", cats));
            await PutBack(text);

            // Another conversation in between.
            t.App.Current = dogs;
            t.App.Current = cats;
            await PutBack(text);

            // Too late.
            t.Network.Handle(In("#cats", "bob", "much later"));
            await PutBack(text);
            Assert.Equal(text, Typed(text, cats));
            Assert.Null(Typed(text, dogs));
        }

        Assert.Equal("msg alice hello", Typed("msg alice hello", cats));
        Assert.Null(Typed("identify example", cats));
    });

    [Fact]
    public void A_replaced_word_never_runs_a_command() => OneThread.Run(async () =>
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server);
        await t.Network.ConnectAsync();
        await server.Accept();
        await server.Send(":me!u@h JOIN #cats", ":s 353 me = #cats :me alice", ":s 366 me #cats :End");
        await Until(t, () => t.Network.Find("#cats")?.People.Count == 2, "the channel");
        var cats = t.Conversation("#cats");
        t.App.Current = cats;
        Install(t, "replace");
        Assert.True(await Type(t, "/replace goodbye = /part", cats));
        Assert.True(await Type(t, "/replace twice = //part", cats));
        Assert.True(await Type(t, "/replace login = /msg NickServ identify example", cats));
        foreach (var (typed, sent) in new[] { ("goodbye", "/part"), ("Goodbye all", "/part all"), (" goodbye", "/part"), ("twice", "//part"), (" login", "/msg NickServ identify example"), ("/say goodbye", "/part"), ("well, goodbye", "well, /part") })
        {
            Assert.True(await Type(t, typed, cats));
            Assert.Equal("PRIVMSG #cats " + sent, (await server.Expect("PRIVMSG")).Replace(" :", " ", StringComparison.Ordinal));
        }

        Assert.DoesNotContain(await server.Rest(t), l => l.StartsWith("PART", StringComparison.Ordinal));
    });

    [Theory]
    [InlineData("brag", "/brag")]
    [InlineData("calc", "/calc -s 2+2")]
    [InlineData("chanserv", "/cop")]
    [InlineData("choose", "/choose a, b")]
    [InlineData("coin", "/coin")]
    [InlineData("convert", "/convert -s 5 miles km")]
    [InlineData("define", "/define -s cat")]
    [InlineData("dice", "/roll")]
    [InlineData("hangman", "/hangman")]
    [InlineData("imgpaste", "/img cat.png")]
    [InlineData("karma", "/karma alice")]
    [InlineData("mytime", "/mytime")]
    [InlineData("poll", "/poll Tea? | yes | no")]
    [InlineData("roulette", "/roulette")]
    [InlineData("roulette", "/roulette spin")]
    [InlineData("rps", "/rps rock")]
    [InlineData("rps", "/rps score")]
    [InlineData("seen", "/seen -s alice")]
    [InlineData("slots", "/slots")]
    [InlineData("slots", "/slots coins")]
    [InlineData("unscramble", "/unscramble help channel")]
    [InlineData("weather", "/weather -s Paris")]
    [InlineData("wordchain", "/wordchain help channel")]
    public void An_alias_stops_when_a_message_was_not_sent(string name, string typed) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, name, """
            let works = false;
            const say = async () => works;
            applecat.current.constructor.prototype.say = say;
            applecat.current.network.constructor.prototype.say = say;
            Object.defineProperty(applecat.current.network.constructor.prototype, "isConnected", { get: () => true });
            globalThis.fetch = async () => {
              const text = JSON.stringify([{ meanings: [{ partOfSpeech: "noun", definitions: [{ definition: "An animal" }] }] }]);
              return { ok: true, status: 200, text: async () => applecat.name === "imgpaste" ? `{"upload":{"file":"https://p.test/1"}}` : "Paris: sunny", json: async () => JSON.parse(text) };
            };
            applecat.command("works", () => { works = true; });
            """);
        Assert.True(await Type(t, "/alias both " + typed[1..] + "; echo and then", cats));
        Assert.False(await Type(t, "/both", cats));
        Assert.DoesNotContain(cats.Lines, l => l.PlainText == "and then");

        // Nothing of the first try is in the way of the next.
        await Type(t, "/works", cats);
        Assert.True(await Type(t, "/both", cats));
        Assert.Equal("and then", cats.Lines[^1].PlainText);
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void A_poll_keeps_its_votes_until_the_result_was_told() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "poll", """
            const told = [];
            applecat.current.constructor.prototype.say = async text => { told.push(text); return told.length !== 2; };
            applecat.command("told", (_, where) => where.print(told.at(-1)));
            """);
        Assert.True(await Type(t, "/poll Tea? | yes | no", cats));
        t.Network.Handle(In("#cats", "alice", "!vote 1"));
        t.Network.Handle(Privately("bob", "!vote 2"));
        Assert.False(await Type(t, "/poll end", cats));
        Assert.True(await Type(t, "/poll end", cats));
        await Type(t, "/told", cats);
        Assert.Equal("Poll closed. Tea? yes: 1 vote, no: 0 votes", Last(t));
        Assert.False(await Type(t, "/poll end", cats));
    });

    [Theory]
    [InlineData("trivia", "/trivia 1", "[...games.values()][0]?.asked?.answers[0]")]
    [InlineData("hangman", "/hangman", "[...games.values()][0]?.word")]
    public void Only_what_everyone_can_read_counts_in_a_game(string name, string start, string answer) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, name, $$"""
            Object.defineProperty(applecat.networks[0].constructor.prototype, "isConnected", { get: () => true });
            applecat.current.constructor.prototype.say = async () => true;
            const usual = applecat.after;
            applecat.after = (time, run) => usual(time > 5 ? 100 : 0, run);
            applecat.command("answer", (_, where) => where.print(`answer ${{{answer}} ?? "none"}`));
            """);
        Assert.True(await Type(t, start, cats));
        await Until(t, () => Commands.TypedAsync(t.App, cats, "/answer").IsCompleted && Last(t) != "answer none", "the question");
        var right = Last(t)["answer ".Length..];
        Assert.True(await Type(t, "/ignore alice", cats));
        t.Network.Handle(Privately("bob", right));
        t.Network.Handle(In("#cats", "alice", right));
        t.App.Tick();
        await Type(t, "/answer", cats);
        Assert.Equal("answer " + right, Last(t));
        t.Network.Handle(In("#cats", "bob", right));
        await Until(t, () => Commands.TypedAsync(t.App, cats, "/answer").IsCompleted && Last(t) == "answer none", "the end");
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void A_reminder_waits_for_a_place_to_show_it() => OneThread.Run(async () =>
    {
        await using var t = App();
        Cats(t);
        Install(t, "remind", """
            const usual = applecat.after;
            applecat.after = (time, run) => usual(0, run);
            let isGone = true;
            const [network, current, networks] = ["network", "current", "networks"].map(n => Object.getOwnPropertyDescriptor(applecat, n));
            Object.defineProperty(applecat, "network", { ...network, value: name => isGone ? null : network.value(name) });
            Object.defineProperty(applecat, "current", { ...current, get: () => isGone ? null : current.get() });
            Object.defineProperty(applecat, "networks", { ...networks, get: () => isGone ? [] : networks.get() });
            applecat.command("due", () => { tell(waiting[0]); });
            applecat.command("back", () => { isGone = false; });
            """);
        Assert.True(await Type(t, "/remind 5 take the pizza out"));
        Assert.True(await Type(t, "/due"));
        t.App.Tick();
        Assert.DoesNotContain("Reminder: take the pizza out", t.Listener.Said);
        Assert.True(await Type(t, "/back"));
        await Until(t, () => t.Listener.Said.Contains("Reminder: take the pizza out"), "the reminder");
    });

    /// <summary>Stands in for the server, and tells what would have gone out.</summary>
    private const string Notices = """
        const given = [];
        applecat.networks[0].constructor.prototype.notice = async (nick, text) => { given.push(`${nick}: ${text}`); return true; };
        applecat.command("given", (_, where) => where.print(`given ${given.join()}`));

        """;

    [Fact]
    public void What_was_kept_by_a_name_waits_until_the_user_says_which_network_it_is() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);

        // What the first versions kept. This network may be the one called Net, or another that got the name since.
        t.App.Extensions.Unload(Install(t, "later", """
            store.set("messages", ["Net", "Work"].map(network => ({ network, nick: "alice", at: Date.now(), text: `from ${network}` })));
            """));
        Install(t, "later", Notices);
        t.Network.Handle(new JoinedEvent("#cats", new UserInfo("alice"), false));
        await Type(t, "/given", cats);
        Assert.Equal("given ", Last(t));
        Assert.True(await Type(t, "/later", cats));
        Assert.Equal(
        [
            "Not sent: for alice on a network called Net, left just now: from Net", "Not sent: for alice on a network called Work, left just now: from Work",
            "Is Net this network? Then type /later -take Net", "Is Work this network? Then type /later -take Work",
        ], cats.Lines.TakeLast(4).Select(l => l.PlainText));
        Assert.False(await Type(t, "/later -take Other", cats));
        Assert.Equal("No messages are kept for a network called Other", Last(t));
        Assert.True(await Type(t, "/later -take", cats));
        Assert.Equal("Took over 1 message for this network", Last(t));
        t.Network.Handle(new JoinedEvent("#cats", new UserInfo("alice"), false));
        await Type(t, "/given", cats);
        Assert.Equal("given alice: A message left for you just now: from Net", Last(t));

        // It may have been called something else.
        Assert.True(await Type(t, "/later -take work", cats));
        t.Network.Handle(new JoinedEvent("#cats", new UserInfo("alice"), false));
        await Type(t, "/given", cats);
        Assert.EndsWith("from Net,alice: A message left for you just now: from Work", Last(t), StringComparison.Ordinal);
        Assert.False(await Type(t, "/later", cats));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void A_greeting_kept_by_a_name_waits_until_the_user_says_which_network_it_is() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        t.App.Extensions.Unload(Install(t, "greet", """store.set("greetings", { "net/#cats": "Hi", "my/work/#cats": "To work" });"""));
        Install(t, "greet", Notices);
        t.Network.Handle(new JoinedEvent("#cats", new UserInfo("alice"), false));
        await Type(t, "/given", cats);
        Assert.Equal("given ", Last(t));
        Assert.True(await Type(t, "/greet", cats));
        Assert.Equal(
        [
            "Not used: #cats on a network called net: Hi", "Not used: #cats on a network called my/work: To work",
            "Is net this network? Then type /greet take net. To delete the old greetings, type /greet drop net", "Is my/work this network? Then type /greet take my/work. To delete the old greetings, type /greet drop my/work",
        ], cats.Lines.TakeLast(4).Select(l => l.PlainText));
        Assert.True(await Type(t, "/greet take", cats));
        Assert.Equal("Those who join #cats on this network are greeted now", Last(t));
        t.Network.Handle(new JoinedEvent("#cats", new UserInfo("alice"), false));
        await Type(t, "/given", cats);
        Assert.Equal("given alice: Hi", Last(t));

        // What is there already stays.
        Assert.False(await Type(t, "/greet take my/work", cats));
        Assert.Equal("#cats has a greeting on this network already", Last(t));
        Assert.False(await Type(t, "/greet take other", cats));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Quotes_kept_by_a_name_are_only_shown_until_the_user_says_which_network_it_is() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        t.App.Extensions.Unload(Install(t, "quote", """
            store.set("net/#cats", ["<bob> one", "<bob> two"]);
            store.set("net/#dogs", ["<bob> woof"]);
            store.set("work/#cats", ["<eve> a secret"]);
            """));
        Install(t, "quote", """
            const said = [];
            applecat.current.constructor.prototype.say = async text => { said.push(text); return true; };
            applecat.command("told", (_, where) => where.print(`said ${said.join()}`));
            """);
        Assert.False(await Type(t, "/quotes 1", cats));
        Assert.False(await Type(t, "/quotes", cats));
        Assert.Equal("2 quotes from a network called net are kept. Is net this network? Then type /quotes take net. To delete the old quotes, type /quotes drop net. "
            + "1 quote from a network called work is kept. Is work this network? Then type /quotes take work. To delete the old quotes, type /quotes drop work. /quotes find shows them", Last(t));

        // A new one doesn't take them along.
        Assert.True(await Type(t, "/quotes add <alice> new", cats));
        Assert.Equal("Kept as quote 1", Last(t));
        Assert.True(await Type(t, "/quotes find secret", cats));
        Assert.Equal("From a network called work: <eve> a secret", cats.Lines[^2].PlainText);
        Assert.True(await Type(t, "/quotes", cats));
        await Type(t, "/told", cats);
        Assert.Equal("said Quote 1 of 1: <alice> new", Last(t));

        Assert.False(await Type(t, "/quotes take other", cats));
        Assert.True(await Type(t, "/quotes take", cats));
        Assert.Equal("Took over 3 quotes for this network", Last(t));
        Assert.True(await Type(t, "/quotes 3", cats));
        await Type(t, "/told", cats);
        Assert.EndsWith("Quote 3 of 3: <bob> two", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/quotes 1", t.Network.Open("#dogs", ConversationKind.Channel)));
        await Type(t, "/told", cats);
        Assert.EndsWith("Quote 1 of 1: <bob> woof", Last(t), StringComparison.Ordinal);
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Deleting_leaves_what_is_for_networks_that_are_gone_until_there_is_nothing_else() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "later", """
            applecat.command("gone", () => { messages.push({ network: "0".repeat(32), nick: "alice", at: Date.now(), text: "Old" }); });
            """);
        Install(t, "greet", """
            applecat.command("gone2", () => { greetings[`${"0".repeat(32)}/#cats`] = "Old"; });
            """);
        await Type(t, "/gone", cats);
        await Type(t, "/gone2", cats);
        Assert.True(await Type(t, "/later alice New", cats));
        Assert.True(await Type(t, "/greet #cats New", cats));

        Assert.True(await Type(t, "/later alice -delete", cats));
        Assert.Equal("Deleted 1 message for alice", Last(t));
        Assert.True(await Type(t, "/later", cats));
        Assert.Equal("Not sent: for alice on a network that isn't here any more, left just now: Old", Last(t));
        Assert.True(await Type(t, "/later alice -delete", cats));
        Assert.Equal("No messages are waiting for alice on this network, so 1 message listed as not sent was deleted", Last(t));
        Assert.False(await Type(t, "/later", cats));

        Assert.True(await Type(t, "/greet #cats off", cats));
        Assert.Equal("Nobody is greeted in #cats any more", Last(t));
        Assert.True(await Type(t, "/greet", cats));
        Assert.Equal("Not used: #cats on a network that isn't here any more: Old", Last(t));
        Assert.True(await Type(t, "/greet #cats off", cats));
        Assert.Equal("#cats has no greeting on this network, so 1 greeting listed as not used was deleted", Last(t));
        Assert.False(await Type(t, "/greet", cats));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Who_was_greeted_or_looked_up_long_ago_is_forgotten() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        const string Clock = """
            let passed = 0;
            const start = Date.now();
            Date.now = () => start + passed;

            """;
        Install(t, "greet", Notices + Clock + """
            applecat.command("wait", text => { passed += Number(text) * 60_000; });
            applecat.command("held", (_, where) => where.print(`held ${[...greeted.keys()].map(k => k.split("/").at(-1)).join()}`));
            """);
        Assert.True(await Type(t, "/greet #cats Hi", cats));
        foreach (var nick in new[] { "alice", "bob", "carol", "alice" })
        {
            t.Network.Handle(new JoinedEvent("#cats", new UserInfo(nick), false));
            await Type(t, "/wait 4", cats);
        }

        await Type(t, "/held", cats);
        Assert.Equal("held bob,carol,alice", Last(t));

        Install(t, "autowhois", Clock + """
            applecat.networks[0].constructor.prototype.send = () => {};
            applecat.command("wait2", text => { passed += Number(text) * 3_600_000; });
            applecat.command("held2", (_, where) => where.print(`held ${[...asked.keys()].map(k => k.split("/").at(-1)).join()}`));
            """);
        foreach (var nick in new[] { "alice", "bob", "carol", "alice" })
        {
            t.Network.Handle(In(nick, nick, "hi"));
            await Type(t, "/wait2 10", cats);
        }

        await Type(t, "/held2", cats);
        Assert.Equal("held bob,carol,alice", Last(t));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void A_note_on_an_account_goes_before_one_on_the_nick() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "notes", """applecat.command("all", (_, where) => where.print(notes.map(n => `${n.nick} ${n.account} ${n.text}`).join()));""");
        Assert.True(await Type(t, "/note bob A stranger", cats));
        cats.SetPeople([new(new("alice", "a", "h", "AlicesAccount"), "")]);
        Assert.True(await Type(t, "/note alice Likes tea", cats));

        // Alice takes the nick.
        cats.SetPeople([new(new("bob", "a", "h", "AlicesAccount"), "")]);
        Assert.True(await Type(t, "/note bob", cats));
        Assert.Equal("alice: Likes tea", Last(t));
        Assert.True(await Type(t, "/note bob Likes coffee", cats));
        await Type(t, "/all", cats);
        Assert.Equal("bob null A stranger,bob AlicesAccount Likes coffee", Last(t));
        Assert.True(await Type(t, "/note bob -delete", cats));
        Assert.Equal("Deleted the note on bob", Last(t));
        Assert.True(await Type(t, "/note bob", cats));
        Assert.Equal("bob, noted without an account: A stranger", Last(t));
    });

    [Fact]
    public void Automatic_translating_forgets_what_waits_when_it_is_turned_off() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "translate", """
            const asked = [];
            globalThis.fetch = async (address, { body }) => { asked.push(address); return { ok: true, status: 200, json: async () => ({ translatedText: "x", detectedLanguage: { language: "ru", confidence: 9 } }) }; };
            applecat.command("asked", (_, where) => where.print(`asked ${asked.length} ${waiting.length} ${isBusy}`));
            """);
        await Type(t, "/set translate.server https://one.test", cats);
        foreach (var text in new[] { "Привет, как дела?", "Что нового сегодня?", "Пойдём гулять вечером" })
        {
            t.Network.Handle(In("#cats", "alice", text));
        }

        await Until(t, () => Commands.TypedAsync(t.App, cats, "/asked").IsCompleted && Last(t).StartsWith("asked 1 ", StringComparison.Ordinal), "the first");
        await Type(t, "/set translate.automatic off", cats);
        await Type(t, "/set translate.automatic on", cats);
        await Until(t, () => Commands.TypedAsync(t.App, cats, "/asked").IsCompleted && Last(t).EndsWith("0 false", StringComparison.Ordinal), "the end");
        Assert.Equal("asked 1 0 false", Last(t));
    });

    [Fact]
    public void A_thread_goes_on_beyond_the_newest_lines_that_a_script_gets() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "thread", """
            let loads = 0;
            const its = applecat.current.constructor.prototype;
            const real = its.lines;
            its.lines = function () { return real.call(this, 1); };
            its.loadOlder = async () => { loads++; return 200; };
            applecat.command("loads", (_, where) => where.print(`loads ${loads}`));
            """);
        t.Network.Handle(In("#cats", "alice", "Pizza?", "old"));
        t.Network.Handle(In("#cats", "bob", "What was that?", "5", replyTo: "old"));
        Assert.True(await Type(t, "/thread", cats));
        Assert.Equal(["Thread of 2 messages", "alice: Pizza?", "bob: What was that?"], cats.Lines.TakeLast(3).Select(l => l.PlainText));
        await Type(t, "/loads", cats);
        Assert.Equal("loads 0", Last(t));

        // It doesn't load everything at once.
        t.Network.Handle(In("#cats", "bob", "And that?", "6", replyTo: "older"));
        Assert.True(await Type(t, "/thread", cats));
        await Until(t, () => cats.Lines[^1].PlainText == "bob: And that?" && cats.Lines[^2].PlainText.StartsWith("Thread", StringComparison.Ordinal), "the thread");
        Assert.Equal("Thread of 2 messages, 1 of them further back. Read the thread again to look there", cats.Lines[^2].PlainText);
        await Type(t, "/loads", cats);
        Assert.Equal("loads 5", Last(t));
    });

    [Fact]
    public void Too_many_nicks_for_ChanServ_are_refused() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "chanserv");
        Assert.False(await Type(t, "/cvoice a b c d e f g h i j k", cats));
        Assert.Equal("/cvoice takes up to 10 nicks at once, and you gave 11. ChanServ wasn't asked", Last(t));
    });

    [Fact]
    public void Someone_in_two_channels_is_found_once_with_both() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        var dogs = t.Network.Open("#dogs", ConversationKind.Channel);
        cats.SetPeople([new(new("bob"), ""), new(new("eve"), "")]);
        dogs.SetPeople([new(new("bob", "b", "office.example.net"), ""), new(new("eve"), "")]);
        Install(t, "finduser");
        Assert.True(await Type(t, "/find_user example.net -all", cats));
        Assert.Equal(["1 person in your channels fits example.net. The host of 1 other person isn't known. /who asks for them", "bob, b@office.example.net, in #cats, #dogs"], cats.Lines.TakeLast(2).Select(l => l.PlainText));
    });

    [Fact]
    public void Words_that_cannot_be_mixed_up_are_left_out() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "unscramble", """
            const page = ["baaaaa abaaaa aabaaa aaabaa aaaaba aaaaab", "baaaaa abaaaa aabaaa aaabaa aaaaba aaaaab kitten"];
            globalThis.fetch = async () => ({ ok: true, status: 200, text: async () => page.shift() });
            Object.defineProperty(applecat.networks[0].constructor.prototype, "isConnected", { get: () => true });
            const told = [];
            applecat.current.constructor.prototype.say = async text => { told.push(text); return true; };
            applecat.command("told", (_, where) => where.print(told.at(-1)));
            """);
        Assert.False(await Type(t, "/unscramble from https://p.test", cats));
        Assert.StartsWith("None of these words can be mixed up", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/unscramble from https://p.test", cats));
        await Type(t, "/told", cats);
        Assert.StartsWith("Unscramble! 1 word from p.test", Last(t), StringComparison.Ordinal);
    });
}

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
using AppleCat.Irc.Protocol;
using AppleCat.Irc.Session;

namespace AppleCat.Scripts.Tests;

/// <summary>What scripts keep, for how long, and who gets to see it.</summary>
public sealed partial class ScriptTests
{
    private static MessageEvent Privately(string nick, string text) => In("#cats", nick, text) with { IsPrivateInChannel = true };

    [Fact]
    public void The_readme_lists_scripts_by_their_groups()
    {
        var group = "";
        foreach (var line in File.ReadLines(Path.Combine(Scripts, "..", "README.md")))
        {
            group = line.StartsWith("## ", StringComparison.Ordinal) ? line[3..].Trim() : group;
            if (line.StartsWith("- **[", StringComparison.Ordinal))
            {
                var name = line[5..line.IndexOf(']', StringComparison.Ordinal)];
                Assert.Contains($"// @group {group}", File.ReadLines(PathOf(name, name + ".js")));
            }
        }
    }

    [Fact]
    public void A_private_reply_in_a_channel_is_never_repeated_there() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "seen", """
            applecat.command("before", () => { store.set("seen", { "net/alice": { at: Date.now(), doing: "talking in #cats", channel: "#cats", said: "old secret" } }); store.set("form", 1); isChanged = false; });
            applecat.command("raw", (_, where) => where.print(JSON.stringify(store.get("seen", {}))));
            """);
        Install(t, "karma");
        t.Network.Handle(Privately("alice", "the code is 1234"));
        t.Network.Handle(In("#cats", "bob", "for ops only") with { OnlyFor = "@" });
        t.Network.Handle(Privately("alice", "bob++"));
        Assert.True(await Type(t, "/seen alice", cats));
        Assert.Equal("alice was last seen just now, talking in private", Last(t));
        Assert.True(await Type(t, "/seen bob", cats));
        Assert.Equal("bob was last seen just now, talking in private", Last(t));
        Assert.True(await Type(t, "/karma bob", t.Network.Server));
        Assert.Equal("bob has 0 points of karma.", t.Network.Server.Lines[^1].PlainText);

        // What an older version kept goes, once.
        await Type(t, "/before", cats);
        var folder = t.App.Extensions.Find("seen")!;
        t.App.Extensions.Unload(folder);
        Install(t, "seen", """applecat.command("raw", (_, where) => where.print(JSON.stringify(store.get("seen", {}))));""");
        await Type(t, "/raw", cats);
        Assert.Contains("talking in #cats", Last(t), StringComparison.Ordinal);
        Assert.DoesNotContain("old secret", Last(t), StringComparison.Ordinal);
        await Type(t, "/seen alice", cats);
        Assert.Equal("alice was last seen just now, talking in #cats", Last(t));
    });

    [Fact]
    public void Where_no_history_is_kept_seen_keeps_no_words() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        var dogs = t.Network.Open("#dogs", ConversationKind.Channel);
        var it = Install(t, "seen");
        string Kept() => string.Concat(Directory.EnumerateFiles(Path.Combine(_folder, "data", "scripts", "data", "seen")).Select(File.ReadAllText));
        async Task Seen(string nick, string doing)
        {
            Assert.True(await Type(t, "/seen " + nick, cats));
            Assert.Equal($"{nick} was last seen just now, {doing}", Last(t));
        }

        // Kept while the history was on, in one channel and the other.
        t.Network.Handle(In("#cats", "alice", "about the blue vase"));
        t.Network.Handle(In("#dogs", "bob", "about the red vase"));
        t.App.Extensions.Unload(it);
        Assert.Contains("blue vase", Kept(), StringComparison.Ordinal);
        Assert.Contains("red vase", Kept(), StringComparison.Ordinal);

        // Off for one of them, what was said there goes as soon as the script starts.
        Assert.True(await Type(t, "/channel set #cats -keep_history off", cats) || await Type(t, "/set keep_history off", cats));
        Assert.False(t.Network.KeepsHistory("#cats"));
        it = Install(t, "seen");
        await Until(t, () => !Kept().Contains("blue vase", StringComparison.Ordinal), "the words are gone");
        await Seen("alice", "talking in #cats");

        t.Network.Handle(In("#cats", "carol", "about the green vase"));
        await Seen("carol", "talking in #cats");

        // While it runs, too.
        t.App.Preferences.KeepsHistory = true;
        t.Network.Config.KeepsHistory = null;
        t.Network.Handle(In("#dogs", "bob", "about the white vase"));
        await Seen("bob", "talking in #dogs: about the white vase");
        t.App.Preferences.KeepsHistory = false;
        await Seen("bob", "talking in #dogs");

        // An encrypted channel, also when scripts may read it.
        t.App.Preferences.KeepsHistory = true;
        t.App.Preferences.ScriptsReadEncrypted = true;
        t.Network.Handle(In("#dogs", "dave", "about the black vase"));
        Assert.True(Commands.SetKey(t.Network, "#dogs", "correct-horse"));
        await Seen("dave", "talking in #dogs");
        t.Network.Handle(In("#dogs", "erin", "about the grey vase") with { IsEncrypted = true });
        await Seen("erin", "talking in private");
        t.Network.Handle(In("#dogs", "frank", "about the grey vase"));
        await Seen("frank", "talking in #dogs");
        t.App.Extensions.Unload(it);
        Assert.DoesNotContain("vase", Kept(), StringComparison.Ordinal);
        Assert.Contains("talking in #dogs", Kept(), StringComparison.Ordinal);
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void A_note_stays_with_the_account_it_was_about() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "notes");
        cats.SetPeople([new(new("bob", "b", "h", "BobsAccount"), "")]);
        Assert.True(await Type(t, "/note bob Owes me tea", cats));

        // A stranger with the nick.
        cats.SetPeople([new(new("bob", "x", "elsewhere"), "")]);
        Assert.True(await Type(t, "/note bob", cats));
        Assert.Equal("bob when logged in as BobsAccount: Owes me tea", Last(t));
        Assert.True(await Type(t, "/note bob Somebody else", cats));
        Assert.True(await Type(t, "/note bob", cats));
        Assert.Equal("bob: Somebody else", Last(t));
        cats.SetPeople([new(new("bob", "b", "h", "bobsaccount"), "")]);
        Assert.True(await Type(t, "/note bob", cats));
        Assert.Equal("bob: Owes me tea", Last(t));

        // While they are away it is the same note.
        cats.SetPeople([]);
        Assert.True(await Type(t, "/note bob -delete", cats));
        Assert.Equal("Deleted the note on bob", Last(t));
        Assert.True(await Type(t, "/note bob Had tea", cats));
        cats.SetPeople([new(new("bob", "b", "h", "bobsaccount"), "")]);
        Assert.True(await Type(t, "/note bob", cats));
        Assert.Equal("bob: Had tea", Last(t));
    });

    [Fact]
    public void A_message_for_later_stays_until_it_was_sent() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "later", """
            let works = false;
            applecat.networks[0].constructor.prototype.notice = async (nick, text) => { applecat.current.print(`to ${nick} ${works}`); return works; };
            applecat.command("works", () => { works = true; tried.clear(); });
            """);
        Assert.True(await Type(t, "/later alice the build is fixed", cats));
        t.Network.Handle(In("alice", "alice", "hi"));
        t.Network.Handle(In("alice", "alice", "are you there?"));
        await Until(t, () => t.App.Conversations.Any(c => c.Lines.Any(l => l.PlainText == "to alice false")), "the first try");
        Assert.True(await Type(t, "/later", cats));
        Assert.Contains("For alice", Last(t), StringComparison.Ordinal);
        await Type(t, "/works", cats);
        t.Network.Handle(In("#cats", "alice", "hello"));
        await Until(t, () => t.App.Conversations.Any(c => c.Lines.Any(l => l.PlainText == "to alice true")), "the second try");
        Assert.False(await Type(t, "/later", cats));
        Assert.Single(t.App.Conversations.SelectMany(c => c.Lines), l => l.PlainText == "to alice false");

        Assert.True(await Type(t, "/later bob one", cats));
        Assert.True(await Type(t, "/later bob -delete", cats));
        Assert.Equal("Deleted 1 message for bob", Last(t));
        Assert.False(await Type(t, "/later bob -delete", cats));
    });

    [Fact]
    public void A_message_for_later_goes_to_the_account_and_not_to_the_nick() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "later", """
            const given = [];
            applecat.networks[0].constructor.prototype.notice = async (nick, text) => { given.push(`${nick}: ${text.replace(/^.*?: /, "")}`); return true; };
            applecat.command("given", (_, where) => where.print(`given ${given.join()}`));
            """);
        async Task Given(string expected)
        {
            await Type(t, "/given", cats);
            Assert.Equal(("given " + expected).Trim(), Last(t).Trim());
        }

        // Known by the account while they are here, and after they left.
        cats.SetPeople([new(new("me"), ""), new(new("alice", "a", "h", "AlicesAccount"), ""), new(new("bob"), "")]);
        Assert.True(await Type(t, "/later alice one", cats));
        Assert.EndsWith("logged in as AlicesAccount", Last(t), StringComparison.Ordinal);
        t.Network.Handle(In("#cats", "carol", "hi") with { Account = "carols" });
        Assert.True(await Type(t, "/later Carol two", cats));
        Assert.EndsWith("logged in as carols", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/later bob three", cats));
        Assert.EndsWith("whoever has the nick then gets it", Last(t), StringComparison.Ordinal);

        // Someone else with the nick gets nothing, and the owner does under another one.
        cats.SetPeople([new(new("me"), "")]);
        t.Network.Handle(In("#cats", "alice", "hi"));
        t.Network.Handle(In("alice", "alice", "hi") with { Account = "eve" });
        await Given("");
        t.Network.Handle(In("#cats", "alice2", "hi") with { Account = "alicesaccount" });
        await Given("alice2: one");

        // The first private message of someone, before there is a window for it.
        Assert.Null(t.Network.Find("bob"));
        t.Network.Handle(In("bob", "bob", "hello"));
        await Given("alice2: one,bob: three");
        Assert.True(await Type(t, "/later", cats));
        Assert.Contains("For Carol with the account carols", Last(t), StringComparison.Ordinal);
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData("translate", "translate.server", "/tr bonjour", "https://one.test", "https://two.test")]
    [InlineData("imgpaste", "imgpaste.address", "/imgme cat.png", "https://one.test/api.php", "https://two.test/api.php")]
    public void A_key_only_goes_to_the_site_that_it_is_for(string name, string setting, string command, string one, string two) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, name, """
            let status = 200;
            let sent = "";
            applecat.confirm = async () => true;
            globalThis.fetch = async (address, options) => {
              sent = `${JSON.stringify(options).includes("madeUpKey") ? "key" : "none"} ${options.redirect}`;
              const said = { translatedText: "x", detectedLanguage: { language: "ru", confidence: 9 }, upload: { file: "https://p.test/1" } };
              return { ok: status === 200, status, text: async () => JSON.stringify(said), json: async () => said };
            };
            applecat.command("status", text => { status = Number(text); });
            applecat.command("sent", (_, where) => where.print(`sent ${sent}`));
            """);
        async Task Sent(string expected)
        {
            await Type(t, command, cats);
            await Type(t, "/sent", cats);
            Assert.Equal("sent " + expected, Last(t));
        }

        var word = command.Split(' ')[0].Replace("me", "", StringComparison.Ordinal);
        await Type(t, $"/set {setting} {one}", cats);
        await Sent("none follow");
        Assert.True(await Type(t, $"{word} signin madeUpKey1", cats));
        await Sent("key manual");
        await Type(t, $"/set {setting} {two}", cats);
        await Sent("none follow");
        await Type(t, "/status 401", cats);
        Assert.False(await Type(t, command, cats));
        Assert.Contains("The API key is for another", Last(t), StringComparison.Ordinal);

        // A place that leads elsewhere gets no further.
        await Type(t, $"/set {setting} {one}", cats);
        await Type(t, "/status 302", cats);
        Assert.False(await Type(t, command, cats));
        Assert.Contains("leads to another address", Last(t), StringComparison.Ordinal);
        await Type(t, "/status 200", cats);
        await Sent("key manual");

        // The same key again is for the one that is chosen now, and never goes out for others to read.
        await Type(t, $"/set {setting} {two}", cats);
        Assert.True(await Type(t, $"{word} signin madeUpKey1", cats));
        await Sent("key manual");
        foreach (var (address, expected) in new[] { ("http://two.test", "none follow"), ("http://localhost.two.test", "none follow"), ("http://localhost:5000", "key manual"), ("http://127.0.0.1/a", "key manual") })
        {
            await Type(t, $"/set {setting} {address}", cats);
            await Type(t, $"{word} signin madeUpKey1", cats);
            await Sent(expected);
        }

        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Who_waits_is_forgotten_in_time_and_their_text_with_the_history() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "waiting", """
            applecat.command("age", () => { waiting.forEach(w => { w.at -= 31 * 86_400_000; }); });
            applecat.command("all", (_, where) => { save(); where.print(`all ${waiting.map(w => `${w.nick} ${w.text}`).join()}`); });
            """);
        t.Network.Handle(In("alice", "alice", "a secret"));
        await Type(t, "/all", cats);
        Assert.Equal("all alice a secret", Last(t));
        Assert.True(await Type(t, "/set keep_history off", cats));
        await Type(t, "/all", cats);
        Assert.Equal("all alice", Last(t).TrimEnd());

        // The same for a chat that is closed by then.
        Assert.True(await Type(t, "/set keep_history on", cats));
        t.Network.Handle(In("alice", "alice", "another secret"));
        await t.Network.CloseAsync(t.Conversation("alice"));
        await Type(t, "/all", cats);
        Assert.Equal("all alice another secret", Last(t));
        t.Network.Config.KeepsHistory = false;
        await Type(t, "/all", cats);
        Assert.Equal("all alice", Last(t).TrimEnd());
        await Type(t, "/age", cats);
        Assert.False(await Type(t, "/waiting", cats));
        Assert.Equal("Nobody waits for an answer", Last(t));
    });

    [Fact]
    public void Nothing_that_waited_is_translated_once_it_is_off_or_elsewhere() => OneThread.Run(async () =>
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
        await Type(t, "/set translate.server https://two.test", cats);
        await Type(t, "/asked", cats);
        Assert.Equal("asked 1 0 true", Last(t));
        await Until(t, () => Commands.TypedAsync(t.App, cats, "/asked").IsCompleted && Last(t).EndsWith("0 false", StringComparison.Ordinal), "the end");
        Assert.Equal("asked 1 0 false", Last(t));
    });

    [Fact]
    public void Threads_of_two_channels_are_kept_apart() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        var dogs = t.Network.Open("#dogs", ConversationKind.Channel);
        Install(t, "thread");
        MessageEvent Said(string where, string text, string id, string? to = null) => In(where, "alice", text) with { MessageId = id, ReplyTo = to };
        t.Network.Handle(Said("#cats", "first", "10"));
        t.Network.Handle(Said("#cats", "second", "42", "10"));
        t.Network.Handle(Said("#dogs", "bark", "20"));
        t.Network.Handle(Said("#dogs", "woof", "42", "20"));
        Assert.True(await Type(t, "/thread", cats));
        Assert.Equal(["Thread of 2 messages", "alice: first", "alice: second"], cats.Lines.TakeLast(3).Select(l => l.PlainText));
        Assert.True(await Type(t, "/thread", dogs));
        Assert.Equal(["Thread of 2 messages", "alice: bark", "alice: woof"], dogs.Lines.TakeLast(3).Select(l => l.PlainText));
    });

    [Theory]
    [InlineData("reverse", "/reverse e\u0301x \U0001F468\u200D\U0001F469", "\U0001F468\u200D\U0001F469 xe\u0301")]
    [InlineData("rainbow", "/rainbow e\u0301x", "\u000304e\u0301\u000307x\u000F")]
    public void Letters_keep_what_belongs_to_them(string name, string typed, string expected) => OneThread.Run(async () =>
    {
        await using var t = App();
        t.App.Current = t.Network.Server;
        Install(t, name);
        Assert.True(await Type(t, typed));
        Assert.Equal(expected, t.Network.Server.Lines[^1].Text);
    });
}

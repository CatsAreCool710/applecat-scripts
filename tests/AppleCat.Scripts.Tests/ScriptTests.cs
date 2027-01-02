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

using System.Reflection;
using AppleCat.Core;
using AppleCat.Core.Extensions;
using AppleCat.Core.Tests;
using AppleCat.Irc.Protocol;
using AppleCat.Irc.Session;

namespace AppleCat.Scripts.Tests;

public sealed partial class ScriptTests : IDisposable
{
    private static readonly string Scripts = typeof(ScriptTests).Assembly.GetCustomAttributes<AssemblyMetadataAttribute>().First(m => m.Key == "Scripts").Value!;

    private readonly string _folder = Directory.CreateTempSubdirectory("applecat-test-").FullName;

    /// <summary>Free licenses that go with AppleCat's.</summary>
    private static readonly string[] Free = ["GPL-3.0-or-later", "GPL-3.0-only", "GPL-2.0-or-later", "LGPL-3.0-or-later", "LGPL-2.1-or-later", "AGPL-3.0-or-later", "MIT", "ISC", "0BSD", "BSD-2-Clause", "BSD-3-Clause", "Apache-2.0", "MPL-2.0", "Unlicense", "CC0-1.0"];

    public static TheoryData<string> All => [.. Directory.EnumerateDirectories(Scripts).Select(f => Path.GetFileName(f))];

    private static string PathOf(string name, string file) => Path.Combine(Scripts, name, file);

    public void Dispose() => Directory.Delete(_folder, recursive: true);

    private sealed class NoWeb : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromException<HttpResponseMessage>(new HttpRequestException("There are no websites in tests"));
    }

    // The short timers for sending replies must keep running between two calls of /pass.
    private sealed class HelpClock : TimeProvider
    {
        private long _passed;

        public override long GetTimestamp() => base.GetTimestamp() + _passed;

        public void PassLimit() => _passed += 31 * TimestampFrequency;
    }

    private static void PassHelpLimit(TestApp t) => Assert.IsType<HelpClock>(t.App.Clock).PassLimit();

    private TestApp App(NetworkConfig? config = null, ScriptedServer? server = null, TimeProvider? clock = null) =>
        new(config, clock: clock, folder: Path.Combine(_folder, "data"), web: new NoWeb()) { Server = server };

    /// <summary>Packs a script as it is given out, installs it with the libraries that it needs, and loads it. <paramref name="first"/> runs before it, to stand in for a site.</summary>
    private Extension Install(TestApp t, string name, string first = "")
    {
        var package = Pack(name, first);
        foreach (var library in package.Info.Libraries)
        {
            Assert.Null(t.App.Extensions.Install(Pack(library.Name), loads: true, [], replaces: true));
        }

        Assert.Null(t.App.Extensions.Install(package, loads: true));
        return t.App.Extensions.Find(name)!;
    }

    private ExtensionPackage Pack(string name, string first = "")
    {
        var from = Path.Combine(_folder, "from", name + ".js");
        Directory.CreateDirectory(Path.GetDirectoryName(from)!);
        File.WriteAllText(from, File.ReadAllText(PathOf(name, name + ".js")) + "\n" + first);
        if (PathOf(name, name) is var beside && Directory.Exists(beside))
        {
            // What comes with it, such as a list of words.
            foreach (var other in Directory.EnumerateFiles(beside))
            {
                Directory.CreateDirectory(Path.Combine(_folder, "from", name));
                File.Copy(other, Path.Combine(_folder, "from", name, Path.GetFileName(other)), overwrite: true);
            }
        }

        var file = Path.Combine(_folder, name + ExtensionPackage.Ending);
        ExtensionPackage.OfScript(from).Save(file);
        return ExtensionPackage.Open(file);
    }

    /// <summary>What was said last, without the mark for what interrupts the rest.</summary>
    private static string Last(TestApp t) => t.Listener.Said[^1].TrimStart('!', ' ');

    /// <summary>Waits as AppleCat does, whose clock also runs the timers of scripts.</summary>
    private static Task Until(TestApp t, Func<bool> isSo, string what) => t.Until(() =>
    {
        t.App.Tick();
        return isSo();
    }, what);

    private static Task<bool> Type(TestApp t, string text, Conversation? where = null) => Commands.TypedAsync(t.App, where ?? t.Network.Server, text);

    [Fact]
    public void A_script_cannot_fetch_a_page_during_tests() => OneThread.Run(async () =>
    {
        await using var t = App();
        t.App.Current = t.Network.Server;
        Install(t, "coin", """
            applecat.command("visit", async (_, where) => {
              try { await fetch("http://127.0.0.1:0/"); }
              catch (error) { where.print(error.message); }
            });
            """);
        Assert.True(await Type(t, "/visit").WaitAsync(TimeSpan.FromSeconds(10), TestContext.Current.CancellationToken));
        Assert.Equal("There are no websites in tests", Last(t));
    });

    [Fact]
    public void A_script_can_use_each_group_in_the_guide()
    {
        var line = File.ReadLines(Path.Combine(Scripts, "..", "CONTRIBUTING.md")).Single(l => l.StartsWith("- `@group`", StringComparison.Ordinal));
        var groups = line.Split('`').Where((_, i) => i % 2 == 1).Skip(1).ToArray();
        Assert.NotEmpty(groups);
        Assert.All(groups, group => Assert.Contains(group, Categories.All));
    }

    [Theory, MemberData(nameof(All))]
    public void Every_script_says_what_it_is_and_loads(string name) => OneThread.Run(async () =>
    {
        await using var t = App();
        t.App.Current = t.Network.Server;
        Install(t, name);
        var info = t.App.Extensions.InfoOf(name, isPlugin: false)!;
        Assert.Empty(t.App.Extensions.Check(name, isPlugin: false));
        Assert.True(info is { Version.Length: > 0, About.Length: > 10, Author.Length: > 0 });
        Assert.Contains(info.License, Free);
        Assert.Contains(File.ReadLines(PathOf(name, name + ".js")).Select(l => l.Split("// @group ")).FirstOrDefault(l => l.Length > 1)?[1], Categories.All);
        Assert.True(info.AppNames.Length > 0 || info.IsLibrary, "Say with @apps whether it works in the desktop version, gui, and in the terminal version, cli");
        Assert.True(info.Version == "1.0.0" || info.Changes.FirstOrDefault()?.Version == info.Version, "What is new in it has to be said");
        Assert.Matches(info.IsLibrary ? "^[a-z]+(_[a-z]+)*$" : "^[a-z0-9]+$", name);
        Assert.Empty(t.Failures);

        if (info.IsLibrary)
        {
            // It adds nothing, and LibraryTests looks at what it provides.
            Pages([], []);
            return;
        }

        // In a terminal too, unless it says that it isn't for one.
        t.App.Kind = ClientKind.Cli;
        Assert.Equal(info.WorksIn(ClientKind.Cli), t.App.Extensions.Load(name, isPlugin: false) is null);
        Assert.Empty(t.Failures);

        var its = t.App.Extensions.Find(name)!;

        // What people have saved goes on working after an update.
        SavedNames.Check(Path.Combine(Scripts, "..", "tests", "saved-names.txt"), name + " ",
        [
            .. its.Commands.Select(c => $"{name} /{c.Command.Name}"),
            .. its.Variables.Select(v => $"{name} ${its.VariableSpace}.{v.Name}"),
            .. its.Settings.SelectMany(s => s.Choices.Where(_ => !s.IsSwitch).Select(c => $"{name} {s.Name} = {c}").Append($"{name} {s.Name}")),
        ]);

        Pages(its.Commands.Select(c => c.Command.Name), its.OwnSettings.Select(o => o.Name));

        // Its own pages tell what there is.
        void Pages(IEnumerable<string> commands, IEnumerable<string> settings)
        {
            var guide = File.ReadAllText(PathOf(name, "README.md"));
            Assert.StartsWith($"# {name}\n", guide.ReplaceLineEndings("\n"), StringComparison.Ordinal);
            Assert.All(commands, c => Assert.Contains("/" + c, guide, StringComparison.Ordinal));
            Assert.All(settings, s => Assert.Contains($"`{name}.{s}`", guide, StringComparison.Ordinal));
            Assert.Contains($"(scripts/{name}/README.md)", File.ReadAllText(Path.Combine(Scripts, "..", "README.md")), StringComparison.Ordinal);
            var news = File.ReadAllText(PathOf(name, "CHANGELOG.md"));
            Assert.Equal(info.Version, news.Split('\n').First(l => l.StartsWith("## ", StringComparison.Ordinal))[3..].Trim());
            Assert.All(info.Changes.SelectMany(c => c.What), what => Assert.Contains(what, news, StringComparison.Ordinal));
        }
    });

    [Theory]
    [InlineData("8ball", "/8ball Will it work?", @"^Will it work\? 8-ball says: .+\.$")]
    [InlineData("8ball", "/8ball", "^Usage", false)]
    [InlineData("banhammer", "/banhammer alice", "^me gets out the ban hammer for alice! ")]
    [InlineData("brag", "/brag", @"^I am in 0 channels while connected to 0 networks\. I have no power whatsoever\.$")]
    [InlineData("calc", "/calc 2 + 3 * 4", @"^2 \+ 3 \* 4 = 14$")]
    [InlineData("calc", "/calc -(1.5 - 4) / 2 % 2", "= 1.25$")]
    [InlineData("calc", "/calc 0.1 + 0.2", "= 0.3$")]
    [InlineData("calc", "/calc 50 - 49.99", @"= 0\.01$")]
    [InlineData("calc", "/calc 0.3 - 0.1", @"= 0\.2$")]
    [InlineData("calc", "/calc 1.1 * 3", @"= 3\.3$")]
    [InlineData("calc", "/calc 0.1 + 0.2 - 0.3", "= 0$")]
    [InlineData("calc", "/calc 1.1 * 3 - 3.3", "= 0$")]
    [InlineData("calc", "/calc 0.07 * 100 - 7", "= 0$")]
    [InlineData("calc", "/calc 1e20 + 1", "^Usage", false)]
    [InlineData("calc", "/calc 0.3 / 0.1 % 1", "= 0$")]
    [InlineData("calc", "/calc 0.3 / 0.1 - 3", "= 0$")]
    [InlineData("calc", "/calc 1 / 3 * 3 % 1", "= 0$")]
    [InlineData("calc", "/calc 010 - 1 - 2", "= 7$")]
    [InlineData("calc", "/calc 1.1 * 1.1 * 1.1", "= 1.331$")]
    [InlineData("calc", "/calc 1234567890123 + 0.5", "= 1234567890123.5$")]
    [InlineData("calc", "/calc 4503599627370497 / 2", "= 2251799813685248.5$")]
    [InlineData("calc", "/calc 123456789 * 1234567", "= 152415677625363$")]
    [InlineData("calc", "/calc 99999999999 * 99999999999", "^That is too large", false)]
    [InlineData("calc", "/calc 9007199254740993 - 1", "^That is too large", false)]
    [InlineData("calc", "/calc 9007199254740991 + 2 - 9007199254740991", "^That is too large", false)]
    [InlineData("calc", "/calc 1 / 0", "^Nothing can be divided by zero$", false)]
    [InlineData("calc", "/calc 1 / (1 / 0)", "^Nothing can be divided by zero$", false)]
    [InlineData("calc", "/calc 2 * (5 % (3 - 3))", "^Nothing can be divided by zero$", false)]
    [InlineData("calc", "/calc 0 / 5", "= 0$")]
    [InlineData("calc", "/calc 0.3 % 0.1", "= 0$")]
    [InlineData("calc", "/calc (0.1 + 0.2) % 0.1", "= 0$")]
    [InlineData("calc", "/calc -0.35 % 0.1", "= -0.05$")]
    [InlineData("calc", "/calc 0.0000001 % 0.00000003", "= 1e-8$")]
    [InlineData("calc", "/calc 1234567890123.456 % 1", "= 0.456$")]
    [InlineData("calc", "/calc 9007199254740991 % 2.5", "= 1$")]
    [InlineData("calc", "/calc 10%", "^Usage", false)]
    [InlineData("calc", "/calc 1 %", "^Usage", false)]
    [InlineData("calc", "/calc 5 % 0", "^Nothing can be divided by zero$", false)]
    [InlineData("braille", "/braille Hello, 3a?", "^⠠⠓⠑⠇⠇⠕⠂ ⠼⠉⠰⠁⠦$")]
    [InlineData("braille", "/braille I SAID NO! ok 👍", "^⠠⠠⠠⠊ ⠎⠁⠊⠙ ⠝⠕⠖⠠⠄ ⠕⠅ 👍$")]
    [InlineData("braille", "/braille 👍", "^There is nothing", false)]
    [InlineData("braille", "/braille", "^Usage", false)]
    [InlineData("braille", "/braille {hello}", "^There is nothing", false)]
    [InlineData("braille", "/braille_dots hi you", "^125 24, 13456 135 136$")]
    [InlineData("braille", "/braille_ascii Hello", "^,HELLO$")]
    [InlineData("braille", "/braille_show h", "^⠓, dots 125$")]
    [InlineData("braille", "/unbraille ⠠⠉⠁⠋⠘⠌⠑ ⠼⠃⠦", "^Café 2\\?$")]
    [InlineData("braille", "/unbraille -ascii ,HELLO", "^Hello$")]
    [InlineData("braille", "/unbraille -ascii", "^Usage", false)]
    [InlineData("braille", "/braille_ascii Meet me at 5?", "^,MEET ME AT #E8$")]
    [InlineData("braille", "/braille_ascii a, b. c! 120", "^A1 B4 C6 #ABJ$")]
    [InlineData("braille", "/unbraille 125 24, 13456 135 136", "^hi you$")]
    [InlineData("braille", "/unbraille 6-125", "^That has no braille", false)]
    [InlineData("braille", "/unbraille 521", "^That has no braille", false)]
    [InlineData("braille", "/unbraille ann: 6 125 24, 👍", "^ann: Hi 👍$")]
    [InlineData("braille", "/unbraille ⠠⠊ ⠺⠕⠝⠙⠑⠗ ⠊⠋ ⠃⠗⠁⠊⠇⠇⠑ ⠛⠑⠞⠎ ⠞⠗⠁⠉⠅⠑⠙ ⠃⠽ ⠞⠓⠑ ⠚⠁⠗⠦", "^I wonder if braille gets tracked by the jar\\?$")]
    [InlineData("braille", "/unbraille hello", "^That has no braille", false)]
    [InlineData("braille", "/unbraille", "^There is no message in braille here$", false)]
    [InlineData("calc", "/calc 5 % (", "^Usage", false)]
    [InlineData("calc", "/calc 1 % * 2", "^Usage", false)]
    [InlineData("calc", "/calc 2 3", "^Usage", false)]
    [InlineData("calc", "/calc (2", "^Usage", false)]
    [InlineData("calc", "/calc alert(1)", "^Usage", false)]
    [InlineData("choose", "/choose pizza, curry, or noodles", "^I choose: (pizza|curry|noodles)$")]
    [InlineData("choose", "/choose oregano or orange", "^I choose: (oregano|orange)$")]
    [InlineData("choose", "/choose pizza", "^Usage", false)]
    [InlineData("coin", "/coin", "^me flips a coin: (heads|tails)$")]
    [InlineData("dice", "/roll 2d6", @"^me rolls 2d6: [1-6] \+ [1-6] = \d+$")]
    [InlineData("dice", "/roll", "^me rolls 1d6: [1-6]$")]
    [InlineData("dice", "/roll 21d6", "^Usage", false)]
    [InlineData("emotes", "/shrug -_- fine", @"^-_- fine ¯\\_\(ツ\)_/¯$")]
    [InlineData("emotes", "/shrug no idea", @"^no idea ¯\\_\(ツ\)_/¯$")]
    [InlineData("emotes", "/tableflip", @"^\(╯°□°\)╯︵ ┻━┻$")]
    [InlineData("fortune", "/fortune", "^me's fortune cookie says: .+")]
    [InlineData("hangman", "/hangman", "^/hangman is for channels$", false)]
    [InlineData("hug", "/hug alice", "^me hugs alice$")]
    [InlineData("karma", "/karma alice", "^alice has 0 points of karma.$")]
    [InlineData("lart", "/lart $&", @"^me .*\$&.*")]
    [InlineData("mock", "/mock Hello, World", "^hElLo, WoRlD$")]
    [InlineData("quote", "/quotes", "^There are no quotes here yet", false)]
    [InlineData("rainbow", "/rainbow a b", "^a b$")]
    [InlineData("remind", "/remind pizza", "^Usage", false)]
    [InlineData("remind", "/remind 2h pizza", "^You will be reminded in 2 hours: pizza$")]
    [InlineData("reverse", "/reverse abc 👍", "^👍 cba$")]
    [InlineData("rot13", "/rot13 Hello, Zoe", "^Uryyb, Mbr$")]
    [InlineData("roulette", "/roulette", "^(Click|BANG)")]
    [InlineData("rps", "/rps r", "^me plays rock, AppleCat plays (rock: it's a draw|paper: AppleCat wins|scissors: me wins).$")]
    [InlineData("rps", "/rps", "^Usage", false)]
    [InlineData("seen", "/seen alice", "^alice hasn't been seen")]
    [InlineData("seen", "/seen -s", "^Usage", false)]
    [InlineData("seen", "/seen me", "^That's you$", false)]
    [InlineData("slap", "/slap alice", "^me slaps alice around a bit with an? ")]
    [InlineData("slots", "/slots", @"^\w+, \w+, \w+: me (loses 5 coins|wins \d+ coins), and has \d+\.$")]
    [InlineData("smallcaps", "/smallcaps Cat 2", "^ᴄᴀᴛ 2$")]
    [InlineData("later", "/later", "^No messages are waiting$", false)]
    [InlineData("translate", "/tr bonjour", "^Choose a LibreTranslate server first", false)]
    [InlineData("trout", "/trout alice", "^me slaps alice around a bit with a large trout$")]
    [InlineData("upsidedown", "/upsidedown Cat?", "^¿ʇɐↃ$")]
    [InlineData("upsidedown", "/upsidedown ze\u0301", "^\u01DD\u0301z$|^e\u0301z$")]
    [InlineData("wide", "/wide Hi 5", "^Ｈｉ\u3000５$")]
    public void Commands_answer(string name, string typed, string expected, bool isDone = true) => OneThread.Run(async () =>
    {
        await using var t = App();
        t.App.Current = t.Network.Server;
        Install(t, name);
        Assert.Equal(isDone, await Type(t, typed));
        Assert.Matches(expected, Last(t));
        if (isDone)
        {
            Assert.Matches(expected, t.Network.Server.Lines[^1].PlainText);
        }
    });

    private static MessageEvent From(string nick, string text) => new()
    {
        Sender = new IrcSource(nick, "u", "example.org"),
        Conversation = nick,
        Text = text,
        Kind = MessageKind.Message,
    };

    [Theory]
    [InlineData("new", false)]
    [InlineData("", false)]
    [InlineData("new", true)]
    [InlineData("", true)]
    public void A_note_stays_with_the_person_it_was_about_when_the_question_opened(string reply, bool removed) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        t.App.Client = new Windows();
        Install(t, "notes", """
            let answer;
            applecat.ask = () => new Promise(resolve => { answer = resolve; });
            applecat.command("reply", text => { answer({ text }); });
            """);
        void Ann(string account) => cats.SetPeople([new(new("ann", "a", "h", account), "")]);

        Ann("second");
        Assert.True(await Type(t, "/note ann hers", cats));
        Ann("first");
        Assert.True(await Type(t, "/note ann old", cats));
        Assert.True(await Type(t, "/edit_note ann", cats));
        if (removed)
        {
            Assert.True(await Type(t, "/note ann -delete", cats));
        }

        Ann("second");
        t.Listener.Take();
        Assert.True(await Type(t, "/reply " + reply, cats));
        await Until(t, () => t.Listener.Said.Any(s => s.EndsWith("note on ann", StringComparison.Ordinal)), "the answer");
        Assert.True(await Type(t, "/note ann", cats));
        Assert.Equal("ann: hers", Last(t));
        Ann("first");
        Assert.Equal(reply.Length > 0, await Type(t, "/note ann", cats));
        Assert.Equal(reply.Length > 0 ? "ann: new" : "There is no note on ann", Last(t));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void A_blank_note_in_the_list_takes_just_that_note_away() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        var program = new Windows();
        t.App.Client = program;
        Install(t, "notes", """applecat.ask = async () => ({ text: " \n " });""");
        Assert.True(await Type(t, "/note ann tea", cats));
        Assert.True(await Type(t, "/note bob cats", cats));
        Assert.True(await Type(t, "/notes", cats));
        await Until(t, () => program.Shown is { IsOpen: true }, "the list");
        var list = program.Shown!;
        list.Use(list.Buttons[0], [list.Rows[0]]);
        await Until(t, () => list.Rows.Count == 1, "one note");
        Assert.Equal("No note on ann", Last(t));
        Assert.False(await Type(t, "/note ann", cats));
        Assert.True(await Type(t, "/note bob", cats));
        Assert.Equal("bob: cats", Last(t));
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData(true, true)]
    [InlineData(false, true)]
    [InlineData(true, false)]
    [InlineData(false, false)]
    public void A_note_kept_while_the_editor_is_open_is_not_replaced_or_duplicated(bool list, bool account) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        var program = new Windows();
        t.App.Client = program;
        Install(t, "notes", """
            let answer;
            applecat.ask = () => new Promise(resolve => { answer = resolve; });
            applecat.command("reply", text => { answer({ text }); });
            """);
        if (account)
        {
            cats.SetPeople([new(new("ann", "a", "h", "first"), "")]);
        }

        Assert.True(await Type(t, "/note ann tea", cats));
        Assert.True(await Type(t, "/notes", cats));
        await Until(t, () => program.Shown is { IsOpen: true }, "the list");
        var notes = program.Shown!;
        if (list)
        {
            notes.Use(notes.Buttons[0], [notes.Rows[0]]);
        }
        else
        {
            Assert.True(await Type(t, "/edit_note ann", cats));
        }

        Assert.True(await Type(t, "/note ann coffee", cats));
        t.Listener.Take();
        Assert.True(await Type(t, "/reply milk", cats));
        await Until(t, () => t.Listener.Said.Count > 0, "the answer");
        Assert.Contains("changed", Last(t), StringComparison.Ordinal);
        Assert.Single(notes.Rows);
        Assert.True(await Type(t, "/note ann", cats));
        Assert.Equal("ann: coffee", Last(t));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Notes_are_shown_in_a_whois_and_follow_the_account() => OneThread.Run(async () =>
    {
        await using var t = App();
        t.App.Current = t.Network.Server;
        Install(t, "notes");
        Install(t, "whoisfilter");
        Assert.False(await Type(t, "/note alice"));
        Assert.True(await Type(t, "/note alice Likes cats, met at the zoo"));
        Assert.True(await Type(t, "/note Alice"));
        Assert.Equal("alice: Likes cats, met at the zoo", Last(t));
        t.Network.Handle(new WhoisEvent { User = new UserInfo("alice", "a", "h") });
        await Until(t, () => t.Network.Conversations.Any(c => c.Lines.Any(l => l.PlainText.Contains("Your note: Likes cats", StringComparison.Ordinal))), "the note");

        // With an account, it is found under another nick, and not for someone else with that nick.
        var cats = t.Network.Open("#cats", ConversationKind.Channel);
        cats.SetPeople([new(new("bob", "b", "h", "BobsAccount"), "")]);
        t.App.Current = cats;
        Assert.True(await Type(t, "/note bob Owes me tea", cats));
        cats.SetPeople([new(new("bobby", "b", "h", "bobsaccount"), ""), new(new("bob", "x", "h", "Another"), "")]);
        Assert.True(await Type(t, "/note bobby", cats));
        Assert.Equal("bob: Owes me tea", Last(t));
        Assert.False(await Type(t, "/note bob", cats));
        Assert.True(await Type(t, "/note bobby -delete", cats));
        Assert.False(await Type(t, "/note bobby", cats));
        Assert.True(await Type(t, "/notes"));

        await Type(t, "/set notes.on_message on");
        t.Listener.Take();
        t.Network.Handle(From("alice", "hi"));
        t.Network.Handle(From("alice", "again"));
        Assert.Single(t.Listener.Take(), s => s.Contains("Your note on alice", StringComparison.Ordinal));
    });

    [Fact]
    public void Channels_that_are_shared_are_listed() => OneThread.Run(async () =>
    {
        await using var t = App();
        t.App.Current = t.Network.Server;
        Install(t, "common");
        foreach (var name in new[] { "#a", "#b", "#c" })
        {
            t.Network.Open(name, ConversationKind.Channel).SetPeople([new(new("me"), ""), new(new(name == "#c" ? "bob" : "alice"), "@")]);
        }

        Assert.True(await Type(t, "/common alice"));
        Assert.Equal("You share 2 channels with alice: #a, #b", Last(t));
        t.App.Current = t.Network.OpenChat("bob");
        Assert.True(await Type(t, "/common", t.App.Current));
        Assert.EndsWith("You share 1 channel with bob: #c", Last(t), StringComparison.Ordinal);
        t.App.Current = t.Network.Server;
        Assert.True(await Type(t, "/common eve"));
        Assert.Equal("You share no channels with eve", Last(t));
        Assert.False(await Type(t, "/common"));
    });

    [Fact]
    public void Words_are_replaced_in_what_is_said_and_nowhere_else() => OneThread.Run(async () =>
    {
        await using var t = App();
        t.App.Current = t.Network.Server;
        Install(t, "replace");
        Assert.True(await Type(t, "/replace brb = be right back"));
        Assert.True(await Type(t, "/replace Omw = on my way"));
        Assert.False(await Type(t, "/replace two words = no"));
        Assert.False(await Type(t, "/replace nothing"));
        t.App.Extensions.OnTyped(t.Network.Server, "x");
        string? Typed(string text) => t.App.Extensions.OnTyped(t.Network.Server, text);
        Assert.Equal("Be right back! (on my way) to the brbs", Typed("Brb! (omw) to the brbs"));
        Assert.Equal("/me is on my way", Typed("/me is omw"));
        Assert.Equal("/msg brb brb", Typed("/msg brb brb"));
        Assert.Equal("https://example.org/brb be right back", Typed("https://example.org/brb brb"));
        Assert.Equal("constructor", Typed("constructor"));
        Assert.True(await Type(t, "/replace brb"));
        Assert.Equal("brb", Typed("brb"));
        Assert.True(await Type(t, "/replace"));
    });

    [Theory]
    [InlineData("greet", "greet", "1 greeting")]
    [InlineData("quote", "quotes", "2 quotes")]
    public void Dropping_old_entries_spares_the_new_ones_and_other_networks(string script, string command, string amount) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        t.App.Extensions.Unload(Install(t, script, script == "greet"
            ? """store.set("greetings", { "work/#cats": "Old", "work/#dogs": "Woof", "my/work/#cats": "Other" });"""
            : """store.set("work/#cats", ["Old"]); store.set("work/#dogs", ["Woof"]); store.set("work/side/#cats", ["Other"]);"""));
        Install(t, script, """
            let yes = false;
            applecat.confirm = async (title, text) => { applecat.current.print(title + " " + text); return yes; };
            applecat.command("agree", () => { yes = true; });
            """);
        var greet = script == "greet";
        Assert.True(await Type(t, greet ? "/greet #cats New" : "/quotes add New", cats));
        if (greet)
        {
            Assert.True(await Type(t, "/greet take Work", cats));
            Assert.Contains("#cats has a greeting on this network already", Last(t), StringComparison.Ordinal);
        }

        async Task<string[]> List()
        {
            var start = cats.Lines.Count;
            Assert.True(await Type(t, greet ? "/greet" : "/quotes find", cats));
            return [.. cats.Lines.Skip(start).Select(l => l.PlainText)];
        }

        var before = await List();
        Assert.Contains(before, line => line.Contains("/" + command + " drop work", StringComparison.Ordinal));
        var at = cats.Lines.Count;
        await Type(t, $"/{command} drop Work", cats);
        Assert.Contains(cats.Lines.Skip(at), line => line.PlainText.Contains(amount, StringComparison.Ordinal));
        Assert.Equal(before, await List());
        await Type(t, "/agree", cats);
        Assert.True(await Type(t, $"/{command} drop Work", cats));
        Assert.Contains(amount, Last(t), StringComparison.Ordinal);
        var after = await List();
        Assert.DoesNotContain(after, line => line.Contains("Old", StringComparison.Ordinal) || line.EndsWith("drop work", StringComparison.Ordinal));
        Assert.Contains(after, line => line.EndsWith("New", StringComparison.Ordinal));
        Assert.Contains(after, line => line.EndsWith("Other", StringComparison.Ordinal));
        if (greet)
        {
            Assert.Contains(after, line => line.EndsWith("Woof", StringComparison.Ordinal));
        }
        else
        {
            Assert.False(await Type(t, "/quotes take Work", cats));
        }

        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Quotes_are_kept_found_and_deleted() => OneThread.Run(async () =>
    {
        await using var t = App();
        t.App.Current = t.Network.Server;
        var it = Install(t, "quote");
        await Type(t, "/quotes add <alice> it works on my machine");
        await Type(t, "/quotes add <bob> ship it");
        Assert.Equal("Kept as quote 2", Last(t));
        t.App.Extensions.Unload(it);
        Install(t, "quote");
        await Type(t, "/quotes 1");
        Assert.Equal("Quote 1 of 2: <alice> it works on my machine", Last(t));
        await Type(t, "/quotes find SHIP");
        Assert.Equal("2: <bob> ship it", Last(t));
        Assert.False(await Type(t, "/quotes 3"));
        await Type(t, "/quotes delete 1");
        await Type(t, "/quotes");
        Assert.Equal("Quote 1 of 1: <bob> ship it", Last(t));
    });

    [Fact]
    public void A_reminder_outlives_the_script() => OneThread.Run(async () =>
    {
        await using var t = App();
        t.App.Current = t.Network.Server;
        var it = Install(t, "remind", """applecat.command("hurry", () => store.set("waiting", waiting.map(w => ({ ...w, at: 1000 }))));""");
        await Type(t, "/remind 1 take the pizza out");
        await Type(t, "/hurry");
        t.App.Extensions.Unload(it);
        Install(t, "remind");
        await Until(t, () => t.Listener.Said.Contains("Reminder: take the pizza out"), "the reminder");
        Assert.Contains(t.Alerts, a => a.Text == "Reminder: take the pizza out");
        Assert.False(await Type(t, "/remind"));
    });

    [Fact]
    public void The_link_of_an_uploaded_picture_stays_when_the_message_cannot_go() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        var picture = Path.Combine(_folder, "cat.png");
        File.WriteAllText(picture, "cat");
        Install(t, "imgpaste", """
            globalThis.fetch = async () => ({ ok: true, status: 200, text: async () => '{"upload":{"file":"https://p.test/1.png"}}' });
            for (const where of applecat.conversations) where.say = async link => { where.print("Tried " + link); return false; };
            """);
        Assert.False(await Type(t, $"/img {picture}", cats));
        Assert.Single(cats.Lines, l => l.Text == "Tried https://p.test/1.png");
        Assert.Equal("The link wasn't sent: https://p.test/1.png", cats.Lines[^1].Text);
    });

    [Fact]
    public void Sites_are_asked_and_their_answers_shown() => OneThread.Run(async () =>
    {
        await using var t = App();
        t.App.Current = t.Network.Server;
        var site = Path.Combine(_folder, "site.json");
        var asked = Path.Combine(_folder, "asked.txt");
        var pretend = $$"""
            fetch = async (address, options) => {
              await files.write({{Json(asked)}}, `${address} ${JSON.stringify(options)}`);
              const { status, answer } = JSON.parse(await files.read({{Json(site)}}));
              return { ok: status === 200, status, text: async () => answer, json: async () => JSON.parse(answer) };
            };
            """;
        static string Json(object value) => System.Text.Json.JsonSerializer.Serialize(value);
        async Task<string> Ask(string typed, string answer, int status = 200)
        {
            File.WriteAllText(site, Json(new { status, answer }));
            await Type(t, typed);
            return Last(t);
        }

        Install(t, "define", pretend);
        Assert.Equal("cat, noun: A small animal", await Ask("/define cat", """[{"meanings":[{"partOfSpeech":"noun","definitions":[{"definition":"A small animal"}]}]}]"""));
        Assert.Equal("No meaning found for qwx", await Ask("/define qwx", "{}", 404));
        Assert.Equal("The meaning couldn't be fetched: the site answered 500", await Ask("/define cat", "", 500));

        Install(t, "weather", pretend);
        Assert.Equal("Paris: ☀️ +20°C", await Ask("/weather Paris", "Paris: ☀️ +20°C\n"));
        Assert.Contains("something else", await Ask("/weather Paris", new string('x', 500)), StringComparison.Ordinal);

        var picture = Path.Combine(_folder, "cat.png");
        File.WriteAllText(picture, "cat");
        Install(t, "imgpaste", pretend);
        Assert.Equal("https://p.test/1.png", await Ask($"/imgme {picture}", """{"upload":{"file":"https://p.test/1.png"}}"""));
        Assert.Contains("needs an API key. /img signin", await Ask($"/imgme {picture}", "<html>", 401), StringComparison.Ordinal);
        Assert.Contains("Too big", await Ask($"/imgme {picture}", """{"error":"Too big"}""", 413), StringComparison.Ordinal);

        Install(t, "translate", pretend);
        await Type(t, "/set translate.server https://t.test/translate/");
        Assert.Equal("From fr: hello", await Ask("/tr bonjour", """{"translatedText":"hello","detectedLanguage":{"language":"fr","confidence":90}}"""));
        Assert.StartsWith("https://t.test/translate {", File.ReadAllText(asked), StringComparison.Ordinal);
    });

    [Theory]
    [InlineData("login")]
    [InlineData("logout")]
    [InlineData("rename")]
    [InlineData("history")]
    [InlineData("address")]
    [InlineData("account")]
    public void A_vote_follows_the_person_here(string change) => WithGame("poll", async (t, cats, game, answer, taken) =>
    {
        var loggedIn = change is "logout" or "account";
        t.Network.Handle(In("#cats", "alice", "!vote 1") with { Account = loggedIn ? "alice" : null });
        if (change is "rename" or "history")
        {
            t.Network.Handle(new NickChangedEvent("alice", "ally", ["#cats"], false) { IsHistory = change == "history" });
        }

        var nick = change is "login" or "logout" ? "alice" : "ally";
        t.Network.Handle(In("#cats", nick, "!vote 2") with
        {
            Account = change is "login" or "account" ? "Alice" : null,
            Sender = new IrcSource(nick, "u", change == "address" ? "example.org" : "another.test"),
        });
        Assert.True(await Type(t, "/poll results", cats));
        Assert.Equal(change == "history" ? "Tea? yes: 1 vote, no: 1 vote" : "Tea? yes: 0 votes, no: 1 vote", Last(t));
    });

    [Theory]
    [InlineData("roulette", "/roulette stop", "^Usage: /roulette")]
    [InlineData("roulette", "/roulette help", "^Usage: /roulette")]
    [InlineData("slots", "/slots help", "^Usage: /slots")]
    [InlineData("coin", "/coin help", "^Usage: /coin")]
    public void Asking_about_a_game_does_not_play_it(string name, string typed, string expected) =>
        Commands_answer(name, typed, expected, isDone: false);

    [Fact]
    public void A_bridge_can_bring_more_than_one_vote() => WithGame("poll", async (t, cats, game, answer, taken) =>
    {
        t.Network.Handle(In("#cats", "alice", "!vote 1") with { RelayedBy = "relay" });
        t.Network.Handle(In("#cats", "bob", "!vote 2") with { RelayedBy = "relay" });
        t.Network.Handle(In("#cats", "ALICE", "!vote 2") with { RelayedBy = "relay" });
        Assert.Equal(2, await taken());
        Assert.True(await Type(t, "/poll results", cats));
        Assert.Equal("Tea? yes: 0 votes, no: 2 votes", Last(t));
    });

    [Fact]
    public void Hangman_counts_a_wrong_word_of_the_right_length_only_once() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "hangman", """
            applecat.command("look", (_, where) => {
              const game = { word: "river", tried: new Set(), wrong: 0 };
              const heard = [];
              const here = { say: text => heard.push(text) };
              for (const word of ["raven", "raven", "cat", "i see", "a whole sentence", "z"]) guess(here, game, "ann", word);
              where.print(heard.join(" | "));
            });
            """);
        Assert.True(await Type(t, "/look", cats));
        Assert.Equal("No raven: _ _ _ _ _, 5 wrong guesses left. | No z: _ _ _ _ _, 4 wrong guesses left.", Last(t));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Only_ordinary_talk_changes_karma() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "karma", Rig);
        var point = In("#cats", "alice", "bob++");
        t.Network.Handle(point with { Kind = MessageKind.Notice });
        t.Network.Handle(point with { Kind = MessageKind.Action });
        t.Network.Handle(point with { IsFromBot = true });
        t.Network.Handle(point);
        Assert.Equal("1", await Js(t, cats, "karma[keyOf(applecat.current.network, 'bob')]"));
    });

    [Fact]
    public void Channels_are_played_in_and_watched() => OneThread.Run(async () =>
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server);
        foreach (var name in new[] { "hangman", "poll", "karma", "greet", "seen", "later", "brag", "translate", "whoisfilter", "autowhois" })
        {
            Install(t, name, name != "translate" ? "" : """
                fetch = async () => ({ ok: true, status: 200, json: async () => ({ translatedText: "Hello, how are you?", detectedLanguage: { language: "ru", confidence: 99 } }) });
                """);
        }

        await Type(t, "/set translate.server https://t.test");
        await t.Network.ConnectAsync();
        await server.Accept();
        await server.Expect("JOIN");
        await server.Send(":me!u@h JOIN #cats", ":s 353 me = #cats :@me alice bob", ":s 366 me #cats :End");
        await Until(t, () => t.Network.Find("#cats")?.People.Count == 3, "the channel");
        var cats = t.Conversation("#cats");
        t.App.Current = cats;

        await Type(t, "/brag", cats);
        Assert.EndsWith("I am in 1 channel while connected to 1 network. I have 1 op, 0 halfops and 0 voices, with power over 2 unique users.", await server.Expect("PRIVMSG"), StringComparison.Ordinal);

        await Type(t, "/hangman", cats);
        Assert.Contains("Hangman! Say one letter", await server.Expect("PRIVMSG"), StringComparison.Ordinal);
        foreach (var letter in "abcdefghijklmnopqrstuvwxyz")
        {
            await server.Send($":alice!a@h PRIVMSG #cats :{letter}");
            var expecting = server.Expect("PRIVMSG");
            await Until(t, () => expecting.IsCompleted, $"an answer to {letter}");
            var answer = await expecting;
            Assert.Matches($":(Yes, {letter}: |No {letter}: .+ left|No {letter}, and that's six wrong|alice finished it)", answer);
            if (!answer.Contains(": ", StringComparison.Ordinal) || answer.Contains("finished", StringComparison.Ordinal))
            {
                break;
            }
        }

        await Type(t, "/poll Pizza or curry? | pizza | curry", cats);
        Assert.EndsWith("Poll: Pizza or curry? Say !vote and a number: 1 pizza, 2 curry.", await server.Expect("PRIVMSG"), StringComparison.Ordinal);
        await server.Send(":alice!a@h PRIVMSG #cats :!vote 1", ":bob!b@h PRIVMSG #cats :!vote 2", ":alice!a@h NICK ally", ":ally!a@h PRIVMSG #cats :!vote 2", ":ally!a@h NICK alice", ":bob!b@h PRIVMSG #cats :!vote 9",
            ":alice!a@h PRIVMSG #cats :nobody++", ":alice!a@h PRIVMSG #cats :bob++", ":bob!b@h PRIVMSG #cats :bob++");
        await Until(t, () => cats.Lines.Count(l => l.PlainText == "bob++") == 2, "the votes");
        await Type(t, "/poll end", cats);
        Assert.EndsWith("Poll closed. Pizza or curry? pizza: 0 votes, curry: 2 votes", await server.Expect("PRIVMSG"), StringComparison.Ordinal);
        await Type(t, "/karma bob", cats);
        Assert.EndsWith("bob has 1 point of karma.", await server.Expect("PRIVMSG"), StringComparison.Ordinal);

        await Type(t, "/karma nobody", cats);
        Assert.EndsWith("nobody has 0 points of karma.", await server.Expect("PRIVMSG"), StringComparison.Ordinal);

        await Type(t, "/seen alice", cats);
        Assert.Equal("alice was last seen just now, talking in #cats: bob++", Last(t));
        await Type(t, "/seen -s alice", t.Network.OpenChat("bob"));
        Assert.EndsWith("PRIVMSG bob :alice was last seen just now", await server.Expect("PRIVMSG"), StringComparison.Ordinal);
        t.App.Current = cats;

        // Someone new is looked up, once, and NickServ never.
        await server.Send(":NickServ!n@services PRIVMSG me :hi", ":dave!d@h PRIVMSG me :hi", ":dave!d@h PRIVMSG me :are you there?", ":erin!e@h PRIVMSG me :hi");
        Assert.Equal(["WHOIS dave", "WHOIS erin"], [await server.Expect("WHOIS"), await server.Expect("WHOIS")]);

        await Type(t, "/greet #cats Welcome, {nick}!", cats);
        await Type(t, "/later carol the build is fixed", cats);
        await server.Send(":carol!c@h JOIN #cats");
        var notices = new[] { await server.Expect("NOTICE"), await server.Expect("NOTICE") };
        Assert.Contains("NOTICE carol :Welcome, carol!", notices);
        Assert.Contains("NOTICE carol :A message left for you just now: the build is fixed", notices);

        await server.Send(":alice!a@h PRIVMSG #cats :hello there everyone", ":alice!a@h PRIVMSG #cats :Привет, как дела?");
        await Until(t, () => cats.Lines.Any(l => l.PlainText.StartsWith("alice, from ru: Hello", StringComparison.Ordinal)), "the translation");
        Assert.Single(cats.Lines, l => l.PlainText.Contains("from ru", StringComparison.Ordinal));

        await Type(t, "/set whoisfilter.server on");
        await Type(t, "/set whoisfilter.keep country");
        await Type(t, "/whois alice", cats);
        await server.Expect("WHOIS");
        await server.Send(":s 311 me alice a h * :Alice", ":s 312 me alice irc.secret.test :A server", ":s 344 me alice AQ :is from country Antarctica",
            ":s 379 me alice :is using modes +ix", ":s 317 me alice 5 1700000000 :idle", ":s 318 me alice :End");
        await Until(t, () => t.Network.Conversations.Any(c => c.Lines.Any(l => l.PlainText.Contains("Antarctica", StringComparison.Ordinal))), "the answer");
        Assert.DoesNotContain(t.Network.Conversations.SelectMany(c => c.Lines), l => l.PlainText.Contains("modes +ix", StringComparison.Ordinal) || l.PlainText.Contains("irc.secret", StringComparison.Ordinal));
    });
}

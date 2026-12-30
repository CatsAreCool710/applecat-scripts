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

/// <summary>corrections, finduser, chanserv and mytime.</summary>
public sealed partial class ScriptTests
{
    [Theory]
    [InlineData("s/teh/the/")]
    [InlineData("*the")]
    public void A_second_correction_passes_over_the_first(string first) => OneThread.Run(async () =>
    {
        await using var t = App();
        Cats(t);
        Install(t, "corrections");
        t.Listener.Take();
        t.Network.Handle(In("#cats", "alice", "teh cat"));
        t.Network.Handle(In("#cats", "alice", first));
        await Until(t, () => t.Listener.Said.Any(s => s.Contains("meant:", StringComparison.Ordinal)), "the first correction");
        var said = t.Listener.Take();
        Assert.Contains(first, said[^2], StringComparison.Ordinal);
        Assert.EndsWith("alice meant: the cat", said[^1], StringComparison.Ordinal);
        t.Network.Handle(In("#cats", "alice", "s/teh/The/"));
        await Until(t, () => t.Listener.Said.Any(s => s.Contains("meant:", StringComparison.Ordinal)), "the second correction");
        Assert.EndsWith("alice meant: The cat", Last(t), StringComparison.Ordinal);
        Assert.Empty(t.Failures);
    });

    private static string[] AfterCorrections(TestApp t, params MessageEvent[] messages)
    {
        var said = Heard(t, messages);
        t.App.Tick();
        return [.. said, .. t.Listener.Take()];
    }

    [Theory]
    [InlineData("I like teh cat", "s/teh/the/", "I like the cat")]
    [InlineData("I like teh cat", "*the", "I like the cat")]
    [InlineData("I like teh cat", "the*", "I like the cat")]
    [InlineData("a cat and a cat", "s/cat/dog/", "a dog and a cat")]
    [InlineData("a cat and a cat", "s/cat/dog/g", "a dog and a dog")]
    [InlineData("a Cat", "s/cat/dog/i", "a dog")]
    [InlineData("either/or", "s/\\/or/ way", "either way")]
    [InlineData("a (.*)+$ b", "s/(.*)+$/c/", "a c b")]
    [InlineData("my county is large", "*country", "my country is large")]
    public void Corrections_tell_what_was_meant(string said, string correction, string meant) => OneThread.Run(async () =>
    {
        await using var t = App();
        Cats(t);
        Install(t, "corrections");
        Assert.Contains(AfterCorrections(t, In("#cats", "alice", said), In("#cats", "bob", "teh cat, Cat, county or"), In("#cats", "alice", correction)), s => s.EndsWith("alice meant: " + meant, StringComparison.Ordinal));
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData("I like cats", "*shrugs*")]
    [InlineData("I like cats", "*cats")]
    [InlineData("I like cats", "*elephant")]
    [InlineData("I like cats", "s/dogs/birds/")]
    [InlineData("I like cats", "***")]
    [InlineData("I like cats", "s/cats/cats/")]
    public void What_corrects_nothing_is_left_alone(string said, string other) => OneThread.Run(async () =>
    {
        await using var t = App();
        Cats(t);
        Install(t, "corrections");
        Assert.DoesNotContain(AfterCorrections(t, In("#cats", "alice", said), In("#cats", "alice", other), In("#cats", "me", "teh"), In("#cats", "me", "*the")), s => s.Contains("meant", StringComparison.Ordinal));
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData("a cat sat", "cat food", "s/cat/cat/")]
    [InlineData("teh cat sat", "I like the cat", "*the")]
    public void Only_the_last_message_with_the_word_is_corrected(string older, string last, string correction) => OneThread.Run(async () =>
    {
        await using var t = App();
        Cats(t);
        Install(t, "corrections");
        Assert.DoesNotContain(AfterCorrections(t, In("#cats", "alice", older), In("#cats", "alice", last), In("#cats", "alice", correction)), s => s.Contains("meant", StringComparison.Ordinal));
        Assert.Contains(AfterCorrections(t, In("#cats", "alice", "nothing of it"), In("#cats", "alice", "s/sat/sits/")), s => s.EndsWith(older.Replace("sat", "sits", StringComparison.Ordinal), StringComparison.Ordinal));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void People_are_found_by_what_is_known_of_them() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        cats.SetPeople(
        [
            new(new("me"), ""), new(new("alice", "al", "home.example.org", "Ally", "Alice A."), "@"),
            new(new("bob", "b", "office.example.net"), ""), new(new("eve"), ""),
        ]);
        Install(t, "finduser");
        string[] Said() => [.. cats.Lines.Select(l => l.Text)];
        Assert.True(await Type(t, "/find_user EXAMPLE.org", cats));
        Assert.Equal("1 person here fits EXAMPLE.org. The host of 2 others isn't known. /who asks for them", Said()[^2]);
        Assert.Equal("alice, al@home.example.org, account Ally, Alice A.", Said()[^1]);
        Assert.True(await Type(t, "/find_user *!*@*.example.*", cats));
        Assert.StartsWith("2 people here fit *!*@*.example.*", Said()[^3], StringComparison.Ordinal);
        Assert.True(await Type(t, "/find_user ally", cats));
        Assert.StartsWith("alice", Said()[^1], StringComparison.Ordinal);
        Assert.False(await Type(t, "/find_user", cats));
        Assert.False(await Type(t, "/find_user bob", t.Network.Server));
        var dogs = t.Network.Open("#dogs", ConversationKind.Channel);
        dogs.SetPeople([new(new("bob", "b", "office.example.net"), "")]);
        Assert.True(await Type(t, "/find_user bob -all", t.Network.Server));
        Assert.Contains(t.Network.Server.Lines, l => l.Text == "bob, b@office.example.net, in #cats, #dogs");
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public void User_clones_works_even_when_the_other_name_is_taken(bool taken) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        cats.SetPeople([new(new("alice", "a", "home"), ""), new(new("bob", "b", "home"), "")]);
        if (taken)
        {
            Assert.Null(t.App.Extensions.Save("other", "applecat.command('clones', () => 'Other command');") ?? t.App.Extensions.Load("other", isPlugin: false));
        }

        Install(t, "finduser");
        Assert.Equal(!taken, await Type(t, "/clones -all", cats));
        if (taken)
        {
            Assert.Equal("Other command", Last(t));
        }
        else
        {
            Assert.Equal("alice, bob: host home", cats.Lines[^1].Text);
        }

        Assert.True(await Type(t, "/user_clones -all", cats));
        Assert.Equal("alice, bob: host home", cats.Lines[^1].Text);
        Assert.False(await Type(t, "/user_clones bob", cats));
        Assert.Contains("/user_clones", Last(t), StringComparison.Ordinal);
    });

    [Fact]
    public void Who_is_here_twice_is_found() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        cats.SetPeople(
        [
            new(new("alice", "al", "home.example.org", "Ally"), "@"), new(new("alice_", "al", "HOME.example.org", "Ally"), ""), new(new("phone", "p", "mobile.example.net", "ally"), ""),
            new(new("bob", "b", "office.example.net"), ""), new(new("eve"), ""),
        ]);
        Install(t, "finduser");
        Assert.True(await Type(t, "/clones", cats));
        Assert.Equal(["2 hosts and accounts are shared. The host of 1 person isn't known. /who asks for them", "alice, alice_, phone: account Ally", "alice, alice_: host home.example.org"], cats.Lines.TakeLast(3).Select(l => l.Text));
        Assert.False(await Type(t, "/clones bob", cats));
        cats.SetPeople([new(new("bob", "b", "office.example.net"), "")]);
        Assert.True(await Type(t, "/clones", cats));
        Assert.Equal("Nobody here shares a host or an account", cats.Lines[^1].Text);
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Hashes_and_ids_are_only_sent_when_asked() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "hash");
        Assert.True(await Type(t, "/hash md5 abc", cats));
        Assert.Equal("md5: 900150983cd24fb0d6963f7d28e17f72", cats.Lines[^1].Text);
        Assert.True(await Type(t, "/hash abc", cats));
        Assert.Equal("sha256: ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", cats.Lines[^1].Text);
        Assert.True(await Type(t, "/uuid", cats));
        Assert.Matches("^[0-9a-f-]{36}$", cats.Lines[^1].Text);
        Assert.DoesNotContain(cats.Lines, l => l.IsOwn);
        Assert.False(await Type(t, "/hash md5", cats));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void ChanServ_is_asked_for_op_and_voice() => OneThread.Run(async () =>
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config("#cats"), server);
        await t.App.StartAsync();
        await server.Accept();
        await server.Send(":me!u@h JOIN #cats", ":s 353 me = #cats :me @alice bob", ":s 366 me #cats :End");
        await t.Until(() => t.Network.Find("#cats")?.People.Count == 3, "joined");
        var cats = t.Network.Find("#cats")!;
        t.App.Current = cats;
        Install(t, "chanserv");
        Assert.True(await Type(t, "/cop", cats));
        Assert.EndsWith(" :OP #cats me", await server.Expect("PRIVMSG ChanServ"), StringComparison.Ordinal);
        Assert.True(await Type(t, "/cdevoice alice bob", cats));
        Assert.EndsWith(" :DEVOICE #cats alice", await server.Expect("PRIVMSG ChanServ"), StringComparison.Ordinal);
        Assert.EndsWith(" :DEVOICE #cats bob", await server.Expect("PRIVMSG ChanServ"), StringComparison.Ordinal);
        Assert.False(await Type(t, "/cvoice", t.Network.Server));
    });

    [Fact]
    public void The_time_here_is_told() => OneThread.Run(async () =>
    {
        await using var t = App();
        t.App.Current = t.Network.Server;
        Install(t, "mytime");
        Assert.True(await Type(t, "/mytime"));
        Assert.Matches(@"It is \d\d:\d\d on [A-Z][a-z]+day, \d+ [A-Z][a-z]+ where I am, UTC([+-]\d+(:\d\d)?)?$", Last(t));
        Assert.True(await Type(t, "/set mytime.has_24_hours off"));
        Assert.True(await Type(t, "/set mytime.says $clock $zone $day $$"));
        Assert.True(await Type(t, "/mytime"));
        Assert.Matches(@"\d+:\d\d (AM|PM) UTC", Last(t));
    });
}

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

using AppleCat.Core.Extensions;
using AppleCat.Core.Tests;
using AppleCat.Irc.Session;

namespace AppleCat.Scripts.Tests;

public sealed partial class ScriptTests
{
    [Theory]
    [InlineData("/waiting", "^Nobody waits for an answer$")]
    [InlineData("/waiting alice", "^Usage")]
    public void What_waiting_cannot_do_is_told(string typed, string expected) => Commands_answer("waiting", typed, expected, isDone: false);

    [Theory]
    [InlineData(-1, "alice")]
    [InlineData(0, "alice")]
    [InlineData(1, "ally")]
    public void A_waiting_message_follows_only_a_later_nick_change(int seconds, string expected) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "waiting");
        var time = DateTimeOffset.UtcNow.AddSeconds(2);
        t.Network.Handle(In("#cats", "alice", "me: hello?", time: time, isHistory: true));
        t.Network.Handle(new NickChangedEvent("alice", "ally", ["#cats"], false) { IsHistory = true, Time = time.AddSeconds(seconds) });
        Assert.True(await Type(t, "/waiting", cats));
        Assert.StartsWith("Waiting for an answer: " + expected + " in #cats,", Last(t), StringComparison.Ordinal);
    });

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public void The_away_answer_leaves_a_private_message_waiting(bool echo) => OneThread.Run(async () =>
    {
        using var server = new ScriptedServer();
        await using var t = App(server.Config(), server);
        Install(t, "waiting");
        t.App.Preferences.AnswersWhenAway = true;
        t.App.Current = t.Network.Server;
        await t.Network.ConnectAsync();
        await server.Accept(echo ? "echo-message" : "");
        await Until(t, () => t.Network.IsConnected, "connected");
        Assert.True(await Type(t, "/away lunch"));
        await server.Expect("AWAY lunch");
        await server.Send(":s 306 me :Away");
        await Until(t, () => t.Network.IsAway, "away");

        await server.Send(":ann!a@h PRIVMSG me :can we talk?");
        var notice = await server.Expect("NOTICE ann");
        Assert.Equal("NOTICE ann :I'm away: lunch", notice);
        if (echo)
        {
            await server.Send(":me!m@h " + notice, ":ann!a@h NOTICE me :after the notice");
            await Until(t, () => t.Conversation("ann").Lines.Any(l => l.Text == "after the notice"), "past the echo");
        }

        await Until(t, () => t.Conversation("ann").Lines.Any(l => l is { IsOwn: true, SendState: AppleCat.Core.SendState.Done, Text: "I'm away: lunch" }), "the away answer");
        Assert.True(await Type(t, "/waiting"));
        Assert.StartsWith("Waiting for an answer: ann,", Last(t), StringComparison.Ordinal);
        Assert.True(await Type(t, "/msg ann yes"));
        await server.Expect("PRIVMSG ann yes");
        if (echo)
        {
            await server.Send(":me!m@h PRIVMSG ann :yes", ":ann!a@h NOTICE me :after yes");
            await Until(t, () => t.Conversation("ann").Lines.Any(l => l.Text == "after yes"), "past the echoed reply");
        }

        await Until(t, () => t.Conversation("ann").Lines.Any(l => l is { IsOwn: true, SendState: AppleCat.Core.SendState.Done, Text: "yes" }), "the real answer");
        Assert.False(await Type(t, "/waiting"));
        Assert.Equal("Nobody waits for an answer", Last(t));
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData("hello everyone")]
    [InlineData("me: hello")]
    public void A_fast_clock_does_not_hide_a_message_between_starts(string first) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        var script = Install(t, "waiting");
        var time = DateTimeOffset.UtcNow.AddMinutes(-2);
        t.Network.Handle(In("#cats", "ann", first, time: time));
        t.Network.Handle(In("bob", "bob", "hello", time: time.AddSeconds(90)));
        Assert.True(await Type(t, "/waiting clear", cats));
        t.App.Extensions.Unload(script);
        Install(t, "waiting");
        t.Network.Handle(In("#cats", "ann", first, time: time, isHistory: true));
        t.Network.Handle(In("#cats", "ann", "me: later", time: time.AddMinutes(1), isHistory: true));
        t.Network.Handle(In("bob", "bob", "seen", time: time.AddMinutes(1), isHistory: true));
        Assert.True(await Type(t, "/waiting", cats));
        Assert.StartsWith("Waiting for an answer: ann in #cats,", Last(t), StringComparison.Ordinal);
        Assert.EndsWith(": me: later.", Last(t), StringComparison.Ordinal);
        Assert.DoesNotContain("2 messages", Last(t), StringComparison.Ordinal);
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData(false, false)]
    [InlineData(true, false)]
    [InlineData(false, true)]
    [InlineData(true, true)]
    public void A_waiting_chat_keeps_its_time_under_a_new_nick(bool replayed, bool cleared) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        var script = Install(t, "waiting");
        var time = DateTimeOffset.UtcNow.AddMinutes(-2);
        t.Network.Handle(In("ann", "ann", "first", time: time));
        if (cleared)
        {
            Assert.True(await Type(t, "/waiting clear", cats));
        }

        t.Network.Handle(new NickChangedEvent("ann", "ally", [], false) { IsHistory = replayed, Time = time.AddSeconds(30) });
        t.App.Extensions.Unload(script);
        Install(t, "waiting");
        t.Network.Handle(In("ally", "ally", "later", time: time.AddMinutes(1), isHistory: true));
        Assert.True(await Type(t, "/waiting", cats));
        Assert.StartsWith("Waiting for an answer: ally,", Last(t), StringComparison.Ordinal);
        Assert.EndsWith(": later.", Last(t), StringComparison.Ordinal);
        Assert.Equal(!cleared, Last(t).Contains("2 messages", StringComparison.Ordinal));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Who_waits_for_an_answer_is_known_until_it_comes() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        async Task<string[]> Waiting()
        {
            var before = cats.Lines.Count;
            return await Type(t, "/waiting", cats) ? [.. cats.Lines.Skip(before + 1).Select(l => l.PlainText)] : [];
        }

        var it = Install(t, "waiting");
        t.Network.Handle(In("#cats", "alice", "me: are you there?"));
        t.Network.Handle(In("#cats", "bob", "nothing for anyone"));
        t.Network.Handle(In("#cats", "bob", "hey me, look"));
        t.Network.Handle(In("carol", "carol", "hi"));
        t.Network.Handle(In("carol", "carol", "are you busy?"));
        var all = await Waiting();
        Assert.Equal(3, all.Length);
        Assert.Contains("carol, just now, 2 messages: are you busy?", all);
        Assert.Contains("alice in #cats, just now: me: are you there?", all);

        // Whoever is named, or else who wrote last.
        t.Network.Handle(In("#cats", "me", "alice: yes"));
        Assert.DoesNotContain(await Waiting(), l => l.StartsWith("alice", StringComparison.Ordinal));
        t.Network.Handle(In("#cats", "me", "I see it"));
        Assert.StartsWith("carol", Assert.Single(await Waiting()), StringComparison.Ordinal);

        // It outlives the script. What is sent again from before isn't news, and what came in between is.
        t.App.Extensions.Unload(it);
        await Task.Delay(20);
        Install(t, "waiting");
        t.Network.Handle(In("dave", "dave", "long ago", time: DateTimeOffset.UtcNow.AddDays(-1), isHistory: true));
        Assert.Single(await Waiting());
        t.Network.Handle(In("erin", "erin", "while you were away", time: DateTimeOffset.UtcNow.AddSeconds(1), isHistory: true));
        Assert.Equal(2, (await Waiting()).Length);
        t.Network.Handle(In("carol", "me", "not any more"));
        Assert.StartsWith("erin", Assert.Single(await Waiting()), StringComparison.Ordinal);
        Assert.True(await Type(t, "/waiting clear", cats));
        Assert.Empty(await Waiting());
    });

    [Fact]
    public void A_newer_message_does_not_hide_what_the_history_brings_later() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "waiting");
        var time = DateTimeOffset.UtcNow.AddSeconds(1);

        // The connection is back, and someone writes before the server sends what was missed. Then it sends that twice.
        t.Network.Handle(In("#cats", "carol", "good morning", "4", time: time.AddMinutes(3)));
        t.Network.Handle(In("#cats", "dave", "me: new", "5", time: time.AddMinutes(4)));
        for (var i = 0; i < 2; i++)
        {
            t.Network.Handle(In("#cats", "alice", "me: are you there?", "1", time: time, isHistory: true));
            t.Network.Handle(In("#cats", "me", "alice: yes", "2", time: time.AddMinutes(1), isHistory: true));
            t.Network.Handle(In("#cats", "bob", "me: hello?", "3", time: time.AddMinutes(2), isHistory: true));
            t.Network.Handle(In("#cats", "dave", "me: new", "5", time: time.AddMinutes(4), isHistory: true));
        }

        Assert.True(await Type(t, "/waiting", cats));
        Assert.Equal(["bob in #cats", "dave in #cats"], cats.Lines.TakeLast(2).Select(l => l.PlainText.Split(',')[0]).Order(StringComparer.Ordinal));
        Assert.DoesNotContain(cats.Lines.TakeLast(3), l => l.PlainText.Contains("2 messages", StringComparison.Ordinal));
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData("1", "2")]
    [InlineData(null, null)]
    public void Everyone_who_wrote_at_the_same_moment_waits(string? one, string? other) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "waiting");
        var time = DateTimeOffset.UtcNow.AddSeconds(1);

        // The server sends them again after each time that the connection was lost.
        for (var i = 0; i < 2; i++)
        {
            t.Network.Handle(In("#cats", "alice", "me: are you there?", one, time: time, isHistory: true));
            t.Network.Handle(In("#cats", "bob", "me: hello?", other, time: time, isHistory: true));
        }

        Assert.True(await Type(t, "/waiting", cats));
        Assert.Equal(["alice in #cats, just now: me: are you there?", "bob in #cats, just now: me: hello?"], cats.Lines.TakeLast(2).Select(l => l.PlainText).Order(StringComparer.Ordinal));
        Assert.Empty(t.Failures);
    });
}

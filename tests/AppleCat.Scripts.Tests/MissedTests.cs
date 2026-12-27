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

using AppleCat.Core.Tests;

namespace AppleCat.Scripts.Tests;

public sealed partial class ScriptTests
{
    [Theory]
    [InlineData("/missed", "^You missed nothing in ")]
    [InlineData("/missed #nowhere", "^#nowhere isn't open$")]
    public void What_missed_cannot_do_is_told(string typed, string expected) => Commands_answer("missed", typed, expected, isDone: false);

    [Fact]
    public void What_was_missed_is_summed_up() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t, isOpen: false);
        Install(t, "missed");
        foreach (var message in new[] { In("#cats", "alice", "see https://example.org and http://example.net"), In("#cats", "alice", "me: hi"), In("#cats", "bob", "hello") })
        {
            t.Network.Handle(message);
            t.App.Tick();
        }

        Assert.True(await Type(t, "/missed #cats"));
        Assert.Matches(@"^#cats: 3 messages from 2 people, mostly alice, 2 links, 1 mention of you, (at|between) \d", Last(t));

        // Still known when it is open, and what comes then isn't missed.
        t.App.Current = cats;
        t.Network.Handle(In("#cats", "bob", "you're back"));
        t.App.Tick();
        Assert.True(await Type(t, "/missed", cats));
        Assert.StartsWith("3 messages from 2 people", Last(t), StringComparison.Ordinal);

        t.App.Current = t.Network.Server;
        await Task.Delay(20);
        t.Network.Handle(In("#cats", "bob", "gone again"));
        t.App.Tick();
        t.App.Current = cats;
        Assert.True(await Type(t, "/missed", cats));
        Assert.StartsWith("1 message from bob, at ", Last(t), StringComparison.Ordinal);

        // More than last time, all at once, is still only what came since.
        t.App.Current = t.Network.Server;
        await Task.Delay(20);
        t.Network.Handle(In("#cats", "alice", "one"));
        t.Network.Handle(In("#cats", "alice", "two"));
        t.App.Tick();
        t.App.Current = cats;
        Assert.True(await Type(t, "/missed", cats));
        Assert.StartsWith("2 messages from alice, ", Last(t), StringComparison.Ordinal);
    });
}

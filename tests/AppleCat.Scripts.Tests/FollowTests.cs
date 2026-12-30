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
using AppleCat.Irc.Session;

namespace AppleCat.Scripts.Tests;

public sealed partial class ScriptTests
{
    [Theory]
    [InlineData("/follow alice", "^/follow works in a channel$")]
    public void What_follow_cannot_do_is_told(string typed, string expected) => Commands_answer("follow", typed, expected, isDone: false);

    [Fact]
    public void Only_who_is_followed_is_spoken() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "follow");
        Assert.False(await Type(t, "/follow", cats));
        Assert.True(await Type(t, "/follow ALICE", cats));
        Assert.Equal("Only alice and mentions of you are spoken in #cats now", Last(t));
        Assert.Equal(["alice: one", "bob: me: three"], Heard(t, In("#cats", "alice", "one"), In("#cats", "bob", "two"), In("#cats", "bob", "me: three")));
        Assert.Contains(cats.Lines, l => l.PlainText.EndsWith("two", StringComparison.Ordinal));
        Assert.Single(Heard(t, In("bob", "bob", "in private")));

        t.Network.Handle(new NickChangedEvent("alice", "other", ["#cats"], false) { IsHistory = true });
        Assert.Equal(["alice: still here"], Heard(t, In("#cats", "alice", "still here"), In("#cats", "other", "hello")));
        t.Network.Handle(new NickChangedEvent("alice", "ally", ["#cats"], false));
        Assert.Equal(["ally: four"], Heard(t, In("#cats", "ally", "four"), In("#cats", "bob", "five")));
        Assert.True(await Type(t, "/follow bob", cats));
        Assert.Equal("Only ally and bob and mentions of you are spoken in #cats now", Last(t));
        Assert.True(await Type(t, "/follow ally", cats));
        Assert.True(await Type(t, "/follow bob", cats));
        Assert.Equal("Everyone is spoken in #cats again", Last(t));
        Assert.Equal(2, Heard(t, In("#cats", "ally", "six"), In("#cats", "bob", "seven")).Length);
        Assert.False(await Type(t, "/follow off", cats));
    });
}

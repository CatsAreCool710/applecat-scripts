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

namespace AppleCat.Scripts.Tests;

public sealed partial class ScriptTests
{
    [Theory]
    [InlineData("/sayas", "^No words are said another way")]
    [InlineData("/sayas brb", "^Usage")]
    [InlineData("/sayas -remove brb", "^brb is said as it is already$")]
    public void What_sayas_cannot_do_is_told(string typed, string expected) => Commands_answer("sayas", typed, expected, isDone: false);

    [Fact]
    public void Names_are_spoken_another_way_and_shown_as_they_are() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        var it = Install(t, "sayas");
        Assert.True(await Type(t, "/sayas xX_d4rk_Xx dark", cats));
        Assert.Equal("xX_d4rk_Xx is said as dark", Last(t));
        Assert.True(await Type(t, "/sayas afk away from the keyboard", cats));
        Assert.True(await Type(t, "/sayas c++ see plus plus", cats));

        Assert.Equal("dark: away from the keyboard, ask DARK's friend", Assert.Single(Heard(t, In("#cats", "xX_d4rk_Xx", "afk, ask DARK's friend"))));
        Assert.EndsWith("afk, ask DARK's friend", cats.Lines[^1].PlainText, StringComparison.Ordinal);
        Assert.Equal("alice: dark! not_xX_d4rk_Xx see plus plus", Assert.Single(Heard(t, In("#cats", "alice", "XX_D4RK_XX! not_xX_d4rk_Xx C++"))));
        Assert.Contains("https://example.org/afk", Assert.Single(Heard(t, In("#cats", "alice", "https://example.org/afk"))), StringComparison.Ordinal);

        Assert.True(await Type(t, "/sayas ann-marie Annie", cats));
        Assert.StartsWith("Annie: ", Assert.Single(Heard(t, In("#cats", "Ann-Marie", "hi"))), StringComparison.Ordinal);

        t.App.Extensions.Unload(it);
        Install(t, "sayas");
        Assert.True(await Type(t, "/sayas", cats));
        Assert.Contains("xX_d4rk_Xx is said as dark".ToLowerInvariant(), t.Listener.Said.Select(s => s.ToLowerInvariant()));
        Assert.True(await Type(t, "/sayas -remove XX_d4rk_Xx", cats));
        Assert.StartsWith("xX_d4rk_Xx: ", Assert.Single(Heard(t, In("#cats", "xX_d4rk_Xx", "hi"))), StringComparison.Ordinal);
    });
}

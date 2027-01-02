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

/// <summary>braille, when it tells by itself what others wrote.</summary>
public sealed partial class ScriptTests
{
    private async Task<(string[] Said, string[] Failures)> AfterBraille(bool isOn, string nick, string text)
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "braille");
        if (isOn)
        {
            Assert.True(await Type(t, "/set braille.translate on", cats));
        }

        t.Listener.Take();
        var said = AfterCorrections(t, In("#cats", nick, text));
        return (said, [.. t.Failures.Select(f => f.ToString()!)]);
    }

    [Theory]
    [InlineData("⠠⠊ ⠺⠕⠝⠙⠑⠗ ⠊⠋ ⠎⠁⠽⠊⠝⠛ ⠊⠞ ⠎⠞⠊⠇⠇ ⠛⠑⠞⠎ ⠞⠗⠁⠉⠅⠑⠙ ⠃⠽ ⠞⠓⠑ ⠚⠁⠗⠦", "I wonder if saying it still gets tracked by the jar?")]
    [InlineData("bob: ⠓⠑⠇⠇⠕", "bob: hello")]
    [InlineData("125 24, 13456 135 136", "hi you")]
    [InlineData("bob: 6 125 24, 13456 135 136", "bob: Hi you")]
    public void Braille_from_others_is_told_below_their_message(string text, string meant) => OneThread.Run(async () =>
    {
        var (said, failures) = await AfterBraille(isOn: true, "alice", text);
        Assert.Empty(failures);
        Assert.Equal(2, said.Length);
        Assert.Contains(text, said[0], StringComparison.Ordinal);
        Assert.Contains("alice's braille says: ", said[1], StringComparison.Ordinal);
        Assert.EndsWith(meant, said[1], StringComparison.Ordinal);
    });

    [Theory]
    [InlineData("125 24, 13456 135 136", "hi you")]
    [InlineData("⠮ ⠟⠅ ⠃⠗⠪⠝", "qk")]
    public void The_newest_braille_is_read_when_asked_for_also_when_it_comes_out_only_in_part(string text, string meant) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "braille");
        AfterCorrections(t, In("#cats", "bob", "⠓⠑⠇⠇⠕"));
        AfterCorrections(t, In("#cats", "alice", text));
        Assert.True(await Type(t, "/unbraille", cats));
        Assert.StartsWith("alice: ", cats.Lines[^1].Text, StringComparison.Ordinal);
        Assert.Contains(meant, cats.Lines[^1].Text, StringComparison.Ordinal);
    });

    [Theory]
    [InlineData(false, "alice", "⠓⠑⠇⠇⠕")]
    [InlineData(false, "alice", "125 24, 13456 135 136")]
    [InlineData(true, "me", "⠓⠑⠇⠇⠕")]
    [InlineData(true, "alice", "hello")]
    [InlineData(true, "alice", "1 2 3")]
    [InlineData(true, "alice", "12 34")]
    [InlineData(true, "alice", "I have 125 24 and 136")]
    [InlineData(true, "alice", "call 555 123 4567")]
    [InlineData(true, "alice", "⠮ ⠟⠅ ⠃⠗⠪⠝")]
    [InlineData(true, "alice", "⣿⣷⣶⣤⣀⣿⣿⣿⣷⣄")]
    public void Nothing_else_is_taken_for_braille(bool isOn, string nick, string text) => OneThread.Run(async () =>
    {
        var (said, failures) = await AfterBraille(isOn, nick, text);
        Assert.Empty(failures);
        Assert.DoesNotContain(said, s => s.Contains("braille says", StringComparison.Ordinal));
    });
}

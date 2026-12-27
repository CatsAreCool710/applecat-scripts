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

namespace AppleCat.Scripts.Tests;

public sealed partial class ScriptTests
{
    [Theory]
    [InlineData("/chime", "^Nobody has a sound of their own")]
    [InlineData("/chime alice", "^No sound was chosen$")]
    [InlineData("/chime alice nothing.wav", "^There is no file nothing.wav$")]
    [InlineData("/chime alice notes.txt", "^A sound is a file that ends in ")]
    [InlineData("/chime -remove alice", "^alice has no sound$")]
    public void What_chime_cannot_do_is_told(string typed, string expected) => Commands_answer("chime", typed, expected, isDone: false);

    [Fact]
    public void People_have_sounds_of_their_own() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        List<string> played = [];
        t.App.FileSounded += (path, about) => played.Add(about);
        var sound = Path.Combine(_folder, "a bell.wav");
        File.WriteAllText(sound, "ding");
        Install(t, "chime");
        Assert.True(await Type(t, $"/chime Alice \"{sound}\"", cats));
        Assert.Equal("Alice has the sound a bell.wav", Last(t));
        Assert.Equal(["Alice said something"], played);
        t.Network.Handle(In("#cats", "alice", "hi"));
        Assert.Equal(2, played.Count);
        Assert.DoesNotContain(SoundEvent.Message, t.Sounds);

        // The sound of a mention stays, and others have the usual one.
        t.Network.Handle(In("#cats", "alice", "me: hi"));
        Assert.Equal(3, played.Count);
        Assert.Contains(SoundEvent.Mention, t.Sounds);
        await Task.Delay(300);
        t.Network.Handle(In("#cats", "bob", "hi"));
        Assert.Equal(3, played.Count);
        Assert.Contains(SoundEvent.Message, t.Sounds);

        // Elsewhere only when the settings say so.
        t.App.Current = t.Network.Server;
        t.Network.Handle(In("#cats", "alice", "anyone?"));
        Assert.Equal(3, played.Count);
        t.App.Current = cats;

        File.Delete(sound);
        t.Network.Handle(In("#cats", "alice", "still here"));
        Assert.Contains(cats.Lines, l => l.PlainText.Contains("The sound of alice couldn't be played", StringComparison.Ordinal));
        Assert.True(await Type(t, "/chime", cats));
        Assert.Equal("alice: a bell.wav", Last(t));
        Assert.True(await Type(t, "/chime -remove alice", cats));
        Assert.False(await Type(t, "/chime", cats));
    });
}

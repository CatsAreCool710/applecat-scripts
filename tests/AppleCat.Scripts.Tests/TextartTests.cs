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
    [Fact]
    public void Text_art_is_named_and_not_read_out() => OneThread.Run(async () =>
    {
        await using var t = App();
        Cats(t);
        Install(t, "textart");
        Assert.Equal(["alice: text art", "bob: nice", "alice: thanks"], Heard(t,
            In("#cats", "alice", @"/\_/\_/\_/\_/\  /\_/\"), In("#cats", "alice", "( o.o )"), In("#cats", "bob", "nice"), In("#cats", "alice", " > ^ <"), In("#cats", "alice", "thanks")));
        Assert.Equal(["alice: text art"], Heard(t, In("#cats", "alice", "░▒▓█ cat █▓▒░ ░▒▓█▓▒░")));

        // Faces, code, links and what is for the user are read.
        foreach (var text in new[] { @"¯\_(ツ)_/¯", "if (a[i] != b[j]) { count += 1; }", "https://example.org/?a=%20&b=%20&c=%20&d=%20", "====================", "really?!?!", "me: /\\_/\\_/\\_/\\_/\\_/\\" })
        {
            Assert.DoesNotContain("text art", Assert.Single(Heard(t, In("#cats", "bob", text))), StringComparison.Ordinal);
        }
    });
}

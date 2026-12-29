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
    [InlineData("/thread", "^There are no replies here yet$")]
    [InlineData("/thread 0", "^Usage")]
    public void What_thread_cannot_do_is_told(string typed, string expected) => Commands_answer("thread", typed, expected, isDone: false);

    [Fact]
    public void A_reply_is_read_with_what_it_answers() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        var it = Install(t, "thread");
        t.Network.Handle(In("#cats", "alice", "Pizza?", "1"));
        t.Network.Handle(In("#cats", "bob", "something else", "2"));
        t.Network.Handle(In("#cats", "bob", "Yes!", "3", replyTo: "1"));
        t.Network.Handle(In("#cats", "alice", "At eight", "4", replyTo: "3"));
        t.Network.Handle(In("#cats", "bob", "What was that?", "5", replyTo: "gone"));
        t.Listener.Take();
        Assert.True(await Type(t, "/thread 2", cats));
        Assert.Equal(["Thread of 3 messages", "alice: Pizza?", "bob: Yes!", "alice: At eight"], t.Listener.Take());
        Assert.True(await Type(t, "/thread", cats));
        Assert.Equal(["Thread of 2 messages, 1 of them not here any more", "bob: What was that?"], t.Listener.Take());
        Assert.False(await Type(t, "/thread 4", cats));
        Assert.Equal("There are only 3 replies here", Last(t));

        // Only a reply has it in its menu.
        ActionTarget On(string id) => new(cats, "", cats.Lines.First(l => l.MessageId == id));
        Assert.Single(t.App.Extensions.ActionsFor(ActionPlace.Message, On("3")));
        Assert.Empty(t.App.Extensions.ActionsFor(ActionPlace.Message, On("1")));
        t.App.Extensions.Unload(it);
    });

    [Fact]
    public void A_thread_that_began_further_back_is_loaded() => OneThread.Run(async () =>
    {
        await using var history = new HistoryStore(null);
        await using var t = new TestApp(folder: _folder, history: history, web: new NoWeb());
        for (var i = 0; i < 450; i++)
        {
            var answers = i switch { 449 => "m1", 1 => "m0", _ => null };
            history.Add(t.Network.Config.Id, "#cats", new StoredLine(DateTimeOffset.UnixEpoch.AddYears(50).AddMinutes(i), LineKind.Message, "ann", $"text {i}", $"m{i}", answers));
        }

        Install(t, "thread");
        var cats = Cats(t);
        await cats.Loading;
        t.App.Current = cats;
        Assert.DoesNotContain(cats.Lines, l => l.MessageId == "m1");
        Assert.True(await Type(t, "/thread", cats));
        await t.Until(() => cats.Lines[^1].PlainText == "ann: text 449", "the thread");
        Assert.Equal(["Thread of 3 messages", "ann: text 0", "ann: text 1", "ann: text 449"], cats.Lines.TakeLast(4).Select(l => l.PlainText));
    });
}

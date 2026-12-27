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
using AppleCat.Irc.Protocol;
using AppleCat.Irc.Session;

namespace AppleCat.Scripts.Tests;

/// <summary>People who talk in a channel, for the tests of scripts.</summary>
public sealed partial class ScriptTests
{
    private static MessageEvent In(string channel, string nick, string text, string? id = null, string? replyTo = null, DateTimeOffset? time = null, bool isHistory = false) => new()
    {
        Sender = new IrcSource(nick, "u", "example.org"),
        Conversation = channel,
        Text = text,
        Kind = MessageKind.Message,
        MessageId = id,
        ReplyTo = replyTo,
        IsOwn = nick == "me",
        IsHistory = isHistory,
        Time = time ?? DateTimeOffset.UtcNow,
    };

    private static Conversation Cats(TestApp t, bool isOpen = true)
    {
        var cats = t.Network.Open("#cats", ConversationKind.Channel);
        cats.SetPeople([new(new("me"), ""), new(new("alice"), "@"), new(new("bob"), ""), new(new("xX_d4rk_Xx"), "")]);
        t.App.Current = isOpen ? cats : t.Network.Server;
        return cats;
    }

    /// <summary>What is spoken when these come.</summary>
    private static string[] Heard(TestApp t, params MessageEvent[] messages)
    {
        t.Listener.Take();
        foreach (var message in messages)
        {
            t.Network.Handle(message);
        }

        return t.Listener.Take();
    }
}

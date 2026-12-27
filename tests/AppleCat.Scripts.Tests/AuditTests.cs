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

public sealed partial class ScriptTests
{
    [Fact]
    public void The_first_message_of_a_new_private_chat_counts() => OneThread.Run(async () =>
    {
        await using var t = App();
        t.App.Current = t.Network.Server;
        Install(t, "seen");
        Install(t, "translate", """globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ translatedText: "Hello, how are you?", detectedLanguage: { language: "ru", confidence: 99 } }) });""");
        await Type(t, "/set translate.server https://t.test");
        t.Network.Handle(In("alice", "alice", "Привет, как дела?"));
        await Until(t, () => t.Network.Find("alice")!.Lines.Any(l => l.PlainText.StartsWith("alice, from ru: Hello", StringComparison.Ordinal)), "the translation");
        Assert.True(await Type(t, "/seen alice"));
        Assert.Equal("alice was last seen just now, talking in private", Last(t));
    });

    [Fact]
    public void Only_someone_new_is_looked_up() => OneThread.Run(async () =>
    {
        await using var t = App();
        t.App.Current = t.Network.Server;
        Install(t, "autowhois", """
            const looked = [];
            applecat.networks[0].constructor.prototype.send = (...of) => { looked.push(of.join(" ")); };
            applecat.search = async (words, { conversation }) => conversation?.name === "bob" ? [{ time: new Date(2020, 1, 1) }] : [{ time: new Date(2999, 1, 1) }];
            applecat.command("asked", (_, where) => where.print(`asked ${looked.join(", ")}`));
            """);
        foreach (var nick in new[] { "alice", "bob", "élodie", "NickServ", "*status", "alice" })
        {
            t.Network.Handle(In(nick, nick, "hi"));
        }

        await Until(t, () => Commands.TypedAsync(t.App, t.Network.Server, "/asked").IsCompleted && Last(t).Contains("élodie", StringComparison.Ordinal), "the questions");
        Assert.Equal("asked WHOIS alice, WHOIS élodie", Last(t));
    });

    [Fact]
    public void Everyone_new_is_greeted_and_nobody_after_a_netsplit() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        t.Network.Open("#dogs", ConversationKind.Channel);
        Install(t, "greet", """
            const sent = [];
            applecat.networks[0].constructor.prototype.notice = (nick, text) => { sent.push(`${nick}: ${text}`); };
            applecat.command("sent", (_, where) => where.print(`sent ${sent.join(", ")}`));
            """);
        Assert.True(await Type(t, "/greet #cats Welcome, {nick}!", cats));
        Assert.True(await Type(t, "/greet #dogs Woof", cats));
        JoinedEvent Joins(string nick, string channel, bool isBack) => new(channel, new UserInfo(nick), false) { IsNetjoin = isBack };
        t.Network.Handle(Joins("carol", "#cats", isBack: true));
        t.Network.Handle(Joins("dave", "#cats", isBack: false));
        t.Network.Handle(Joins("erin", "#dogs", isBack: false));
        Assert.True(await Type(t, "/sent", cats));
        Assert.Equal("sent dave: Welcome, dave!, erin: Woof", Last(t));
    });
}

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
using AppleCat.Core.Extensions;
using AppleCat.Core.Tests;

namespace AppleCat.Scripts.Tests;

public sealed partial class ScriptTests
{
    [Fact]
    public void A_command_without_its_slash_is_asked_about() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        cats.TextWaiting += () => cats.Draft = string.Join(' ', new[] { cats.Draft, cats.TakeWaiting() }.Where(s => s.Length > 0));
        Install(t, "slashguard", """
            applecat.confirm = async (title, text) => { store.set("asked", store.get("asked", 0) + 1); return text.includes("echo"); };
            applecat.command("asked", (_, where) => where.print(`asked ${store.get("asked", 0)}`));
            """);
        string? Typed(string text, Conversation? where = null) => t.App.Extensions.OnTyped(where ?? cats, text);
        foreach (var fine in new[] { "msg me later", "whois that?", "join us in #cats", "nick is here", "ns is down again", "as login pages go", "query the database", @"\o/", "the msg alice sent", "/msg alice hi", "identify the bug in this code", "identify the bug", "identify the two birds", "identify me please", "identify yourself", "kick him out",
            "msg alice about that", "msg me your address", "msg alice if you like", "Msg bob, not me", "join #cats if you like", "join #cats please", "query alice first", "whois alice?", "ns identify with your password",
            "to join, type join #cats", "`msg alice hello`", "topic #cats is about cats", "notice how it works", "oper is down", "kick #cats out of your list" })
        {
            Assert.Equal(fine, Typed(fine));
        }

        // A server's window has nobody to hear it.
        Assert.Equal("msg alice hi", Typed("msg alice hi", t.Network.Server));
        foreach (var slip in new[] { "MSG alice hi", "msg alice hello there", "nickserv identify example", "identify example", "oper alice example", "join #dogs", "topic #cats hi", @"\whois alice" })
        {
            Assert.Null(Typed(slip));
            await Until(t, () => cats.Draft == slip, $"{slip} back in the box");
            Assert.StartsWith("Not sent", Last(t), StringComparison.Ordinal);

            // Enter once more means it. It is asked about again only with a password.
            Assert.Equal(slip, Typed(slip));
            cats.Draft = "";
            if (!slip.Contains("example", StringComparison.Ordinal))
            {
                Assert.Equal(slip, Typed(slip));
            }

            // A space in front sends it without a question.
            Assert.Equal(slip + "!", Typed($" {slip}!"));
        }

        Assert.Null(Typed("identify example"));
        await Until(t, () => cats.Draft.Length > 0, "the password back in the box");
        cats.Draft = "";
        Assert.Null(Typed(@"\echo it ran"));
        await Until(t, () => cats.Lines.Any(l => l.PlainText == "it ran"), "the command");
        Assert.True(await Type(t, "/asked", cats));
        Assert.Equal("asked 10", Last(t));

        Assert.True(await Type(t, "/set slashguard.only_passwords on"));
        Assert.Equal("join #birds", Typed("join #birds"));
        Assert.Null(Typed("ns identify another"));

        // Whatever the password is, and whoever it seems to be for.
        foreach (var slip in new[] { "msg NickServ identify example", "msg nickserv identify yes", "MSG NickServ@services.test identify alice example", "msg ns id later", "ns identify always", "identify me Example1", "identify me hunter2", "ns identify me Example1", "nickserv ghost later always", "as auth me Example1" })
        {
            Assert.Null(Typed(slip));
        }

        Assert.Equal("msg alice hello", Typed("msg alice hello"));
    });
}

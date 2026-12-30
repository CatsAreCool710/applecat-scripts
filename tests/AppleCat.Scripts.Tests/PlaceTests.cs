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

/// <summary>A place in a game belongs to the person who took it, and not to their nick.</summary>
public sealed partial class ScriptTests
{
    private const string Told = """

        rig.told = [];
        networks.whisper = async (nick, text) => { rig.told.push(`${nick}: ${text}`); return true; };
        const placesOf = nick => (rigGame()?.players ?? []).filter(p => p.nick === nick);
        """;

    /// <summary>Low cards come first, so that nobody has 21 at once and a round takes as long as usual.</summary>
    private const string LowCards = "(newDeck = () => cards52().sort((a, b) => (a.rank < 4 || a.rank > 6 || !Number(a.rank)) - (b.rank < 4 || b.rank > 6 || !Number(b.rank))), true)";

    /// <summary>Someone leaves the network, and someone with their nick comes.</summary>
    private static void Return(TestApp t, UserInfo who)
    {
        t.Network.Handle(new QuitEvent(new("alice", "u", "example.org"), "", ["#cats"], false));
        t.Network.Handle(new JoinedEvent("#cats", who, false));
    }

    public static TheoryData<string, string> PlacedGames => new() { { "blackjack", "hit" }, { "eights", "draw" }, { "tribes together", "1" } };

    /// <summary>Nothing of a player who left goes to someone else with that nick, whose words don't count for them either.</summary>
    [Theory]
    [MemberData(nameof(PlacedGames))]
    public void A_place_in_a_game_belongs_to_a_person(string name, string move) => WithGame(name, async (t, cats, game, answer, taken) =>
    {
        if (name == "blackjack")
        {
            await Js(t, cats, LowCards);
        }

        t.Network.Handle(In("#cats", "alice", "in"));
        t.Network.Handle(In("#cats", "bob", "in"));
        await Js(t, cats, "rig.settle()");
        var next = game.Start.Split(' ')[0] + " next";
        Assert.True(await Type(t, next, cats));
        Assert.Equal("1 true", await Js(t, cats, "placesOf('alice').length + ' ' + games_.here(rigGame(), placesOf('alice')[0])"));

        Return(t, new("alice", "x", "example.net"));
        await Js(t, cats, "(rig.settle(), rig.told = [], globalThis.first = placesOf('alice')[0], true)");
        Assert.Equal("false", await Js(t, cats, "games_.here(rigGame(), first)"));

        // Once around, with everything that people are told.
        t.Network.Handle(In("#cats", "alice", move) with { Sender = new("alice", "x", "example.net") });
        await Js(t, cats, "rig.settle()");
        Assert.Equal("false", await Js(t, cats, "(rigGame()?.players ?? []).some(p => p.key === 'alice')"));
        await Js(t, cats, "rig.pass(400)");
        Assert.Equal("[] 0", await Js(t, cats, "JSON.stringify(rig.told.filter(line => line.startsWith('alice'))) + ' ' + placesOf('alice').length"));
    }, Told + NamedGames);

    /// <summary>A lost connection can come back from somewhere else, and an account tells who it is.</summary>
    [Theory]
    [MemberData(nameof(PlacedGames))]
    public void A_person_with_an_account_keeps_the_place(string name, string move) => WithGame(name, async (t, cats, game, answer, taken) =>
    {
        Assert.NotEmpty(move);
        t.Network.Handle(In("#cats", "alice", "in") with { Account = "Ann" });
        t.Network.Handle(In("#cats", "bob", "in"));
        await Js(t, cats, "rig.settle()");
        Assert.True(await Type(t, game.Start.Split(' ')[0] + " next", cats));

        // The same place on the same computer, but not the same account.
        Return(t, new("alice", "u", "example.org", "Carol"));
        Assert.Equal("false", await Js(t, cats, "games_.here(rigGame(), placesOf('alice')[0])"));
        Return(t, new("alice", "x", "example.net", "ann"));
        Assert.Equal("true", await Js(t, cats, "games_.here(rigGame(), placesOf('alice')[0])"));
        t.Network.Handle(In("#cats", "alice", "hello") with { Sender = new("alice", "x", "example.net"), Account = "ann" });
        await Js(t, cats, "rig.settle()");
        Assert.Equal("true", await Js(t, cats, "rigGame().players.some(p => p.key === 'alice') && games_.here(rigGame(), placesOf('alice')[0])"));

        // Someone who stays can get another host, or log out.
        t.Network.Handle(new UserChangedEvent(new("alice", "x", "example.net", "ann"), new("alice", "x", "hidden.example", null), null));
        t.Network.Handle(In("#cats", "alice", "hello") with { Sender = new("alice", "x", "hidden.example") });
        Assert.Equal("true", await Js(t, cats, "rigGame().players.some(p => p.key === 'alice')"));
    }, Told + NamedGames);

    /// <summary>A player who takes the nick of one who left has their own place, and not both.</summary>
    [Theory]
    [MemberData(nameof(PlacedGames))]
    public void A_player_with_the_nick_of_another_has_one_place(string name, string move) => WithGame(name, async (t, cats, game, answer, taken) =>
    {
        t.Network.Handle(In("#cats", "alice", "in"));
        t.Network.Handle(In("#cats", "bob", "in") with { Sender = new("bob", "b", "example.net") });
        await Js(t, cats, "rig.settle()");
        Assert.True(await Type(t, game.Start.Split(' ')[0] + " next", cats));
        await Js(t, cats, "globalThis.bobs = placesOf('bob')[0], true");
        t.Network.Handle(new QuitEvent(new("alice", "u", "example.org"), "", ["#cats"], false));
        t.Network.Handle(new NickChangedEvent("bob", "alice", ["#cats"], false));
        t.Network.Handle(In("#cats", "alice", move) with { Sender = new("alice", "b", "example.net") });
        await Js(t, cats, "rig.settle()");
        Assert.Equal("true true", await Js(t, cats, "(places => (places.length === 1 && places[0] === bobs) + ' ' + games_.here(rigGame(), bobs))(rigGame().players.filter(p => p.key === 'alice'))"));
    }, Told + NamedGames);

    /// <summary>Whoever comes back from another computer without an account can say in again, and begins anew.</summary>
    [Fact]
    public void Someone_new_at_a_nick_can_join_the_game_too() => WithGame("blackjack", async (t, cats, game, answer, taken) =>
    {
        await Js(t, cats, LowCards);
        t.Network.Handle(In("#cats", "alice", "in"));
        await Js(t, cats, "rig.settle()");
        await Js(t, cats, "(rigGame().scores.set('alice', { nick: 'alice', points: 3 }), rigGame().rounds = 5)");
        Assert.True(await Type(t, "/blackjack next", cats));
        Return(t, new("alice", "x", "example.net"));
        t.Network.Handle(In("#cats", "alice", "in") with { Sender = new("alice", "x", "example.net") });
        await Js(t, cats, "rig.settle()");
        Assert.Equal("2 0 false", await Js(t, cats, "[placesOf('alice').length, rigGame().players.find(p => p.key === 'alice').cards.length, rigGame().scores.has('alice')].join(' ')"));
        await Js(t, cats, "rig.pass(45)");
        Assert.Equal("1", await Js(t, cats, "placesOf('alice').length"));
    }, Told + NamedGames);

    /// <summary>The library's games are called groups in tribes.</summary>
    private const string NamedGames = "\nObject.defineProperty(globalThis, 'games_', { get: () => typeof groups !== 'undefined' ? groups : games });";

    /// <summary>A game that was kept goes on with those who were in it, and not with whoever has their nicks now.</summary>
    [Fact]
    public void A_kept_game_of_tribes_goes_on_with_the_same_people() => WithGame("tribes together", async (t, cats, game, answer, taken) =>
    {
        t.Network.Handle(In("#cats", "alice", "in") with { Account = "Ann" });
        t.Network.Handle(In("#cats", "bob", "in"));
        await Js(t, cats, "rig.settle()");
        Assert.True(await Type(t, "/tribes next", cats));
        Assert.True(await Type(t, "/tribes pause", cats));
        Assert.Equal("Ann", await Js(t, cats, "pausedAt(rigGame()?.place ?? store.get('channels')[0].place).players.find(p => p.nick === 'alice').account"));

        // Someone else is alice now, and nothing goes to them.
        Return(t, new("alice", "u", "example.org", "Carol"));
        await Js(t, cats, "(rig.told = [], rig.said = [])");
        Assert.True(await Type(t, "/tribes resume", cats));
        Assert.Contains("alice and bob, say \"in\"", await Js(t, cats, "rig.said.join(' ')"), StringComparison.Ordinal);
        t.Network.Handle(In("#cats", "bob", "in"));
        t.Network.Handle(In("#cats", "alice", "in") with { Account = "Carol" });
        t.Network.Handle(In("#cats", "alice", "1") with { Account = "Carol" });
        await Js(t, cats, "rig.settle()");
        Assert.Equal("back []", await Js(t, cats, "rigGame().phase + ' ' + JSON.stringify(rig.told)"));
        Assert.Contains("belongs to someone with an account", await Js(t, cats, "rig.said.join(' ')"), StringComparison.Ordinal);
        Assert.True(await Type(t, "/tribes again", cats));
        Assert.Contains("goes on when alice has said \"in\"", cats.Lines[^1].PlainText, StringComparison.Ordinal);
        Assert.False(await Type(t, "/tribes next", cats));

        // After a minute it stays kept, and with the right alice it goes on at once.
        await Js(t, cats, "rig.pass(70)");
        Assert.Equal("false", await Js(t, cats, "Boolean(rigGame())"));
        Return(t, new("alice", "x", "example.net", "ann"));
        Assert.True(await Type(t, "/tribes resume", cats));
        t.Network.Handle(In("#cats", "bob", "in"));
        await Js(t, cats, "rig.settle()");
        Assert.Equal("play true true", await Js(t, cats, "[rigGame().phase, ...['alice', 'bob'].map(n => rig.told.some(l => l.startsWith(n)))].join(' ')"));

        // A game from before accounts were kept opens too.
        Assert.True(await Type(t, "/tribes pause", cats));
        await Js(t, cats, "store.set('channels', store.get('channels').map(g => ({ ...g, players: g.players.map(({ account, ...p }) => p) })))");
        Assert.True(await Type(t, "/tribes resume", cats));
        t.Network.Handle(In("#cats", "bob", "in"));
        t.Network.Handle(In("#cats", "alice", "in"));
        await Js(t, cats, "rig.settle()");
        Assert.Equal("play 3", await Js(t, cats, "rigGame().phase + ' ' + rigGame().players.length"));

        // Two places can't be one person's.
        Assert.True(await Type(t, "/tribes pause", cats));
        await Js(t, cats, "store.set('channels', store.get('channels').map(g => ({ ...g, players: g.players.map(p => p.nick === 'bob' ? { ...p, key: 'me', nick: 'me' } : p) })))");
        Assert.False(await Type(t, "/tribes resume", cats));
        Assert.Contains("has the nick me", Last(t), StringComparison.Ordinal);
    }, Told + NamedGames);
}

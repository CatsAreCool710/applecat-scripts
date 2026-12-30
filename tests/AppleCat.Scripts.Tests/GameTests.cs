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

/// <summary>What every game with a channel has to get right, whichever it is. A new one needs only a line in <see cref="ChannelGames"/>.</summary>
public sealed partial class ScriptTests
{
    /// <param name="Script">The script that has it.</param>
    /// <param name="Start">The command that starts it.</param>
    /// <param name="Answer">What someone could say now, for <c>g</c>, the game.</param>
    /// <param name="Taken">How much of what was said counted.</param>
    /// <param name="IsOnce">Everyone has one answer or place, which stays theirs with another nick.</param>
    /// <param name="Stop">The command that ends it.</param>
    /// <param name="HasTime">It goes on by itself.</param>
    /// <param name="Help">What someone in the channel says to hear how to play.</param>
    private sealed record ChannelGame(string Script, string Start, string Answer, string Taken, string Stop, bool IsOnce = false, bool HasTime = true, string Help = "");

    private static readonly Dictionary<string, ChannelGame> Played = new()
    {
        ["hangman"] = new("hangman", "/hangman", "[...'abcdefghijklmnopqrstuvwxyz'].find(l => !g.tried.has(l))", "g.tried.size", "/hangman stop", HasTime: false),
        ["trivia"] = new("trivia", "/trivia 3", "g.asked.answers[0]", "Object.keys(g.scores).length", "/trivia stop"),
        ["unscramble"] = new("unscramble", "/unscramble", "g.asked.answers[0]", "Object.keys(g.scores).length", "/unscramble stop", Help: "unscramble help"),
        ["wordchain"] = new("wordchain", "/wordchain", "[...words].find(w => w[0] === letterOf(g).toLowerCase() && w.length > 4)", "g.chain.length - 1", "/wordchain stop", Help: "word chain help"),
        ["rather"] = new("rather", "/rather", "'1'", "g.votes.size", "/rather stop", IsOnce: true, Help: "rather help"),
        ["blanks"] = new("blanks", "/blanks", "/number/.test(g.asked) ? '7' : 'zebra'", "g.words.length", "/blanks stop", Help: "blanks help"),
        ["blackjack"] = new("blackjack", "/blackjack", "'in'", "g.players.length - 1", "/blackjack stop", IsOnce: true, Help: "blackjack help"),
        ["eights"] = new("eights", "/eights", "'in'", "g.players.length - 1", "/eights stop", IsOnce: true, Help: "eights help"),
        ["tribes vote"] = new("tribes", "/tribes vote", "'1'", "g.votes.size", "/tribes stop", IsOnce: true, Help: "tribes help"),
        ["tribes together"] = new("tribes", "/tribes together", "'in'", "g.players.length - 1", "/tribes stop", IsOnce: true, Help: "tribes help"),
        ["poll"] = new("poll", "/poll Tea? | yes | no", "'!vote 1'", "g.votes.size", "/poll end", HasTime: false),
    };

    public static TheoryData<string> ChannelGames => [.. Played.Keys];

    /// <summary>A channel in which nothing is sent and no time passes, unless the test says so.</summary>
    private const string Rig = """

        const rig = { online: true, sends: true, said: [], printed: [], timers: [], at: 0, now: Date.now() };
        Date.now = () => rig.now;
        applecat.after = (time, run) => { rig.timers.push({ id: ++rig.at, due: rig.now + time * 1000, run }); return rig.at; };
        applecat.stop = id => { rig.timers = rig.timers.filter(t => t.id !== id); };
        // Does the next thing that waits, or everything that waits for nothing.
        rig.next = () => {
          const next = rig.timers.reduce((one, other) => !one || other.due < one.due ? other : one, null);
          if (next) {
            applecat.stop(next.id);
            rig.now = Math.max(rig.now, next.due);
            next.run();
          }

          return Boolean(next);
        };
        rig.ready = () => { for (let i = 0; i < 5 && rigGame() && "asked" in rigGame() && !rigGame().asked; i++) rig.next(); rig.now += 2_000; };
        rig.settle = () => { for (let i = 0; i < 50 && rig.timers.some(t => t.due <= rig.now); i++) rig.next(); };
        rig.pass = seconds => { const end = rig.now + seconds * 1000; for (let i = 0; i < 500 && rig.timers.some(t => t.due <= end); i++) rig.next(); rig.now = end; };
        const [networks, buffers] = [applecat.networks[0], applecat.current].map(it => it.constructor.prototype);
        Object.defineProperty(networks, "isConnected", { get: () => rig.online });
        buffers.say = async text => { rig.said.push(text); return rig.sends; };
        networks.send = () => {};
        networks.whisper = async () => true;
        globalThis.fetch = async () => { throw new Error("No site is asked"); };
        const rigGame = () => [...(typeof polls !== "undefined" ? polls : typeof groups !== "undefined" ? groups : games).values()][0];
        applecat.command("js", (code, where) => { where.print(`js ${eval(code)}`); });
        """;

    private static async Task<string> Js(TestApp t, Conversation where, string code)
    {
        Assert.True(await Type(t, "/js " + code, where));
        Assert.Empty(t.Failures);
        return where.Lines.Last(l => l.PlainText.StartsWith("js ", StringComparison.Ordinal)).PlainText[3..];
    }

    /// <summary>Plays one of them until it has started. <c>say</c> is what someone writes, and <c>taken</c> how much counted by then.</summary>
    private void WithGame(string name, Func<TestApp, Conversation, ChannelGame, Func<Task<string>>, Func<Task<int>>, Task> play, string rig = "") => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        var game = Played[name];
        Install(t, game.Script, Rig + rig);
        await Type(t, game.Start, cats);
        await Js(t, cats, "rig.settle()");
        await play(t, cats, game,
            async () =>
            {
                await Js(t, cats, "rig.ready()");
                return await Js(t, cats, $"((g) => {game.Answer})(rigGame())");
            },
            async () =>
            {
                await Js(t, cats, "rig.settle()");
                return int.Parse(await Js(t, cats, $"((g) => {game.Taken})(rigGame())"), System.Globalization.CultureInfo.InvariantCulture);
            });
    });

    [Theory]
    [InlineData("blackjack", "help", "channel")]
    [InlineData("blanks", "help", "channel")]
    [InlineData("eights", "help", "channel")]
    [InlineData("eights", "alone", "chain")]
    [InlineData("hash", "-send", "sha256")]
    [InlineData("rather", "help", "channel")]
    [InlineData("sayas", "-remove", "molly")]
    [InlineData("tribes", "new", "farmers")]
    [InlineData("tribes", "vote", "hard")]
    [InlineData("tribes", "together", "easy")]
    [InlineData("tribes", "level", "normal")]
    [InlineData("tribes", "seasons", "on")]
    [InlineData("tribes", "name", "people")]
    [InlineData("unscramble", "about", "anything")]
    [InlineData("unscramble", "time 10 about", "anything")]
    [InlineData("unscramble", "remove", "lollipop")]
    [InlineData("unscramble", "help", "channel")]
    [InlineData("wordchain", "help", "channel")]
    public void Tab_offers_the_next_word_of_a_script_command(string script, string first, string expected) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, script);
        if (script == "sayas")
        {
            Assert.True(await Type(t, "/sayas molly Mollie", cats));
        }
        else if (first == "remove")
        {
            Assert.True(await Type(t, "/unscramble add lollipop", cats));
        }

        var text = $"/{script} {first} ";
        Assert.Contains(expected, Completion.Start(cats, text, text.Length)?.Choices ?? []);
        text += expected[0];
        Assert.Contains(expected, Completion.Suggest(cats, text, text.Length)?.Choices ?? []);
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Tab_offers_saved_games_for_play_and_delete() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Install(t, "tribes");
        Assert.True(await Type(t, "/tribes new farmers easy", cats));
        foreach (var command in new[] { "/tribes play ", "/tribes delete " })
        {
            Assert.Single(Completion.Start(cats, command, command.Length)?.Choices ?? []);
        }

        Assert.Empty(t.Failures);
    });

    [Theory]
    [MemberData(nameof(ChannelGames))]
    public void An_old_event_cannot_change_a_game(string name) => WithGame(name, async (t, cats, game, answer, taken) =>
    {
        t.Network.Handle(In("#cats", "alice", await answer()));
        var count = await taken();
        const string places = "JSON.stringify(rigGame(), (_, v) => v instanceof Map || v instanceof Set ? [...v] : v)";
        await Js(t, cats, $"void (rig.before = {places})");
        foreach (var change in new IrcEvent[]
        {
            new NickChangedEvent("alice", "other", ["#cats"], false),
            new PartedEvent("#cats", new("alice"), "", false),
            new KickedEvent("#cats", "alice", null, "", false),
            new QuitEvent(new("alice"), "", ["#cats"], false),
            new PartedEvent("#cats", new("me"), "", true),
            new KickedEvent("#cats", "me", null, "", true),
        })
        {
            t.Network.Handle(change with { IsHistory = true, Time = DateTimeOffset.UtcNow.AddDays(-1) });
            await Js(t, cats, "rig.settle()");
            Assert.Equal("true", await Js(t, cats, $"rig.before === {places}"));
            Assert.Equal(count, await taken());
        }
    });

    [Theory]
    [MemberData(nameof(ChannelGames))]
    public void A_game_counts_only_what_people_say_to_everyone(string name) => WithGame(name, async (t, cats, game, answer, taken) =>
    {
        var before = await taken();
        var said = await answer();
        foreach (var (what, message) in new (string, MessageEvent)[]
        {
            ("an old one", In("#cats", "alice", said, isHistory: true)),
            ("a private one", Privately("alice", said)),
            ("an action", In("#cats", "alice", said) with { Kind = MessageKind.Action }),
            ("a notice", In("#cats", "alice", said) with { Kind = MessageKind.Notice }),
            ("one from a bot", In("#cats", "alice", said) with { IsFromBot = true }),
        })
        {
            t.Network.Handle(message);
            Assert.True(await taken() == before, $"{what} counted in {name}");
        }

        t.Network.Handle(In("#cats", "alice", said));
        Assert.Equal(before + 1, await taken());
    });

    [Theory]
    [MemberData(nameof(ChannelGames))]
    public void Everyone_has_one_place_in_a_game_whatever_their_nick(string name) => WithGame(name, async (t, cats, game, answer, taken) =>
    {
        if (!game.IsOnce)
        {
            return;
        }

        var before = await taken();
        t.Network.Handle(In("#cats", "alice", await answer()));
        t.Network.Handle(In("#cats", "ALICE", await answer()));
        Assert.Equal(before + 1, await taken());
        t.Network.Handle(new NickChangedEvent("alice", "alicia", ["#cats"], false));
        t.Network.Handle(In("#cats", "alicia", await answer()));
        Assert.True(await taken() == before + 1, "someone counted twice after a new nick");
        t.Network.Handle(In("#cats", "__proto__", await answer()));
        Assert.Equal(before + 2, await taken());
    });

    [Theory]
    [InlineData("blackjack", "next", "hit", "stay", "stand")]
    [InlineData("eights", "next", "play 7h", "draw", "pass", "last")]
    [InlineData("blanks", "undo", "skip")]
    [InlineData("rather", "next")]
    [InlineData("wordchain", "undo")]
    [InlineData("tribes vote", "next")]
    [InlineData("tribes together", "next")]
    public void A_move_waits_for_the_channel(string name, params string[] moves) => WithGame(name, async (t, cats, game, answer, taken) =>
    {
        t.Network.Handle(In("#cats", "alice", await answer()));
        var count = await taken();
        const string state = "JSON.stringify(rigGame(), (_, v) => v instanceof Map || v instanceof Set ? [...v] : v)";
        await Js(t, cats, "rig.online = false; rig.said = []; void (rig.before = " + state + ")");
        foreach (var move in moves)
        {
            Assert.False(await Type(t, $"/{game.Script} {move}", cats));
            Assert.Equal("You aren't in this channel now", Last(t));
            Assert.Equal("true", await Js(t, cats, "rig.before === " + state));
            Assert.Equal("0", await Js(t, cats, "rig.said.length"));
        }

        await Js(t, cats, "rig.online = true");
        Assert.Equal(count, await taken());
        Assert.True(await Type(t, game.Stop, cats));
    });

    [Theory]
    [InlineData("blackjack", false)]
    [InlineData("eights", false)]
    [InlineData("tribes together", false)]
    [InlineData("blackjack", true)]
    [InlineData("eights", true)]
    [InlineData("tribes together", true)]
    public void One_place_after_a_change_of_nick(string name, bool started) => WithGame(name, async (t, cats, game, answer, taken) =>
    {
        foreach (var nick in new[] { "alice", "bob" })
        {
            t.Network.Handle(In("#cats", nick, await answer()));
        }

        Assert.Equal(2, await taken());
        if (started)
        {
            if (name == "blackjack")
            {
                await Js(t, cats, "newDeck = () => '8 5 9 2 10 6 10 7'.split(' ').map(rank => ({ rank, suit: 'clubs' }))");
            }

            Assert.True(await Type(t, $"/{game.Script} next", cats));
            if (name != "tribes together")
            {
                await Js(t, cats, "rigGame().turn = rigGame().players.find(p => p.key === 'alice')");
            }
        }

        await Js(t, cats, "rigGame().players.find(p => p.key === 'bob').wasBob = true; rig.said = []");
        t.Network.Handle(new PartedEvent("#cats", new("alice"), "", false));
        t.Network.Handle(new NickChangedEvent("bob", "alice", ["#cats"], false));
        Assert.Equal(1, await taken());
        Assert.Equal("true", await Js(t, cats, "rigGame().players.find(p => p.key === 'alice').wasBob"));
        Assert.Contains("alice", await Js(t, cats, "rig.said.join()"), StringComparison.Ordinal);
        if (started)
        {
            Assert.Equal("true", await Js(t, cats, name == "tribes together"
                ? "paused()[0].players.filter(p => p.key === 'alice').length === 1"
                : "rigGame().players.includes(rigGame().turn)"));
        }
    });

    [Theory]
    [InlineData("eights")]
    [InlineData("tribes together")]
    public void A_game_ends_when_the_last_other_player_loses_their_place(string name) => WithGame(name, async (t, cats, game, answer, taken) =>
    {
        t.Network.Handle(In("#cats", "alice", await answer()));
        Assert.Equal(1, await taken());
        Assert.True(await Type(t, $"/{game.Script} next", cats));
        t.Network.Handle(new PartedEvent("#cats", new("alice"), "", false));
        t.Network.Handle(new NickChangedEvent("me", "alice", ["#cats"], true));
        Assert.Equal("false", await Js(t, cats, "rig.settle(); Boolean(rigGame())"));
        if (game.Script == "tribes")
        {
            Assert.Equal("0", await Js(t, cats, "paused().length"));
        }
    });

    /// <summary>A connection can be gone for a moment, and the game is still there. After some minutes it isn't, and the user hears so.</summary>
    [Theory]
    [MemberData(nameof(ChannelGames))]
    public void A_game_waits_for_the_connection(string name) => WithGame(name, async (t, cats, game, answer, taken) =>
    {
        if (!game.HasTime)
        {
            return;
        }

        await Js(t, cats, "rig.online = false");
        await Js(t, cats, "rig.pass(60)");
        Assert.True(await Js(t, cats, "Boolean(rigGame())") == "true", "the game is gone after a minute without a connection");
        await Js(t, cats, "(rig.online = true, rig.said = [], rig.pass(12))");
        Assert.True(await Js(t, cats, "Boolean(rigGame()) && rig.said.length > 0") == "true", "nobody hears that the game goes on");

        var lines = cats.Lines.Count;
        await Js(t, cats, "(rig.online = false, rig.pass(900))");
        Assert.Equal("false", await Js(t, cats, "Boolean(rigGame())"));
        Assert.True(cats.Lines.Skip(lines).Any(l => l.PlainText.Contains("over", StringComparison.Ordinal)), "the user isn't told that the game is over");
        Assert.Equal("0", await Js(t, cats, "rig.timers.length"));
    });

    public static TheoryData<string> GamesThatEndOnLeaving => [.. Played.Keys.Where(name => name != "poll")];

    [Theory]
    [MemberData(nameof(GamesThatEndOnLeaving))]
    public void A_game_says_when_you_were_kicked(string name) => WithGame(name, async (t, cats, game, answer, taken) =>
    {
        t.Network.Handle(new KickedEvent("#cats", "me", null, "", true));
        await Js(t, cats, "rig.settle()");
        Assert.Equal("false 0", await Js(t, cats, "Boolean(rigGame()) + ' ' + rig.timers.length"));
        Assert.Contains(cats.Lines, l => l.PlainText.EndsWith("because you were kicked.", StringComparison.Ordinal));
    });

    [Theory]
    [MemberData(nameof(ChannelGames))]
    public void A_game_ends_when_the_user_leaves_the_channel(string name) => WithGame(name, async (t, cats, game, answer, taken) =>
    {
        if (game.Script == "poll")
        {
            return;
        }

        t.Network.Handle(new PartedEvent("#cats", new("me"), "", true));
        await Js(t, cats, "rig.settle()");
        Assert.Equal("false 0", await Js(t, cats, "Boolean(rigGame()) + ' ' + rig.timers.length"));
        Assert.Contains(cats.Lines, l => l.PlainText.Contains("over", StringComparison.Ordinal));
    });

    [Theory]
    [MemberData(nameof(ChannelGames))]
    public void Nothing_of_a_game_is_left_after_it_was_stopped(string name) => WithGame(name, async (t, cats, game, answer, taken) =>
    {
        Assert.False(await Type(t, game.Start, cats));
        t.Network.Handle(In("#cats", "alice", await answer()));
        Assert.True(await Type(t, game.Stop, cats));
        await Js(t, cats, "(rig.settle(), rig.said = [], rig.pass(900))");
        Assert.Equal("false 0 0", await Js(t, cats, "[Boolean(rigGame()), rig.said.length, rig.timers.length].join(' ')"));
        Assert.False(await Type(t, game.Stop, cats));
        Assert.True(await Type(t, game.Start, cats));
    });

    /// <summary>Nobody can play what they didn't hear of, such as in a channel where the user may not speak.</summary>
    [Theory]
    [MemberData(nameof(ChannelGames))]
    public void A_game_that_nobody_heard_of_does_not_begin(string name) => WithGame(name, async (t, cats, game, answer, taken) =>
    {
        Assert.Equal("false 0", await Js(t, cats, "Boolean(rigGame()) + ' ' + rig.timers.length"));
        await Js(t, cats, "rig.sends = true");
        Assert.True(await Type(t, game.Start, cats));
    }, "\nrig.sends = false;");

    [Theory]
    [MemberData(nameof(ChannelGames))]
    public void Anyone_can_ask_how_a_game_goes_but_not_again_and_again(string name) => WithGame(name, async (t, cats, game, answer, taken) =>
    {
        if (game.Help.Length == 0)
        {
            return;
        }

        async Task<string> After(params MessageEvent[] messages)
        {
            await Js(t, cats, "rig.said = []");
            foreach (var message in messages)
            {
                t.Network.Handle(message);
            }

            await Js(t, cats, "rig.settle()");
            return await Js(t, cats, "rig.said.length > 0");
        }

        Assert.Equal("false", await After(In("#cats", "alice", game.Help) with { IsFromBot = true }));
        Assert.Equal("true", await After(In("#cats", "alice", game.Help)));
        Assert.Equal("false", await After(In("#cats", "bob", game.Help), In("#cats", "alice", game.Help)));
    });
}

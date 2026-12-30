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

using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using AppleCat.Core;
using AppleCat.Core.Extensions;
using AppleCat.Core.Tests;
using AppleCat.Irc.Protocol;
using Microsoft.Extensions.Time.Testing;

namespace AppleCat.Scripts.Tests;

/// <summary>roomtemps, all of it with made-up rooms and keys, and never a question to the real site.</summary>
public sealed partial class ScriptTests
{
    private const string SensiboKey = "madeUpKey1";
    private const string NoSensiboKey = "Sensibo needs an API key. /roomtemp signin takes one, and opens the page where you get it";
    private const string WrongSensiboKey = "Sensibo didn't accept the API key. /roomtemp signin takes one, and opens the page where you get it";

    /// <summary>Noon where the test runs, as a day begins at midnight there.</summary>
    private static readonly DateTimeOffset Noon = new(new DateTime(2026, 12, 28, 12, 0, 0, DateTimeKind.Local));

    /// <summary>Stands for the site, and lets a test look at what the script makes of an answer.</summary>
    private const string PretendedSensibo = """
        const pretended = { body: "{}", status: 200, day: "{}", dayStatus: 200, retry: "", trouble: "", waits: false, asked: [], waiting: [] };
        globalThis.fetch = async (address, options = {}) => {
          pretended.asked.push({ address, key: options.headers["X-Api-Key"], redirect: options.redirect, method: options.method ?? "GET" });
          if (pretended.waits) await new Promise(go => pretended.waiting.push(go));
          if (pretended.trouble) throw new Error(pretended.trouble);
          const isDay = address.includes("/historicalMeasurements");
          return { status: isDay ? pretended.dayStatus : pretended.status, headers: new Map(pretended.retry ? [["retry-after", pretended.retry]] : []), text: async () => isDay ? pretended.day : pretended.body };
        };
        applecat.command("site", text => { Object.assign(pretended, JSON.parse(text)); });
        applecat.command("go", () => { pretended.waits = false; pretended.waiting.splice(0).forEach(go => go()); });
        applecat.command("js", text => { applecat.variable("js", String(eval(text))); });
        """;

    private static string Pod(string name, string temperature = "23.44", string more = "", int ago = 30, string unit = "C", string alive = "true", string on = "true", string mode = "cool", string? id = null, string rest = "") =>
        $$$"""{"id":"{{{id ?? "id " + name}}}","room":{"uid":"x","name":"{{{name}}}","icon":"x"},"temperatureUnit":"{{{unit}}}","connectionStatus":{"isAlive":{{{alive}}}},"measurements":{"time":{"secondsAgo":{{{ago}}}},"temperature":{{{temperature}}}{{{more}}}},"acState":{"on":{{{on}}},"mode":"{{{mode}}}","targetTemperature":25,"temperatureUnit":"C"}{{{rest}}}}""";

    private static string Pods(params string[] pods) => $$"""{"status":"success","result":[{{string.Join(",", pods)}}]}""";

    /// <summary>Readings of a day, by the hours since noon here.</summary>
    private static string Readings(params (double Hours, string Value)[] all) =>
        $$$"""{"status":"success","result":{"temperature":[{{{string.Join(",", all.Select(r => $$"""{"time":"{{Noon.AddHours(r.Hours).UtcDateTime:yyyy-MM-ddTHH:mm:ssZ}}","value":{{r.Value}}}"""))}}}],"humidity":[]}}""";

    /// <summary>A program with the script, in #a and #b, on a server that is part of the test.</summary>
    private sealed class Rooms(TestApp t, ScriptedServer server, FakeTimeProvider clock, Extension script)
    {
        public TestApp T => t;

        public ScriptedServer Server => server;

        public FakeTimeProvider Clock => clock;

        public Extension Script => script;

        public Conversation Channel => t.Conversation("#a");

        public Task<bool> Type(string text, Conversation? where = null) => Commands.TypedAsync(t.App, where ?? Channel, text);

        public async Task Site(object state) => await Type("/site " + JsonSerializer.Serialize(state));

        public async Task Rests(params string[] pods) => await Site(new { body = Pods(pods) });

        public string Js(string code)
        {
            _ = Type("/js " + code.ReplaceLineEndings(" "));
            return Fill("$roomtemp.js");
        }

        public string Fill(string text, ChatNetwork? network = null) => Variables.Fill(text, network ?? t.Network);

        public int Asked => int.Parse(Js("pretended.asked.length"), CultureInfo.InvariantCulture);

        public int AskedDays => int.Parse(Js("pretended.asked.filter(a => a.address.endsWith('/historicalMeasurements?days=1')).length"), CultureInfo.InvariantCulture);

        public string Said => Last(t);

        public int Sent => t.App.AllConversations.Sum(c => c.Lines.Count(l => l.Kind == LineKind.Action));

        public bool Shows(string text) => Channel.Lines.Any(l => l.Text == text);

        public async Task Tells(string text, string said)
        {
            Assert.True(await Type(text), t.Listener.Said.LastOrDefault());
            Assert.Equal(said, Said);
        }

        public async Task Refuses(string text, string why)
        {
            Assert.False(await Type(text));
            Assert.Equal(why, Said);
        }

        public async Task Pass(double minutes, double step = 1)
        {
            for (var end = clock.GetUtcNow() + TimeSpan.FromMinutes(minutes); clock.GetUtcNow() < end;)
            {
                clock.Advance(TimeSpan.FromMinutes(step));
                t.App.Tick();
                await Task.Delay(5);
            }
        }

        /// <summary>Signs in, or takes another key, without asking.</summary>
        public void Key(string key) => Assert.Null(script.Change(script.OwnSettings.Single(s => s.Name == "api_key"), key));
    }

    /// <summary>A program whose user gives this answer, or cancels.</summary>
    private sealed class Answers : IClientActions
    {
        public string? Answer { get; set; }

        public List<Question> Questions { get; } = [];

        public IReadOnlyList<ClientAction> Actions => [];

        public string Input { get; set; } = "";

        public string? Bind(string action, string? keys) => null;

        public Task<IReadOnlyList<string>?> AskAsync(Question question)
        {
            Questions.Add(question);
            return Task.FromResult<IReadOnlyList<string>?>(Answer is null ? null : [Answer]);
        }
    }

    private void WithRooms(Func<Rooms, Task> run, bool hasKey = true) => OneThread.Run(async () =>
    {
        var clock = new FakeTimeProvider(Noon.ToUniversalTime());
        using var server = new ScriptedServer();
        await using var t = new TestApp(server.Config("#a", "#b"), clock: clock, folder: Path.Combine(_folder, "data")) { Server = server };
        var it = Install(t, "roomtemps", PretendedSensibo);
        var connecting = t.Network.ConnectAsync();
        await server.Accept();
        await server.Expect("JOIN");
        await server.Send(":me!u@h JOIN #a", ":s 353 me = #a :me ann", ":s 366 me #a :End", ":me!u@h JOIN #b", ":s 353 me = #b :me ann", ":s 366 me #b :End");
        await connecting;
        await t.Until(() => t.Network.Find("#a") is { IsIn: true } && t.Network.Find("#b") is { IsIn: true }, "the channels");
        t.App.Current = t.Conversation("#a");
        var rooms = new Rooms(t, server, clock, it);
        if (hasKey)
        {
            rooms.Key(SensiboKey);
        }

        await run(rooms);
        Assert.Equal("true", rooms.Js("pretended.asked.every(a => a.method === 'GET' && a.redirect === 'manual' && a.address.startsWith('https://home.sensibo.com/api/v2/') && !a.address.includes(a.key))"));
        Assert.Empty(t.Failures);
    });

    // ---- How it is said.

    [Fact]
    public void Rooms_with_the_same_are_named_together() => WithRooms(r =>
    {
        foreach (var (rooms, said) in new[]
        {
            ("", ""), ("a:on", "on in a"), ("a:on b:off", "on in a and off in b"), ("a:on b:on", "on in a and b"), ("a:on b:on c:on", "on in a, b and c"), ("a:on b:off c:on", "on in a and c, and off in b"),
            ("a:on b:off c:on d:dry", "on in a and c, off in b, and dry in d"), ("a:on b: c:on", "on in a and c"),
        })
        {
            Assert.Equal(said, r.Js($"inRooms('{rooms}'.split(' ').filter(p => p).map(p => ({{ name: p.split(':')[0], text: p.split(':')[1] }})), r => r.text)"));
        }

        return Task.CompletedTask;
    });

    [Fact]
    public void Air_conditioners_and_Climate_React_are_told_by_what_they_do() => WithRooms(r =>
    {
        foreach (var (mode, isOn, said) in new[] { ("cool", true, "cooling to 25°C"), ("heat", true, "heating to 25°C"), ("dry", true, "drying"), ("fan", true, "only blowing"), ("auto", true, "on"), ("toString", true, "on"), ("cool", false, "off") })
        {
            Assert.Equal(said, r.Js($"cooling({{ unit: 'C', conditioner: conditionerOf({{ on: {(isOn ? "true" : "false")}, mode: '{mode}', targetTemperature: 77, temperatureUnit: 'F' }}) }})"));
        }

        Assert.Equal("heating to 77°F", r.Js("cooling({ unit: 'F', conditioner: { isOn: true, mode: 'heat', target: 25 } })"));
        foreach (var (react, said) in new[]
        {
            ("enabled: true, type: 'temperature', lowTemperatureThreshold: 20, highTemperatureThreshold: 26", "Climate React on, below 20°C and above 26°C"),
            ("enabled: true, type: 'feelsLike', lowTemperatureThreshold: 20, highTemperatureThreshold: 26", "Climate React on, when it feels below 20°C and above 26°C"),
            ("enabled: true, type: 'humidity', highTemperatureThreshold: 60", "Climate React on, above 60% humidity"),
            ("enabled: true", "Climate React on"), ("enabled: false, lowTemperatureThreshold: 20", "Climate React off"),
        })
        {
            Assert.Equal(said, r.Js($"reactingOf({{ unit: 'C', react: reactOf({{ {react} }}) }})"));
        }

        return Task.CompletedTask;
    });

    [Fact]
    public void What_isnt_known_is_left_out_and_names_cant_break_a_message() => WithRooms(async r =>
    {
        await r.Rests(
            Pod("Lounge room", more: ",\"humidity\":51.2,\"feelsLike\":23.9"), Pod("Bed\\r\\nQUIT\\u0002room\\u202e", ago: 7200, unit: "F"), Pod("Attic", alive: "false"), Pod(" ", on: "false"),
            """{"id":"new","room":null,"measurements":null}""", """{"id":"bare","measurements":{"temperature":20,"humidity":400}}""", """{"id":"wild","measurements":{"temperature":1e300}}""",
            """{"id":"hot","room":{"name":"Hot"},"measurements":{"temperature":null},"acState":{"on":true}}""",
            Pod(string.Concat(Enumerable.Repeat("x", 59)) + "😀 and more"), Pod("$N [$me] $roomtemp.names", "20"));
        Assert.True(await r.Type("/roomtemp list"));
        Assert.Equal("7 rooms listed", r.Said);
        Assert.True(r.Shows("a room 1: 20°C"));
        Assert.True(r.Shows("a room 2: 23.4°C, air conditioning off"));
        Assert.Contains(r.Channel.Lines, l => l.Text.StartsWith("Attic: not connected, last reading ", StringComparison.Ordinal));
        Assert.True(r.Shows("Bed QUITroom: not connected, last reading 2 hours ago"));
        Assert.True(r.Shows(new string('x', 59) + ": 23.4°C, air conditioning cooling to 25°C"));

        // A name is no variable, and brackets in it leave nothing out.
        await r.Tells("/roomtemp names -me", "me has 20°C in $N [$me] $roomtemp.names");
        Assert.True(await r.Type("/set roomtemps.format $rooms[ of $count]"));
        await r.Tells("/roomtemp names -me", "20°C in $N [$me] $roomtemp.names of 1");
    });

    [Fact]
    public void Rooms_with_one_name_get_numbers() => WithRooms(async r =>
    {
        await r.Rests(Pod("bedroom", "19", id: "z"), Pod("Bedroom", "21", id: "b"), Pod("Bedroom 1", "22", id: "c"), Pod("Lounge", "24"));
        await r.Tells("/roomtemp -me", "me has 22°C in Bedroom 1, 21°C in Bedroom 2, 19°C in bedroom 3 and 24°C in Lounge");
        await r.Tells("/roomtemp bedroom 2 -me", "me has 21°C in Bedroom 2");
        await r.Refuses("/roomtemp bedroom", "More than one room fits bedroom: Bedroom 1, Bedroom 2 and bedroom 3");

        // The name alone hides every one of them, and a number only that one.
        Assert.True(await r.Type("/set roomtemps.hidden bedroom 2"));
        await r.Tells("/roomtemp -me", "me has 22°C in Bedroom 1, 19°C in bedroom 3 and 24°C in Lounge");
        Assert.True(await r.Type("/set roomtemps.hidden Bedroom"));
        await r.Tells("/roomtemp -me", "me has 22°C in Bedroom 1 and 24°C in Lounge");
        Assert.True(await r.Type("/roomtemp list"));
        Assert.DoesNotContain(r.Channel.Lines, l => l.Text.Contains("no room of yours", StringComparison.Ordinal));
    });

    // ---- Today.

    [Fact]
    public void Today_begins_at_midnight_and_the_reading_of_now_counts() => WithRooms(async r =>
    {
        Assert.True(await r.Type("/set roomtemps.format $today"));
        await r.Rests(Pod("a", "21"));
        foreach (var (day, said) in new[]
        {
            (Readings((-12.02, "5"), (-11.98, "18.04"), (-3, "24"), (-2, "null"), (-1, "\"x\"")), "a is 21°C, between 18°C and 24°C today"),
            (Readings((-3, "18"), (-2, "20")), "a is 21°C, between 18°C and 21°C today"),
            ("{}", "a is 21°C"), ("""{"result":[]}""", "a is 21°C"), ("""{"result":{"temperature":{}}}""", "a is 21°C"), ("""{"result":{"temperature":[null,3,{"time":"no time","value":99}]}}""", "a is 21°C"),
            (Readings((-3, "21.01"), (-2, "21.02")), "a is 21°C"),
        })
        {
            await r.Site(new { day });
            r.Js("today.clear()");
            await r.Tells("/roomtemp -me", said);
        }
    });

    [Fact]
    public void The_lowest_and_highest_are_asked_for_only_where_they_are_told() => WithRooms(async r =>
    {
        await r.Site(new { body = Pods(Pod("Office", "21"), Pod("Lounge room", "24")), day = Readings((-9, "18"), (-3, "23")) });
        Assert.True(await r.Type("/roomtemp -me"));
        await r.Pass(40);
        Assert.Equal(0, r.AskedDays);

        // One room, and never one that is kept private.
        Assert.True(await r.Type("/set roomtemps.format /me has room temperatures: $today"));
        await r.Tells("/roomtemp office -me", "me has room temperatures: Office is 21°C, between 18°C and 23°C today");
        Assert.Equal("https://home.sensibo.com/api/v2/pods/id%20Office/historicalMeasurements?days=1", r.Js("pretended.asked.at(-1).address"));
        Assert.True(await r.Type("/set roomtemps.hidden Office"));
        await r.Tells("/roomtemp -me", "me has room temperatures: Lounge room is 24°C, between 18°C and 24°C today");
        Assert.Equal(2, r.AskedDays);
        Assert.True(await r.Type("/set roomtemps.hidden none"));

        // What is known is used again, and nobody asked for more meanwhile.
        await r.Tells("/roomtemp -me", "me has room temperatures: Lounge room is 24°C, between 18°C and 24°C today; Office is 21°C, between 18°C and 23°C today");
        Assert.Equal("Lounge room is 24°C, between 18°C and 24°C today; Office is 21°C, between 18°C and 23°C today", r.Fill("$roomtemp.today"));
        await r.Pass(40);
        Assert.Equal(2, r.AskedDays);

        // Without them the temperatures are told all the same, and the user hears why.
        await r.Site(new { dayStatus = 500 });
        await r.Pass(60 * 13, step: 15);
        await r.Tells("/roomtemp -me", "me has room temperatures: Lounge room is 24°C; Office is 21°C");
        Assert.True(r.Shows("Today's lowest and highest are missing. Sensibo couldn't tell the temperatures. Its answer was 500"));

        // It is another day by now, and the first reading of it is all there is.
        await r.Site(new { dayStatus = 200 });
        var before = r.AskedDays;
        await r.Tells("/roomtemp -me", "me has room temperatures: Lounge room is 24°C; Office is 21°C");
        Assert.Equal(before + 2, r.AskedDays);

        // Messages of the user's own have them only when that is wanted.
        await r.Site(new { day = Readings((12.5, "19")) });
        await r.Pass(40);
        Assert.Equal(before + 2, r.AskedDays);
        Assert.True(await r.Type("/set roomtemps.today_always on"));
        await r.Pass(60);
        Assert.InRange(r.AskedDays - before - 2, 6, 10);
        Assert.Equal("Lounge room is 24°C, between 19°C and 24°C today; Office is 21°C, between 19°C and 21°C today. 19°C 24°C", r.Fill("$roomtemp.today. $roomtemp.low $roomtemp.high"));
        Assert.True(await r.Type("/set roomtemps.today_always off"));
        before = r.AskedDays;
        await r.Pass(60);
        Assert.Equal(before, r.AskedDays);

        // So do your own words for each room.
        Assert.True(await r.Type("/set roomtemps.room_format $room $temp[ ($low to $high)]"));
        Assert.True(await r.Type("/set roomtemps.format /me has $rooms"));
        await r.Tells("/roomtemp -me", "me has Lounge room 24°C (19°C to 24°C) and Office 21°C (19°C to 21°C)");
        Assert.Equal(before + 2, r.AskedDays);
        Assert.True(await r.Type("/set roomtemps.format /me has room temperatures: $today"));

        // An announcement has it too.
        Assert.True(await r.Type("/roomtemp auto on"));
        await r.Pass(7);
        await r.T.Until(() => r.Sent == 1, "the announcement");
        Assert.EndsWith("Office is 21°C, between 19°C and 21°C today", r.Channel.Lines.Last(l => l.Kind == LineKind.Action).Text, StringComparison.Ordinal);
    });

    // ---- What stays private.

    [Fact]
    public void Rooms_with_commas_in_their_names_can_be_kept_private() => WithRooms(async r =>
    {
        await r.Rests(Pod("Office, upstairs", "21"), Pod("Upstairs", "20"), Pod("Lounge room", "24"));
        Assert.True(await r.Type("/set roomtemps.hidden shed, Office, upstairs, garage"));
        await r.Tells("/roomtemp ,-me", "me has 24°C in Lounge room");
        Assert.True(await r.Type("/roomtemp list"));
        Assert.True(r.Shows("Office, upstairs: 21°C, air conditioning cooling to 25°C, never told"));
        Assert.True(r.Shows("Among the rooms never to tell about, shed and garage are no room of yours"));
        Assert.True(await r.Type("/set roomtemps.hidden Office"));
        await r.Tells("/roomtemp office,\t-ME", "me has 21°C in Office, upstairs");
        Assert.True(await r.Type("/roomtemp auto on"));
        Assert.True(r.Shows("Among the rooms never to tell about, Office is no room of yours"));
        Assert.Equal(0, r.Sent);
    });

    [Fact]
    public void After_signing_out_nothing_is_told_any_more() => WithRooms(async r =>
    {
        await r.Site(new { body = Pods(Pod("Office", "21")), day = Readings((-9, "18")) });
        Assert.True(await r.Type("/roomtemp -me"));
        Assert.Equal("21°C in Office", r.Fill("$roomtemp.temps"));
        Assert.True(await r.Type("/set roomtemps.format $today"));

        // Once while the rooms are asked for, and once while the last day of one is.
        foreach (var minutes in new[] { 2, 0 })
        {
            r.Clock.Advance(TimeSpan.FromMinutes(minutes));
            await r.Site(new { waits = true });
            var before = r.Asked;
            var asking = r.Type("/roomtemp");
            await r.T.Until(() => r.Asked > before, "the question");
            Assert.True(await r.Type("/roomtemp signout"));
            Assert.Equal("", r.Fill("$roomtemp.temps$roomtemp.names"));
            await r.Type("/go");
            Assert.False(await asking);
            Assert.Equal(NoSensiboKey, r.Said);
            Assert.Equal(before + 1, r.Asked);
            Assert.Equal("", r.Fill("$roomtemp.temps"));
            r.Key(SensiboKey);
            Assert.True(await r.Type("/set roomtemps.format $temps"));
            Assert.True(await r.Type("/roomtemp -me"));
            Assert.True(await r.Type("/set roomtemps.format $today"));
        }

        Assert.DoesNotContain(r.Channel.Lines, l => l.Text.Contains("Office is", StringComparison.Ordinal));
    });

    [Fact]
    public void Each_network_gets_its_own_nick() => WithRooms(async r =>
    {
        await r.Rests(Pod("Office", "21"));
        r.T.App.Networks[0].Config.RealName = "First";
        Assert.True(await r.Type("/set roomtemps.format $rooms"));
        Assert.True(await r.Type("/set roomtemps.room_format $Y in $network: $temp"));
        await r.Tells("/roomtemp -me", "First in Net: 21°C");
        Assert.Equal("First in Net: 21°C", r.Fill("$roomtemp.rooms"));

        // With another network nobody knows whose nick a message wants. The next tick sees that there is one.
        var other = r.T.App.AddNetwork(new NetworkConfig { Name = "Other", Host = "irc.test", Nick = "me", RealName = "Second" });
        Assert.True(await r.Type("/roomtemp -me", other.Server));
        Assert.Equal("Second in Other: 21°C", r.Said);
        await r.Tells("/roomtemp -me", "First in Net: 21°C");
        Assert.Equal("", r.Fill("$roomtemp.rooms", other));
        Assert.True(await r.Type("/set roomtemps.room_format $room $temp"));
        Assert.Equal("Office 21°C", r.Fill("$roomtemp.rooms", other));
    });

    // ---- The menus, buffers of one's own and long messages.

    [Fact]
    public void The_menus_do_it_themselves_and_not_an_alias_of_that_name() => WithRooms(async r =>
    {
        await r.Rests(Pod("Office", "21"));
        Assert.True(await r.Type("/alias roomtemp /say everyone hears this"));
        ClientAction Action(string name) => r.Script.Actions.Single(a => a.Name.EndsWith(name, StringComparison.Ordinal));
        void Choose(string name) => Action(name).RunOn!(new ActionTarget(r.Channel));
        Choose("hear_roomtemp");
        await r.T.Until(() => r.T.Listener.Said.Contains("me has 21°C in Office"), "the answer");
        Assert.Equal(0, r.Sent);
        Choose("tell_roomtemp");
        await r.T.Until(() => r.Sent == 1, "the message");
        Assert.Equal("PRIVMSG #a :\u0001ACTION has 21°C in Office\u0001", await r.Server.Expect("PRIVMSG"));
        var signIn = Action("signin_roomtemp");
        Assert.False(signIn.IsFor!(new ActionTarget(r.Channel)));
        Assert.False(Action("tell_roomtemp").IsFor!(new ActionTarget(r.T.Network.Server)));
        r.Key("");
        Assert.True(signIn.IsFor!(new ActionTarget(r.Channel)));
        Choose("hear_roomtemp");
        await r.T.Until(() => r.Said == NoSensiboKey, "why not");
    });

    [Fact]
    public void A_channel_in_a_buffer_of_the_users_own_is_told_too() => WithRooms(async r =>
    {
        await r.Rests(Pod("Office", "21"));
        Assert.True(await r.Type("/roomtemp auto on"));
        Assert.True(await r.Type("/buffer new Both #a #b"), r.Said);
        Assert.DoesNotContain(r.T.App.Conversations, c => c.Name == "#a");
        await r.Pass(3);
        await r.T.Until(() => r.T.App.Conversations.Any(c => c.Lines.Any(l => l.Kind == LineKind.Action && l.Text.EndsWith("has 21°C in Office", StringComparison.Ordinal))), "the announcement");
        Assert.Equal("PRIVMSG #a :\u0001ACTION has 21°C in Office\u0001", await r.Server.Expect("PRIVMSG"));
        await r.Tells("/roomtemp auto list", "Your room temperatures are announced in 1 place");
    });

    [Fact]
    public void Many_rooms_fit_into_whole_messages() => WithRooms(async r =>
    {
        await r.Rests([.. Enumerable.Range(1, 40).Select(i => Pod($"Wohnküche für Gäste {i}", (10 + (i * 0.3)).ToString("0.0", CultureInfo.InvariantCulture)))]);
        Assert.True(await r.Type("/roomtemp"));
        var all = "";
        while (!all.Contains("Gäste 9", StringComparison.Ordinal) || !all.EndsWith("Gäste 9", StringComparison.Ordinal))
        {
            var line = await r.Server.Expect("PRIVMSG");
            Assert.InRange(System.Text.Encoding.UTF8.GetByteCount(line), 1, 510);
            var text = Regex.Match(line, "^PRIVMSG #a :\u0001ACTION (.*)\u0001$").Groups[1].Value;
            Assert.NotEmpty(text);
            all = (all + " " + text).Trim();
        }

        Assert.Equal(40, Regex.Count(all, "°C in Wohnküche für Gäste"));
    });

    // ---- When something goes wrong.

    [Fact]
    public void After_trouble_the_site_has_a_rest() => WithRooms(async r =>
    {
        await r.Site(new { trouble = "no" });
        Assert.True(await r.Type("/set roomtemps.statusbar on"));
        await r.Pass(30);
        Assert.InRange(r.Asked, 4, 8);

        // It goes on by itself.
        await r.Site(new { trouble = "", body = Pods(Pod("Office", "21")) });
        await r.Pass(7);
        Assert.Equal("21°C in Office", Assert.Single(r.T.App.Extensions.StatusTexts));

        // A reading of more than half an hour ago says nothing about now.
        await r.Site(new { trouble = "no" });
        await r.Pass(45);
        Assert.Empty(r.T.App.Extensions.StatusTexts);
        Assert.Equal("", r.Fill("$roomtemp.temps$roomtemp.rooms$roomtemp.count$roomtemp.room"));
        await r.Site(new { trouble = "" });
        await r.Pass(7);
        Assert.Single(r.T.App.Extensions.StatusTexts);
        Assert.True(await r.Type("/set roomtemps.statusbar off"));
        await r.T.Until(() => r.T.App.Extensions.StatusTexts.Count == 0, "an empty status bar");
    });

    [Fact]
    public void Who_asks_meanwhile_gets_the_same_answer() => WithRooms(async r =>
    {
        await r.Site(new { waits = true, body = Pods(Pod("Office", "21")) });
        var both = new[] { r.Type("/roomtemp -me"), r.Type("/roomtemp list") };
        await r.Pass(2);
        Assert.Equal(1, r.Asked);

        // Another key is asked for on its own, and what the first one gets counts for nothing.
        r.Key("otherKey2");
        var third = r.Type("/roomtemp -me");
        await r.Type("/go");
        var done = await Task.WhenAll([.. both, third]);
        Assert.Equal([false, false, true], done);
        Assert.Equal(2, r.T.Listener.Said.Count(s => s == "! The Sensibo key was changed meanwhile. Try again"));
        Assert.Equal("madeUpKey1 otherKey2", r.Js("pretended.asked.map(a => a.key).join(' ')"));
    });

    [Fact]
    public void An_empty_text_is_as_it_came() => WithRooms(async r =>
    {
        await r.Rests(Pod("Office", "21"));
        foreach (var name in new[] { "format", "room_format", "statusbar_format" })
        {
            r.Script.Change(r.Script.OwnSettings.Single(s => s.Name == name), " ");
        }

        await r.Tells("/roomtemp -me", "me has 21°C in Office");
        Assert.Equal("21°C in Office", r.Fill("$roomtemp.rooms"));
        Assert.True(await r.Type("/set roomtemps.format [$feel]"));
        await r.Refuses("/roomtemp", "Nothing in the text of /roomtemp is known now. /set -preset roomtemps.format lists others");
        Assert.Equal(0, r.Sent);
    });

    [Fact]
    public void The_list_has_what_only_the_user_wants_to_know() => WithRooms(async r =>
    {
        await r.Rests(
            Pod("Office", "21", rest: ""","smartMode":{"enabled":true,"type":"temperature","lowTemperatureThreshold":20,"highTemperatureThreshold":26.5},"filtersCleaning":{"shouldCleanFilters":true}""").Replace("\"mode\":", "\"fanLevel\":\"medium_low\",\"mode\":", StringComparison.Ordinal),
            Pod("Shed", on: "false", rest: ""","smartMode":null,"filtersCleaning":{"shouldCleanFilters":false}"""));
        await r.Tells("/roomtemp list", "2 rooms listed");
        Assert.True(r.Shows("Office: 21°C, air conditioning cooling to 25°C with the fan on medium low, Climate React on, below 20°C and above 26.5°C, the filter needs cleaning"));
        Assert.True(r.Shows("Shed: 23.4°C, air conditioning off"));
        Assert.Equal(0, r.AskedDays);
        Assert.Equal("medium low", r.Fill("$roomtemp.fan"));
    });

    [Fact]
    public void Turned_on_right_after_signing_in_it_is_announced_soon() => WithRooms(async r =>
    {
        await r.Rests(Pod("Office", "21"));
        await r.Tells("/roomtemp auto on", "Your room temperatures are announced in #a every 60 minutes, for the first time within half a minute");
        await r.Pass(1, step: 0.5);
        await r.T.Until(() => r.Sent == 1, "the first announcement");
        await r.Tells("/roomtemp auto off", "Your room temperatures are not announced in #a");
        await r.Pass(10);
        Assert.True(await r.Type("/roomtemp auto"));
        Assert.Matches(@"^Your room temperatures are announced in #a every 60 minutes, next in (49|50) minutes$", r.Said);
    });

    // ---- All of it.

    [Fact]
    public void Rooms_are_told_when_asked_and_announced_only_where_wanted() => WithRooms(async r =>
    {
        await r.Rests(Pod("Lounge room", more: ",\"humidity\":51.2,\"feelsLike\":23.9"), Pod("Bedroom", "21", on: "false"), Pod("Bedroom 2", "19", ago: 7200));

        // Without a key nothing is asked, and nothing sent.
        await r.Pass(20);
        await r.Refuses("/roomtemp", NoSensiboKey);
        await r.Refuses("/roomtemp auto on", NoSensiboKey);
        Assert.Equal(0, r.Asked);

        // A key that is no key is refused without asking, and a wrong one after it.
        r.Key("with space");
        await r.Refuses("/roomtemp", WrongSensiboKey);
        Assert.Equal(0, r.Asked);
        await r.Site(new { status = 403 });
        r.Key("wrongKey0");
        await r.Refuses("/roomtemp", WrongSensiboKey);
        r.Key("");
        await r.Site(new { status = 200 });

        // Signing in opens the page to get one, and asks for it. It is wrong, then right, and canceling keeps it.
        var client = new Answers();
        var pages = new List<string>();
        r.T.App.Client = client;
        r.T.App.WindowAsked += (request, _, text) => pages.Add(request == WindowRequest.Browse ? text : request.ToString());
        client.Answer = "  ";
        await r.Refuses("/roomtemp signin", "There is no API key yet. You can also type it after /roomtemp signin");
        Assert.Equal(["https://home.sensibo.com/me/api"], pages);
        Assert.Equal(ExtensionSettingKind.Secret, Assert.Single(Assert.Single(client.Questions).Fields).Kind);
        client.Answer = "wrongKey0";
        await r.Site(new { status = 403 });
        await r.Refuses("/roomtemp signin", "Sensibo didn't accept that API key");
        await r.Refuses("/roomtemp", NoSensiboKey);
        client.Answer = $" {SensiboKey} ";
        await r.Site(new { trouble = "no" });
        await r.Tells("/roomtemp signin", "The API key is saved, but couldn't be tried. Sensibo can't be reached");
        await r.Site(new { trouble = "", status = 200 });
        await r.Tells("/roomtemp signin", "The API key works and is saved. Your rooms: Bedroom, Bedroom 2 and Lounge room");
        client.Answer = "wrongKey0";
        await r.Site(new { status = 403 });
        await r.Refuses("/roomtemp signin", "Sensibo didn't accept that API key, so the one before stays");
        client.Answer = null;
        await r.Refuses("/roomtemp signin", "The API key stays as it was");
        await r.Site(new { status = 200 });
        var before = r.Asked;
        await r.Tells("/roomtemp -me", "me has 21°C in Bedroom and 23.4°C in Lounge room");
        Assert.Equal(before + 1, r.Asked);
        Assert.Equal("madeUpKey1", r.Js("pretended.asked.at(-1).key"));
        Assert.DoesNotContain(r.T.App.AllConversations.SelectMany(c => c.Lines), l => l.Text.Contains(SensiboKey, StringComparison.Ordinal));

        // One room, by its name or a part of it. Asking again at once doesn't ask the site.
        await r.Tells("/roomtemp lounge -me", "me has 23.4°C in Lounge room");
        await r.Tells("/roomtemp BEDROOM -me", "me has 21°C in Bedroom");
        await r.Refuses("/roomtemp room", "More than one room fits room: Bedroom, Bedroom 2 and Lounge room");
        await r.Refuses("/roomtemp attic", "You have no room attic. Your rooms: Bedroom, Bedroom 2 and Lounge room");
        await r.Refuses("/roomtemp bedroom 2", "The controller in Bedroom 2 isn't connected");
        await r.Tells("/roomtemp list", "3 rooms listed");
        Assert.True(r.Shows("Lounge room: 23.4°C, 51% humidity, feels like 23.9°C, air conditioning cooling to 25°C"));
        Assert.True(r.Shows("Bedroom 2: not connected, last reading 2 hours ago"));
        Assert.Equal(before + 1, r.Asked);
        Assert.Equal("51% in Lounge room | 21°C in Bedroom and 23.4°C with 51% humidity in Lounge room | 23.9°C in Lounge room | off in Bedroom and cooling to 25°C in Lounge room",
            r.Fill("$roomtemp.humidities | $roomtemp.climates | $roomtemp.feels | $roomtemp.acs"));
        Assert.Equal("2: Bedroom and Lounge room, 22.2°C from 21°C in Bedroom to 23.4°C in Lounge room. Bedroom 21°C off.",
            r.Fill("$roomtemp.count: $roomtemp.names, $roomtemp.average from $roomtemp.coldest to $roomtemp.warmest. $roomtemp.room $roomtemp.temp $roomtemp.mode$roomtemp.target."));

        // Every text can be the user's own, also that of each room.
        Assert.True(await r.Type("/set roomtemps.format /me has $rooms on $network"));
        await r.Tells("/roomtemp -me", "me has 21°C in Bedroom and 23.4°C in Lounge room on Net");
        Assert.True(await r.Type("/set roomtemps.room_format $room $temp[ at $humidity][, set to $target][ $rooms]"));
        Assert.True(await r.Type("/set roomtemps.between |"));
        await r.Tells("/roomtemp -me", "me has Bedroom 21°C | Lounge room 23.4°C at 51%, set to 25°C on Net");
        await r.Tells("/roomtemp lounge -me", "me has Lounge room 23.4°C at 51%, set to 25°C on Net");
        Assert.Equal("Bedroom 21°C | Lounge room 23.4°C at 51%, set to 25°C", r.Fill("$roomtemp.rooms"));
        Assert.True(await r.Type("/set -default roomtemps.format"));

        // Every preset says something, and has only names that there are.
        var names = r.Script.Variables.Select(v => v.Name).ToHashSet();
        Assert.All(r.Script.OwnSettings.SelectMany(s => s.Presets), p => Assert.All(Regex.Matches(p.Value, @"\$([a-z]+)"), m => Assert.Contains(m.Groups[1].Value, names)));

        // The unit, and rooms that stay private.
        Assert.True(await r.Type("/set roomtemps.unit F"));
        Assert.True(await r.Type("/set roomtemps.hidden attic, bedroom"));
        await r.Tells("/roomtemp -me", "me has 74.2°F in Lounge room");
        await r.Refuses("/roomtemp bedroom", "Bedroom is one of the rooms never to tell about. /roomtemp list shows it to you alone");
        Assert.True(await r.Type("/roomtemp list"));
        Assert.True(r.Shows("Bedroom: 69.8°F, air conditioning off, never told"));
        Assert.True(await r.Type("/set roomtemps.unit auto"));

        // Two that cool to the same are told as one, in one room or all.
        Assert.True(await r.Type("/set roomtemps.hidden attic"));
        await r.Pass(2);
        await r.Rests(Pod("Lounge room", "24"), Pod("Bedroom", "21"), Pod("Office", "21", on: "false"));
        Assert.True(await r.Type("/set roomtemps.format /me has $temps[, and the air conditioning is $acs]"));
        await r.Tells("/roomtemp -me", "me has 21°C in Bedroom and Office, and 24°C in Lounge room, and the air conditioning is cooling to 25°C in Bedroom and Lounge room, and off in Office");
        await r.Tells("/roomtemp lounge -me", "me has 24°C in Lounge room, and the air conditioning is cooling to 25°C in Lounge room");
        Assert.True(await r.Type("/set -default roomtemps.format"));
        Assert.True(await r.Type("/set roomtemps.hidden attic, bedroom"));

        // What goes wrong is said to the user alone.
        await r.Pass(2);
        await r.Site(new { status = 500 });
        await r.Refuses("/roomtemp", "Sensibo couldn't tell the temperatures. Its answer was 500");
        await r.Site(new { status = 200 });
        foreach (var body in new[] { "<html>", "", "[]", "null", "{}", """{"result":{}}""", """{"result":null}""", """{"result":[1]}""", """{"result":[{"id":"a","measurements":{"temp""" })
        {
            await r.Site(new { body });
            await r.Refuses("/roomtemp", "Sensibo's answer wasn't understood");
        }

        await r.Site(new { trouble = "no" });
        await r.Refuses("/roomtemp", "Sensibo can't be reached");
        await r.Site(new { trouble = "", status = 429, retry = "100" });
        await r.Refuses("/roomtemp", "Sensibo is busy. Try again in 2 minutes");

        // It isn't asked again until then.
        await r.Site(new { status = 200, retry = "", body = Pods() });
        before = r.Asked;
        await r.Refuses("/roomtemp", "Sensibo is busy. Try again in 2 minutes");
        Assert.Equal(before, r.Asked);
        await r.Pass(2);
        await r.Refuses("/roomtemp", "Sensibo knows no room with a temperature in your account");
        Assert.Equal(0, r.Sent);

        // It goes to the conversation when it is asked to.
        await r.Rests(Pod("Lounge room", "24"), Pod("Bedroom", "21"));
        await r.Pass(2);
        Assert.True(await r.Type("/roomtemp"));
        Assert.Equal("PRIVMSG #a :\u0001ACTION has 24°C in Lounge room\u0001", await r.Server.Expect("PRIVMSG"));

        // The variables stay current, without asking often.
        before = r.Asked;
        await r.Rests(Pod("Lounge room", "25"));
        await r.Pass(60);
        Assert.Equal("25°C in Lounge room", r.Fill("$roomtemp.temps"));
        Assert.InRange(r.Asked - before, 3, 5);
        Assert.Equal(1, r.Sent);

        // Once an hour where it is wanted, and nowhere else.
        Assert.True(await r.Type("/roomtemp auto on"));
        await r.Tells("/roomtemp auto list", "Your room temperatures are announced in 1 place");
        await r.Pass(6);
        await r.T.Until(() => r.Sent == 2, "the first announcement");
        await r.Pass(45);
        Assert.Equal(2, r.Sent);
        await r.Pass(20);
        await r.T.Until(() => r.Sent == 3, "the second announcement");

        // Without a new reading nothing is announced, and a refused key is told of once.
        int Refusals() => r.T.Listener.Said.Count(s => s.EndsWith(WrongSensiboKey, StringComparison.Ordinal));
        var refusals = Refusals();
        await r.Site(new { status = 401 });
        await r.Pass(90);
        Assert.Equal(3, r.Sent);
        Assert.Equal(refusals + 1, Refusals());
        Assert.Equal("", r.Fill("$roomtemp.temps"));
        await r.Site(new { status = 200 });
        await r.Pass(7);
        await r.T.Until(() => r.Sent == 4, "the one after the trouble");
        Assert.True(await r.Type("/roomtemp auto off"));
        await r.Pass(70);
        Assert.Equal(4, r.Sent);
        Assert.True(await r.Type("/roomtemp signout"));
        await r.Refuses("/roomtemp", NoSensiboKey);
        Assert.DoesNotContain(r.T.Conversation("#b").Lines, l => l.Kind == LineKind.Action);

        // Another account's rooms aren't told as this one's.
        r.Key(SensiboKey);
        Assert.True(await r.Type("/roomtemp -me"));
        r.Key("otherKey2");
        await r.Site(new { trouble = "no" });
        await r.Refuses("/roomtemp", "Sensibo can't be reached");
        Assert.Equal("", r.Fill("$roomtemp.temps"));
    }, hasKey: false);
}

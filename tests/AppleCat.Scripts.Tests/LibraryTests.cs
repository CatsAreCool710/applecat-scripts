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

/// <summary>The libraries. Scripts of others need them, so nothing that they provide ever goes away.</summary>
public sealed partial class ScriptTests
{
    [Theory]
    [InlineData("common_functions")]
    [InlineData("game_functions")]
    public void Every_one_can_come_first_in_a_shuffle(string library) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Use(t, library, """
            let seed = 19;
            const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647;
            const all = [0, 1, 2, 3, 4, 5, 6, 7];
            const counts = all.map(() => 0);
            applecat.command("deal", (_, where) => {
              for (let i = 0; i < 250; i++) counts[lib.shuffled(all, chance)[0]]++;
              where.print(`Counts: ${counts.join(" ")}`);
            });
            """);
        for (var i = 0; i < 40; i++)
        {
            Assert.True(await Type(t, "/deal", cats));
        }

        Assert.Empty(t.Failures);
        Assert.Equal("Counts: 1272 1241 1228 1279 1246 1271 1194 1269", Last(t));
    });

    [Theory]
    [InlineData("common_functions")]
    [InlineData("game_functions")]
    public void A_library_keeps_all_that_it_ever_provided(string name) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Use(t, name, "applecat.command(\"look\", (_, where) => where.print(Object.keys(lib).sort().join(\" \")));");
        await Type(t, "/look", cats);
        var provided = Last(t).Split(' ');
        SavedNames.Check(Path.Combine(Scripts, "..", "tests", "saved-names.txt"), $"{name} provides ", [.. provided.Select(p => $"{name} provides {p}")]);

        // Its page tells what each of them does.
        var guide = File.ReadAllText(PathOf(name, "README.md"));
        Assert.All(provided, p => Assert.Matches($@"`{p}\b", guide));
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData("tomorrow 9am call Ann", "2026-03-15 09:00 call Ann")]
    [InlineData("1h30m tea", "2026-03-14 16:30 tea")]
    [InlineData("in 20 minutes look at it", "2026-03-14 15:20 look at it")]
    [InlineData("friday", "2026-03-20 15:00 ")]
    [InlineData("on saturday at 9:00 shop", "2026-03-21 09:00 shop")]
    [InlineData("9am", "2026-03-15 09:00 ")]
    [InlineData("16:45 bus", "2026-03-14 16:45 bus")]
    [InlineData("july 20", "2026-07-20 15:00 ")]
    [InlineData("Jan 5 noon", "2027-01-05 12:00 ")]
    [InlineData("2026-12-24 18:00 dinner", "2026-12-24 18:00 dinner")]
    [InlineData("feb 30", "none")]
    [InlineData("25:00", "none")]
    [InlineData("call Ann", "none")]
    [InlineData("", "none")]
    public void Days_and_times_are_understood(string text, string expected) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Use(t, "common_functions", """
            const two = n => String(n).padStart(2, "0");
            applecat.command("look", (text, where) => {
              // A Saturday.
              const found = lib.when(text, { now: new Date(2026, 2, 14, 15, 0) });
              where.print(found ? `${found.at.getFullYear()}-${two(found.at.getMonth() + 1)}-${two(found.at.getDate())} ${two(found.at.getHours())}:${two(found.at.getMinutes())} ${found.rest}` : "none");
            });
            """);
        await Type(t, "/look " + text, cats);
        Assert.Equal(expected.Trim(), Last(t).Trim());
        Assert.Empty(t.Failures);
    });

    [Theory]
    [InlineData(2025, 2028)]
    [InlineData(2028, 2028)]
    [InlineData(2099, 2104)]
    public void The_next_February_29_can_be_several_years_away(int year, int expected) => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Use(t, "common_functions", """
            applecat.command("leap", (text, where) => {
              const now = new Date(Number(text), 0, 1);
              const found = lib.when("february 29", { now });
              where.print(String(found?.at.getFullYear()));
            });
            """);
        Assert.True(await Type(t, $"/leap {year}", cats));
        Assert.Equal($"{expected}", Last(t));
        Assert.Empty(t.Failures);
    });

    [Fact]
    public void Common_functions_do_what_they_say() => OneThread.Run(async () =>
    {
        await using var t = App();
        var cats = Cats(t);
        Use(t, "common_functions", """
            const wrong = [];
            const is = (what, got, wanted) => { if (JSON.stringify(got) !== JSON.stringify(wanted)) wrong.push(`${what}: ${JSON.stringify(got)}`); };
            applecat.command("look", (_, where) => {
              is("simple", [lib.simple("  Café, ¡Olé! "), lib.simple("The Pacific", { articles: false }), lib.simple("A", { articles: false })], ["cafe ole", "pacific", "a"]);
              is("same", [lib.isSame("ANN's cat", "ann s cat"), lib.isSame("one", "two")], [true, false]);
              is("mistakes", [lib.mistakes("hello", "helo"), lib.mistakes("form", "from"), lib.mistakes("", "abc")], [1, 1, 3]);
              is("closest", [lib.closest("weathr", ["whether", "weather", "sun"]), lib.closest("cat", ["dog"]), lib.closest("", ["a long one"])], [["weather"], [], []]);
              is("article", ["uncle", "unicorn", "uninvited guest", "x-ray", "hour", "house", "egg", "European", "one", "8", "user"].map(lib.article), ["an", "a", "an", "an", "an", "a", "an", "a", "a", "an", "a"]);
              is("link", [lib.linkOf("https://m.example.org/a", "example.org")?.pathname, lib.linkOf("https://badexample.org", "example.org"), lib.linkOf("javascript:alert(1)"), lib.linkOf("https://ann:x@example.org"), lib.linkOf("hello")], ["/a", null, null, null, null]);
              const all = Array.from({ length: 20 }, (_, i) => i);
              is("shuffled", [lib.shuffled(all).sort((a, b) => a - b), all.length, new Set(Array.from({ length: 15 }, () => lib.fresh("x", all))).size, new Set(lib.fresh("y", all, { many: 20 })).size], [all, 20, 15, 20]);
              is("fresh of one", [lib.fresh("z", ["a"]), lib.fresh("z", ["a"])], ["a", "a"]);
              const kept = lib.keptByPlace("places", (a, b) => ({ n: a.n + b.n }));
              kept.change("p", { n: 0 }, one => { one.n += 2; });
              is("kept", [kept.get("p"), kept.get("q"), kept.places], [{ n: 2 }, null, ["p"]]);
              kept.set("p", null);
              is("gone", kept.places, []);
              where.print(`wrong: ${wrong.join("; ")}`);
            });
            const own = lib.ownList("own", { title: "Words", what: "word", most: 3, hint: "Say one word", read: w => /^\S+$/.test(w) ? w : null });
            applecat.command("own", { usage: "", run: (text, where) => { const [, what, rest] = /^(\S+) ?(.*)$/.exec(text); return own[what](rest, where); } });
            """);
        await Type(t, "/look", cats);
        Assert.Equal("wrong: ", Last(t).TrimEnd() + " ");
        async Task Own(string typed, string answer)
        {
            await Type(t, "/own " + typed, cats);
            Assert.Equal(answer, Last(t));
        }

        await Own("add Apple", "Added: Apple. There is 1 word of your own");
        await Own("add apple!", "You have that already");
        await Own("add two words", "Say one word");
        await Own("add pineapple", "Added: pineapple. There are 2 words of your own");
        await Own("remove apple", "Removed: Apple. There is 1 word of your own");
        await Own("remove pear", "None of yours has pear");
        await Own("remove pine", "Removed: pineapple. There are 0 words of your own");
        await Own("remove x", "You haven't added a word yet");
        Assert.Empty(t.Failures);
    });

    /// <summary>Installs a script of the test's own that uses a library, which it has as lib.</summary>
    private void Use(TestApp t, string library, string script)
    {
        var from = Path.Combine(_folder, "from", "tryit.js");
        Directory.CreateDirectory(Path.GetDirectoryName(from)!);
        File.WriteAllText(from, $"// Tries a library out\n// @version 1.0.0\n// @author A\n// @license MIT\n// @uses {library} 1.0.0\nconst lib = applecat.use(\"{library}\");\n{script}");
        var file = Path.Combine(_folder, "tryit" + AppleCat.Core.Extensions.ExtensionPackage.Ending);
        AppleCat.Core.Extensions.ExtensionPackage.OfScript(from).Save(file);
        t.App.Extensions.Install(AppleCat.Core.Extensions.ExtensionPackage.Open(file), loads: true, [Pack(library)], replaces: false);
        Assert.Empty(t.Failures);
    }
}

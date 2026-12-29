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

using System.Text.RegularExpressions;
using AppleCat.Core;
using AppleCat.Core.Extensions;
using AppleCat.Core.Tests;

namespace AppleCat.Scripts.Tests;

public sealed partial class ScriptTests
{
    /// <summary>What a guide shows is copied, mistakes and all. So the whole game there has to pass its trial too.</summary>
    [Theory]
    [InlineData(1)]
    [InlineData(2)]
    [InlineData(20)]
    public void The_game_in_the_guide_works(int number) => OneThread.Run(async () =>
    {
        await using var t = App();
        Install(t, "game_functions");
        var guide = await File.ReadAllTextAsync(Path.Combine(Scripts, "game_functions", "README.md"));
        var example = Examples().Match(guide).Groups["code"].Value;
        Assert.Contains("channelGames({", example, StringComparison.Ordinal);
        // The first round ends with /guess stop. In the next one the trial guesses 1 and then 2.
        example += $"\nlet round = 0; Math.random = () => (round++ === 0 ? 19.5 : {number} - 0.5) / 20;\n";
        await File.WriteAllTextAsync(t.App.Extensions.ScriptPath("guess"), $"// Guess a number with /guess\n// @version 1.0.0\n// @author Ann\n// @license MIT\n{example}\n"
            + "applecat.help(`\n## /guess\n- \\`/guess\\`: starts a game\n- \\`/guess stop\\`: ends it\n`);\n");
        var result = await ScriptTrial.RunAsync(t.App, "guess");
        Assert.True(result.Problems.Count + result.Notes.Count == 0, string.Join('\n', result.Problems.Concat(result.Notes)));
        Assert.Contains(result.Said, s => s.Contains("I think of a number", StringComparison.Ordinal));
        Assert.Contains(result.Said, s => s.Contains("The game is over. It was 20.", StringComparison.Ordinal));
        var ending = number == 20 ? "Nobody found it. It was 20." : $"found it, it was {number}!";
        Assert.Contains(result.Said, s => s.Contains(ending, StringComparison.Ordinal));
    });

    [GeneratedRegex("```js\n(?<code>.*?)```", RegexOptions.Singleline)]
    private static partial Regex Examples();
}

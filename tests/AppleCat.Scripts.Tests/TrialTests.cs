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
    /// <summary>What a trial finds in ours that is meant to be so, and why.</summary>
    private static readonly Dictionary<string, string[]> Meant = new()
    {
    };

    /// <summary>What /script test does: every script in a pretend channel, with bots, new nicks, a lost connection and leaving. Several at a time.</summary>
    [Fact]
    public void Every_script_passes_its_trial() => OneThread.Run(async () =>
    {
        await using var t = App();
        var only = Environment.GetEnvironmentVariable("APPLECAT_TRIALS")?.Split(' ');
        var names = Directory.EnumerateDirectories(Scripts).Select(f => Path.GetFileName(f)!).Where(n => only?.Contains(n) != false).ToList();
        names.ForEach(n => Install(t, n));
        using var some = new SemaphoreSlim(Math.Max(2, Environment.ProcessorCount / 3));
        var found = await Task.WhenAll(names.Where(n => !t.App.Extensions.InfoOf(n, isPlugin: false).IsLibrary).Select(async name =>
        {
            await some.WaitAsync();
            try
            {
                var result = await ScriptTrial.RunAsync(t.App, name);
                return result.Problems.Concat(result.Notes).Where(p => !Meant.GetValueOrDefault(name, []).Any(m => p.Contains(m, StringComparison.Ordinal))).Select(p => $"{name}: {p}").ToList();
            }
            finally
            {
                some.Release();
            }
        }));
        t.Failures.Clear();
        Assert.True(found.All(f => f.Count == 0), string.Join('\n', found.SelectMany(f => f)));
    });
}

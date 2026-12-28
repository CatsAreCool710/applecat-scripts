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

namespace AppleCat.Scripts.Tests;

public sealed partial class ScriptTests
{
    [Theory]
    [InlineData("/convert 5 miles km", "^5 miles is 8.05 kilometers$")]
    [InlineData("/convert 1 mile", "^1 mile is 1.61 kilometers$")]
    [InlineData("/convert 72f", "^72 degrees Fahrenheit is 22.22 degrees Celsius$")]
    [InlineData("/convert -40 c to f", "^-40 degrees Celsius is -40 degrees Fahrenheit$")]
    [InlineData("/convert 0 degrees celsius in kelvin", "^0 degrees Celsius is 273.15 kelvin$")]
    [InlineData("/convert 2,5 kg", "^2.5 kilograms is 5.51 pounds$")]
    [InlineData("/convert 10 in cm", "^10 inches is 25.4 centimeters$")]
    [InlineData("/convert 10 in in cm", "^10 inches is 25.4 centimeters$")]
    [InlineData("/convert 3 nautical miles to km", "^3 nautical miles is 5.56 kilometers$")]
    [InlineData("/convert 1 g kg", "^1 gram is 0.001 kilograms$")]
    [InlineData("/convert 12 inches ft", "^12 inches is 1 foot$")]
    [InlineData("/convert -s 1 stone lb", "^1 stone is 14 pounds$")]
    [InlineData("/convert 5 miles kg", "^miles can't become kilograms$", false)]
    [InlineData("/convert -5 kg", "^A weight can't be less than 0$", false)]
    [InlineData("/convert -300 c", "^Nothing is that cold$", false)]
    [InlineData("/convert 1 m m", "^1 meter is 1 meter$")]
    [InlineData("/convert 60 mph", "^60 miles an hour is 96.56 kilometers an hour$")]
    [InlineData("/convert 2 cups ml", "^2 US cups is 473.18 milliliters$")]
    [InlineData("/convert 5 constructor", "^Usage", false)]
    [InlineData("/convert", "^Usage", false)]
    public void Units_are_converted(string typed, string expected, bool isDone = true) => Commands_answer("convert", typed, expected, isDone);
}

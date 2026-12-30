#!/bin/sh
#
# Scripts for AppleCat
# Copyright (C) 2026 Jeremiah Ticket
#
# This program is free software: you can redistribute it and/or modify it under
# the terms of the GNU General Public License as published by the Free Software
# Foundation, either version 3 of the License, or (at your option) any later
# version.
#
# This program is distributed in the hope that it will be useful, but WITHOUT ANY
# WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A
# PARTICULAR PURPOSE. See the GNU General Public License for more details.
#
# You should have received a copy of the GNU General Public License along with
# this program. If not, see <https://www.gnu.org/licenses/>.
#
# SPDX-License-Identifier: GPL-3.0-or-later
#
# The longest game tests measure elapsed time. Give each one the computer
# to itself so the others don't run out its clock.
set -eu
cd "$(dirname "$0")/.."

runner="$(find tests/AppleCat.Scripts.Tests/bin/Release -type f \( -name AppleCat.Tests -o -name AppleCat.Tests.exe \) | head -n 1)"
"$runner" -parallelMode all -maxThreads "${APPLECAT_JOBS:-default}" -trait- Run=Alone
"$runner" -parallelMode all -maxThreads 1 -trait Run=Alone

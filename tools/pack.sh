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
# Builds every plugin and puts each in a package of its own, in artifacts/packages.
set -eu
cd "$(dirname "$0")/.."
export MSBUILDDISABLENODEREUSE=1
jobs=${APPLECAT_JOBS:-$(git config --get applecat.jobs || true)}
quiet="${jobs:+-maxcpucount:$jobs} -p:UseSharedCompilation=false -verbosity:quiet -nologo"
# For a release, only the packages that the lock files name, also in the submodules.
[ -z "${CI:-}" ] || quiet="$quiet -p:RestoreLockedMode=true"

rm -rf artifacts/packages
# shellcheck disable=SC2086 # Several options.
dotnet build applecat.core/tools/AppleCat.Pack --configuration Release $quiet
dotnet run --project applecat.core/tools/AppleCat.Pack --configuration Release --no-build -- artifacts/packages scripts/*/*.js

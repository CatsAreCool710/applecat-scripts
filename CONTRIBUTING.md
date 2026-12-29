# Adding a script

Thank you for sharing one. Scripts that are taken in show up under **Get more** in AppleCat and on [the website](https://dev.terrible.fail/applecat/), for everyone to install.

You don't have to send a script here to share it. The [script template](https://github.com/CatsAreCool710/applecat-script-template) makes a package that you can put wherever you like.

## One script per pull request

A pull request adds, changes or removes **one** script. A script runs on other people's computers, so every change is read in full, and small ones can be.

1. Fork this repository, and make a branch from `dev`. To run the checks yourself, run `tools/setup-dev.sh` before you make the branch, because it switches to `dev`.
2. Make a folder for it, with these files. Its name has only small letters and digits.
   - `scripts/myscript/myscript.js`: the script. Pictures, sounds and other files it needs go in a folder beside it, `scripts/myscript/myscript`.
   - `scripts/myscript/README.md`: what it does, each command and setting, some examples, and what it sends to others or to websites.
   - `scripts/myscript/CHANGELOG.md`: what is new in each version, the newest first.
3. Try it in AppleCat: `/script folder` tells you where scripts go. Put yours there, and type `/script load myscript`.
4. Add a line to the list in the `README.md` of this repository, under the heading that fits, with a link to yours.
5. Run the checks, if you can. The pull request runs them too.
6. Open the pull request against `dev`. The form asks for what is needed.

## The first lines

```js
// Flip a coin with /coin
// @version 1.0.0
// @author Ann Example
// @license GPL-3.0-or-later
// @group Games for yourself
```

- The first line says what it does and how to start it. It is what people see in the list.
- `@version` begins at 1.0.0 and goes up with every change.
- `@author` is your name or nick. Whoever changes someone else's script keeps the name that is there and adds theirs, with a comma between.
- `@license` is a free license by its [SPDX name](https://spdx.org/licenses/): GPL-3.0-or-later, or one that goes with it, such as MIT, BSD-3-Clause, Apache-2.0 or MPL-2.0.
- `@group` is the category that people find it under, one of `Channel games`, `Games for yourself`, `Fun`, `Text and faces`, `Channel tools`, `People`, `Look things up`, `Notes and reminders`, `Writing and sending` and `Music and computer`.
- `@apps gui cli` says that it works in the desktop version of AppleCat and in the one for terminals. Write only `gui` when it makes no sense in a terminal. People see it before they install it, and are only offered what works where they are.
- `@website` is optional. `@systems windows` is for one that only works on some systems, and `@needs 0.1.0, API 2` for the oldest AppleCat it works with. AppleCat's guide says what came with which number, and `/script check` tells you when yours is too low. Help needs 10, and libraries need 11.
- `// @change 1.1.0 What is new` says what is new in a version, the newest first. People see it before they update, and it is in your `CHANGELOG.md` too.

- `// @uses game_functions 1.0.0` names a library that it needs, with the oldest version that will do.

How scripts are written is in [AppleCat's guide](https://github.com/CatsAreCool710/applecat.core/blob/dev/docs/scripting.md). For something that a script can't do, there are [plugins](https://github.com/CatsAreCool710/applecat.core/blob/dev/docs/plugins.md#a-script-or-a-plugin).

## What a good script does

- It works with windows and in a terminal. AppleCat shows its lists, buttons, questions and pages in both, so that mostly takes nothing. What is in a menu, a picture or a sound is also a command or in the text. [Windows and terminals](https://github.com/CatsAreCool710/applecat.core/blob/dev/docs/scripting.md#windows-and-terminals) has more, and the tests load every script as both.
- It says nothing to others unless the user asks. What looks something up shows it to the user, and says it here with `-s`.
- When a command couldn't be done, it returns a text that says why.
- What it can be told is in settings, and passwords are settings with `secret: true`.
- `applecat.help` tells what `/help script` and its name say, in windows and in a terminal. It needs an example for each command, and for each text that people write themselves unless it has presets. [Help](https://github.com/CatsAreCool710/applecat.core/blob/dev/docs/scripting.md#help) shows how it is written, and the checks look for what is missing.
- A key for a site comes from `applecat.key`, so that `/yourcommand signin` asks for it as every other script does. There is no general `/signin`. The README says what the key is for, and where to get one. [Keys for sites](https://github.com/CatsAreCool710/applecat.core/blob/dev/docs/scripting.md#keys-for-sites) has the rules.
- Its variables are in a space of their own, such as `$myscript.score`, and never plain `$score`. [Names of variables](https://github.com/CatsAreCool710/applecat.core/blob/dev/docs/scripting.md#names-of-variables) tells more.
- Counts, lists, sizes, times and units come from `applecat.phrases`, `applecat.convert` and `applecat.unit`, so that all scripts say them in the same way.
- It doesn't write again what [`common_functions`](scripts/common_functions/README.md) and [`game_functions`](scripts/game_functions/README.md) have, such as comparing answers, reading times and shuffling. They come along by themselves.
- A command with several words says in `forms` what can be typed, so that AppleCat answers what doesn't fit.
- What it keeps about a channel or a person has `where.key`, or `network.key` and `network.fold(nick)`, in its name. Names of networks change, and nicks have more than one spelling.
- A game, vote or count for a channel only takes messages with `isTalk`, and nothing else is ever repeated there. A private reply can be shown inside a channel too. See [Games, votes and counts](#games-votes-and-counts).
- It leaves the user's own messages (`isOwn`), old ones (`isHistory`) and those of other bots alone. Two scripts that answer each other never stop.
- What it shows can be read by itself, without colors, pictures or its place on the screen.

## Games, votes and counts

[Writing a game](https://github.com/CatsAreCool710/applecat.core/blob/dev/docs/games.md) has what goes wrong in nearly every first version, and how to do it. Read it before you begin. These are looked at first:

- Points, votes and turns stay with someone who changes their nick, and nobody has two.
- Bots, notices, old messages and private replies don't count.
- When the connection was gone, the game goes on, and nobody lost their time.
- After it was stopped, after you left, and after it was unloaded, it says nothing more.
- It begins only when its first message went out, and it says little at a time.
- Nobody is better off for joining first, and it always ends.

## Libraries

A function that several scripts by different people need can go into a library here. Open an issue first. Because every script gets the newest version, nothing in a library ever goes away or changes its meaning, and a test makes sure of that. [Libraries](https://github.com/CatsAreCool710/applecat.core/blob/dev/docs/scripting.md#libraries) has the rules.

## What isn't taken in

- Nothing that hides what it does, or gets more code to run.
- Nothing that sends what people read or type to a site that they didn't choose or weren't told about. Say in the first lines, and in its README, what is sent and where.
- Nothing that bothers a channel by itself: answers that nobody asked for, floods, colors on everything.
- No copy of another script with small changes. Make that one better instead.
- Only code that you wrote or may pass on. Other people's code keeps their name and license.
- Text in English, with no other IRC client named in it.

## Files that come with it

A script can bring data, such as a list of words, instead of asking a site each time. Put it in a folder with the script's name inside the script's folder, such as `scripts/wordchain/wordchain/words.txt`, and name each file in a `// @file` line: what it is, where it is from, and its license. [wordchain](scripts/wordchain/wordchain.js) does so. Only bring what its license lets you pass on, and say thank you in the `README.md`.

## Updating your script

People get your script from here, so a new version is a pull request too. A new version anywhere else doesn't reach them.

1. Get the newest `dev` into your fork, and make a branch from it. Someone may have fixed something in your script meanwhile.
2. Change it, and raise `@version`:
   - 1.0.0 to 1.0.1 when you mended something.
   - 1.0.0 to 1.1.0 when there is something new.
   - 1.0.0 to 2.0.0 when people have to change something themselves. See [Changes that break things](#changes-that-break-things).
3. Say what is new in a `// @change` line and in its `CHANGELOG.md`, and bring its `README.md` up to date.
4. Try it, as below.
5. Open the pull request against `dev`. Within a day after it is merged, AppleCat offers the new version to everyone who has it.

## Trying it

Type `/script test myscript` first. It has your script go through what happens in every channel sooner or later, and tells what went wrong. The checks here do the same.

Then try it in AppleCat itself before every pull request, also for a small change. No check can tell whether it is any good to use.

- Use every command, and those with wrong or missing words too. Each one should answer.
- Change every setting, and put it back.
- Play a game to its end, with someone else if you can, and change your nick in the middle.
- **For an update:** install the version that people have now, change its settings and formats, and then load yours over it. All that you had set has to work as before.
- Unload it and load it again, with `/script unload` and `/script load`. Nothing may be left running.
- Try it in a terminal as well, if it is for one, or say that you couldn't.
- Listen to it with a screen reader if you can. If you don't use one, say so, and someone else will.
- What it says in a channel goes to a channel of your own, or to one where people know about it.

Say in the pull request what you tried, on which system and with which AppleCat. "Not tried on Linux" is a good answer. Nothing at all isn't.

## Changes that break things

An update changes your script, but not what people have saved. Their formats, aliases, keys and quit messages still have the names from before. When `$song` became `$track`, others read "$song" in what they said.

- **Settings, variables, commands and choices keep their names.** What they are called on the screen can change at any time.
- **A better name comes beside the old one.** Keep the old one working, with the same value, and leave it out of the presets.
- **A setting keeps its meaning.** If "on" would mean something else, make a new setting.
- **The usual value** only counts for those who never changed it. A new one mustn't make scripts say more to others than before.
- **What it has stored** is read in the old form too.
- **When it can't be helped:** ask in an issue first. Raise the first number of the version, and begin what is new with what people have to do, such as "Choose your format again in its settings: $song is $track now".

`tests/saved-names.txt` has the names of all scripts here, and a test fails when one goes away. `APPLECAT_WRITE_NAMES=1 tools/check.sh` puts new ones in. Take one out only when that was agreed on.

## Changing someone else's script

Ask whoever wrote it first, in an issue, unless it is broken and you fix that. Then it is the same as [updating your own](#updating-your-script).

## Removing a script

Delete its folder, its line in the README and its tests, and say why in the pull request and in `CHANGELOG.md`. Whoever has it keeps it until they remove it.

# Working on this repository

You need the .NET 11 SDK. After cloning, run `tools/setup-dev.sh` once (on Windows, in Git Bash), before you make a branch. It turns on the hooks, switches to `dev` and gets AppleCat's core, which is a submodule.

- **`tools/check.sh`** runs every check and test, and `tools/pack.sh` makes the packages. Every script is packed, installed and loaded by the tests. One of its own in `tests` for what yours does is welcome.
- **`dev`** is where work happens. **`main`** is stable and only takes merges from `dev`, when `tools/check.sh` passes.
- **Commits:** the first line is a plain sentence of 72 characters at most that says what changes for someone, such as `Add up what was rolled`. After an empty line, say why and how it was tried.
- **What people would notice** gets a new `@version`, a `@change` and a line in the script's own `CHANGELOG.md`. The one at the top is only about the collection.
- **The license** of the repository is the GNU General Public License, version 3 or later. `tools/headers.sh --add` writes its notice into new C# and shell files.

To keep builds from taking the whole processor, `git config applecat.jobs 4` lets the scripts use four at a time.

# Working on the scripts

You need the .NET 11 SDK. After cloning, run `tools/setup-dev.sh` once (on Windows, in Git Bash). It turns on the hooks, switches to `dev` and gets AppleCat's core, which is a submodule.

- **A script** is one file in `scripts`, with its name in small letters. Its first line says what it does and how to start it. `@version`, `@author` and `@license` follow. How scripts are written is in [AppleCat's guide](applecat.core/docs/scripting.md).
- **Say nothing to others unless asked.** What looks something up shows it to the user, and says it here with `-s`.
- **When a command couldn't be done**, return a text that says why.
- **What it can be told** goes into settings, and keys into settings with `secret: true`.
- **What is sent to a site** is in the comments at the top.
- **`dev`** is where work happens. **`main`** is stable and only takes merges from `dev`, when `tools/check.sh` passes.
- **Commits:** the first line is a plain sentence of 72 characters at most that says what changes for someone, such as `Add up what was rolled`. After an empty line, say why and how it was tried.
- **What people would notice** gets a line in `CHANGELOG.md` and a new `@version`, with `// @change 1.1.0 What is new` for people who use it.
- **The license** is the GNU General Public License, version 3 or later. `tools/headers.sh --add` writes its notice into new C# and shell files.

To keep builds from taking the whole processor, `git config applecat.jobs 4` lets the scripts use four at a time.

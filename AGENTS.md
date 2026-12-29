# Notes for coding agents

Read [README.md](README.md) and [CONTRIBUTING.md](CONTRIBUTING.md) first. Their rules hold for every change.

- Work and commit on `dev`. Push, merge into `main`, tag or open pull requests only when the maintainer asks.
- Never bypass the hooks with `--no-verify`. Fix what they report.
- Run `tools/check.sh` before saying something is done, and say plainly what you did not test.
- A failing test is a finding. Fix its cause; don't loosen it or rerun until it passes.
- Leave nothing running. Build with `-nodeReuse:false -p:UseSharedCompilation=false`, and with `-m:` and the number from `git config applecat.jobs` when it is set.
- For a game, a vote or a count, read [Writing a game](https://github.com/CatsAreCool710/applecat.core/blob/dev/docs/games.md) before you write a line. For anything else, see what the libraries `common_functions` and `game_functions` have before you write it again.
- Write a failing test before you fix something. Without it you don't know whether you found the reason.
- Try what people do and nobody expects: wrong words, two answers at once, a new nick, a lost connection, leaving in the middle, unloading. `/script test NAME` and the test `Every_script_passes_its_trial` do much of it.
- Have a game play itself many times before you say that it ends, or that it is fair.
- A `catch` around everything hides mistakes. Catch what you expect, and test that the good case works too.
- Never say that something was tried when it wasn't. A person has to say whether it is fun and sounds right.
- Tests use no network but this computer. Replace `fetch` in scripts that ask a site.
- Never name other IRC clients in code, tests, documents or commit messages. Say what something does instead.

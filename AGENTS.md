# Notes for coding agents

Read [README.md](README.md) and [CONTRIBUTING.md](CONTRIBUTING.md) first. Their rules hold for every change.

- Work and commit on `dev`. Push, merge into `main`, tag or open pull requests only when the maintainer asks.
- Never bypass the hooks with `--no-verify`. Fix what they report.
- Run `tools/check.sh` before saying something is done, and say plainly what you did not test.
- A failing test is a finding. Fix its cause; don't loosen it or rerun until it passes.
- Leave nothing running. Build with `-nodeReuse:false -p:UseSharedCompilation=false`, and with `-m:` and the number from `git config applecat.jobs` when it is set.
- Tests use no network but this computer. Replace `fetch` in scripts that ask a site.
- Never name other IRC clients in code, tests, documents or commit messages. Say what something does instead.

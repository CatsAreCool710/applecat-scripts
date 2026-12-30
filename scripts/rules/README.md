# rules

Have a command run when someone says certain words or joins, with `/rules`.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install rules`.

## Commands

- `/rules`: Shows your rules, where you can add, change and remove them.
- `/rules add [-in CHANNEL] [-from NICK] [-new TIME] [-join] WORDS = COMMAND`: Makes a rule.
- `/rules remove NUMBER`, `/rules on NUMBER` and `/rules off NUMBER`: Take one out, or turn it on or off. If the rule was there both on and off, only the one you chose stays. AppleCat gives you its number.

A `*` in the words stands for anything. Without one, they can be anywhere in a message. `-in` is for one channel, `-from` for a nick, which can have a `*` too, and `-new` for people who joined not longer ago than that. With `-join` the rule is for people who join, and the words are for their nick. People who come back after a split don't count as joining or as new.

In the command, `$nick` is who it was, `$text` what they said, `$channel` where, and `$network` on which network.

## Examples

- `/rules add *free coins* = /kick $nick No advertising`
- `/rules add -in #cats -new 5m *http* = /echo A link from someone new: $nick`
- `/rules add -join guest* = /notice $nick Welcome! /nick gives you a name`

## What it never does

- It only counts public messages from other people, never old ones, notices or messages from bots.
- One rule runs 3 times in half a minute at most in each channel. After 5 answers in a row to one person it waits a minute before answering them again.
- Commands that run programs or other commands, such as `/exec`, `/eval` and `/set`, can't have `$nick` or `$text` in them, since others choose what these are.

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

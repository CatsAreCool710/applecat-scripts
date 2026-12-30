# seen

Ask when someone was last seen, and doing what, with `/seen`.

It notes the last thing that each nick did, on this computer only.

## What it keeps

- For each nick, when it was last seen, in which channel, and whether it was talking, joining, leaving or the like. That goes after 30 days when there are more than 3000 nicks.
- The first 100 letters of the last thing that they said in a channel, but only where your history is kept. With `/set keep_history off`, everywhere or for a network or channel, it keeps only when and where. When you turn the history off later, what it had kept from there goes too.
- Nothing of what was said in private, encrypted, or only to the ops of a channel: only that someone was talking in private, and when.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install seen`.

## Commands

- `/seen [-s] NICK`: Shows you when someone was last seen, and doing what. With -s it says it here.

## Examples

- `/seen ann`
- `/seen -s ann`: says it here

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

# later

Leave someone a message for when they are back, with `/later`.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install later`.

## Commands

- `/later [NICK MESSAGE, or NICK -delete]`: Leaves a message that someone gets when they next talk where you are, write to you or join. Alone, it lists those waiting.

When the server tells which account someone is logged in to, the message is kept for that account. Only they get it then, under any nick. Without an account, whoever has the nick at that time gets it, which could be someone else, and `/later` says so when you leave it.

One that is listed as not sent was for a network that isn't here any more. Leave it again where you want it, or delete it with `/later NICK -delete`.

## Examples

- `/later ann The build is fixed`
- `/later`: lists those waiting

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

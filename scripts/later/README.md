# later

Leave someone a message for when they are back, with `/later`.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install later`.

## Commands

- `/later [NICK MESSAGE]`: Leaves a message that someone gets when they next talk where you are, write to you or join. Alone, it lists those waiting.
- `/later NICK -delete`: Deletes what waits for someone on this network. Only when there is nothing, it deletes what is listed as not sent for that nick, and says so.
- `/later -take [NETWORK]`: Sends messages on this network that the first version kept for a network of that name. Without a name, it is the name of this one.

When the server tells which account someone is logged in to, the message is kept for that account. Only they get it then, under any nick. Without an account, whoever has the nick at that time gets it, which could be someone else, and `/later` says so when you leave it.

One that is listed as not sent was for a network that isn't here any more, or the first version kept it by the name of its network. Another network can have that name now, so it waits until you say with `/later -take` that this is the one. You can also leave it again where you want it, or delete it.

## Examples

- `/later ann The build is fixed`
- `/later`: lists those waiting
- `/later ann -delete`
- `/later -take Work`: this is the network that was called Work

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

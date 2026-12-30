# quote

Keep the best lines of a channel, and bring them back with `/quotes`.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install quote`.

## Commands

- `/quotes [NUMBER, add TEXT, find WORD or delete NUMBER]`: Says one of the quotes kept for this channel, or keeps, finds or deletes one.
- `/quotes drop NETWORK` asks before deleting the old quotes kept by that network name across all buffers. Current quotes stay as they are.
- `/quotes take [NETWORK]`: Makes those quotes of this network that the first versions kept for a network of that name, in all its channels. Without a name, it is the name of this one.

The first versions kept quotes by the name of their network. Another network can have that name now, so those are only shown to you, by `/quotes find`, until you say with `/quotes take` that this is the one.

## Examples

- `/quotes add <ann> cats are liquid`
- `/quotes`: says one of them
- `/quotes 3`
- `/quotes find liquid`
- `/quotes delete 3`
- `/quotes take Work`: this is the network that was called Work

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

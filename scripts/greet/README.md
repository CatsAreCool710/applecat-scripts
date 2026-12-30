# greet

Welcome everyone who joins a channel of yours, with `/greet`.

So that nobody can make you flood the channel's people with notices, not every join gets one:

- A channel gets one greeting in 3 seconds at most. When two people join at once, only the first is greeted.
- Each person gets one in 10 minutes at most, also when they leave and come back.
- Those who come back after a netsplit aren't greeted, and neither are joins that a bouncer tells of later.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install greet`.

## Commands

- `/greet [#CHANNEL MESSAGE]`: Sends a notice to people who join a channel, with {nick} for their nick. Alone, it lists your greetings.
- `/greet #CHANNEL off`: Deletes the greeting of a channel on this network. Only when there is none, it deletes what is listed as not used for that channel, and says so.
- `/greet drop NETWORK` asks before deleting the unused greetings kept by that network name. Current greetings stay as they are.
- `/greet take [NETWORK]`: Uses greetings on this network that the first versions kept for a network of that name. Without a name, it is the name of this one.

One that is listed as not used was for a network that isn't here any more, or the first versions kept it by the name of its network. Another network can have that name now, so it waits until you say with `/greet take` that this is the one. You can also type it again where you want it, or delete it.

## Examples

- `/greet #cats Welcome, {nick}!`
- `/greet #cats off`
- `/greet`: lists your greetings
- `/greet take Work`: this is the network that was called Work

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

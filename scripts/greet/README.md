# greet

Welcome everyone who joins a channel of yours, with `/greet`.

So that nobody can make you flood the channel's people with notices, not every join gets one:

- A channel gets one greeting in 3 seconds at most. When two people join at once, only the first is greeted.
- Each person gets one in 10 minutes at most, also when they leave and come back.
- Those who come back after a netsplit aren't greeted, and neither are joins that a bouncer tells of later.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install greet`.

## Commands

- `/greet [#CHANNEL MESSAGE, or #CHANNEL off]`: Sends a notice to people who join a channel, with {nick} for their nick. Alone, it lists your greetings. One that says it isn't used was for a network that isn't here any more. Type it again where you want it, or delete it with off.

## Examples

- `/greet #cats Welcome, {nick}!`
- `/greet #cats off`
- `/greet`: lists your greetings

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

# follow

Hear only the people you choose in a busy channel, with `/follow`.

Messages of the others are shown, but not spoken. Mentions of you still are. It ends when you type `/follow off`, or when AppleCat closes, so that no channel stays silent because of something forgotten.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install follow`.

## Commands

- `/follow [NICK]... or off`: Speaks only what these people say in the open channel, and mentions of you. The same nick again stops following them. Alone, it says who is followed.

## Examples

- `/follow ann`: speaks only ann, and mentions of you
- `/follow bob`: adds bob
- `/follow ann`: once more, and ann isn't followed any longer
- `/follow off`: speaks everyone

## License

By Apple, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

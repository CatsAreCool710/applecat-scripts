# thread

Read a reply with everything it answers, with `/thread`.

It works on servers that pass on which message a reply is for. When the thread began further back, older messages are loaded, about 1,000 at once. When a message is further back than that, it says so, and reading the thread again looks there. Read the thread, in the menu of a message, does it for that one.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install thread`.

## Commands

- `/thread [NUMBER]`: Reads the last reply here with the messages that it answers, oldest first. 2 is the reply before it. It is also in the menu of a message, as **Read the thread**. `/read_thread 3` does that for the third newest message.

## Examples

- `/thread`
- `/thread 2`: the reply before the last

## License

By Apple, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

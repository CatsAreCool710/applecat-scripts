# slashguard

Ask before a command without its slash goes to everyone. It works by itself.

In channels and private chats it looks at what you type, such as "msg ann hello" or "identify" with a password, and asks whether to run it as a command. If not, it is back in the message box, and Enter sends it as it is, when you press it there within two minutes and type nothing else in between. It doesn't ask about that text again in that conversation, unless there may be a password in it. A space in front sends it without being asked. It can't see what you type in encrypted conversations.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install slashguard`.

## Settings

It is on a page of its own in the settings, and `/set slashguard.only_passwords` changes it from the message box.

- **Ask only when there may be a password in it** (`slashguard.only_passwords`): off unless you change it

## License

By Apple and Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

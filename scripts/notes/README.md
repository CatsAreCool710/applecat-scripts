# notes

Keep notes on people, and see them in `/whois`.

Notes are kept on this computer only. When someone is logged in, the note goes with their account too, so you find it under another nick. When someone with that nick isn't logged in, it says whose note it is, and they can have one of their own.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install notes`.

## Commands

- `/note NICK [TEXT or -delete]`: Keeps a note on someone, which /whois shows too, or tells you the one there is. It is also in the menu of a nick, as **Note**, and `/edit_note ann` does the same.
- `/notes`: Lists your notes on people. When you change a note, leave it blank to delete it. The note stays with the same person even if their nick changes hands while you write.

## Examples

- `/note ann Met her in #cats`
- `/note ann`: tells you the note
- `/note ann -delete`
- `/notes`: lists them all

## Settings

It is on a page of its own in the settings, and `/set notes.on_message` changes it from the message box.

- **Read my note when someone writes to me in private for the first time since AppleCat started** (`notes.on_message`): off unless you change it

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

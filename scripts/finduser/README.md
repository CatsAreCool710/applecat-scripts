# finduser

Find people by any part of their nick, host, account or real name.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install finduser`.

## Commands

- `/find_user TEXT [-all]`: Lists the people in this channel who have the text in one of those. A text with `*` or `?` in it is a mask, such as `*!*@*.example.org`. With `-all` it looks in all your channels of the network, and says which ones they are in.

The server tells the host of some people only when it is asked. `/who` in the channel asks for all.

## Examples

- `/find_user example.org`
- `/find_user *!*@192.0.2.* -all`

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

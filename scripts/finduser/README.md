# finduser

Find people by any part of their nick, host, account or real name, with `/find_user`, and those who are here twice, with `/clones`.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install finduser`.

## Commands

- `/find_user TEXT [-all]`: Lists the people in this channel who have the text in one of those. A text with `*` or `?` in it is a mask, such as `*!*@*.example.org`. With `-all` it looks in all your channels of the network, and says which ones they are in.
- `/clones [-all]`: Lists the nicks here that share a host or an account. That can be one person who is here twice, or people who use the same web chat, bouncer or school.
- `/user_clones [-all]`: Does the same. Use this name when ChannelGuard has `/clones`.

The server tells the host of some people only when it is asked. `/who` in the channel asks for all.

## Examples

- `/find_user example.org`
- `/find_user *!*@192.0.2.* -all`
- `/clones`

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

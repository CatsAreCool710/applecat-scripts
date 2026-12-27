# whoisfilter

Leave out the parts of a WHOIS that you don't want to hear.

What it leaves out is on its page in the settings.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install whoisfilter`.

## Settings

They are on a page of their own in the settings, and `/set whoisfilter.server` changes one from the message box.

- **Leave out the server** (`whoisfilter.server`): off unless you change it
- **Leave out the channels** (`whoisfilter.channels`): off unless you change it
- **Leave out how long they were idle** (`whoisfilter.idle`): off unless you change it
- **Leave out when they connected** (`whoisfilter.signed_on`): off unless you change it
- **Leave out that the connection is encrypted** (`whoisfilter.secure`): off unless you change it
- **Leave out other lines from the server** (`whoisfilter.other`): on unless you change it
- **Other lines to keep: words that they have, one on each line** (`whoisfilter.keep`)

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

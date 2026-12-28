# hash

Work out the hash of a text with `/hash`, or make a random id with `/uuid`.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install hash`.

## Commands

- `/hash [-send] [KIND] TEXT`: Works out the hash of the text. The kind is `md5`, `sha1`, `sha256`, `sha384` or `sha512`, and `sha256` when you name none.
- `/uuid [-send]`: Makes a new random id.

Only you see the answer. With `-send`, it goes to the channel or chat.

What you type stays in the history of the message box, so don't type a password.

## Examples

- `/hash hello`
- `/hash -send md5 hello`
- `/uuid`

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

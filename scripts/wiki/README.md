# wiki

Open pages of a wiki by their names, such as `[[Main Page]]`, with `/wiki`.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install wiki`.

## Commands

- `/wiki [-s] [PAGE]`: Opens a page of the wiki that this buffer is about, or the last one that was named here. With `-s` it says the link here.
- `/wiki address` shows the wiki for this buffer. A page name such as `Address book` still opens the page.
- `/wiki address ADDRESS`: Chooses the wiki for this buffer. The name of a page goes to the end of the address, or where a `$1` is.

## Settings

- `wiki.address`: The wiki that `[[Page name]]` is about, for each buffer. It is the English Wikipedia until you choose another.
- `wiki.links`: Show a line with the link after a message with `[[Page name]]`. It is off.

## Examples

- `/wiki Guide dog`
- `/wiki address https://wiki.archlinux.org/title/`

It only makes links, and asks no site itself.

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

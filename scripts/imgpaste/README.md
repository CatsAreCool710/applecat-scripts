# imgpaste

Upload a picture and share its link, with `/img` and `/imgme`.

It works with sites that run Paste (phpaste.sourceforge.io). Anyone with the link can see the picture. The site is asked to take out where and when it was made.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install imgpaste`.

## Commands

- `/img [FILE, signin or signout]`: Uploads a picture and says its link here. signin asks for the site's key, and signout deletes it.
- `/imgme [FILE]`: Uploads a picture and shows only you its link.

## Examples

- `/img`: asks for a picture and says its link here
- `/imgme C:\Pictures\cat.jpg`: shows only you the link

## Settings

They are on a page of their own in the settings, and `/set imgpaste.address` changes one from the message box.

- **Upload address** (`imgpaste.address`): `https://pastebin.cloud/api.php?action=upload` unless you change it
- **Name of the form's file field** (`imgpaste.field`): `file` unless you change it
- **API key. Without one you upload as a guest** (`imgpaste.api_key`): kept with your passwords. Only the site that you gave it for gets it, over https or on this computer. After you typed it, you are asked whether it is for the site that is saved now, with its address. Without a yes it isn't sent. When you change the upload address, `/img signin` takes the key for that site

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

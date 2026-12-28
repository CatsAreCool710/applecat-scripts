# translate

Translate what you can't read, through a LibreTranslate server that you choose.

Messages in letters that your language doesn't use are sent to the server, and their translation is shown below them, from channels and private chats alike. There is no server until you choose one: whoever runs it can read what is sent. Encrypted conversations are never sent.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install translate`.

## Commands

- `/tr TEXT, signin or signout`: Translates a text into your language and shows it to you. signin asks for the key of a server that wants one, and signout deletes it.

## Examples

- `/tr bonjour tout le monde`

## Settings

They are on a page of their own in the settings, and `/set translate.server` changes one from the message box.

- **LibreTranslate server, such as https://translate.example.org** (`translate.server`)
- **API key, if the server wants one** (`translate.api_key`): kept with your passwords. Only the server that you gave it for gets it, over https or on this computer. After you typed it, you are asked whether it is for the server that is saved now, with its address. Without a yes it isn't sent. When you choose another server, `/tr signin` takes the key for that one
- **Your language, as a code such as en or de** (`translate.language`): `en` unless you change it
- **Translate messages as they come** (`translate.automatic`): on unless you change it
- **Also languages written with the letters of yours, which asks the server much more often** (`translate.same_letters`): off unless you change it

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

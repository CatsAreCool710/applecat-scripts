# braille

Say something in braille with `/braille`, and read braille with `/unbraille`.

It writes Unified English Braille without contractions, also called grade 1, with signs for capitals, numbers, punctuation and accents. What it has no sign for, such as emoji, stays as it is. A screen reader may read each cell by its dots, and a braille display shows the cells themselves.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install braille`.

## Commands

- `/braille MESSAGE`: Says your message in braille.
- `/unbraille [-ascii] [BRAILLE]`: Shows what braille or the numbers of its dots say, only to you. Without any, it reads the newest message in braille here. Contracted braille, also called grade 2, comes out only in part.
- `/braille_show MESSAGE`: Shows a message in braille and its dots, only to you.
- `/braille_dots MESSAGE`: Says your message as the numbers of its braille dots. 125 is one cell with the dots 1, 2 and 5, and a comma stands between words.
- `/braille_ascii MESSAGE`: Says your message in braille ASCII, which is explained below.

What you put in `{ }` stays as it is, such as the name of someone, and goes out without the braces.

## Translating by itself

With `/set braille.translate on`, you hear what braille says as soon as someone writes it, in cells or as the numbers of dots. It comes as a line of its own below the message, such as "ann's braille says: hello". Only you see it, and the message stays as it is. It is off at first.

Numbers count as dots only when the whole message is made of them. Pictures made of braille cells, your own messages and old ones from the history are left alone.

## Settings

- `braille.translate`: Tell what braille or braille dots from others say, below their message, which stays as it is. It is off at first.

## Braille ASCII

Braille ASCII is braille typed with the keys of an ordinary keyboard. Each key stands for one cell, so nobody needs a font or a screen reader that knows braille cells. Braille files, whose names often end in .brf, are written in it, and braille displays, notetakers and embossers read those.

Each letter stands for the cell of that letter, and is always written large. The other keys stand for the other cells, so they don't mean what they look like:

- `,` before a letter makes it a capital.
- `#` makes the letters after it numbers: `#A` is 1, `#B` is 2, and `#J` is 0.
- `1` is a comma, `4` is a period, `6` is an exclamation mark and `8` is a question mark.

So "Meet me at 5?" becomes `,MEET ME AT #E8`. To read it, type `/unbraille -ascii` and then the text.

## Examples

- `/braille hello` says ⠓⠑⠇⠇⠕
- `/unbraille`
- `/unbraille -ascii ,HELLO` shows Hello
- `/unbraille 125 24, 13456 135 136` shows hi you
- `/braille_show h` shows ⠓, dots 125
- `/braille_dots hi you` says 125 24, 13456 135 136
- `/braille_ascii Hello` says ,HELLO
- `/braille {ann:} hello` says ann: ⠓⠑⠇⠇⠕

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

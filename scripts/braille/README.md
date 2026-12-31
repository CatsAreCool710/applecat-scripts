# braille

Say something in braille with `/braille`, and read braille with `/unbraille`.

It writes Unified English Braille without contractions, also called grade 1, with signs for capitals, numbers, punctuation and accents. What it has no sign for, such as emoji, stays as it is. A screen reader may read each cell by its dots, and a braille display shows the cells themselves.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install braille`.

## Commands

- `/braille MESSAGE`: Says your message in braille.
- `/unbraille [-ascii] [BRAILLE]`: Shows what braille says, only to you. Without any, it reads the newest message in braille here. Contracted braille, also called grade 2, comes out only in part.
- `/braille_show MESSAGE`: Shows a message in braille and its dots, only to you.
- `/braille_dots MESSAGE`: Says your message as the numbers of its braille dots. 125 is one cell with the dots 1, 2 and 5, and a comma stands between words.
- `/braille_ascii MESSAGE`: Says your message in braille ASCII, as in braille files.

What you put in `{ }` stays as it is, such as the name of someone, and goes out without the braces.

## Examples

- `/braille hello` says ⠓⠑⠇⠇⠕
- `/unbraille`
- `/unbraille -ascii ,HELLO` shows Hello
- `/braille_show h` shows ⠓, dots 125
- `/braille_dots hi you` says 125 24, 13456 135 136
- `/braille_ascii Hello` says ,HELLO
- `/braille {ann:} hello` says ann: ⠓⠑⠇⠇⠕

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

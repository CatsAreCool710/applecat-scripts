// Lose your temper in many colors, with /fuu and /freakout
// @version 1.0.0
// @change 1.0.0 The first version
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @group Fun
// @apps gui cli

applecat.help(`
Everyone here gets it as a message in many colors. In a channel that takes no colors, it comes without them.
See: emotes, rainbow

## /fuu
It is as long as you are angry: every time has another number of letters.
- \`/fuu\`: says something like FFFFFUUUUUUUUU
- \`/fuu This keyboard!\`: says that after it

## /freakout
- \`/freakout\`: says THIS IS RIDICULOUS in big colorful letters, and then that you lost your cool
- \`/freakout No more coffee\`: says NO MORE COFFEE that way
`);

const some = (least, most) => least + Math.floor(Math.random() * (most - least + 1));
// Colors that can be read on a light and on a dark background.
const loud = [4, 7, 3, 12, 13, 6];
const colored = text => {
  let at = some(0, loud.length - 1);
  return applecat.letters(text).map(letter => letter.trim() ? `\x03${String(loud[at++ % loud.length]).padStart(2, "0")}${/^[\d,]/.test(letter) ? "\x02\x02" : ""}${letter}` : letter).join("") + "\x03";
};

applecat.command("fuu", {
  about: "Shouts FFFFUUUU here, in another length each time, and then your message if there is one",
  forms: { "[MESSAGE]": ({ message }, where) => where.tell(`${colored("F".repeat(some(4, 9)) + "U".repeat(some(8, 16)))}${message ? ` ${message}` : ""}`) },
});
applecat.command("freakout", {
  about: "Shouts something here in capitals and many colors, and says that you lost your cool",
  words: { MESSAGE: { usual: "This is ridiculous" } },
  forms: { "[MESSAGE]": ({ message }, where) => where.tell(`${colored(`${message.toUpperCase()}!!!`)} Sorry, I lost my cool.`) },
});

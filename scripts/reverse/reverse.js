// Say something backwards with /reverse
// @version 1.1.0
// @change 1.1.0 /help script reverse tells how to use it, with examples
// @change 1.0.1 Keeps accents on their letters, and joined emoji whole
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Words and faces
// @apps gui cli

applecat.help(`
- \`/reverse hello\`: says olleh
See: upsidedown, mock, rot13

## /reverse
- \`/reverse hello\`: says olleh
`);

const change = text => applecat.letters(text).reverse().join("");

applecat.command("reverse", {
  usage: "MESSAGE",
  about: "Says your message backwards",
  run: (text, where) => text ? where.tell(change(applecat.plain(text))) : "Usage: /reverse MESSAGE",
});

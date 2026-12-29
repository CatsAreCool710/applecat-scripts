// Say something upside down with /upsidedown
// @version 1.1.0
// @change 1.1.0 /help script upsidedown tells how to use it, with examples
// @change 1.0.1 Keeps accents on their letters, and joined emoji whole
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Words and faces
// @apps gui cli

applecat.help(`
It turns the text around as well, so it begins with your last letter.
- \`/upsidedown hello\`: says hello here, upside down
See: reverse, smallcaps, wide

## /upsidedown
- \`/upsidedown hello\`: says hello here, upside down
`);

const from = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ()[]?!.,'_&";
const to = [..."ɐqɔpǝɟƃɥıɾʞlɯuodbɹsʇnʌʍxʎz∀ξↃ◖ƎℲ⅁HIſ⋊ꞀWᴎOԀΌᴚS⊥∩ɅMX⅄Z)(][¿¡˙',‾⅋"];
const change = text => applecat.letters(text).reverse().map(c => to[from.indexOf(c)] ?? c).join("");

applecat.command("upsidedown", {
  usage: "MESSAGE",
  about: "Says your message upside down. Screen readers may read it letter by letter, or not at all",
  run: (text, where) => text ? where.tell(change(applecat.plain(text))) : "Usage: /upsidedown MESSAGE",
});

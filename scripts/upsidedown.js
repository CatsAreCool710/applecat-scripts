// Say something upside down with /upsidedown
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Words and faces

const from = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ()[]?!.,'_&";
const to = [..."ɐqɔpǝɟƃɥıɾʞlɯuodbɹsʇnʌʍxʎz∀ξↃ◖ƎℲ⅁HIſ⋊ꞀWᴎOԀΌᴚS⊥∩ɅMX⅄Z)(][¿¡˙',‾⅋"];
const change = text => [...text].reverse().map(c => to[from.indexOf(c)] ?? c).join("");

applecat.command("upsidedown", {
  usage: "MESSAGE",
  about: "Says your message upside down. Screen readers may read it letter by letter, or not at all",
  run: (text, where) => text ? where.tell(change(applecat.plain(text))) : "Usage: /upsidedown MESSAGE",
});

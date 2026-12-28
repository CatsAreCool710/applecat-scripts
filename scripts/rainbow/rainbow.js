// Say something in all colors of the rainbow with /rainbow
// @version 1.0.1
// @change 1.0.1 Keeps accents on their letters, and joined emoji whole
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 2
// @group Words and faces
// @apps gui cli

const colors = ["04", "07", "08", "09", "12", "13"];
const change = text => {
  let letters = 0;
  return applecat.letters(text).map(c => c === " " ? c : `\x03${colors[letters++ % colors.length]}${c}`).join("") + "\x0f";
};

applecat.command("rainbow", {
  usage: "MESSAGE",
  about: "Says your message with each letter in the next color",
  run: (text, where) => text ? where.tell(change(applecat.plain(text))) : "Usage: /rainbow MESSAGE",
});

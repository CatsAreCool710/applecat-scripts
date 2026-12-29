// Say something in all colors of the rainbow with /rainbow
// @version 1.1.0
// @change 1.1.0 /help script rainbow tells how to use it, with examples
// @change 1.0.1 Keeps accents on their letters, and joined emoji whole
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Words and faces
// @apps gui cli

applecat.help(`
The colors take room in the message, so keep it short. Some channels don't let colors through.
- \`/rainbow happy birthday\`: says it here in colors
See: colors, mock, wide

## /rainbow
Keep it short, since the colors take room in the message. Some channels don't let them through.
- \`/rainbow happy birthday\`: says it here in colors
`);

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

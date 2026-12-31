// Say something in all colors of the rainbow with /rainbow
// @version 1.2.0
// @change 1.2.0 What you put in { } stays as it is, such as the name of someone
// @change 1.1.0 /help script rainbow tells how to use it, with examples
// @change 1.0.1 Keeps accents on their letters, and joined emoji whole
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @uses common_functions 1.2.0
// @group Text and faces
// @apps gui cli

const { changeMessage } = applecat.use("common_functions");

applecat.help(`
What you put in { } stays as it is, such as the name of someone, and goes out without the braces.
The colors take room in the message, so keep it short. Some channels don't let colors through.
- \`/rainbow happy birthday\`: says it here in colors
See: colors, mock, wide

## /rainbow
Keep it short, since the colors take room in the message. Some channels don't let them through.
- \`/rainbow happy birthday\`: says it here in colors
- \`/rainbow {ann:} happy birthday\`: leaves ann: without colors
`);

const colors = ["04", "07", "08", "09", "12", "13"];
const change = text => {
  let letters = 0;
  return applecat.letters(text).map(c => c === " " ? c : `\x03${colors[letters++ % colors.length]}${c}`).join("") + "\x0f";
};

applecat.command("rainbow", {
  usage: "MESSAGE",
  about: "Says your message with each letter in the next color",
  run: (text, where) => text ? where.tell(changeMessage(applecat.plain(text), change)) : "Usage: /rainbow MESSAGE",
});

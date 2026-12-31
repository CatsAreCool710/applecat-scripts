// Say something in ꜱᴍᴀʟʟ ᴄᴀᴘꜱ with /smallcaps
// @version 1.2.0
// @change 1.2.0 What you put in { } stays as it is, such as the name of someone
// @change 1.1.0 /help script smallcaps tells how to use it, with examples
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @uses common_functions 1.2.0
// @group Text and faces
// @apps gui cli

const { changeMessage } = applecat.use("common_functions");

applecat.help(`
What you put in { } stays as it is, such as the name of someone, and goes out without the braces.
Only the letters a to z become small capitals. Others become small letters.
- \`/smallcaps hello\`: says hello here in small capitals
See: wide, upsidedown, mock

## /smallcaps
- \`/smallcaps hello\`: says hello here in small capitals
- \`/smallcaps {ann:} hello\`: leaves ann: as it is
`);

const from = "abcdefghijklmnopqrstuvwxyz";
const to = [..."ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ"];
const change = text => [...text.toLowerCase()].map(c => to[from.indexOf(c)] ?? c).join("");

applecat.command("smallcaps", {
  usage: "MESSAGE",
  about: "Says your message in small capitals. Screen readers may read it letter by letter, or not at all",
  run: (text, where) => text ? where.tell(changeMessage(text, change)) : "Usage: /smallcaps MESSAGE",
});

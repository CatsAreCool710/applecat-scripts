// Say something in ꜱᴍᴀʟʟ ᴄᴀᴘꜱ with /smallcaps
// @version 1.1.0
// @change 1.1.0 /help script smallcaps tells how to use it, with examples
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Words and faces
// @apps gui cli

applecat.help(`
Only the letters a to z become small capitals. Others become small letters.
- \`/smallcaps hello\`: says hello here in small capitals
See: wide, upsidedown, mock

## /smallcaps
- \`/smallcaps hello\`: says hello here in small capitals
`);

const from = "abcdefghijklmnopqrstuvwxyz";
const to = [..."ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ"];
const change = text => [...text.toLowerCase()].map(c => to[from.indexOf(c)] ?? c).join("");

applecat.command("smallcaps", {
  usage: "MESSAGE",
  about: "Says your message in small capitals. Screen readers may read it letter by letter, or not at all",
  run: (text, where) => text ? where.tell(change(text)) : "Usage: /smallcaps MESSAGE",
});

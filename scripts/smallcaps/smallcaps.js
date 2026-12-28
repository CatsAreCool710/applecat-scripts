// Say something in ꜱᴍᴀʟʟ ᴄᴀᴘꜱ with /smallcaps
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Words and faces
// @apps gui cli

const from = "abcdefghijklmnopqrstuvwxyz";
const to = [..."ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ"];
const change = text => [...text.toLowerCase()].map(c => to[from.indexOf(c)] ?? c).join("");

applecat.command("smallcaps", {
  usage: "MESSAGE",
  about: "Says your message in small capitals. Screen readers may read it letter by letter, or not at all",
  run: (text, where) => text ? where.tell(change(text)) : "Usage: /smallcaps MESSAGE",
});

// Say something backwards with /reverse
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Words and faces

const change = text => [...text].reverse().join("");

applecat.command("reverse", {
  usage: "MESSAGE",
  about: "Says your message backwards",
  run: (text, where) => text ? where.tell(change(applecat.plain(text))) : "Usage: /reverse MESSAGE",
});

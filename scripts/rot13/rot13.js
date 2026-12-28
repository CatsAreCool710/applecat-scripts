// Hide a spoiler with /rot13, and read one the same way
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Words and faces
// @apps gui cli

const change = text => text.replace(/[a-z]/gi, c => {
  const first = c < "a" ? 65 : 97;
  return String.fromCharCode((c.charCodeAt(0) - first + 13) % 26 + first);
});

applecat.command("rot13", {
  usage: "MESSAGE",
  about: "Says your message with each letter 13 places further. The same again gives it back",
  run: (text, where) => text ? where.tell(change(text)) : "Usage: /rot13 MESSAGE",
});

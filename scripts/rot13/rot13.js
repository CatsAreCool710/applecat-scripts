// Hide a spoiler with /rot13, and read one the same way
// @version 1.2.0
// @change 1.2.0 What you put in { } stays as it is, such as the name of someone
// @change 1.1.0 /help script rot13 tells how to use it, with examples
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @uses common_functions 1.2.0
// @group Text and faces
// @apps gui cli

const { changeMessage } = applecat.use("common_functions");

applecat.help(`
What you put in { } stays as it is, such as the name of someone, and goes out without the braces.
Only the letters a to z change. Anyone can turn it back, so it is for spoilers and not for secrets.
- \`/rot13 the butler did it\`: says gur ohgyre qvq vg
See: reverse

## /rot13
In a channel or private chat, others see what comes out. To read a spoiler alone, use it in the buffer of a server, where only you see it.
- \`/rot13 the butler did it\`: says gur ohgyre qvq vg
- \`/rot13 gur ohgyre qvq vg\`: gives back the butler did it
- \`/rot13 {The end:} the butler did it\`: says The end: gur ohgyre qvq vg
`);

const change = text => text.replace(/[a-z]/gi, c => {
  const first = c < "a" ? 65 : 97;
  return String.fromCharCode((c.charCodeAt(0) - first + 13) % 26 + first);
});

applecat.command("rot13", {
  usage: "MESSAGE",
  about: "Says your message with each letter 13 places further. The same again gives it back",
  run: (text, where) => text ? where.tell(changeMessage(text, change)) : "Usage: /rot13 MESSAGE",
});

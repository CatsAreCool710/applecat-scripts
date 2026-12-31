// Say something in ｗｉｄｅ letters with /wide
// @version 1.2.0
// @change 1.2.0 What you put in { } stays as it is, such as the name of someone
// @change 1.1.0 /help script wide tells how to use it, with examples
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @uses common_functions 1.2.0
// @group Text and faces
// @apps gui cli

const { changeMessage } = applecat.use("common_functions");

applecat.help(`
What you put in { } stays as it is, such as the name of someone, and goes out without the braces.
Letters without accents, digits and the usual signs change. The rest stays as it is.
- \`/wide hello\`: says hello here in wide letters
See: smallcaps, upsidedown, rainbow

## /wide
- \`/wide hello\`: says hello here in wide letters
- \`/wide this is {not} wide\`: leaves not as it is
`);

const change = text => [...text].map(c => c === " " ? "\u3000" : c >= "!" && c <= "~" ? String.fromCharCode(c.charCodeAt(0) + 0xfee0) : c).join("");

applecat.command("wide", {
  usage: "MESSAGE",
  about: "Says your message in wide letters. Screen readers may read it letter by letter, or not at all",
  run: (text, where) => text ? where.tell(changeMessage(applecat.plain(text), change)) : "Usage: /wide MESSAGE",
});

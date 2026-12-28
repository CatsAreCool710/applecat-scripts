// Say something in ｗｉｄｅ letters with /wide
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Words and faces
// @apps gui cli

const change = text => [...text].map(c => c === " " ? "\u3000" : c >= "!" && c <= "~" ? String.fromCharCode(c.charCodeAt(0) + 0xfee0) : c).join("");

applecat.command("wide", {
  usage: "MESSAGE",
  about: "Says your message in wide letters. Screen readers may read it letter by letter, or not at all",
  run: (text, where) => text ? where.tell(change(applecat.plain(text))) : "Usage: /wide MESSAGE",
});

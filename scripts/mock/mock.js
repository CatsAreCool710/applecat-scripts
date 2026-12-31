// sAy ThInGs LiKe ThIs with /mock
// @version 1.2.0
// @change 1.2.0 What you put in { } stays as it is, such as the name of someone
// @change 1.1.0 /help script mock tells how to use it, with examples
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @uses common_functions 1.2.0
// @group Text and faces
// @apps gui cli

const { changeMessage } = applecat.use("common_functions");

applecat.help(`
What you put in { } stays as it is, such as the name of someone, and goes out without the braces.
- \`/mock that is a good idea\`: says tHaT iS a GoOd IdEa
See: reverse, rainbow, smallcaps

## /mock
- \`/mock that is a good idea\`: says tHaT iS a GoOd IdEa
- \`/mock that is {really} a good idea\`: leaves really as it is
`);

const change = text => {
  let letters = 0;
  return [...text].map(c => c.toLowerCase() === c.toUpperCase() ? c : letters++ % 2 === 0 ? c.toLowerCase() : c.toUpperCase()).join("");
};

applecat.command("mock", {
  usage: "MESSAGE",
  about: "Says your message with every other letter in capitals",
  run: (text, where) => text ? where.tell(changeMessage(text, change)) : "Usage: /mock MESSAGE",
});

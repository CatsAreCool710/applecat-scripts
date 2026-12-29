// sAy ThInGs LiKe ThIs with /mock
// @version 1.1.0
// @change 1.1.0 /help script mock tells how to use it, with examples
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Words and faces
// @apps gui cli

applecat.help(`
- \`/mock that is a good idea\`: says tHaT iS a GoOd IdEa
See: reverse, rainbow, smallcaps

## /mock
- \`/mock that is a good idea\`: says tHaT iS a GoOd IdEa
`);

const change = text => {
  let letters = 0;
  return [...text].map(c => c.toLowerCase() === c.toUpperCase() ? c : letters++ % 2 === 0 ? c.toLowerCase() : c.toUpperCase()).join("");
};

applecat.command("mock", {
  usage: "MESSAGE",
  about: "Says your message with every other letter in capitals",
  run: (text, where) => text ? where.tell(change(text)) : "Usage: /mock MESSAGE",
});

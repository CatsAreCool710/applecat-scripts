// sAy ThInGs LiKe ThIs with /mock
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Words and faces
// @apps gui cli

const change = text => {
  let letters = 0;
  return [...text].map(c => c.toLowerCase() === c.toUpperCase() ? c : letters++ % 2 === 0 ? c.toLowerCase() : c.toUpperCase()).join("");
};

applecat.command("mock", {
  usage: "MESSAGE",
  about: "Says your message with every other letter in capitals",
  run: (text, where) => text ? where.tell(change(text)) : "Usage: /mock MESSAGE",
});

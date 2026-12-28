// Faces made of signs: /shrug, /tableflip, /unflip, /lenny, /disapprove, /facepalm and /rage
// @version 1.1.0
// @change 1.1.0 New: /facepalm and /rage
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Words and faces
// @apps gui cli

const faces = {
  shrug: "¯\\_(ツ)_/¯",
  tableflip: "(╯°□°)╯︵ ┻━┻",
  unflip: "┬─┬ ノ( ゜-゜ノ)",
  lenny: "( ͡° ͜ʖ ͡°)",
  disapprove: "ಠ_ಠ",
  facepalm: "(－‸ლ)",
  rage: "ლ(ಠ益ಠლ)",
};

for (const [name, face] of Object.entries(faces)) {
  applecat.command(name, {
    usage: "[MESSAGE]",
    about: `Says ${face}, after your message if there is one`,
    run: (text, where) => where.tell(`${text} ${face}`.trim()),
  });
}

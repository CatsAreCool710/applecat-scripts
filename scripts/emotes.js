// Faces made of signs: /shrug, /tableflip, /unflip, /lenny and /disapprove
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Words and faces

const faces = {
  shrug: "¯\\_(ツ)_/¯",
  tableflip: "(╯°□°)╯︵ ┻━┻",
  unflip: "┬─┬ ノ( ゜-゜ノ)",
  lenny: "( ͡° ͜ʖ ͡°)",
  disapprove: "ಠ_ಠ",
};

for (const [name, face] of Object.entries(faces)) {
  applecat.command(name, {
    usage: "[MESSAGE]",
    about: `Says ${face}, after your message if there is one`,
    run: (text, where) => where.tell(`${text} ${face}`.trim()),
  });
}

// Faces made of signs: /shrug, /tableflip, /unflip, /lenny, /disapprove, /facepalm and /rage
// @version 1.2.0
// @change 1.2.0 /help script emotes tells how to use it, with examples of its commands
// @change 1.1.0 New: /facepalm and /rage
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Words and faces
// @apps gui cli

applecat.help(`
Everyone here gets the face as text. What you type after the command comes before it.
- \`/shrug no idea\`: says no idea, and then the face that shrugs
- \`/tableflip\`: says only the face
See: textart, me

## /shrug
- \`/shrug no idea\`: says no idea, with someone who shrugs

## /tableflip
- \`/tableflip That's it!\`: says it, with someone who throws a table over

## /unflip
- \`/unflip Calm down\`: says it, with someone who puts the table back

## /lenny
- \`/lenny Oh really?\`: says it, with a face that has a sly smile

## /disapprove
- \`/disapprove No pineapple\`: says it, with a stern look

## /facepalm
- \`/facepalm I forgot the key\`: says it, with someone who puts a hand on their face

## /rage
- \`/rage Not again\`: says it, with a furious face
`);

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

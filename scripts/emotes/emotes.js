// Faces made of signs: /shrug, /tableflip, /unflip, /lenny, /disapprove, /facepalm, /rage, and many more with /face
// @version 1.3.1
// @change 1.3.1 A mistyped option is explained and not sent
// @change 1.3.0 New: /face with 32 more faces, such as /face wave
// @change 1.3.0 /tableflip -at ann throws the table at someone
// @change 1.2.0 /help script emotes tells how to use it, with examples of its commands
// @change 1.1.0 New: /facepalm and /rage
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @group Text and faces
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
- \`/tableflip -at ann\`: warns ann, and throws the table at her or him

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

## /face
Tab offers their names.
- \`/face\`: lists all of them, with how each looks
- \`/face wave\`: says the one that waves
- \`/face wave Good night!\`: says it after your message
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

// More of them, without a command each.
const more = {
  angry: "(╬ಠ益ಠ)", bear: "ʕ•ᴥ•ʔ", bow: "m(_ _)m", cat: "(=^･ω･^=)", cheers: "( ^_^)o自自o(^_^ )", cry: "(ಥ﹏ಥ)", dance: "┏(･o･)┛♪┗(･o･)┓", dead: "(×_×)", dog: "▼・ᴥ・▼",
  fight: "(ง'̀-'́)ง", flex: "ᕙ(⇀‸↼‶)ᕗ", frown: "(´･_･`)", give: "(つ°ヮ°)つ", glare: "(¬_¬)", happy: "(＾▽＾)", hug: "(づ｡◕‿‿◕｡)づ", idea: "( •_•)>⌐■-■", kiss: "( ˘ ³˘)♥", love: "(♥‿♥)", magic: "(ノ◕ヮ◕)ノ*:･ﾟ✧",
  music: "ヾ(´〇`)ﾉ♪♪♪", nervous: "(・_・;)", panic: "\\(º □ º l|l)/", run: "ε=ε=┌(;*´Д`)ﾉ", shock: "(⊙_⊙)", sleep: "(－_－) zzZ", smile: "(•‿•)", sorry: "(シ_ _)シ", wave: "( ﾟ◡ﾟ)/", wink: "(^_~)", yes: "(•̀ᴗ•́)و", zombie: "[¬º-°]¬",
};
applecat.command("face", {
  about: "Says one of many faces here, after your message if there is one, or lists them all",
  words: { NAME: { choices: Object.keys(more) } },
  forms: {
    "": () => applecat.page("Faces", `# Faces\n\n${Object.entries(more).map(([name, face]) => `- /face ${name}: \`${face.includes("`") ? face.replaceAll("`", "'") : face}\``).join("\n")}\n`),
    "NAME [MESSAGE]": ({ name, message }, where) => where.tell(`${message ?? ""} ${more[name]}`.trim()),
  },
});

for (const [name, face] of Object.entries(faces)) {
  applecat.command(name, name === "tableflip" ? {
    about: `Says ${face}, after your message if there is one. With -at NICK it goes at someone`,
    words: { NICK: { one: true } },
    forms: { "[-at NICK] [MESSAGE]": ({ nick, message }, where) => nick?.startsWith("-") || /^-[a-z]+(\s|$)/i.test(message ?? "")
      ? "Usage: /tableflip [-at NICK] [MESSAGE]" : where.tell(`${nick ? `You'd better run, ${nick}! ` : ""}${message ? `${message} ` : ""}${face}`) },
  } : {
    usage: "[MESSAGE]",
    about: `Says ${face}, after your message if there is one`,
    run: (text, where) => /^-[a-z]+(\s|$)/i.test(text) ? `Usage: /${name} [MESSAGE]` : where.tell(`${text} ${face}`.trim()),
  });
}

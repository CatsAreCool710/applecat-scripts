// Type smileys such as :) and send emoji
// @version 1.0.1
// @change 1.0.1 Leaves b) alone, and tells how to type a face without changing it
// @change 1.0.1 Turned off, they go out as typed in older versions of AppleCat too
// @change 1.0.0 The first version
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @group Text and faces
// @apps gui cli
//
// It works by itself, on what you type. Nothing changes in what others say.

applecat.help(`
A smiley that stands alone becomes an emoji when you press Enter: :) ;) :D :( :'( :P :O :| :/ B) <3 </3 and more. Use a capital B in B). With \\ before it, as in \\:), it stays as you typed it.
Links and commands stay as they are, and so does what others say.
- \`/smileys\`: lists them all
- \`/set smileys.nose off\`: leaves :-) alone, and changes only :)
See: emotes, replace

## /smileys
- \`/smileys\`: shows which smiley becomes which emoji
- \`/smileys off\`: sends them as you type them. \`/smileys on\` turns it on again
`);

const nose = applecat.setting("nose", { about: "Also take smileys with a nose, such as :-)", default: true });
const works = applecat.setting("works", { about: "Send smileys as emoji", default: true });
const faces = {
  ":)": ["🙂", "smile"], "=)": ["🙂", "smile"], ";)": ["😉", "wink"], ":D": ["😃", "big smile"], "XD": ["😆", "laughing"], ":(": ["🙁", "sad"], ":'(": ["😢", "crying"], ":'D": ["😂", "tears of joy"],
  ":P": ["😛", "tongue out"], ";P": ["😜", "wink with tongue out"], ":O": ["😮", "surprised"], ":|": ["😐", "nothing to say"], ":/": ["😕", "not sure"], ":*": ["😘", "kiss"], ":$": ["😳", "blushing"],
  "B)": ["😎", "sunglasses"], "O:)": ["😇", "angel"], ">:(": ["😠", "angry"], ">:)": ["😈", "up to no good"], "<3": ["❤️", "heart"], "</3": ["💔", "broken heart"], "(y)": ["👍", "thumbs up"], "(n)": ["👎", "thumbs down"],
};
const byText = new Map(Object.entries(faces).map(([text, [emoji]]) => [text.toUpperCase(), emoji]));
const emojiOf = word => word === "b)" || word === "b-)" ? undefined : byText.get((nose.value ? word.replace(/([:;=8B])-(?=[^-])/i, "$1") : word).toUpperCase());
const changed = text => text.split(/(\s+)/).map(word => {
  if (word.startsWith("\\") && emojiOf(word.slice(1))) {
    return word.slice(1);
  }

  // A dot or the like after it stays, as in ":)."
  const [, face, rest] = /^(.*?)([.!?,]*)$/s.exec(word);
  return emojiOf(word) ?? (emojiOf(face) ? emojiOf(face) + rest : word);
}).join("");

applecat.on("typed", e => {
  const [, command, text] = /^(\/(?:me|say)\s+|(?!\/))([^]*)$/i.exec(e.text) ?? [];
  if (works.value && text) {
    e.text = command + changed(text);
  }
});

applecat.command("smileys", {
  about: "Lists the smileys that are sent as emoji, or turns that on or off",
  forms: {
    "": () => applecat.page("Smileys", `# Smileys\n\nThese are ${works.value ? "sent as emoji. /smileys off turns that off" : "sent as you type them. /smileys on sends emoji"}.\n\n${Object.entries(faces).map(([text, [emoji, name]]) => `- \`${text}\`: ${emoji} ${name}`).join("\n")}\n`),
    "on": (_, where) => { applecat.set("smileys.works", "on"); where.print("Smileys are sent as emoji now"); },
    "off": (_, where) => { applecat.set("smileys.works", "off"); where.print("Smileys are sent as you type them now"); },
  },
});

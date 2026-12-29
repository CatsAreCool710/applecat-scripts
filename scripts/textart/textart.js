// Say text art instead of reading out lines of signs
// @version 1.1.0
// @change 1.1.0 /help script textart tells how to use it, with examples of its settings
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Writing and sending
// @apps gui cli
//
// It works by itself, on what AppleCat speaks. The picture is still in the list. The first line of
// one is spoken as "text art", and the lines of it that follow from the same person aren't spoken.

applecat.help(`
The first line is spoken as text art, and the next ones from the same person aren't spoken. All of them stay in the message list.
A line counts when most of it is signs, of more than one kind. One that mentions you is always spoken as it is.
- \`/set textart.signs 20\`: only lines with at least 20 signs count, when too much is taken for text art
- \`/set textart.signs 6\`: shorter ones count too, when too little is
See: speech, speechfilter
`);

const least = applecat.setting("signs", { about: "How many signs a line needs to count as text art", default: 12, least: 5, most: 200 });
const longest = 10_000;
// Not emoji, which AppleCat has a setting of its own for.
const signs = /[!-\/:-@\[-`{-~\u00a1-\u00bf\u2010-\u2027\u2030-\u205e\u2190-\u22ff\u2500-\u25ff\u2800-\u28ff\u2e80-\u2eff\ufe30-\ufe4f]/g;

// How much of it is signs, without links and spaces.
const measure = text => {
  const rest = text.replace(/\S*:\/\/\S*/g, "").replace(/\s+/g, "");
  const found = rest.match(signs) ?? [];
  return { length: rest.length, signs: found.length, kinds: new Set(found).size };
};
const isArt = (text, isWithin) => {
  const { length, signs: number, kinds } = measure(text);

  // One sign many times is only a line, and screen readers count those. Within a picture less is enough.
  return isWithin ? number >= 1 && number >= length * 0.5 : number >= least.value && kinds > 1 && number >= length * 0.7;
};

let art = null;
let last = null;

applecat.on("showing", ({ where, line }) => {
  const now = Date.now();
  const isWithin = last !== null && last.where === where && last.sender === line.sender && now - last.at < longest;
  art = !line.isMention && !line.isHistory && isArt(line.text, isWithin) ? { text: line.text.trim(), isWithin } : null;
  if (art) {
    last = { where, sender: line.sender, at: now, isTold: isWithin && last.isTold };
  } else if (last?.where === where && last.sender === line.sender) {
    last = null;
  }
});

applecat.on("spoken", e => {
  // Only what is about that line: anything else can be spoken before the next one.
  if (!art || !e.text.includes(art.text)) {
    return true;
  }

  const isMore = last.isTold;
  e.text = e.text.replace(art.text, () => "text art");
  art = null;
  last.isTold = true;
  return !isMore;
}, 10);

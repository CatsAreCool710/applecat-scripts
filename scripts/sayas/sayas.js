// Say names and words your way, with /sayas xX_d4rk_Xx dark
// @version 1.0.0
// @author Apple
// @license GPL-3.0-or-later
// @group Useful
// @apps gui cli
//
// It changes what AppleCat speaks by itself, such as new messages. What a screen reader reads in the
// list, and what others see, stays as it is. Links are left alone.

const words = store.get("words", {});
const letter = "[\\p{L}\\p{N}_\\-\\[\\]\\\\`^{}|]";
let pattern = null;
let isExact = false;

const update = () => {
  // The longest first, so that a name goes before a part of it.
  const all = Object.keys(words).sort((a, b) => b.length - a.length).map(w => w.replace(/[\\^$.*+?()[\]{}|\/]/g, "\\$&"));
  pattern = all.length > 0 ? new RegExp(`(?<!${letter})(?:${all.join("|")})(?!${letter})`, "giu") : null;
};
const save = () => {
  store.set("words", words);
  update();
};
// Says something about the words themselves, which then have to be heard as they are.
const tell = (where, text) => {
  isExact = true;
  try {
    where.print(text);
  } finally {
    isExact = false;
  }
};
update();

applecat.on("spoken", e => {
  if (pattern && !isExact) {
    e.text = e.text.split(/(\s+)/).map(part => part.includes("://") ? part : part.replace(pattern, found => words[found.toLowerCase()] ?? found)).join("");
  }
});

applecat.command("sayas", {
  usage: "[WORD HOW IT SOUNDS, or -remove WORD]",
  about: "Speaks a name or word in another way, such as /sayas xX_d4rk_Xx dark. Alone, it lists them",
  complete: (ws, where) => ws.length === 1 ? [...where.people.map(p => p.nick), "-remove"] : ws[0] === "-remove" ? Object.keys(words) : null,
  run(text, where) {
    if (!text) {
      Object.keys(words).sort().forEach(w => tell(where, `${w} is said as ${words[w]}`));
      return Object.keys(words).length > 0 || "No words are said another way. /sayas xX_d4rk_Xx dark adds one";
    }

    const [, isRemoved, word, sound] = /^(-remove\s+)?(\S+)(?:\s+([^]+))?$/i.exec(text) ?? [];
    const key = word?.toLowerCase();
    if (isRemoved && !sound) {
      if (!Object.hasOwn(words, key)) {
        return `${word} is said as it is already`;
      }

      delete words[key];
      save();
      tell(where, `${word} is said as it is again`);
      return;
    }

    if (isRemoved || !sound || word.startsWith("-")) {
      return "Usage: /sayas WORD HOW IT SOUNDS, such as /sayas xX_d4rk_Xx dark, or /sayas -remove WORD";
    }

    words[key] = sound.trim();
    save();
    tell(where, `${word} is said as ${words[key]}`);
  },
});

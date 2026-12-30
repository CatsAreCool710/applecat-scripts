// Hear what someone meant when they correct a message, such as with s/teh/the/ or *the
// @version 1.1.1
// @change 1.1.1 What was meant comes after the message, and never corrects another correction
// @change 1.1.0 /help script corrections tells how to use it, with an example of its setting
// @change 1.0.1 Only looks at the last message that has the word, and not at older ones when that needs no correction
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Writing and sending
// @apps gui cli
//
// It only shows and speaks this to you. The message itself stays as it was sent.

applecat.help(`
When ann writes "I like teh cat" and then s/teh/the/ or *the, you get: ann meant: I like the cat. Nobody else does. It looks in the last 10 messages of whoever corrects. Your own corrections are left alone, and so are those that come from the history.
s/old/new/ changes the first old in a message, s/old/new/g every one, and s/old/new/i finds it with capitals or without. *word and word* mean the word that is most like it.
- \`/set corrections.star off\`: only takes corrections such as s/teh/the/, and not *the
See: replace
`);

const star = applecat.setting("star", { about: "Also corrections of one word, such as *there", default: true });
const back = 10;

// How many letters have to be typed, taken out or changed to make one word of the other.
// Two that changed places count as one.
const distance = (one, other) => {
  const rows = [Array.from({ length: other.length + 1 }, (_, i) => i)];
  for (let i = 1; i <= one.length; i++) {
    rows[i] = [i];
    for (let j = 1; j <= other.length; j++) {
      const isSame = one[i - 1] === other[j - 1];
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (isSame ? 0 : 1));
      if (i > 1 && j > 1 && one[i - 1] === other[j - 2] && one[i - 2] === other[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }

  return rows[one.length][other.length];
};

// s/old/new/, or without the last slash. Letters after it: g for every one, i for capitals or not.
const substitution = text => {
  const found = /^s\/((?:\\\/|[^/])+)\/((?:\\\/|[^/])*)(?:\/([gi]*))?$/.exec(text);
  return found && { from: found[1].replaceAll("\\/", "/"), to: found[2].replaceAll("\\/", "/"), flags: found[3] ?? "" };
};

// What is looked for is only text, never a pattern: a stranger wrote it. Null when it isn't there.
const substitute = (text, { from, to, flags }) => {
  const [where, what] = flags.includes("i") ? [text.toLowerCase(), from.toLowerCase()] : [text, from];
  if (where.length !== text.length || !where.includes(what)) {
    return null;
  }

  let made = "";
  let at = 0;
  for (let next = where.indexOf(what); next >= 0; next = where.indexOf(what, at)) {
    made += text.slice(at, next) + to;
    at = next + what.length;
    if (!flags.includes("g")) {
      break;
    }
  }

  return made + text.slice(at);
};

// The word that is nearest to the right one, if one is near enough to be a slip. Null when none is.
const mend = (text, right) => {
  const wanted = right.toLowerCase();
  let best = null;
  for (const { 0: word, index } of text.matchAll(/[\p{L}\p{N}'’-]+/gu)) {
    const far = word.length > 40 ? 99 : distance(word.toLowerCase(), wanted);
    if (far === 0) {
      return text;
    }

    if (far <= Math.max(1, Math.floor(wanted.length / 3)) && (!best || far < best.far)) {
      best = { word, index, far };
    }
  }

  return best ? text.slice(0, best.index) + right + text.slice(best.index + best.word.length) : null;
};

const starred = text => {
  if (!star.value) return null;
  const [, before, after] = /^(?:\*([\p{L}\p{N}'’-]{2,40})|([\p{L}\p{N}'’-]{2,40})\*)$/u.exec(text) ?? [];
  return before ?? after;
};

applecat.on("message", ({ network, where, sender, text, isOwn, isHistory, kind }) => {
  if (!where || isOwn || isHistory || kind !== "message" || !sender || text.length > 300) {
    return;
  }

  const said = applecat.plain(text).trim();
  const swap = substitution(said);
  const right = starred(said);
  if (!swap && !right) {
    return;
  }

  const earlier = where.lines(200).filter(l => l.kind === "message" && l.sender && network.same(l.sender, sender.name)).slice(-back).reverse();
  for (const line of earlier) {
    const old = applecat.plain(line.text).trim();
    if (old === said || substitution(old) || starred(old)) {
      continue;
    }

    const mended = swap ? substitute(old, swap) : mend(old, right);
    if (mended !== null) {
      // The last message with the word is the one that is meant, also when nothing in it changes.
      if (mended !== old) {
        applecat.after(0, () => where.print(`${sender.name} meant: ${mended.slice(0, 400)}`));
      }

      return;
    }
  }
});

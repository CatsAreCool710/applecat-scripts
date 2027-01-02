// Say something in braille with /braille, and read braille with /unbraille
// @version 1.2.0
// @change 1.2.0 A setting tells what braille from others says, under their message. It is off at first
// @change 1.2.0 /unbraille reads the numbers of braille dots too, as /braille_dots says them
// @change 1.2.0 The help explains braille ASCII
// @change 1.1.0 What you put in { } stays as it is, such as the name of someone
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @uses common_functions 1.2.0
// @group Text and faces
// @apps gui cli

const translate = applecat.setting("translate", { about: "Tell what braille or braille dots from others say, below their message, which stays as it is", default: false });

const { changeMessage } = applecat.use("common_functions");

applecat.help(`
It writes Unified English Braille without contractions, also called grade 1, with signs for capitals, numbers, punctuation and accents. What braille has no sign for here, such as emoji, stays as it is.
What you put in { } stays as it is, such as the name of someone, and goes out without the braces.
A screen reader may read each cell by its dots, and a braille display shows the cells themselves.
- \`/braille hello\`: says ⠓⠑⠇⠇⠕
- \`/unbraille\`: tells what the newest braille here says
- \`/set braille.translate on\`: tells it by itself whenever someone writes braille. Only you see it, and their message stays as it is
See: upsidedown, smallcaps, rot13

## /braille
- \`/braille hello\`: says ⠓⠑⠇⠇⠕
- \`/braille Meet me at 5\`: says it with the signs for a capital and a number
- \`/braille {ann:} hello\`: says ann: ⠓⠑⠇⠇⠕

## /unbraille
Only you see the answer. Contracted braille, also called grade 2, comes out only in part.
- \`/unbraille\`: reads the newest message here in braille or braille dots
- \`/unbraille ⠓⠑⠇⠇⠕\`: shows hello
- \`/unbraille 125 24, 13456 135 136\`: reads the numbers of braille dots, and shows hi you
- \`/unbraille -ascii ,HELLO\`: reads braille ASCII, and shows Hello

## /braille_show
Only you see it, so you can look something up or try it before you say it.
- \`/braille_show h\`: shows ⠓, dots 125
- \`/braille_show hello there\`: shows the braille and the dots of each cell

## /braille_dots
125 is one cell with the dots 1, 2 and 5. A comma stands between words.
- \`/braille_dots hi you\`: says 125 24, 13456 135 136

## /braille_ascii
Braille ASCII is braille typed with the keys of an ordinary keyboard. Each key stands for one cell, so nobody needs a font or a screen reader that knows braille cells. Braille files, whose names often end in .brf, are written in it, and braille displays, notetakers and embossers read those.
Each letter stands for the cell of that letter, and is always written large. The other keys stand for the other cells, so they don't mean what they look like:
- , before a letter makes it a capital
- # makes the letters after it numbers: #A is 1, #B is 2, and #J is 0
- 1 is a comma, 4 is a period, 6 is an exclamation mark and 8 is a question mark
To read it, type \`/unbraille -ascii\` and then the text.
- \`/braille_ascii Hello\`: says ,HELLO
- \`/braille_ascii Meet me at 5?\`: says ,MEET ME AT #E8
`);

// A cell from its dots, several with - between them.
const cells = dots => dots.split("-").map(cell => String.fromCharCode([...cell].reduce((sum, dot) => sum + (1 << (dot - 1)), 0x2800))).join("");
const isCell = c => c > "\u2800" && c <= "\u28FF";
const table = list => new Map(list.trim().split(/\s+/).map(entry => [entry[0], cells(entry.slice(1))]));

const letters = table("a1 b12 c14 d145 e15 f124 g1245 h125 i24 j245 k13 l123 m134 n1345 o135 p1234 q12345 r1235 s234 t2345 u136 v1236 w2456 x1346 y13456 z1356 ß46-2346 æ1-45-235-15 œ135-45-235-15 ø4-16-135 ł4-16-123 đ4-25-145");
// Accents as Unicode has them behind their letter. Braille has them in front.
const accents = table("\u030145-34 \u030045-16 \u030245-146 \u030845-25 \u030345-12456 \u032745-12346 \u030A45-1246 \u03044-36 \u030C45-346 \u03064-346");
const signs = table(".256 ,2 ;23 :25 !235 '3 ’3 -36 /456-34 \\456-16 (5-126 )5-345 [46-126 ]46-345 {456-126 }456-345 <4-126 >4-345 @4-1 #456-1456 $4-234 %46-356 &4-12346 *5-35 +5-235 =5-2356 _46-36 ~4-35 ^4-26 |456-1256 `46-16 “236 ”356 ‘6-236 —6-36 –6-36 …256-256-256 £4-123 €4-15 ¥4-13456 ¢4-14 §45-234 ©45-14 ®45-1235 ™45-2345 °45-245 •456-256 ×5-236 ÷5-34 ¡45-56-235 ¿45-56-236");

const capital = cells("6"), capitalWord = capital.repeat(2), capitalPassage = capital.repeat(3), capitalEnd = cells("6-3");
const number = cells("3456"), plainLetter = cells("56"), question = cells("236"), closing = cells("356");
const digits = "1234567890", digitLetters = "abcdefghij";

const isUpper = c => c !== c.toLowerCase();
const isLower = c => !isUpper(c) && letterOf(c) !== null;
// A quote after one of these opens, and a question mark needs a sign so that it isn't taken for a quote.
const isStart = before => !before || /[\s([{\-–—\/“‘]/.test(before);

/** The cells of a letter with its accents, or null. */
const letterOf = c => {
  const small = c.toLowerCase();
  if (letters.has(small)) {
    return letters.get(small);
  }

  const [letter, ...marks] = small.normalize("NFD");
  return letters.has(letter) && marks.every(m => accents.has(m)) ? marks.map(m => accents.get(m)).join("") + letters.get(letter) : null;
};

/** Where three or more words in capitals follow each other: the places of the first letter and of the last sign. */
const passages = all => {
  const found = [];
  let words = [], first = -1, last = -1, isCapitals = true;
  const endWord = () => {
    if (!isCapitals) {
      endPassage();
    } else if (first >= 0) {
      words.push([first, last]);
    }

    first = last = -1;
    isCapitals = true;
  };
  const endPassage = () => {
    if (words.length > 2) {
      found.push([words[0][0], words[words.length - 1][1]]);
    }

    words = [];
  };
  all.forEach((c, i) => {
    if (/\s/.test(c)) {
      endWord();
      return;
    }

    if (letterOf(c) !== null) {
      isCapitals = isCapitals && isUpper(c);
      first = first < 0 ? i : first;
    }

    last = i;
  });
  endWord();
  endPassage();
  return found;
};

const toBraille = text => {
  const all = applecat.letters(text);
  const inCapitals = passages(all);
  let out = "", isNumber = false, isWord = false;
  const add = (c, i, passage) => {
    const before = all[i - 1], after = all[i + 1] ?? "";
    const letter = letterOf(c);
    if (letter !== null) {
      if (passage) {
        out += i === passage[0] ? capitalPassage : "";
      } else if (isUpper(c)) {
        const goesOn = isUpper(after) && letterOf(after) !== null;
        out += isWord ? "" : goesOn ? capitalWord : capital;
        isWord = isWord || goesOn;
      } else {
        out += isWord ? capitalEnd : isNumber && digitLetters.includes(c) ? plainLetter : "";
        isWord = false;
      }

      out += letter;
      isNumber = false;
      return;
    }

    isWord = false;
    const digit = digits.indexOf(c);
    if (digit >= 0 || (c === "." && !isNumber && digits.includes(after || " ") && (!before || letterOf(before) === null))) {
      out += (isNumber ? "" : number) + (digit >= 0 ? letters.get(digitLetters[digit]) : signs.get(c));
      isNumber = true;
      return;
    }

    isNumber = isNumber && (c === "." || c === ",");
    if (c === "?") {
      out += (isStart(before) || digits.includes(after || " ") || letterOf(after || " ") !== null ? plainLetter : "") + question;
    } else if (c === '"') {
      out += isStart(before) ? question : closing;
    } else {
      out += signs.get(c) ?? c;
    }
  };
  all.forEach((c, i) => {
    const passage = inCapitals.find(([from, to]) => i >= from && i <= to);
    add(c, i, passage);
    out += i === passage?.[1] ? capitalEnd : "";
  });
  return out;
};

// The longest first, so that a sign of three cells isn't read as three signs.
const readable = [
  ...[...letters].map(([c, braille]) => [braille, c, true]),
  // An apostrophe, a closing single quote and a long dash have cells that something shorter or plainer has too.
  ...[...signs].filter(([c]) => !"’—“”".includes(c)).map(([c, braille]) => [braille, c, false]),
  [cells("6-356"), "’", false],
  [closing, '"', false],
  [plainLetter + question, "?", false],
].sort((a, b) => b[0].length - a[0].length);
const marks = [...accents].map(([mark, braille]) => [braille, mark]);

const fromBraille = text => {
  let out = "", at = 0, isNumber = false, capitals = "";
  const next = list => list.find(([braille]) => text.startsWith(braille, at));
  while (at < text.length) {
    const c = text[at];
    if (isNumber && letters.get(digitLetters[digitOf(c)]) === c) {
      out += digits[digitOf(c)];
      at++;
      continue;
    }

    if (c === number) {
      isNumber = true;
      at++;
      continue;
    }

    let begins = at, accent = "";
    for (let mark = next(marks); mark; mark = next(marks)) {
      accent += mark[1];
      at += mark[0].length;
    }

    const found = next(readable);
    if (found && (!accent || found[2])) {
      const [braille, sign, isLetter] = found;
      const isUp = isLetter && capitals;
      out += ((isUp ? sign.toUpperCase() : sign) + accent).normalize("NFC");
      capitals = capitals === "one" || (capitals === "word" && !isLetter) ? "" : capitals;
      isNumber = isNumber && (sign === "." || sign === ",");
      at += braille.length;
      continue;
    }

    at = begins;
    isNumber = false;
    const sign = [[capitalEnd, ""], [capitalPassage, "all"], [capitalWord, "word"], [capital, "one"]].find(([braille]) => text.startsWith(braille, at));
    if (sign) {
      capitals = sign[1];
      at += sign[0].length;
    } else if (c === question) {
      out += isStart(out[out.length - 1]) ? '"' : "?";
      capitals = capitals === "all" ? capitals : "";
      at++;
    } else {
      // A sign that says a letter is only a letter isn't told. A space ends a word in capitals.
      out += c === plainLetter ? "" : c === "\u2800" ? " " : c;
      capitals = capitals === "all" ? capitals : "";
      at++;
    }
  }

  return out;
};

const digitOf = c => [...digitLetters].findIndex(l => letters.get(l) === c);

// Braille ASCII: the sign for each cell, in the order that Unicode has the cells.
const ascii = " A1B'K2L@CIF/MSP\"E3H9O6R^DJG>NTQ,*5<-U8V.%[$+X!&;:4\\0Z7(_?W]#Y)=";
const toAscii = braille => [...braille].map(c => isCell(c) ? ascii[c.charCodeAt(0) - 0x2800] ?? c : c).join("");
const otherAscii = { "`": "@", "{": "[", "|": "\\", "}": "]", "~": "^" };
const fromAscii = text => [...text].map(c => {
  const place = ascii.indexOf(otherAscii[c] ?? c.toUpperCase());
  return place > 0 ? String.fromCharCode(0x2800 + place) : c;
}).join("");

const dotsOf = c => {
  const value = c.charCodeAt(0) - 0x2800;
  return [1, 2, 3, 4, 5, 6, 7, 8].filter(dot => value >> (dot - 1) & 1).join("");
};
const toDots = braille => braille.split(/\s+/).filter(Boolean)
  .map(word => word.replace(/[^\u2801-\u28FF]+/g, " $& ").replace(/[\u2801-\u28FF]/g, c => dotsOf(c) + " ").trim().replace(/ +/g, " ")).join(", ");

// A cell as the numbers of its dots, which always go up, such as 1345.
const isDots = word => /^(?=\d)1?2?3?4?5?6?7?8?$/.test(word);
const dotWords = text => text.split(/[\s,]+/).filter(Boolean);
const hasDots = text => dotWords(text).some(isDots);

/** Braille cells for the numbers of their dots. A comma stands between words, and what isn't dots stays. */
const fromDots = text => text.split(",").map(word => word.trim().split(/\s+/).filter(Boolean)
  .reduce((all, part) => isDots(part) ? { text: all.text + (all.isText ? " " : "") + cells(part), isText: false }
    : { text: all.text + (all.text ? " " : "") + part, isText: true }, { text: "", isText: false }).text).join(" ");

// People write numbers for other reasons too, so only a message that is nothing but dots is taken for braille by itself.
const isAllDots = text => {
  const words = dotWords(text.replace(/^[^\s\d]\S*[:,]\s+/, ""));
  return words.length > 2 && words.every(isDots) && words.some(word => word.length > 2);
};

/** The braille cells of a message in braille or braille dots, or null when it is neither. */
const cellsOf = text => has(text) ? text : isAllDots(text) ? fromDots(text) : null;

/** What such a message says, or null when it is neither, or when most of it can't be read. */
const readBack = text => {
  const braille = cellsOf(text);
  if (braille === null) {
    return null;
  }

  // Pictures are made of braille cells too. They leave most cells unread.
  const said = fromBraille(braille);
  const count = all => [...all].filter(isCell).length;
  return /[\p{L}\p{N}]/u.test(said) && count(said) * 4 <= count(braille) ? said : null;
};

const has = text => [...text].some(isCell);

const nothing = "There is nothing in it that can be written in braille here";

/** A message in braille in some form, or null when nothing in it became braille. */
const writtenAs = (change, text) => {
  let isAny = false;
  const message = changeMessage(applecat.plain(text), part => {
    const braille = toBraille(part);
    isAny ||= has(braille);
    return change(braille);
  });
  return isAny ? message : null;
};

/** A command that says a message in some way, or tells why it can't. */
const says = (name, about, change) => applecat.command(name, {
  usage: "MESSAGE",
  about,
  run: (text, where) => {
    const braille = writtenAs(change, text);
    return !text ? `Usage: /${name} MESSAGE` : braille ? where.tell(braille) : nothing;
  },
});

says("braille", "Says your message in braille", braille => braille);
says("braille_dots", "Says your message as the numbers of its braille dots", toDots);
says("braille_ascii", "Says your message in braille ASCII, as in braille files", toAscii);

applecat.command("braille_show", {
  usage: "MESSAGE",
  about: "Shows a message in braille and its dots, only to you",
  run: (text, where) => {
    if (!text) {
      return "Usage: /braille_show MESSAGE";
    }

    const braille = writtenAs(same => same, text);
    return braille ? where.print(`${braille}, dots ${writtenAs(toDots, text)}`) : nothing;
  },
});

applecat.command("unbraille", {
  usage: "[-ascii] [BRAILLE]",
  about: "Shows what braille or the numbers of its dots say, only to you. Without any, it reads the newest message in braille here",
  run: (text, where) => {
    const [, isAscii, rest] = applecat.plain(text).match(/^(-ascii(?:\s+|$))?([^]*)$/i);
    if (isAscii) {
      return rest ? where.print(fromBraille(fromAscii(rest))) : "Usage: /unbraille -ascii BRAILLE";
    }

    if (rest) {
      return has(rest) ? where.print(fromBraille(rest)) : hasDots(rest) ? where.print(fromBraille(fromDots(rest))) : "That has no braille in it. For braille ASCII, type /unbraille -ascii and then the text";
    }

    // The user asked for it, so it comes out as far as it can be read.
    const line = where.lines(200).filter(l => l.sender && cellsOf(applecat.plain(l.text)) !== null).pop();
    return line ? where.print(`${line.sender}: ${fromBraille(cellsOf(applecat.plain(line.text)))}`) : "There is no message in braille here";
  },
});

applecat.on("message", ({ where, sender, text, isOwn, isHistory, kind }) => {
  if (!translate.value || !where || !sender || isOwn || isHistory || !["message", "action"].includes(kind)) {
    return;
  }

  const said = readBack(applecat.plain(text));
  if (said !== null) {
    // After the message itself, which stays as it is.
    applecat.after(0, () => where.print(`${sender.name}'s braille says: ${said}`));
  }
});

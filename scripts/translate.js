// Translate what you can't read, through a LibreTranslate server that you choose
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
//
// Messages in letters that your language doesn't use are sent to the server, and their translation is
// shown below them. There is no server until you choose one: whoever runs it can read what is sent.
// What is encrypted is never sent.

const why = mistake => mistake?.message ?? String(mistake);
const server = applecat.setting("server", { about: "LibreTranslate server, such as https://translate.example.org" });
const key = applecat.setting("api_key", { about: "API key, if the server wants one", secret: true });
const language = applecat.setting("language", { about: "Your language, as a code such as en or de", default: "en" });
const isOn = applecat.setting("automatic", { about: "Translate messages as they come", default: true });
const sameLetters = applecat.setting("same_letters", { about: "Also languages written with the letters of yours, which asks the server much more often", default: false });

const longest = 500;
const alphabets = {
  Cyrillic: /[\u0400-\u052f]/g, Greek: /[\u0370-\u03ff\u1f00-\u1fff]/g, Hebrew: /[\u0590-\u05ff]/g, Arabic: /[\u0600-\u06ff\u0750-\u077f]/g,
  Devanagari: /[\u0900-\u097f]/g, Bengali: /[\u0980-\u09ff]/g, Tamil: /[\u0b80-\u0bff]/g, Thai: /[\u0e00-\u0e7f]/g,
  Hangul: /[\u1100-\u11ff\uac00-\ud7af]/g, Chinese: /[\u3400-\u9fff]/g, Japanese: /[\u3040-\u30ff\u3400-\u9fff]/g,
  Latin: /[a-z\u00c0-\u024f\u1e00-\u1eff]/gi,
};
const others = {
  ru: "Cyrillic", uk: "Cyrillic", be: "Cyrillic", bg: "Cyrillic", sr: "Cyrillic", mk: "Cyrillic", kk: "Cyrillic", ky: "Cyrillic", mn: "Cyrillic", tg: "Cyrillic",
  el: "Greek", he: "Hebrew", yi: "Hebrew", ar: "Arabic", fa: "Arabic", ur: "Arabic", ps: "Arabic", ckb: "Arabic",
  hi: "Devanagari", mr: "Devanagari", ne: "Devanagari", sa: "Devanagari", bn: "Bengali", as: "Bengali", ta: "Tamil", th: "Thai",
  ko: "Hangul", zh: "Chinese", yue: "Chinese", ja: "Japanese",
};
const english = new Set("the and you are for that this with have not but was what your from they will just like its here there when then how why who yeah lol".split(" "));

const mine = () => language.value.toLowerCase().split("-")[0];
const isForeign = text => {
  const letters = text.replace(/[\s\d\p{P}\p{S}]/gu, "").length;
  if (letters * 2 < text.length || letters < 2) {
    return false;
  }

  const own = (text.match(alphabets[others[mine()] ?? "Latin"]) ?? []).length;
  return (letters - own) / letters >= 0.4
    || sameLetters.value && text !== text.toUpperCase() && !(mine() === "en" && text.toLowerCase().split(/[^a-z]+/).some(w => english.has(w)));
};

const translate = async text => {
  const answer = await fetch(`${server.value.trim().replace(/\/+(translate\/*)?$/, "")}/translate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ q: text, source: "auto", target: language.value, format: "text", ...(key.value && { api_key: key.value }) }),
  });
  if (!answer.ok) {
    let said = "";
    try {
      said = (await answer.json()).error;
    } catch {
      // Not from LibreTranslate itself.
    }

    throw new Error(said || `the server answered ${answer.status}`);
  }

  const { translatedText, detectedLanguage } = await answer.json();
  return { text: translatedText, from: detectedLanguage?.language ?? "?", sureness: detectedLanguage?.confidence ?? 100 };
};

// A server that is away is told of once, not with every message.
let hasFailed = false;
const recent = [];

const show = async (where, nick, text) => {
  try {
    const found = await translate(text);
    hasFailed = false;

    // Slang in one's own language is often taken for another, and comes back with most words the same.
    const before = new Set(text.toLowerCase().split(/\s+/));
    const words = found.text.toLowerCase().split(/\s+/);
    if (found.from !== mine() && found.sureness >= 50 && words.filter(w => before.has(w)).length * 2 < words.length) {
      where.print(`${nick}, from ${found.from}: ${found.text}`);
    }
  } catch (mistake) {
    if (!hasFailed) {
      hasFailed = true;
      where.print(`Translating failed: ${why(mistake)}`, { isError: true });
    }
  }
};

applecat.on("message", ({ where, sender, text, isOwn, isHistory }) => {
  text = applecat.plain(text).trim();
  if (!server.value || !isOn.value || isOwn || isHistory || !where || text.length > longest || /^https?:/i.test(text) || !isForeign(text)) {
    return;
  }

  const once = `${where.network.name}/${where.name}/${text}`;
  if (!recent.includes(once)) {
    recent.push(once);
    recent.splice(0, recent.length - 24);
    applecat.after(0, () => show(where, sender.name, text));
  }
});

applecat.command("tr", {
  usage: "TEXT",
  about: "Translates a text into your language and shows it to you",
  async run(text, where) {
    if (!text) {
      return "Usage: /tr TEXT";
    }

    if (!server.value) {
      return "Choose a LibreTranslate server first, on this script's page in the settings";
    }

    try {
      const found = await translate(text);
      where.print(`From ${found.from}: ${found.text}`);
    } catch (mistake) {
      return `Translating failed: ${why(mistake)}`;
    }
  },
});

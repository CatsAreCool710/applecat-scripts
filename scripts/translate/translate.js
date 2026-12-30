// Translate what you can't read, through a LibreTranslate server that you choose
// @version 1.1.1
// @change 1.1.1 Explains when the site sends something else than an answer
// @change 1.1.0 /help script translate tells how to use it, with examples of its commands and settings
// @change 1.0.4 Asks whether the server that is saved now gets your key, and tells you its address, so a key that you type while you change the server doesn't go to the old one
// @change 1.0.4 Forgets what still waited as soon as you turn translating off or choose another server, also when you turn it on again right away
// @change 1.0.3 The server's key only goes to the server that you gave it for, and not to one that you choose later or to where a server leads
// @change 1.0.3 The key is only sent over https, or to this computer itself
// @change 1.0.2 Sends nothing that still waited once you turn translating off or choose another server
// @change 1.0.2 /tr signin asks for the server's key, if it wants one, and /tr signout deletes it
// @change 1.0.1 Translates the first message of a new private chat too, and goes on after a failure
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Look things up
// @apps gui cli
//
// Messages in letters that your language doesn't use are sent to the server, and their translation is
// shown below them, from channels and private chats alike. There is no server until you choose one:
// whoever runs it can read what is sent. Encrypted conversations are never sent.

applecat.help(`
Choose a server first. Whoever runs it can read what is sent there: what you give to /tr, and messages in letters that your language doesn't use, from channels and private chats. Nothing is sent from encrypted conversations.
Only you see the translations. Messages of more than 500 letters aren't translated by themselves.
- \`/set translate.server https://translate.example.org\`: chooses the server
- \`/set translate.language de\`: translates into German
- \`/tr bonjour tout le monde\`: shows you what that means
- \`/set translate.automatic off\`: sends only what you give to /tr
- \`/set translate.same_letters on\`: translates French too when your language is English, for example

## /tr
It needs a server: \`/set translate.server\` and its address chooses one. The text is sent there. Only you see the translation.
- \`/tr bonjour tout le monde\`: shows you what that means
- \`/tr signin\`: asks for the API key, if your server wants one, and then whether it is for the server that is saved now
- \`/tr signout\`: deletes the key

## server
A new server doesn't get the key that you gave for another. /tr signin takes one for it.
- \`/set translate.server https://translate.example.org\`: sends texts there
- \`/set -clear translate.server\`: sends nothing any more

## language
- \`/set translate.language de\`: translates into German

## api_key
Only the server that you gave it for gets it, over https or on this computer.
- \`/tr signin\`: asks for it
- \`/tr signout\`: deletes it
`);

const why = mistake => mistake?.message ?? String(mistake);
const server = applecat.setting("server", { about: "LibreTranslate server, such as https://translate.example.org" });
const key = applecat.key("LibreTranslate", { optional: true, command: "tr", about: "Only some servers want one. Whoever runs yours can give it to you. If you are changing the server, save its address first." });
const language = applecat.setting("language", { about: "Your language, as a code such as en or de", default: "en" });
const isOn = applecat.setting("automatic", { about: "Translate messages as they come", default: true });
const sameLetters = applecat.setting("same_letters", { about: "Also languages written with the letters of yours, which asks the server much more often", default: false });

// A key belongs to the server that it was given for, and goes nowhere else: not to one that is chosen
// later, not to where that leads, and not unencrypted, except to this computer itself. A key can be given
// while the address is still being changed, so the user says whether the saved one gets it.
const siteOf = address => {
  const [, scheme, host] = /^(https?):\/\/(?:[^\/?#\\]*@)?([^\/?#\\]+)/i.exec(address.trim()) ?? [];
  return host ? `${scheme}://${host}`.toLowerCase() : "";
};
const isSafe = site => site.startsWith("https://") || /^http:\/\/(?:localhost|127(?:\.\d+){3}|\[::1\])(?::\d+)?$/.test(site);
let isAsking = false;
let declined = null;
// False when the user just said no.
const askSite = async () => {
  const [given, site] = [key.value, siteOf(server.value)];
  if (isAsking || !given || !isSafe(site) || store.get("key_site") || declined === site) {
    return true;
  }

  isAsking = true;
  try {
    const isFor = await applecat.confirm("Where does the API key go?", `The server that is saved now is ${site}. Do you want to send your API key there with every text to translate? If you are changing the address, choose Cancel and save the new one. You are asked again then.`, "Send it there");
    if (key.value === given && siteOf(server.value) === site) {
      declined = isFor ? null : site;
      if (isFor) {
        store.set("key_site", site);
      }
    }

    return isFor;
  } finally {
    isAsking = false;
  }
};
applecat.on("settingChanged", e => {
  if (e.name === "api_key") {
    store.remove("key_site");
    declined = null;
  }

  // What waited was for the server that was chosen then, and for nobody once translating is off.
  if (e.name === "server" || !isOn.value) {
    waiting.length = 0;
  }

  applecat.after(0, askSite);
});
const keyNow = () => {
  const site = siteOf(server.value);
  const its = store.get("key_site");
  return !key.value ? { why: key.missing }
    : !isSafe(site) ? { why: "The API key is only sent to an address with https" }
    : !its ? { why: `The API key wasn't sent, because you haven't said that it is for ${site}. /tr signin asks again` }
    : its !== site ? { why: "The API key is for another server, so this one didn't get it. /tr signin takes one for this server" }
    : { value: key.value, why: key.refused };
};

const longest = 500;

// One at a time, and not in a hurry: a busy channel must not flood the server.
const pause = 1.5;
const most = 10;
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
  const its = keyNow();
  const answer = await fetch(`${server.value.trim().replace(/\/+(translate\/*)?$/, "")}/translate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ q: text, source: "auto", target: language.value, format: "text", ...(its.value && { api_key: its.value }) }),
    redirect: its.value ? "manual" : "follow",
  });
  if (!answer.ok) {
    if (answer.status === 401 || answer.status === 403) {
      throw new Error(its.why);
    }

    if (answer.status >= 300 && answer.status < 400) {
      throw new Error("the server leads to another address, which doesn't get your API key. Choose that one in the settings if you trust it");
    }

    let said = "";
    try {
      said = (await answer.json()).error;
    } catch {
      // Not from LibreTranslate itself.
    }

    throw new Error(said || `the server answered ${answer.status}`);
  }

  const { translatedText, detectedLanguage } = await answer.json().catch(() => null) ?? {};
  if (typeof translatedText !== "string" || !translatedText.trim()
      || (detectedLanguage?.language != null && typeof detectedLanguage.language !== "string")
      || (detectedLanguage?.confidence != null && !Number.isFinite(detectedLanguage.confidence))) {
    throw new Error("the site sent something else instead of a translation");
  }

  return { text: translatedText, from: detectedLanguage?.language ?? "?", sureness: detectedLanguage?.confidence ?? 100 };
};

// A server that is away is told of once, not with every message.
let hasFailed = false;
const recent = [];
const waiting = [];
let isBusy = false;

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

const next = async () => {
  const wanted = waiting.splice(0).filter(w => isOn.value && w.server === server.value);
  const one = wanted.shift();
  waiting.push(...wanted);
  if (!one) {
    isBusy = false;
    return;
  }

  isBusy = true;
  try {
    await show(one.where, one.nick, one.text);
  } finally {
    applecat.after(pause, next);
  }
};

applecat.on("line", ({ where, line }) => {
  const text = applecat.plain(line.text).trim();
  if (!server.value || !isOn.value || !["message", "action"].includes(line.kind) || line.isOwn || line.isHistory || line.isEncrypted || where.isEncrypted || text.length > longest || /^https?:/i.test(text) || !isForeign(text)) {
    return;
  }

  const once = `${where.key}/${text}`;
  if (!recent.includes(once)) {
    recent.push(once);
    recent.splice(0, recent.length - 24);

    // When too many come at once, the oldest are the ones that nobody waits for any more.
    waiting.push({ where, nick: line.sender, text, server: server.value });
    waiting.splice(0, waiting.length - most);
    if (!isBusy) {
      isBusy = true;
      applecat.after(0, next);
    }
  }
});

applecat.command("tr", {
  usage: "TEXT, signin or signout",
  about: "Translates a text into your language and shows it to you",
  async run(text, where) {
    if (!text) {
      return "Usage: /tr TEXT";
    }

    if (where.isEncrypted) {
      return "Nothing is sent to a server from an encrypted conversation";
    }

    if (!server.value) {
      return "Choose a LibreTranslate server first, on this script's page in the settings";
    }

    try {
      if (!await askSite()) {
        return `Nothing was translated. ${keyNow().why}`;
      }

      const found = await translate(text);
      where.print(`From ${found.from}: ${found.text}`);
    } catch (mistake) {
      return `Translating failed: ${why(mistake)}`;
    }
  },
});

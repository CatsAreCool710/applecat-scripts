// Upload a picture and share its link, with /img and /imgme
// @version 1.0.4
// @change 1.0.4 Asks whether the site that is saved now gets your key, and tells you its address, so a key that you type while you change the address doesn't go to the old one
// @change 1.0.4 Only says what the site answers when it is a link
// @change 1.0.4 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.3 The site's key only goes to the site that you gave it for, and not to one that you choose later or to where a site leads
// @change 1.0.3 The key is only sent over https, or to this computer itself, and /img says when you upload as a guest because of that
// @change 1.0.2 /img signin asks for the site's key, and /img signout deletes it
// @change 1.0.1 Works in direct chats
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 2
// @group Useful
// @apps gui cli
//
// It works with sites that run Paste (phpaste.sourceforge.io). Anyone with the link can see the
// picture. The site is asked to take out where and when it was made.

const why = mistake => mistake?.message ?? String(mistake);
const address = applecat.setting("address", { about: "Upload address", default: "https://pastebin.cloud/api.php?action=upload" });
const field = applecat.setting("field", { about: "Name of the form's file field", default: "file" });
const key = applecat.key("Paste", { optional: true, command: "img", about: "Without one you upload as a guest. Your account on the site has it. If you are changing the upload address, save it first." });

// A key belongs to the site that it was given for, and goes nowhere else: not to one that is chosen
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
  const [given, site] = [key.value, siteOf(address.value)];
  if (isAsking || !given || !isSafe(site) || store.get("key_site") || declined === site) {
    return true;
  }

  isAsking = true;
  try {
    const isFor = await applecat.confirm("Where does the API key go?", `The upload address that is saved now is ${site}. Do you want to send your API key there with every upload? If you are changing the address, choose Cancel and save the new one. You are asked again then.`, "Send it there");
    if (key.value === given && siteOf(address.value) === site) {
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

  applecat.after(0, askSite);
});
const keyNow = () => {
  const site = siteOf(address.value);
  const its = store.get("key_site");
  return !key.value ? { why: key.missing }
    : !isSafe(site) ? { why: "The API key is only sent to an address with https" }
    : !its ? { why: `The API key wasn't sent, because you haven't said that it is for ${site}. /img signin asks again` }
    : its !== site ? { why: "The API key is for another site, so this one didn't get it. /img signin takes one for this site" }
    : { value: key.value, why: key.refused };
};

const upload = async (path, where, isShared) => {
  path = path.replace(/^"(.*)"$/, "$1") || await applecat.pickFile({ title: "Choose a picture", types: ["png", "jpg", "jpeg", "gif", "webp", "avif"] });
  if (!path) {
    return;
  }

  if (!await askSite()) {
    return `Nothing was uploaded. ${keyNow().why}`;
  }

  applecat.speak("Uploading");
  try {
    const its = keyNow();
    const answer = await fetch(address.value, {
      method: "POST",
      headers: its.value ? { Authorization: `Bearer ${its.value}` } : {},
      form: { strip_exif: "1", [field.value]: { path } },
      redirect: its.value ? "manual" : "follow",
    });
    const text = await answer.text();
    let said = {};
    try {
      said = JSON.parse(text);
    } catch {
      // A page for people, as when the address is wrong.
    }

    const link = said?.upload?.file;
    if (!answer.ok || !link) {
      return answer.status === 401 ? its.why
        : answer.status >= 300 && answer.status < 400 ? "The upload failed: the site leads to another address, which doesn't get your API key. Put that one in the settings if you trust it"
        : `The upload failed: ${said?.error ?? `the site answered ${answer.status}`}`;
    }

    // It is said to others, so it has to be a link and nothing else.
    if (typeof link !== "string" || !/^https?:\/\/[^\s\p{C}]{1,2000}$/iu.test(link)) {
      return "The upload failed: the site answered with something that isn't a link";
    }

    if (key.value && !its.value) {
      where.print(`Uploaded as a guest. ${its.why}`);
    }

    return isShared ? where.say(link) : where.print(link);
  } catch (mistake) {
    return `The upload failed: ${why(mistake)}`;
  }
};

applecat.command("img", {
  usage: "[FILE, signin or signout]",
  about: "Uploads a picture and says its link here",
  run: (path, where) => ["channel", "chat", "direct"].includes(where.kind) ? upload(path, where, true) : "Use /img in a channel or private chat, or /imgme here",
});
applecat.command("imgme", { usage: "[FILE]", about: "Uploads a picture and shows only you its link", run: (path, where) => upload(path, where, false) });

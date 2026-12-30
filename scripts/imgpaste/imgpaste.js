// Upload a picture and share its link, with /img and /imgme
// @version 1.1.1
// @change 1.1.1 Shows you the link when the message with it couldn't be sent
// @change 1.1.0 /help script imgpaste tells how to use it, with examples of its commands and settings
// @change 1.0.4 Asks whether the site that is saved now gets your key, and tells you its address, so a key that you type while you change the address doesn't go to the old one
// @change 1.0.4 Only says what the site answers when it is a link
// @change 1.0.4 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.3 The site's key only goes to the site that you gave it for, and not to one that you choose later or to where a site leads
// @change 1.0.3 The key is only sent over https, or to this computer itself, and /img says when you upload as a guest because of that
// @change 1.0.2 /img signin asks for the site's key, and /img signout deletes it
// @change 1.0.1 Works in direct chats
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Writing and sending
// @apps gui cli
//
// It works with sites that run Paste (phpaste.sourceforge.io). Anyone with the link can see the
// picture. The site is asked to take out where and when it was made.

applecat.help(`
The picture goes to pastebin.cloud, unless you choose another site that runs Paste (phpaste.sourceforge.io). Anyone with the link can see it. The site is asked to take out where and when it was made.
Without an API key you upload as a guest.
- \`/img\`: asks for a picture, uploads it and says its link here
- \`/imgme\`: does the same, but shows the link only to you
- \`/img signin\`: asks for the API key of your account on the site
- \`/set imgpaste.address https://paste.example.org/api.php?action=upload\`: uploads to another site
See: upload, paste

## /img
It says the link in channels and private chats. Elsewhere, use /imgme.
- \`/img\`: asks for a picture, uploads it and says its link here
- \`/img C:\\Users\\ann\\Pictures\\cat.jpg\`: uploads that one
- \`/img signin\`: asks for the API key of your account on the site, and then whether it is for the address that is saved now
- \`/img signout\`: deletes the key

## /imgme
Anyone who gets the link from you can see the picture.
- \`/imgme\`: asks for a picture, uploads it and shows you its link
- \`/imgme C:\\Users\\ann\\Pictures\\cat.jpg\`: uploads that one

## address
A new site doesn't get the key that you gave for another. /img signin takes one for it.
- \`/set imgpaste.address https://paste.example.org/api.php?action=upload\`: uploads to another site that runs Paste
- \`/set -default imgpaste.address\`: uploads to pastebin.cloud again

## field
It is what the site calls the file that it gets. Only change it when the site says so.
- \`/set imgpaste.field picture\`: for a site that calls it picture
- \`/set -default imgpaste.field\`: calls it file again

## api_key
Only the site that you gave it for gets it, over https or on this computer.
- \`/img signin\`: asks for it
- \`/img signout\`: deletes it
`);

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

    if (!isShared) {
      return where.print(link);
    }

    const sent = await where.say(link);
    if (!sent) {
      where.print(`The link wasn't sent: ${link}`);
    }

    return sent;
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

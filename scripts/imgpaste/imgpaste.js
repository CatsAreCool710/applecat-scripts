// Upload a picture and share its link, with /img and /imgme
// @version 1.0.1
// @change 1.0.1 Works in direct chats
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Useful
//
// It works with sites that run Paste (phpaste.sourceforge.io). Anyone with the link can see the
// picture. The site is asked to take out where and when it was made.

const why = mistake => mistake?.message ?? String(mistake);
const address = applecat.setting("address", { about: "Upload address", default: "https://pastebin.cloud/api.php?action=upload" });
const field = applecat.setting("field", { about: "Name of the form's file field", default: "file" });
const key = applecat.setting("api_key", { about: "API key. Without one you upload as a guest", secret: true });

const upload = async (path, where, isShared) => {
  path = path.replace(/^"(.*)"$/, "$1") || await applecat.pickFile({ title: "Choose a picture", types: ["png", "jpg", "jpeg", "gif", "webp", "avif"] });
  if (!path) {
    return;
  }

  applecat.speak("Uploading");
  try {
    const answer = await fetch(address.value, {
      method: "POST",
      headers: key.value ? { Authorization: `Bearer ${key.value}` } : {},
      form: { strip_exif: "1", [field.value]: { path } },
    });
    const text = await answer.text();
    let said = {};
    try {
      said = JSON.parse(text);
    } catch {
      // A page for people, as when the address is wrong.
    }

    const link = said.upload?.file;
    if (!answer.ok || !link) {
      return answer.status === 401 ? "The site wants an API key. It goes in this script's page in the settings"
        : `The upload failed: ${said.error ?? `the site answered ${answer.status}`}`;
    }

    isShared ? where.tell(link) : where.print(link);
  } catch (mistake) {
    return `The upload failed: ${why(mistake)}`;
  }
};

applecat.command("img", {
  usage: "[FILE]",
  about: "Uploads a picture and says its link here",
  run: (path, where) => ["channel", "chat", "direct"].includes(where.kind) ? upload(path, where, true) : "Use /img in a channel or private chat, or /imgme here",
});
applecat.command("imgme", { usage: "[FILE]", about: "Uploads a picture and shows only you its link", run: (path, where) => upload(path, where, false) });

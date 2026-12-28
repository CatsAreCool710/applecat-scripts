// Work out the hash of a text with /hash, or make a random id with /uuid
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Useful
// @apps gui cli
// @needs 0.1.0, API 8

const kinds = ["md5", "sha1", "sha256", "sha384", "sha512"];

// Only you see the answer, unless you ask to send it.
const answer = (text, where, isSent) => isSent ? where.tell(text) : where.print(text);

const takeSend = text => {
  const [, first, rest] = /^(\S*)\s*(.*)$/s.exec(text);
  return first.toLowerCase() === "-send" ? [true, rest] : [false, text];
};

applecat.command("hash", {
  usage: "[-send] [KIND] TEXT",
  about: "Works out the hash of a text. The kind is md5, sha1, sha256, sha384 or sha512, and sha256 when you name none. Only you see it, unless you add -send",
  complete: words => words.length === 1 ? ["-send", ...kinds] : words.length === 2 && words[0].toLowerCase() === "-send" ? kinds : [],
  run(typed, where) {
    const [isSent, text] = takeSend(typed);
    const [, first, rest] = /^(\S*)\s?(.*)$/s.exec(text);
    const kind = kinds.find(k => k === first.toLowerCase().replace("-", ""));
    const wanted = kind ? rest : text;
    if (!wanted) {
      return "Usage: /hash [-send] [KIND] TEXT, such as /hash md5 hello";
    }

    return answer(`${kind ?? "sha256"}: ${applecat.hash(kind ?? "sha256", wanted)}`, where, isSent);
  },
});

applecat.command("uuid", {
  usage: "[-send]",
  about: "Makes a new random id, such as 3f1c2f0e-8a55-4c1e-9d55-0f2f5d0a7c11. Only you see it, unless you add -send",
  complete: words => words.length === 1 ? ["-send"] : [],
  run(typed, where) {
    const [isSent, rest] = takeSend(typed);
    return rest ? "Usage: /uuid [-send]" : answer(applecat.uuid(), where, isSent);
  },
});

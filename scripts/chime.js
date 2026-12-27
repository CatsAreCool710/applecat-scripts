// Give someone a sound of their own, with /chime
// @version 1.0.0
// @author Apple
// @license GPL-3.0-or-later
// @group Useful
//
// It plays when they say something, in place of the usual sound of a message. The sound of a mention
// still plays too. Which conversations have sounds, how loud they are and Do not disturb are as in
// AppleCat's settings. A channel that you muted by itself is the exception: people with a sound are
// heard there.

const sounds = store.get("sounds", {});
const keyOf = (network, nick) => `${network.name}/${nick}`.toLowerCase();
const nameOf = path => path.split(/[\\\/]/).at(-1);
const kinds = ["wav", "mp3", "ogg", "flac", "m4a"];
let playedAt = 0;

// False when it stays silent, such as when many come at once.
const play = (key, nick) => {
  try {
    return applecat.play(sounds[key], `${nick} said something`);
  } catch {
    applecat.print(`The sound of ${nick} couldn't be played: ${sounds[key]}. /chime ${nick} chooses another`, { isError: true });
    return false;
  }
};

applecat.on("showing", ({ where, line }) => {
  playedAt = 0;
  const key = keyOf(where.network, line.sender);
  const isHeard = where.isCurrent || where.kind === "chat" || applecat.get("sound_conversations") === "all";
  if (!line.isHistory && isHeard && Object.hasOwn(sounds, key) && play(key, line.sender)) {
    playedAt = Date.now();
  }
});

// The usual sound of the same message comes right after.
applecat.on("sound", ({ sound }) => !(["message", "action", "notice", "private"].includes(sound) && Date.now() - playedAt < 200));

applecat.command("chime", {
  usage: "[NICK [FILE], or -remove NICK]",
  about: "Gives someone a sound of their own, from a file that you choose. Alone, it lists who has one",
  complete: (ws, where) => ws.length === 1 || ws[0] === "-remove" ? where.people.map(p => p.nick) : null,
  async run(text, where) {
    const { network } = where;
    if (!text) {
      const start = `${network.name}/`.toLowerCase();
      const found = Object.keys(sounds).filter(k => k.startsWith(start)).sort();
      found.forEach(k => where.print(`${k.slice(start.length)}: ${nameOf(sounds[k])}`));
      return found.length > 0 || "Nobody has a sound of their own here. /chime NICK gives them one";
    }

    const [, isRemoved, nick, path] = /^(-remove\s+)?(\S+)(?:\s+(.+))?$/i.exec(text) ?? [];
    if (!nick || nick.startsWith("-") || (isRemoved && path)) {
      return "Usage: /chime NICK, /chime NICK FILE, or /chime -remove NICK";
    }

    const key = keyOf(network, nick);
    if (isRemoved) {
      if (!Object.hasOwn(sounds, key)) {
        return `${nick} has no sound`;
      }

      delete sounds[key];
      store.set("sounds", sounds);
      where.print(`${nick} has the usual sound again`);
      return;
    }

    const file = path?.replace(/^"(.*)"$/, "$1") ?? await applecat.pickFile({ title: `A sound for ${nick}`, types: kinds });
    if (!file) {
      return "No sound was chosen";
    }

    if (!kinds.includes(file.split(".").at(-1).toLowerCase())) {
      return `A sound is a file that ends in ${kinds.join(", ")}`;
    }

    if (!await files.exists(file)) {
      return `There is no file ${file}`;
    }

    sounds[key] = file;
    store.set("sounds", sounds);
    where.print(`${nick} has the sound ${nameOf(file)}`);
    play(key, nick);
  },
});

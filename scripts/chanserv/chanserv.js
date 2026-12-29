// Get and give op and voice through ChanServ with short commands: /cop, /cdeop, /cvoice and /cdevoice
// @version 1.1.0
// @change 1.1.0 /help script chanserv tells how to use it, with examples of its commands
// @change 1.0.1 Says so when you name more than 10 people, instead of leaving out the rest
// @change 1.0.1 An alias or other command that uses it stops when the message couldn't be sent
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Channel tools
// @apps gui cli
//
// ChanServ does it for those who are on the channel's access list, also when they aren't op now.

applecat.help(`
They work in a channel, on networks that have ChanServ. It gets a private message from you for each person, such as OP #cats ann, and does it if the channel's access list lets you. You don't have to be op at the time. Up to 10 people go at once.
- \`/cop\`: gives you op in this channel
- \`/cvoice ann bob\`: gives ann and bob voice
- \`/bind Ctrl+Shift+F8 /cop\`: gives you op with a key
See: cs, op, voice

## /cop
It works when the channel's access list lets you, also when you aren't op now.
- \`/cop\`: gives you op
- \`/cop ann bob\`: gives ann and bob op

## /cdeop
It works when the channel's access list lets you, also when you aren't op now.
- \`/cdeop\`: takes your own op away
- \`/cdeop ann\`: takes it from ann

## /cvoice
It works when the channel's access list lets you, also when you aren't op now.
- \`/cvoice\`: gives you voice
- \`/cvoice ann bob\`: gives ann and bob voice

## /cdevoice
It works when the channel's access list lets you, also when you aren't op now.
- \`/cdevoice\`: takes your own voice away
- \`/cdevoice ann\`: takes it from ann
`);

const jobs = {
  cop: ["OP", "gives you op"],
  cdeop: ["DEOP", "takes your op away"],
  cvoice: ["VOICE", "gives you voice"],
  cdevoice: ["DEVOICE", "takes your voice away"],
};

// More at once could get you disconnected for flooding.
const most = 10;

for (const [name, [word, does]] of Object.entries(jobs)) {
  applecat.command(name, {
    usage: "[NICK…]",
    about: `Has ChanServ do it: ${does}, or does so for the people you name`,
    complete: (words, where) => where.people.map(p => p.nick),
    async run(text, where) {
      if (where.kind !== "channel") {
        return `Use /${name} in a channel`;
      }

      const nicks = text.split(/[\s,]+/).filter(n => n);
      if (nicks.length > most) {
        return `/${name} takes up to ${most} nicks at once, and you gave ${nicks.length}. ChanServ wasn't asked`;
      }

      for (const nick of nicks.length > 0 ? nicks : [where.network.nick]) {
        if (await where.network.say("ChanServ", `${word} ${where.name} ${nick}`) === false) {
          return false;
        }
      }
    },
  });
}

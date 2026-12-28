// Get and give op and voice through ChanServ with short commands: /cop, /cdeop, /cvoice and /cdevoice
// @version 1.0.1
// @change 1.0.1 Says so when you name more than 10 people, instead of leaving out the rest
// @change 1.0.1 An alias or other command that uses it stops when the message couldn't be sent
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group For channels
// @apps gui cli
//
// ChanServ does it for those who are on the channel's access list, also when they aren't op now.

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

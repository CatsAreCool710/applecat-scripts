// Get and give op and voice through ChanServ with short commands: /cop, /cdeop, /cvoice and /cdevoice
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group For channels
//
// ChanServ does it for those who are on the channel's access list, also when they aren't op now.

const jobs = {
  cop: ["OP", "gives you op"],
  cdeop: ["DEOP", "takes your op away"],
  cvoice: ["VOICE", "gives you voice"],
  cdevoice: ["DEVOICE", "takes your voice away"],
};

for (const [name, [word, does]] of Object.entries(jobs)) {
  applecat.command(name, {
    usage: "[NICK…]",
    about: `Has ChanServ do it: ${does}, or does so for the people you name`,
    complete: (words, where) => where.people.map(p => p.nick),
    run(text, where) {
      if (where.kind !== "channel") {
        return `Use /${name} in a channel`;
      }

      const nicks = text.split(/[\s,]+/).filter(n => n);
      for (const nick of nicks.length > 0 ? nicks.slice(0, 10) : [where.network.nick]) {
        where.run(`/cs ${word} ${where.name} ${nick}`);
      }
    },
  });
}

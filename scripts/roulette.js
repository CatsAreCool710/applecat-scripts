// Six chambers and one bullet, with /roulette. Nobody is kicked
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Games

// Games and lists are kept for each channel of each network.
const placeOf = where => `${where.network.name}/${where.name}`.toLowerCase();
const guns = new Map();
const spun = () => ({ bullet: 1 + Math.floor(Math.random() * 6), pulled: 0 });

applecat.command("roulette", {
  usage: "[spin]",
  about: "Pulls the trigger, or spins the cylinder for a new start",
  run(text, where) {
    const nick = where.network.nick;
    const place = placeOf(where);
    if (text.toLowerCase() === "spin") {
      guns.set(place, spun());
      where.tell(`${nick} spins the cylinder: one bullet, six chambers.`);
      return;
    }

    const gun = guns.get(place) ?? spun();
    guns.set(place, gun);
    if (++gun.pulled === gun.bullet) {
      guns.delete(place);
      where.tell(`BANG! ${nick} is out. The cylinder is spun for the next player.`);
    } else {
      where.tell(`Click. ${nick} lives, chamber ${gun.pulled} of 6.`);
    }
  },
});

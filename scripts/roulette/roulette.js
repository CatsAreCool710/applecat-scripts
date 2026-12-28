// Six chambers and one bullet, with /roulette. Nobody is kicked
// @version 1.0.2
// @change 1.0.2 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.1 Keeps networks apart by themselves and not by their names
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 2
// @group Games
// @apps gui cli

// Games and lists are kept for each channel of each network.
const placeOf = where => where.key;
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
      return where.tell(`${nick} spins the cylinder: one bullet, six chambers.`);
    }

    const gun = guns.get(place) ?? spun();
    guns.set(place, gun);
    if (++gun.pulled === gun.bullet) {
      guns.delete(place);
      return where.tell(`BANG! ${nick} is out. The cylinder is spun for the next player.`);
    }

    return where.tell(`Click. ${nick} lives, chamber ${gun.pulled} of 6.`);
  },
});

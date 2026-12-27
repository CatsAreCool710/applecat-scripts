// Get a reminder with /remind 20 take the pizza out
// @version 1.0.1
// @change 1.0.1 Comes on time when the computer was asleep in between
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Useful
//
// Reminders are kept when AppleCat is closed. One whose time has passed comes when it starts again.

const units = { m: 60_000, h: 3_600_000, d: 86_400_000 };
let waiting = store.get("waiting", []);

const tell = reminder => {
  waiting = waiting.filter(w => w !== reminder);
  store.set("waiting", waiting);
  const network = applecat.network(reminder.network);
  const where = network?.find(reminder.where) ?? network?.server ?? applecat.current;
  where?.print(`Reminder: ${reminder.what}`, { speak: true, notify: true });
};
// A timer stands still while the computer sleeps, so the clock is looked at every minute.
const start = reminder => {
  const left = (reminder.at - Date.now()) / 1000;
  applecat.after(Math.max(1, Math.min(60, left)), () => reminder.at - Date.now() < 1000 ? tell(reminder) : start(reminder));
};

// Those from before AppleCat was closed.
waiting.forEach(start);

applecat.command("remind", {
  usage: "TIME WHAT",
  about: "Reminds you of something after some minutes, or a time such as 2h or 1d. Alone, it lists your reminders",
  run(text, where) {
    if (!text) {
      waiting.forEach(w => where.print(`${new Date(w.at).toLocaleString()}: ${w.what}`));
      return waiting.length > 0 || "There are no reminders";
    }

    const [, number, unit, what] = /^(\d+)([mhd]?)\s+([^]+)$/i.exec(text) ?? [];
    const time = number * units[(unit || "m").toLowerCase()];
    if (!(time > 0 && time <= 20 * units.d)) {
      return "Usage: /remind TIME WHAT, such as /remind 20 take the pizza out, or 2h or 1d for longer, up to 20 days";
    }

    const reminder = { at: Date.now() + time, what, network: where.network.name, where: where.name };
    waiting.push(reminder);
    store.set("waiting", waiting);
    start(reminder);
    where.print(`You will be reminded in ${number} ${{ m: "minute", h: "hour", d: "day" }[(unit || "m").toLowerCase()]}${number === "1" ? "" : "s"}: ${what}`);
  },
});

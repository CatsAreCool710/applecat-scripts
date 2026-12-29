// Get a reminder with /remind 20 take the pizza out
// @version 1.1.0
// @change 1.1.0 /help script remind tells how to use it, with examples
// @change 1.0.2 A reminder that is due while no network is there waits until one is
// @change 1.0.1 Comes on time when the computer was asleep in between
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Notes and reminders
// @apps gui cli
//
// Reminders are kept when AppleCat is closed. One whose time has passed comes when it starts again.

applecat.help(`
It comes where you asked for it, and only you see it. AppleCat speaks it and shows a notification. One whose time passed while AppleCat was closed comes when it starts again.
- \`/remind 20 take the pizza out\`: reminds you in 20 minutes
- \`/remind\`: lists your reminders
See: timer, later

## /remind
The time is one number, up to 20 days: 90 for an hour and a half, and not 1h30m. Only you see the reminder. It can't be taken back.
- \`/remind 20 take the pizza out\`: reminds you in 20 minutes
- \`/remind 2h call ann\`: in two hours. 1d is a day
- \`/remind\`: lists your reminders
`);

const units = { m: 60_000, h: 3_600_000, d: 86_400_000 };
let waiting = store.get("waiting", []);

const tell = reminder => {
  const network = applecat.network(reminder.network);
  const where = network?.find(reminder.where) ?? network?.server ?? applecat.current ?? applecat.networks[0]?.server;
  if (!where) {
    // Nowhere to show it. It stays until there is.
    applecat.after(30, () => tell(reminder));
    return;
  }

  waiting = waiting.filter(w => w !== reminder);
  store.set("waiting", waiting);
  where.print(`Reminder: ${reminder.what}`, { speak: true, notify: true });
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

    const reminder = { at: Date.now() + time, what, network: where.network.key, where: where.name };
    waiting.push(reminder);
    store.set("waiting", waiting);
    start(reminder);
    where.print(`You will be reminded in ${number} ${{ m: "minute", h: "hour", d: "day" }[(unit || "m").toLowerCase()]}${number === "1" ? "" : "s"}: ${what}`);
  },
});

// Tell others what time it is where you are, with /mytime
// @version 1.1.0
// @change 1.1.0 /help script mytime tells how to use it, with examples of its commands and settings
// @change 1.0.1 An alias or other command that uses it stops when the message couldn't be sent
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Look things up
// @apps gui cli

applecat.help(`
It is the time of this computer. With how far you are from UTC, others can tell roughly where in the world you are.
- \`/mytime\`: tells this channel or chat what time it is where you are
- \`/set mytime.says It is $clock here\`: only tells the time
- \`/set mytime.has_24_hours off\`: says 2:05 PM, not 14:05
See: time

## /mytime
Others can tell from it roughly where in the world you are, unless you change what it says.
- \`/mytime\`: tells this channel or chat what time it is where you are
- \`/set mytime.says It is $clock here\`: has it tell only the time from now on

## says
- \`/set mytime.says It is $clock here\`: only the time, such as It is 14:05 here
- \`/set mytime.says /me has $clock on $day\`: as an action, with the day and date
- \`/set -default mytime.says\`: as it came
`);

const says = applecat.setting("says", {
  about: "What /mytime says. $clock is the time, $day the day and date, and $zone how far you are from UTC",
  default: "It is $clock on $day where I am, $zone",
});
const has24 = applecat.setting("has_24_hours", { about: "Say 14:05, not 2:05 PM", default: true });
const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const two = n => String(n).padStart(2, "0");

const parts = now => {
  const [hour, minute, away] = [now.getHours(), two(now.getMinutes()), -now.getTimezoneOffset()];
  const [hours, minutes] = [Math.floor(Math.abs(away) / 60), Math.abs(away) % 60];
  return {
    clock: has24.value ? `${two(hour)}:${minute}` : `${hour % 12 || 12}:${minute} ${hour < 12 ? "AM" : "PM"}`,
    day: `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]}`,
    zone: away === 0 ? "UTC" : `UTC${away < 0 ? "-" : "+"}${hours}${minutes ? `:${two(minutes)}` : ""}`,
  };
};

applecat.command("mytime", {
  about: "Tells the conversation the time and date where you are, and how far that is from UTC",
  run(text, where) {
    const all = parts(new Date());
    return where.tell(says.value.replace(/\$(clock|day|zone)/g, (_, name) => all[name]));
  },
});

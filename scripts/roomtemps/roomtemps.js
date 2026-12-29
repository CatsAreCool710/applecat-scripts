// Tell others how warm your rooms are with /roomtemp, from your Sensibo air conditioner controllers
// @version 1.0.0
// @author Apple, Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Music and computer
// @apps gui cli
//
// It can announce it by itself where you want that. It needs an API key of your Sensibo account, asks
// only Sensibo's own site, home.sensibo.com, and never changes anything there. A key can do everything
// with an account, so it goes to no other site and in no address.

applecat.variableSpace = "roomtemp";

applecat.help(`
It needs an API key of your Sensibo account, which is free. /roomtemp signin gets it. Keep the key to yourself: whoever has it can control your air conditioners.
- \`/roomtemp signin\`: opens the page where you get a key, and asks you for it
- \`/roomtemp -me\`: tells only you how warm your rooms are
- \`/roomtemp bedroom\`: tells this channel or chat about one room
- \`/set -preset roomtemps.format\`: lists texts for /roomtemp to say, with what each says now
- \`/set roomtemps.format /me has $temps at home\`: a text of your own
See: variables

## /roomtemp
- \`/roomtemp\`: tells this channel or chat how warm your rooms are
- \`/roomtemp -me\`: tells only you
- \`/roomtemp bed\`: is about the bedroom. A part of its name is enough
- \`/roomtemp list\`: shows only you all that is known about every room
- \`/roomtemp auto on\`: announces it here from time to time, and \`/roomtemp auto off\` ends that
- \`/roomtemp auto list\`: says where that is on
- \`/roomtemp signout\`: deletes the key from this computer

## format
What your air conditioner is set to can show others whether you are at home. It is only told when it is in this text.
- \`/set roomtemps.format /me has $temps\`: only the temperatures
- \`/set roomtemps.format $rooms\`: every room as roomtemps.room_format says
- \`/set -default roomtemps.format\`: as it came

## room_format
It only counts where the text of /roomtemp has $rooms in it.
- \`/set roomtemps.room_format $room: $temp[, $humidity humidity]\`: with the humidity, where it is known

## between
- \`/set roomtemps.between |\`: has | between the rooms

## hidden
- \`/set roomtemps.hidden Bedroom, Office\`: never tells others about those

## announce_every
It is only for where announcing is on.

## today_always
What /roomtemp says, announcements and the status bar have the lowest and highest of today without this. It is for $roomtemp.today, $roomtemp.low and $roomtemp.high in aliases and messages of your own. Sensibo is then asked about the last day of each room every 15 minutes.
- \`/set roomtemps.today_always on\`: keeps them current all the time
`);

const { count, join, percent, ago, temperature } = applecat.phrases;
const minutes = 60_000;

// What a command tells is no older than this. Asking twice in a row asks Sensibo once.
const justNow = minutes;

// What an announcement tells is no older than this, and after trouble it is tried again so much later.
const lately = 5 * minutes;

// How often the variables get new readings. Sensibo doesn't want programs to ask more often without a need.
const readEvery = 15 * minutes;

// A controller measures every minute or two. What is older than this says nothing about now.
const old = 30 * minutes;

// ---- The site.

const site = "https://home.sensibo.com/api/v2";

// Only what is told. Sensibo would send the address of the house too.
const allRooms = `${site}/users/me/pods?fields=id,room,measurements,acState,connectionStatus,temperatureUnit,smartMode,filtersCleaning`;
let notBefore = 0;

const isPart = it => typeof it === "object" && it !== null && !Array.isArray(it);
const partOf = (it, name) => isPart(it?.[name]) ? it[name] : null;
const textOf = (it, name) => typeof it?.[name] === "string" ? it[name] : null;
const numberOf = (it, name) => typeof it?.[name] === "number" && Number.isFinite(it[name]) ? it[name] : null;

// A broken controller can send anything, and no room is that cold or hot.
const degreesOf = (it, name) => {
  const value = numberOf(it, name);
  return value !== null && Math.abs(value) <= 100 ? value : null;
};
const humidityOf = it => {
  const value = numberOf(it, "humidity");
  return value !== null && value >= 0 && value <= 100 ? value : null;
};
const toCelsius = fahrenheit => (fahrenheit - 32) / 1.8;

// The user chose the name, but it still goes into a message. So it has no control codes, and an end that cuts no letter apart.
const clean = name => {
  let short = "";
  for (const letter of applecat.letters(applecat.plain(name).replace(/[\p{Zl}\p{Zp}]/gu, " ").replace(/[\p{Cc}\p{Cf}\p{Cs}]/gu, "").trim())) {
    if (short.length + letter.length > 60) {
      break;
    }

    short += letter;
  }

  return short.trim();
};

const later = wait => {
  const left = Math.ceil(wait / minutes);
  return `Sensibo is busy. Try again in ${left === 1 ? "a minute" : `${left} minutes`}`;
};

// How long a busy site wants to be left alone, between a minute and an hour.
const waitOf = said => {
  const wait = !said ? NaN : /^\d+$/.test(said.trim()) ? Number(said) * 1000 : Date.parse(said) - Date.now();
  return Math.min(Math.max(Number.isFinite(wait) ? wait : lately, minutes), 60 * minutes);
};

// Gives what read makes of the answer, or what went wrong, or neither when the key was refused.
const ask = async (address, own, read) => {
  if (!/^[A-Za-z0-9]+$/.test(own)) {
    return { isRefused: true };
  }

  if (Date.now() < notBefore) {
    return { problem: later(notBefore - Date.now()) };
  }

  let answer;
  let text;
  try {
    // Whoever is where another address leads would get the key too, so none is followed.
    answer = await fetch(address, { headers: { "X-Api-Key": own, Accept: "application/json" }, redirect: "manual" });
    text = await answer.text();
  } catch {
    return { problem: "Sensibo can't be reached" };
  }

  if (answer.status === 401 || answer.status === 403) {
    return { isRefused: true };
  }

  if (answer.status === 429 || answer.status === 503) {
    const wait = waitOf(answer.headers.get("retry-after"));
    notBefore = Date.now() + wait;
    return { problem: later(wait) };
  }

  if (answer.status !== 200) {
    return { problem: `Sensibo couldn't tell the temperatures. Its answer was ${answer.status}` };
  }

  try {
    const all = JSON.parse(text);
    if (!isPart(all)) {
      throw new TypeError("There is nothing in it");
    }

    return { found: read(all) };
  } catch {
    return { problem: "Sensibo's answer wasn't understood" };
  }
};

const conditionerOf = state => typeof state?.on !== "boolean" ? null : {
  isOn: state.on,
  mode: textOf(state, "mode") ?? "",
  target: numberOf(state, "targetTemperature") === null ? null : textOf(state, "temperatureUnit") === "F" ? toCelsius(state.targetTemperature) : state.targetTemperature,
  fan: clean(textOf(state, "fanLevel") ?? "").replace(/_/g, " "),
};
const reactOf = react => typeof react?.enabled !== "boolean" ? null : {
  isOn: react.enabled,
  measures: (textOf(react, "type") ?? "temperature").toLowerCase(),
  low: numberOf(react, "lowTemperatureThreshold"),
  high: numberOf(react, "highTemperatureThreshold"),
};

const isSame = (one, other) => one.toLowerCase() === other.toLowerCase();
const inOrder = (one, other) => one.localeCompare(other);

// Rooms with one name get numbers, in the same order each time, or nobody could ask for one of them.
const numbered = rooms => {
  rooms.sort((one, other) => inOrder(one.given.toLowerCase(), other.given.toLowerCase()) || inOrder(one.id, other.id));
  const taken = new Set(rooms.map(r => r.given.toLowerCase()));
  for (const room of rooms) {
    room.name = room.given;
    if (rooms.some(r => r !== room && isSame(r.given, room.given))) {
      let number = 1;
      while (taken.has(`${room.given} ${number}`.toLowerCase())) number++;
      room.name = `${room.given} ${number}`;
      taken.add(room.name.toLowerCase());
    }
  }

  return rooms.sort((one, other) => inOrder(one.name.toLowerCase(), other.name.toLowerCase()));
};

// A controller without a temperature, such as one that was never connected, is left out. All temperatures are in Celsius.
const readRooms = all => {
  if (!Array.isArray(all.result) || !all.result.every(isPart)) {
    throw new TypeError("There is no list of rooms");
  }

  return numbered(all.result.flatMap((it, at) => {
    const measured = partOf(it, "measurements");
    const degrees = degreesOf(measured, "temperature");
    if (degrees === null) {
      return [];
    }

    const id = textOf(it, "id") ?? "";
    return [{
      id,
      key: id || `number ${at}`,
      given: clean(textOf(partOf(it, "room"), "name") ?? "") || "a room",
      temperature: degrees,
      humidity: humidityOf(measured),
      feelsLike: degreesOf(measured, "feelsLike"),
      unit: it.temperatureUnit === "F" ? "F" : "C",
      conditioner: conditionerOf(partOf(it, "acState")),
      at: Date.now() - Math.min(Math.max(numberOf(partOf(measured, "time"), "secondsAgo") ?? 0, 0), 1e9) * 1000,
      isConnected: partOf(it, "connectionStatus")?.isAlive !== false,
      react: reactOf(partOf(it, "smartMode")),
      needsCleaning: partOf(it, "filtersCleaning")?.shouldCleanFilters === true,
    }];
  }));
};

const dayOf = at => new Date(at).toDateString();

// Sensibo gives the last 24 hours, and what is from yesterday where the user is doesn't count. Null for a day without readings.
const readToday = all => {
  const readings = partOf(all, "result")?.temperature;
  const now = Date.now();
  const its = (Array.isArray(readings) ? readings : []).filter(r => {
    const time = textOf(r, "time") ?? "";
    return dayOf(Date.parse(/(z|[+-]\d\d:?\d\d)$/i.test(time) ? time : `${time}Z`)) === dayOf(now);
  }).map(r => degreesOf(r, "value") ?? degreesOf(r, "temperature")).filter(v => v !== null);
  return its.length === 0 ? null : { day: dayOf(now), low: Math.min(...its), high: Math.max(...its), at: now };
};

// ---- Settings.

const key = applecat.key("Sensibo", {
  page: "https://home.sensibo.com/me/api",
  command: "roomtemp",
  about: "Whoever has the key can control your air conditioners, so give it to nobody.",
  async check(typed) {
    const { found, problem } = await ask(allRooms, typed, readRooms);
    return !found ? { works: problem ? null : false, text: problem }
      : { works: true, text: found.length === 0 ? "Your account has no room with a temperature" : `Your rooms: ${join(found.map(r => r.name))}` };
  },
});

const usual = { format: "/me has $temps", each: "$temp in $room", status: "$temps" };
const format = applecat.setting("format", {
  about: "What /roomtemp says",
  default: usual.format,
  variables: true,
  presets: {
    "Temperatures": usual.format,
    "Temperatures and humidity": "/me has $climates",
    "What the rooms feel like": "/me has rooms that feel like $feels",
    "Temperatures and air conditioning": "/me has $temps[, and the air conditioning is $acs]",
    "Temperatures, with today's lowest and highest": "/me has room temperatures: $today",
    "Average, coldest and warmest": "/me has $average on average[, from $coldest][ to $warmest]",
    "Each room in your own words, as set below": "/me has $rooms",
    "Everything": "/me has $climates[, feeling like $feels][, with the air conditioning $acs][, $average on average][, from $coldest][ to $warmest][. Today: $today]",
  },
});
const eachFormat = applecat.setting("room_format", {
  about: "How $rooms tells each room",
  default: usual.each,
  variables: true,
  presets: {
    "Temperature and room": usual.each,
    "Room and temperature": "$room: $temp",
    "Room, temperature and humidity": "$room: $temp[, $humidity humidity]",
    "Room, temperature, and today's lowest and highest": "$room: $temp[, between $low and $high today]",
    "Everything": "$room: $temp[, $humidity humidity][, feels like $feel][, between $low and $high today][, air conditioning $ac][, fan on $fan][, measured $measured]",
  },
});
const between = applecat.setting("between", { about: "Between the rooms in $rooms (empty for commas and an and)" });
const unit = applecat.setting("unit", {
  about: "Temperatures in",
  default: "auto",
  choices: { auto: "What the Sensibo app uses", C: "Celsius", F: "Fahrenheit", both: "Both" },
});
const hidden = applecat.setting("hidden", { about: "Rooms never to tell about, with commas between them" });
const alwaysToday = applecat.setting("today_always", { about: "Keep today's lowest and highest for your own aliases and messages too", default: false });
const announcing = applecat.conversationSetting("announce", { about: "Announce your room temperatures here", default: false });
const every = applecat.setting("announce_every", { about: "When announcing is turned on, minutes between announcements", default: 60, least: 10, most: 1440, tab: "Announcing" });
const statusLabel = "Room temperatures in the status bar";
const isInStatus = applecat.setting("statusbar", { about: statusLabel, default: false, tab: "Status bar" });
const statusFormat = applecat.setting("statusbar_format", {
  about: "What the status bar shows",
  default: usual.status,
  variables: true,
  tab: "Status bar",
  presets: {
    "Temperatures": usual.status,
    "Temperatures and humidity": "$climates",
    "The average": "$average[ in $count rooms]",
  },
});

// Without a text there is nothing to say, so an empty one is as it came.
const sayingNow = () => format.value.trim() ? format.value : usual.format;
const eachNow = () => eachFormat.value.trim() ? eachFormat.value : usual.each;
const statusNow = () => statusFormat.value.trim() ? statusFormat.value : usual.status;

// ---- What is known.

let known = [];
let keyOfKnown = "";
let readAt = 0;
let askedAt = 0;
let reading = null;

// The lowest and highest of today by the room's id. It takes a question for each room, so it is only asked for when something tells it.
const today = new Map();
const askingToday = new Map();
let todayFailedAt = 0;

const forget = () => {
  known = [];
  keyOfKnown = "";
  readAt = 0;
  today.clear();
};

// What is known is still of the account that the user is signed in to.
const isCurrent = () => keyOfKnown !== "" && key.value === keyOfKnown;
const changedMeanwhile = () => key.value ? "The Sensibo key was changed meanwhile. Try again" : key.missing;
const isNow = room => room.isConnected && Date.now() - room.at <= old;

// Where a name is in the list of those never to tell about. It can have commas itself, so it takes several places then.
const partsOf = names => names.split(",").map(p => p.trim()).filter(p => p);
const placesOf = (name, all) => {
  const its = partsOf(name);
  return its.length === 0 ? [] : all.map((_, at) => at).filter(at => its.every((part, i) => at + i < all.length && isSame(all[at + i], part)));
};
// Of two that have one name, the name alone hides both, and with its number only that one.
const namesOf = room => [room.name, room.given];
const isHidden = room => namesOf(room).some(name => placesOf(name, partsOf(hidden.value)).length > 0);

// The rooms that are told about now: those that the user doesn't keep to themselves, with a reading that still counts.
const told = (chosen = null) => !isCurrent() ? [] : known.filter(r => isNow(r) && !isHidden(r) && (chosen === null || r.key === chosen));

// ---- How it is said.

const unitOf = room => unit.value === "auto" ? room.unit : unit.value;
const degrees = (room, celsius) => temperature(celsius, unitOf(room));
const humid = room => room.humidity === null ? "" : percent(room.humidity);
const climate = room => degrees(room, room.temperature) + (room.humidity === null ? "" : ` with ${humid(room)} humidity`);
const feel = room => room.feelsLike === null ? "" : degrees(room, room.feelsLike);
const modes = { cool: "cooling", heat: "heating", dry: "drying", fan: "only blowing" };
const modeOf = room => !room.conditioner ? "" : !room.conditioner.isOn ? "off" : Object.hasOwn(modes, room.conditioner.mode) ? modes[room.conditioner.mode] : "on";

// What it is set to, or nothing while it is off or doesn't aim for a temperature.
const targetOf = room => {
  const it = room.conditioner;
  return it?.isOn && (it.mode === "cool" || it.mode === "heat") && it.target !== null ? degrees(room, it.target) : "";
};
const cooling = room => targetOf(room) ? `${modeOf(room)} to ${targetOf(room)}` : modeOf(room);
const fanOf = room => room.conditioner?.isOn ? room.conditioner.fan : "";
const reactingOf = room => {
  const { isOn, measures, low, high } = room.react;
  const limit = value => measures === "humidity" ? `${percent(value)} humidity` : degrees(room, value);
  const limits = join([low === null ? "" : `below ${limit(low)}`, high === null ? "" : `above ${limit(high)}`].filter(l => l));
  return !isOn ? "Climate React off" : limits ? `Climate React on, ${measures === "feelslike" ? "when it feels " : ""}${limits}` : "Climate React on";
};

// What is known of today in a room. What is measured now counts too.
const knownToday = room => today.get(room.key)?.day === dayOf(Date.now()) ? today.get(room.key) : null;
const extremesOf = room => {
  const its = knownToday(room);
  return its && { low: Math.min(its.low, room.temperature), high: Math.max(its.high, room.temperature) };
};
const todayOf = room => {
  const its = extremesOf(room);
  const [from, to] = its ? [degrees(room, its.low), degrees(room, its.high)] : [];
  return `${room.name} is ${degrees(room, room.temperature)}${from === to ? "" : `, between ${from} and ${to} today`}`;
};

// Rooms with the same are named together, such as cooling to 25°C in Attic and Bedroom, and then a comma
// keeps them apart from the next: , and off in Kitchen.
const inRooms = (rooms, read) => {
  const groups = new Map();
  for (const room of rooms) {
    const text = read(room);
    if (text) {
      groups.set(text, [...groups.get(text) ?? [], room.name]);
    }
  }

  const parts = [...groups].map(([text, names]) => `${text} in ${join(names)}`);
  return parts.length > 1 && [...groups.values()].some(names => names.length > 1) ? `${parts.slice(0, -1).join(", ")}, and ${parts.at(-1)}` : join(parts);
};
const most = (rooms, isMore) => {
  if (rooms.length < 2) {
    return "";
  }

  const room = rooms.reduce((best, r) => isMore(r.temperature, best.temperature) ? r : best);
  return `${degrees(room, room.temperature)} in ${room.name}`;
};

// ---- The variables. Each works out its text from the rooms that it is about.

const one = read => rooms => rooms.length > 0 ? read(rooms[0]) : "";
const all = read => rooms => inRooms(rooms, read);
const variables = {
  // Those of one room: the one that is asked for, the one that $rooms is at, or else the first.
  room: ["the name of the room. With several, this and all up to $measured are about the one you asked for, or the first", one(r => r.name)],
  temp: ["how warm it is, such as 23.4°C", one(r => degrees(r, r.temperature))],
  humidity: ["how humid it is, such as 51%", one(humid)],
  climate: ["both, such as 23.4°C with 51% humidity", one(climate)],
  feel: ["how warm it feels, such as 24°C", one(feel)],
  ac: ["what its air conditioner is set to, such as cooling to 25°C", one(cooling)],
  mode: ["only what that does, such as cooling, heating or off", one(modeOf)],
  target: ["only the temperature that it is set to, such as 25°C", one(targetOf)],
  fan: ["how fast that blows, such as medium low", one(fanOf)],
  low: ["the lowest of today, such as 18°C", one(r => extremesOf(r) ? degrees(r, extremesOf(r).low) : "")],
  high: ["the highest of today", one(r => extremesOf(r) ? degrees(r, extremesOf(r).high) : "")],
  measured: ["when that was measured, such as 2 minutes ago", one(r => ago(r.at))],

  temps: ["how warm all your rooms are, such as 23.4°C in Bedroom and 21°C in Kitchen. Without a reading from the last half hour, all of these are empty", all(r => degrees(r, r.temperature))],
  humidities: ["how humid all of them are", all(humid)],
  climates: ["how warm and humid all of them are", all(climate)],
  feels: ["how warm all of them feel", all(feel)],
  acs: ["what all the air conditioners are set to", all(cooling)],
  today: ["how warm all of them are, with the lowest and highest of today, such as Bedroom is 21°C, between 18°C and 24°C today", rooms => rooms.map(todayOf).join("; ")],
  names: ["the names of your rooms", rooms => join(rooms.map(r => r.name))],
  count: ["how many rooms that is", rooms => rooms.length > 0 ? rooms.length : ""],
  average: ["how warm they are on average", rooms => rooms.length > 0 ? degrees(rooms[0], rooms.reduce((sum, r) => sum + r.temperature, 0) / rooms.length) : ""],
  coldest: ["the coldest of several rooms, such as 19°C in Kitchen", rooms => most(rooms, (value, best) => value < best)],
  warmest: ["the warmest of several rooms", rooms => most(rooms, (value, best) => value > best)],
};
const setFor = (rooms, each) => {
  for (const [name, [about, read]] of Object.entries(variables)) {
    applecat.variable(name, read(rooms), about);
  }

  applecat.variable("rooms", each, "every room, in the words that you set for each");
};

// AppleCat keeps the texts of encrypted buffers from scripts. There, what is about the buffer is left empty.
const fill = (text, where) => {
  try {
    return applecat.fill(text, where);
  } catch {
    return applecat.fill(text, where.network.server);
  }
};

// Fills in a text. What is in [brackets] is left out when a variable in it is empty.
const names = /\$(?:\$|\{[A-Za-z][A-Za-z0-9]*(?:\.[A-Za-z][A-Za-z0-9]*)?(?::[^{}]*)?\}|[A-Za-z][A-Za-z0-9]*(?:\.[A-Za-z][A-Za-z0-9]*)?\b)/g;
const isOurs = name => {
  const plain = name.replace(/^\$\{?(roomtemp\.)?|[:}].*$/gi, "");
  return plain === "rooms" || Object.hasOwn(variables, plain);
};
const compose = (text, where) => {
  const isAction = /^\/me /i.test(text);
  const kept = (isAction ? text.slice(4) : text).replace(/\[[^\[\]]*\]/g, group => {
    // A name that stands for nothing stays as it is.
    const values = (group.match(names) ?? []).filter(n => n !== "$$").map(n => [n, fill(n, where)]).filter(([n, value]) => value !== n || isOurs(n));
    return values.length === 0 ? group : values.some(([, value]) => value === "") ? "" : group.slice(1, -1);
  });
  return { text: fill(kept, where).trim(), isAction };
};

// Each room in the user's words. The variables are about each in turn meanwhile, and $rooms in those words would never end.
const eachOf = (rooms, where) => {
  const parts = rooms.map(room => {
    setFor([room], "");
    return compose(eachNow(), where).text;
  }).filter(p => p);
  const mark = between.value.trim();
  return !between.value ? join(parts) : parts.join(mark === "," || mark === ";" ? `${mark} ` : ` ${mark} `);
};

// What is about one network, and not about another. Nobody says where a message with $roomtemp.rooms
// goes, and another network's nick or account mustn't go there.
const ofNetwork = /\$\{?(N|Y|account|usermode|A|network|S|lag|R|connected|bouncer|awaytime)\b/;
const refresh = () => {
  const rooms = told();
  const networks = applecat.networks;
  const isForAll = networks.length === 1 || !ofNetwork.test(eachNow());
  setFor(rooms, rooms.length > 0 && networks.length > 0 && isForAll ? eachOf(rooms, networks[0].server) : "");
};

// A text for one place and maybe one room. All in one go, so that nothing else sees the variables meanwhile.
const textFor = (text, where, chosen = null) => {
  try {
    const rooms = told(chosen);
    setFor(rooms, eachOf(rooms, where));
    return compose(text, where);
  } finally {
    refresh();
  }
};

// Whether a text has the lowest and highest of today in it, also by the words for each room.
const ofToday = /\$\{?(roomtemp\.)?(today|low|high)\b/i;
const tellsToday = text => ofToday.test(text) || (/\$\{?(roomtemp\.)?rooms\b/i.test(text) && ofToday.test(eachNow()));

// ---- Asking.

const askRooms = async own => {
  askedAt = Date.now();
  if (own !== keyOfKnown) {
    // Those are the rooms of another account.
    forget();
    keyOfKnown = own;
    refresh();
  }

  const { found, problem } = await ask(allRooms, own, readRooms);
  if (key.value !== own) {
    return changedMeanwhile();
  }

  if (!found) {
    return problem ?? key.refused;
  }

  known = found;
  keyOfKnown = own;
  readAt = Date.now();
  refresh();
  return null;
};

// Asks Sensibo, unless what is known is young enough. Gives what went wrong, or null. Who asks meanwhile gets the same answer.
const readRoomsNow = async atMost => {
  const own = key.value;
  if (own && own === keyOfKnown && Date.now() - readAt < atMost) {
    return null;
  }

  // What is asked with another key says nothing about this one.
  while (reading && own !== keyOfKnown) {
    const other = reading;
    await other;
    reading = reading === other ? null : reading;
  }

  const its = reading ??= askRooms(own);
  try {
    return await its;
  } finally {
    reading = reading === its ? null : reading;
  }
};

const askToday = async (room, own) => {
  const { found, problem, isRefused } = await ask(`${site}/pods/${encodeURIComponent(room.id)}/historicalMeasurements?days=1`, own, readToday);
  if (own !== keyOfKnown || !isCurrent()) {
    return null;
  }

  if (problem || isRefused) {
    todayFailedAt = Date.now();
    return problem ?? key.refused;
  }

  // A day without any reading yet begins with the one of now.
  today.set(room.key, found ?? { day: dayOf(Date.now()), low: room.temperature, high: room.temperature, at: Date.now() });
  return null;
};

// Asks for the lowest and highest of today in the rooms that are told about, unless it did lately. Gives what went wrong, or null.
const readTodayNow = async (chosen = null) => {
  const own = keyOfKnown;
  for (const room of told(chosen).filter(r => r.id)) {
    if (Date.now() - (knownToday(room)?.at ?? 0) < readEvery) {
      continue;
    }

    if (!askingToday.has(room.key)) {
      askingToday.set(room.key, askToday(room, own).finally(() => askingToday.delete(room.key)));
    }

    const problem = await askingToday.get(room.key);
    if (own !== keyOfKnown || !isCurrent()) {
      return null;
    }

    if (problem) {
      refresh();
      return problem;
    }
  }

  refresh();
  return null;
};

// ---- The command.

// An answer that is spoken wherever the user is by now.
const answer = (where, text) => where.print(text, { speak: true });

// Tells the user of names that hide nothing, since one that is spelled another way would be told.
const warnOfNames = where => {
  const all = partsOf(hidden.value);
  const used = new Set(known.flatMap(namesOf).flatMap(name => placesOf(name, all).flatMap(at => partsOf(name).map((_, i) => at + i))));
  const others = all.filter((_, at) => !used.has(at));
  if (known.length > 0 && others.length > 0) {
    where.print(`Among the rooms never to tell about, ${join(others)} ${others.length === 1 ? "is" : "are"} no room of yours`);
  }
};

const list = where => {
  for (const room of known) {
    const fan = fanOf(room);
    const parts = isNow(room) ? [
      degrees(room, room.temperature), room.humidity === null ? "" : `${humid(room)} humidity`, feel(room) && `feels like ${feel(room)}`,
      room.conditioner ? `air conditioning ${cooling(room)}${fan ? ` with the fan on ${fan}` : ""}` : "",
      room.react ? reactingOf(room) : "", room.needsCleaning ? "the filter needs cleaning" : "",
    ] : [`not connected, last reading ${ago(room.at)}`];
    where.print(`${room.name}: ${[...parts, isHidden(room) ? "never told" : ""].filter(p => p).join(", ")}`);
  }

  warnOfNames(where);
  answer(where, `${count(known.length, "room")} listed`);
};

// Where it was announced, and when.
const announced = new Map();
const isAnnounced = where => ["channel", "chat", "direct"].includes(where.kind) && announcing.get(where);

// Where it was on already, it was told not long ago as far as anyone knows. AppleCat can start often.
let hasBegun = false;
const begin = () => {
  if (!hasBegun) {
    hasBegun = true;
    applecat.conversations.filter(isAnnounced).forEach(where => announced.set(where.key, Date.now()));
  }
};

const listAnnounced = where => {
  const on = applecat.conversations.filter(isAnnounced);
  on.forEach(w => where.print(`${w.network.name}/${w.name}`));
  answer(where, `Your room temperatures are announced ${on.length === 0 ? "nowhere" : `in ${count(on.length, "place")}`}`);
};

const turnAnnouncing = (where, how) => {
  if (where.kind !== "channel" && where.kind !== "chat") {
    return "Your room temperatures can be announced in a channel or private chat";
  }

  const isWanted = how ? how === "on" : !announcing.get(where);
  if (isWanted && !key.value) {
    return key.missing;
  }

  if (isWanted) {
    // Before it is on, or this place would count as told already.
    begin();
    warnOfNames(where);
  }

  announcing.set(where, isWanted);
  if (!isWanted) {
    answer(where, `Your room temperatures are not announced in ${where.title}`);
    return;
  }

  const left = Math.ceil(((announced.get(where.key) ?? 0) + every.value * minutes - Date.now()) / minutes);
  answer(where, `Your room temperatures are announced in ${where.title} every ${every.value} minutes, ${left > 0 ? `next in ${count(left, "minute")}` : "for the first time within half a minute"}`);
};

const find = wanted => {
  const same = known.filter(r => isSame(r.name, wanted));
  return same.length > 0 ? same : known.filter(r => r.name.toLowerCase().includes(wanted.toLowerCase()));
};

const say = ({ text, isAction }, where, isOnlyMe) => {
  if (isOnlyMe || !["channel", "chat", "direct"].includes(where.kind)) {
    answer(where, isAction ? `${where.network.nick} ${text}` : text);
    return true;
  }

  return where.say(text, { kind: isAction ? "action" : "message" });
};

// It counts beside a comma too, since it decides who gets the answer.
const onlyMe = "(?:^|[\\s,]+)-me(?=$|[\\s,])[\\s,]*";

// Gives a text that says why when it couldn't be done.
const run = async (typed, where) => {
  const isOnlyMe = new RegExp(onlyMe, "i").test(typed);
  const rest = typed.replace(new RegExp(onlyMe, "gi"), " ").trim().replace(/\s+/g, " ");
  const word = rest.toLowerCase();
  if (word === "settings") {
    applecat.openSettings();
    return;
  }

  if (word === "auto list") {
    return listAnnounced(where);
  }

  if (["auto", "auto on", "auto off"].includes(word)) {
    return turnAnnouncing(where, word.slice(5));
  }

  if (!key.value) {
    return key.missing;
  }

  const problem = await readRoomsNow(justNow);
  if (problem) {
    return problem;
  }

  if (known.length === 0) {
    return "Sensibo knows no room with a temperature in your account";
  }

  if (word === "list") {
    return list(where);
  }

  let chosen = null;
  if (rest) {
    const fitting = find(rest);
    const [room] = fitting;
    if (fitting.length !== 1) {
      return room ? `More than one room fits ${rest}: ${join(fitting.map(r => r.name))}` : `You have no room ${rest}. Your rooms: ${join(known.map(r => r.name))}`;
    }

    if (isHidden(room)) {
      return `${room.name} is one of the rooms never to tell about. /roomtemp list shows it to you alone`;
    }

    if (!isNow(room)) {
      return `The controller in ${room.name} isn't connected`;
    }

    chosen = room.key;
  }

  if (tellsToday(sayingNow())) {
    const missing = await readTodayNow(chosen);
    if (missing) {
      where.print(`Today's lowest and highest are missing. ${missing}`);
    }
  }

  if (!isCurrent()) {
    return changedMeanwhile();
  }

  // Nothing goes to the conversation when there is nothing to tell.
  if (told(chosen).length === 0) {
    return known.every(isHidden) ? "All of your rooms are ones never to tell about" : "None of your controllers is connected";
  }

  const what = textFor(sayingNow(), where, chosen);
  return what.text ? say(what, where, isOnlyMe) : "Nothing in the text of /roomtemp is known now. /set -preset roomtemps.format lists others";
};

applecat.command("roomtemp", {
  usage: "[room, list, auto on, auto off, auto list, signin, signout, or settings] [-me]",
  about: "Tells this channel or chat how warm your rooms are, from your Sensibo controllers. With -me, only you get it. auto announces it here, list shows all that is known about every room, and signin opens the page of Sensibo where you get the key that it needs, and signout deletes that key here",
  run,
  complete: words => words.length === 1 ? [...known.filter(r => !isHidden(r)).map(r => r.name), "list", "auto", "settings", "-me"]
    : words[1].toLowerCase() === "auto" ? ["on", "off", "list"] : ["-me"],
});

// The menus do it themselves. Typed as a command, an alias of the user's with that name could tell others.
const offer = (name, title, isFor, act) => applecat.action(name, { title, menu: "extras", group: "Room temperatures", isFor: ({ conversation }) => conversation !== null && isFor(conversation), run: ({ conversation }) => act(conversation) });
const runFrom = text => async where => {
  const problem = await run(text, where);
  if (typeof problem === "string") {
    answer(where, problem);
  }
};
offer("hear_roomtemp", "Hear your room temperatures", () => true, runFrom("-me"));
offer("tell_roomtemp", "Tell your room temperatures", where => ["channel", "chat", "direct"].includes(where.kind), runFrom(""));
offer("signin_roomtemp", "Sign in to Sensibo", () => !key.value, () => { key.signIn(); });

// ---- The status bar, which Say status reads.

let isLooking = false;
let looksAgain = false;
const look = async () => {
  if (isLooking) {
    looksAgain = true;
    return;
  }

  isLooking = true;
  try {
    // Sensibo is asked no more often than the variables need it, and after trouble not each minute.
    if (isInStatus.value && key.value && (key.value !== keyOfKnown || Date.now() - askedAt >= lately)) {
      await readRoomsNow(readEvery);
    }

    const where = applecat.current ?? applecat.networks[0]?.server;
    applecat.status(isInStatus.value && where && told().length > 0 ? textFor(statusNow(), where).text || null : null, "statusbar");
  } finally {
    isLooking = false;
    if (looksAgain) {
      looksAgain = false;
      look();
    }
  }
};
applecat.action("roomtemps_statusbar", {
  title: "Room temperatures", menu: "extras", group: "Status bar", isOn: () => isInStatus.value,
  run() {
    applecat.set("roomtemps.statusbar", !isInStatus.value);
    applecat.current?.print(`${statusLabel}: ${isInStatus.value ? "on" : "off"}`, { speak: true });
  },
});

// ---- Announcing it where the user wants that, and keeping the variables current.

let isWatching = false;
let toldAbout = "";

const due = () => applecat.conversations.filter(where => isAnnounced(where) && Date.now() - (announced.get(where.key) ?? 0) >= every.value * minutes
  && where.network.isConnected && (where.kind !== "channel" || where.person(where.network.nick) !== null));

const watch = async () => {
  const own = key.value;
  if (isWatching || !own) {
    return;
  }

  begin();
  isWatching = true;
  try {
    const isDue = due().length > 0;
    if (own !== keyOfKnown || Date.now() - askedAt >= (isDue ? lately : readEvery)) {
      const problem = await readRoomsNow(isDue ? lately : readEvery);

      // Someone who waits for announcements hears once why there are none.
      if (problem === key.refused && isDue && toldAbout !== own && applecat.current) {
        answer(applecat.current, problem);
        toldAbout = own;
      }
    }

    const isUsed = alwaysToday.value || (isInStatus.value && tellsToday(statusNow()));
    if (Date.now() - todayFailedAt >= lately && (isUsed || (isDue && Date.now() - readAt <= lately && tellsToday(sayingNow())))) {
      await readTodayNow();
    }

    // The user can sign out while Sensibo is asked.
    if (Date.now() - readAt > lately || told().length === 0) {
      return;
    }

    for (const where of due()) {
      announced.set(where.key, Date.now());
      const what = textFor(sayingNow(), where);
      if (what.text) {
        say(what, where, false);
      }
    }
  } finally {
    isWatching = false;
    refresh();
  }
};

// Whoever signs out, or takes another account, wants nothing told of the rooms that were known.
applecat.on("settingChanged", () => {
  if (key.value !== keyOfKnown) {
    forget();
  }

  refresh();
  look();
});

// What your words for each room say about a network changes with these.
applecat.on("connectionState", refresh);
applecat.on("ownAccountChanged", refresh);
applecat.on("nickChanged", e => { if (e.isSelf) refresh(); });

refresh();
applecat.after(0, look);
applecat.every(60, look);
applecat.every(30, watch);

// Lead a people from the Stone Age to the stars with /tribes, alone in a window or with a channel
// @version 1.0.0
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Games
// @apps gui cli
// @file built.wav Sound of a building that is ready; made for this script; GPL-3.0-or-later
// @file learned.wav Sound of something learned; made for this script; GPL-3.0-or-later
// @file warning.wav Sound of soldiers on their way; made for this script; GPL-3.0-or-later
// @file won.wav Sound of a won game; made for this script; GPL-3.0-or-later
// @file lost.wav Sound of a lost town or game; made for this script; GPL-3.0-or-later
//
// It says nothing to any channel unless the user asks, and it asks no site. The user's own games are kept on
// this computer after every turn. While a game with a channel is on, messages there that are only 1, 2 or 3 are
// for it. When everyone leads their own people, they get their choices in a notice that isn't shown to the user.

applecat.help(`
Lead a small people from the Stone Age to the stars. Find food, build, learn, trade or fight. You can play alone against other peoples, or with a channel. Your own game is kept, and goes on where you were.
- \`/tribes\`: goes on with your game, or starts one
- \`/tribes new\`: lists who you can lead, and starts another game
- \`/tribes do build a farm\`: does one thing without the list
- \`/tribes help\`: tells how to play
- \`/set tribes.level hard\`: makes new games harder
- \`/set tribes.turns 40\`: makes new games shorter
See: rather, wordchain

## /tribes
{desktop:Enter on a row does it, and takes a turn. Learning, buying and gifts take none.}{terminal:Type the number of what to do. That takes a turn, but learning, buying and gifts take none.}
- \`/tribes\`: goes on with your game, or starts one
- \`/tribes new farmers hard\`: starts a game at once. Leave out either word for what your settings say
- \`/tribes do gift fox\`: does one thing without the list. The first words are enough
- \`/tribes undo\`: takes back the last thing you did, up to 20 times
- \`/tribes status\`: tells how you are doing. \`/tribes peoples\` tells of the others, and \`/tribes last\` what happened last
- \`/tribes games\`: shows your games
- \`/tribes play windmere\`: goes on with the game of that town, and \`/tribes delete windmere\` deletes it
- \`/tribes tell\`: tells this channel or private chat how you are doing
- \`/tribes vote\`: this channel leads one people together, and most votes win
- \`/tribes together 20 time 60\`: everyone who joins leads their own people, for 20 turns with 60 seconds each
- \`/tribes next\`: goes on in the channel without waiting
- \`/tribes again\`: tells only you how the game with the channel is
- \`/tribes stop\`: ends the game with the channel
- \`/tribes help channel\`: tells the channel how to play

## level
On easy, the other peoples grow slowly, attack less, and learning costs less. On hard, they get further than you unless you plan well.
- \`/set tribes.level easy\`: for a first game

## folk
Each people is good at something, such as farmers, who get more food from each farm.
- \`/set tribes.folk scholars\`: leads scholars, who learn faster
`);

const turns = applecat.setting("turns", { about: "Turns in a new game", default: 80, least: 30, most: 300 });
const rivals = applecat.setting("rivals", { about: "Other peoples in a new game", default: 3, least: 1, most: 5 });
const level = applecat.setting("level", { about: "How hard a new game is", default: "normal", choices: { easy: "Easy", normal: "Normal", hard: "Hard" } });
const folkNames = { mixed: "A bit of everything", farmers: "Farmers", traders: "Traders", builders: "Builders", scholars: "Scholars", fighters: "Fighters" };
const folk = applecat.setting("folk", {
  about: "Who you lead in a new game", default: "mixed",
  choices: folkNames,
});
const events = applecat.setting("events", { about: "Let things happen by chance, such as a good harvest or a storm", default: true });
const choices = applecat.setting("choices", { about: "Let things happen in which you decide, such as strangers who ask to stay", default: true });
const sounds = applecat.setting("sounds", { about: "Play a sound when something is built or learned, for a warning, and at the end", default: false });
const seconds = applecat.setting("seconds", { about: "With a channel: seconds to choose in each turn", default: 40, least: 10, most: 300 });
const joining = applecat.setting("joining", { about: "With a channel: seconds to join a game where everyone leads their own people", default: 30, least: 5, most: 300 });
const rounds = applecat.setting("rounds", { about: "With a channel: turns in a game", default: 25, least: 5, most: 100 });
const helps = applecat.setting("helps", { about: "Tell the channel how to play when someone there says tribes help during a game", default: true });
const totals = applecat.setting("totals", { about: "Say after each turn how much food, wood, gold and knowledge there is", default: true });

const { count, join } = applecat.phrases;
let random = Math.random;
const between = (least, most) => least + Math.floor(random() * (most - least + 1));
const pick = list => list[between(0, list.length - 1)];
const isChance = percent => random() * 100 < percent;
const capital = text => text[0].toUpperCase() + text.slice(1);

const goods = ["food", "wood", "gold", "knowledge"];
// How fast the other peoples grow, how likely they attack, what learning costs, and how many towns each can have.
const levels = {
  easy: { growth: 0.8, raids: 8, learning: 1.3, towns: 6 },
  normal: { growth: 1.3, raids: 15, learning: 1.7, towns: 9 },
  hard: { growth: 2.3, raids: 25, learning: 2.2, towns: 14 },
};
// Who the user can lead, and what they are better at.
const folks = {
  mixed: { are: "people", does: "good at nothing special" },
  farmers: { are: "farmers", does: "1 more food from each farm" },
  traders: { are: "traders", does: "3 more gold from each trade, and 1 more from each market" },
  builders: { are: "builders", does: "2 less wood for everything they build" },
  scholars: { are: "scholars", does: "1 more knowledge from each library, and learning costs a tenth less" },
  fighters: { are: "fighters", does: "1 more soldier each time they train" },
};
// How the other peoples are. The user finds out by dealing with them.
const characters = {
  greedy: "greedy. They love gifts, and forget them soon",
  loyal: "loyal. Once they are friends, they stay friends",
  touchy: "easily offended. A small gift doesn't help much",
  peaceful: "peaceful. They only attack those who are at war with them",
  warlike: "warlike. When they are angry, they come soon",
  curious: "curious. They learn fast, and love to trade",
};
// What can be learned: what it costs, what has to be known before, and what it does.
const skills = {
  pottery: { cost: 8, after: [], does: "room for 3 more people in each town" },
  writing: { cost: 10, after: [], does: "you can build libraries" },
  "the wheel": { cost: 10, after: [], does: "you can build markets" },
  bronze: { cost: 14, after: [], does: "stronger soldiers" },
  "the plow": { cost: 20, after: ["the wheel"], does: "1 more food from each farm" },
  stonework: { cost: 22, after: ["pottery"], does: "you can build walls" },
  sailing: { cost: 30, after: ["the wheel"], does: "5 more gold from each trade" },
  iron: { cost: 38, after: ["bronze"], does: "stronger soldiers, and 1 more wood from each workshop" },
  medicine: { cost: 48, after: ["pottery", "writing"], does: "less harm from sickness, and room for 3 more people in each town" },
  printing: { cost: 60, after: ["writing", "iron"], does: "2 more knowledge from each library" },
  gunpowder: { cost: 75, after: ["iron", "stonework"], does: "stronger soldiers" },
  steam: { cost: 95, after: ["printing", "the plow"], does: "2 more wood from each workshop, and 1 more food from each farm" },
  electricity: { cost: 125, after: ["steam"], does: "2 more gold from each market, and 2 more knowledge from each library" },
  flight: { cost: 160, after: ["electricity", "gunpowder"], does: "stronger soldiers, and 5 more gold from each trade" },
  rockets: { cost: 200, after: ["flight", "medicine"], does: "you can build a ship to the stars" },
};
const ages = [[13, "the Space Age"], [11, "the Age of Machines"], [8, "the Middle Ages"], [6, "the Iron Age"], [3, "the Bronze Age"], [0, "the Stone Age"]];
const buildings = {
  farm: { cost: 6, more: 1, most: 3, does: g => `${3 + foodOfFarm(g)} more food each turn` },
  workshop: { cost: 8, more: 2, most: 2, does: g => `${2 + woodOfWorkshop(g)} more wood each turn` },
  market: { cost: 10, more: 3, most: 1, after: "the wheel", does: g => `${3 + goldOfMarket(g)} more gold each turn` },
  library: { cost: 12, more: 3, most: 1, after: "writing", does: g => `${3 + knowledgeOfLibrary(g)} more knowledge each turn` },
  wall: { cost: 14, more: 4, most: 1, after: "stonework", does: () => "helps a town against attackers" },
};
const plural = { farm: "farms", workshop: "workshops", market: "markets", library: "libraries", wall: "walls" };
// There is only one of each, for whoever finishes it first. The others get there when they know this much.
const works = {
  "the Great Library": { cost: 40, after: "writing", least: 3, does: "5 more knowledge each turn" },
  "the Hanging Gardens": { cost: 45, after: "the plow", least: 4, does: "room for 8 more people" },
  "the Long Wall": { cost: 50, after: "stonework", least: 5, does: "20 more strength at home" },
  "the Lighthouse": { cost: 55, after: "sailing", least: 6, does: "6 more gold each turn" },
  "the Grand Theater": { cost: 70, after: "printing", least: 8, does: "other peoples don't get angry by themselves" },
  "the River Dam": { cost: 90, after: "electricity", least: 11, does: "12 more wood each turn" },
};
const shipParts = 5;
const peoples = ["the Fox Clan", "the River People", "the Hill People", "the Owl Clan", "the Island People", "the Wolf Clan", "the Sand People", "the Forest People"];
const townNames = ["Oakford", "Stonebridge", "Greenhill", "Riverbend", "Northgate", "Applewood", "Silverlake", "Foxhollow", "Windmere", "Highfield", "Sunhaven", "Clearwater", "Ravenrock", "Goldport", "Maplevale", "Snowpeak"];

const levelOf = g => levels[g.level] ?? levels.normal;
// In a short game the others get as far as in the first part of a usual one, since the user can't do more either.
const paceOf = g => Math.max(g.turns, 80);
// They begin slowly, and do more later on.
const lateOf = g => 0.5 + g.turn / paceOf(g);
// Learning costs more in a long game, so that it lasts.
const skillCost = (g, name) => Math.round(skills[name].cost * (g.folk === "scholars" ? 0.9 : 1) * levelOf(g).learning * Math.max(0.5, Math.min(g.turns / 80, 2)));
const knows = (g, skill) => g.skills.includes(skill);
// Whose a great work is: a name, or this for the one who plays. Nobody can be called so.
const mine = "*";
const has = (g, work) => g.works[work] === mine;
const worksOf = g => Object.keys(works).filter(work => has(g, work));
const foodOfFarm = g => (knows(g, "the plow") ? 1 : 0) + (knows(g, "steam") ? 1 : 0) + (g.folk === "farmers" ? 1 : 0);
const woodOfWorkshop = g => (knows(g, "iron") ? 1 : 0) + (knows(g, "steam") ? 2 : 0);
const goldOfMarket = g => (knows(g, "electricity") ? 2 : 0) + (g.folk === "traders" ? 1 : 0);
const knowledgeOfLibrary = g => (knows(g, "printing") ? 2 : 0) + (knows(g, "electricity") ? 2 : 0) + (g.folk === "scholars" ? 1 : 0);
const roomOf = g => g.towns.length * (4 + (knows(g, "pottery") ? 3 : 0) + (knows(g, "medicine") ? 3 : 0)) + (has(g, "the Hanging Gardens") ? 8 : 0);
// What each turn brings, after everyone has eaten.
const incomeOf = g => ({
  food: g.towns.length * 3 + g.farm * (3 + foodOfFarm(g)) - g.people - Math.floor(g.soldiers / 4),
  wood: Math.ceil(g.people / 2) + g.workshop * (2 + woodOfWorkshop(g)) + (has(g, "the River Dam") ? 12 : 0),
  gold: g.towns.length + g.market * (3 + goldOfMarket(g)) + (has(g, "the Lighthouse") ? 6 : 0),
  knowledge: g.towns.length + Math.floor(g.people / 4) + g.library * (3 + knowledgeOfLibrary(g)) + (has(g, "the Great Library") ? 5 : 0),
});
const weaponsOf = g => knows(g, "flight") ? 4 : knows(g, "gunpowder") ? 3 : knows(g, "iron") ? 2 : knows(g, "bronze") ? 1.5 : 1;
const strengthOf = g => g.soldiers * weaponsOf(g);
// At home the people help, and walls do.
const defenseOf = g => strengthOf(g) + g.people / 2 + g.wall * 5 + (has(g, "the Long Wall") ? 20 : 0);
const ageOf = g => ages.find(([least]) => g.skills.length >= least)[1];
const scoreOf = g => g.people + g.towns.length * 5 + g.farm + g.workshop + g.market + g.library + g.wall + g.skills.length * 4 + worksOf(g).length * 8 + g.ship * 10 + Math.floor(g.soldiers / 2) + Math.floor(g.gold / 10);
const theirScore = r => Math.round(r.towns * 9 + r.power / 2 + r.skills * 5 + r.works * 8);
// 4000 BC to 2100, with the years going slower the later it is.
const yearOf = g => {
  const times = [[0, -4000], [0.25, -1000], [0.5, 1000], [0.75, 1800], [1, 2100]];
  const part = Math.min((g.turn - 1) / Math.max(g.turns - 1, 1), 1);
  const at = Math.max(times.findIndex(([p]) => p >= part), 1);
  const [[from, first], [to, last]] = [times[at - 1], times[at]];
  const year = Math.round((first + (last - first) * (part - from) / (to - from)) / 10) * 10;
  return year < 0 ? `${-year} BC` : `${Math.max(year, 1)}`;
};
const moodOf = r => r.mood <= -4 ? "at war with you" : r.mood <= -2 ? "angry with you" : r.mood < 2 ? "neutral" : r.mood < 4 ? "friendly" : "good friends";
const compare = (yours, theirs) => theirs > yours * 1.6 ? "much stronger than you" : theirs > yours * 1.15 ? "stronger than you" : theirs >= yours * 0.85 ? "about as strong as you" : theirs >= yours * 0.5 ? "weaker than you" : "much weaker than you";
const change = (r, by) => {
  r.mood = Math.max(-5, Math.min(5, r.mood + by));
};

// A game that was kept by another version, or by hand, may not fit.
const isWhole = g => g?.kind === 1 && Array.isArray(g.rivals) && Array.isArray(g.towns) && g.towns.length > 0 && Array.isArray(g.skills)
  && ["turn", "turns", "people", "soldiers", ...goods, ...Object.keys(buildings), "ship"].every(kind => Number.isFinite(g[kind]));
const fitting = g => !isWhole(g) ? null : {
  folk: "mixed", works: {}, question: null, ...g,
  rivals: g.rivals.map(r => ({ character: pick(Object.keys(characters)), deals: 0, works: 0, ...r })),
};
let game = fitting(store.get("game", null));
// Other games that were begun, and what the user did in this one until now, to take it back.
const mostKept = 9;
let kept = [store.get("games", [])].flat().map(fitting).filter(g => g);
let history = [];

const save = () => store.set("game", game);
const nameOf = g => g.towns[0];
// A name that no town in the game has. When everyone leads their own people, that is one no player's town has.
const freeName = (g, taken = [...g.towns, ...(g.taken?.() ?? [])]) => {
  const free = townNames.filter(n => !taken.includes(n));
  const more = townNames.flatMap(n => [`New ${n}`, `Old ${n}`, `Upper ${n}`, `Lower ${n}`]).filter(n => !taken.includes(n));
  return pick(free.length > 0 ? free : more);
};
const newGame = (who = folk.value, how = level.value, taken = [game, ...kept].filter(g => g).map(nameOf)) => ({
  kind: 1, turn: 1, turns: turns.value, level: how, folk: who, works: {}, question: null,
  people: 4, food: 12, wood: 10, gold: 5, knowledge: 0, soldiers: 2,
  towns: [pick(townNames.filter(n => !taken.includes(n)))], farm: 1, workshop: 0, market: 0, library: 0, wall: 0, ship: 0,
  skills: [], news: "", over: "",
  rivals: peoples.slice().sort(() => random() - 0.5).slice(0, rivals.value).map(name => ({ name, towns: 2, power: between(7, 11), skills: 0, works: 0, mood: between(-1, 1), coming: 0, character: pick(Object.keys(characters)), deals: 0 })),
});

// What the user can do. Those that take no time leave the turn as it is.
const lessWood = g => g.folk === "builders" ? 2 : 0;
const costOf = (g, kind) => buildings[kind].cost + buildings[kind].more * g[kind] - lessWood(g);
const tradeOf = g => 8 + g.market + (knows(g, "sailing") ? 5 : 0) + (knows(g, "flight") ? 5 : 0) + (g.folk === "traders" ? 3 : 0);
const knowsWell = r => r.deals >= 2;
// Dealing with a people twice tells how they are.
const deal = (r, by) => {
  change(r, by);
  r.deals++;
  return r.deals === 2 ? ` You know them better now: they are ${characters[r.character]}.` : "";
};
const choicesOf = g => {
  if (g.question) {
    return answersOf(g);
  }

  const all = [];
  const add = (key, text, costs, run, isQuick = false) => all.push({ key, text, costs, run, isQuick });
  const food = g.people + 3 + (knows(g, "the plow") ? 3 : 0);
  const wood = g.people + 2 + (knows(g, "iron") ? 3 : 0);
  add("food", `Gather ${food} food`, {}, () => {
    g.food += food;
    return `You gather ${food} food.`;
  });
  add("wood", `Gather ${wood} wood`, {}, () => {
    g.wood += wood;
    return `You gather ${wood} wood.`;
  });

  for (const [kind, { most, after, does }] of Object.entries(buildings)) {
    if ((!after || knows(g, after)) && g[kind] < most * g.towns.length) {
      add(kind, `Build a ${kind}: ${does(g)}`, { wood: costOf(g, kind) }, () => {
        g[kind]++;
        return `You build a ${kind}.`;
      });
    }
  }

  for (const [name, { cost, after, does }] of Object.entries(works)) {
    if (knows(g, after) && !g.works[name]) {
      add(`work ${name}`, `Build ${name}: ${does}. There is only one`, { wood: cost - lessWood(g) }, () => {
        g.works[name] = mine;
        return `You finish ${name}! Everyone talks about it.`;
      });
    }
  }

  if (g.towns.length < townNames.length) {
    const many = g.towns.length;
    add("town", "Start a new town: room for more people and buildings", { food: 10 + 5 * many, wood: 8 + 6 * many - lessWood(g) }, () => {
      const name = freeName(g);
      g.towns.push(name);
      const found = pick([["food", 10, "good land"], ["wood", 10, "a deep forest"], ["gold", 8, "gold in the hills"], ["knowledge", 6, "old stones with signs on them"]]);
      g[found[0]] += found[1];
      return `You start the town of ${name}, and find ${found[2]}: ${found[1]} ${found[0]}.`;
    });
  }

  const trained = g.folk === "fighters" ? 3 : 2;
  add("soldiers", `Train ${trained} soldiers`, { food: 4, wood: 4 }, () => {
    g.soldiers += trained;
    return `You have ${g.soldiers} soldiers now.`;
  });

  if (knows(g, "rockets")) {
    add("ship", `Build part ${g.ship + 1} of ${shipParts} of the ship to the stars`, { wood: 45 - lessWood(g), gold: 25 }, () => {
      g.ship++;
      return `Part ${g.ship} of ${shipParts} of the ship to the stars is ready.`;
    });
  }

  for (const [name, { after, does }] of Object.entries(skills)) {
    if (!knows(g, name) && after.every(s => knows(g, s))) {
      add(`learn ${name}`, `Learn ${name}: ${does}`, { knowledge: skillCost(g, name) }, () => {
        const before = ageOf(g);
        g.skills.push(name);
        return `You learn ${name}.${ageOf(g) !== before ? ` Your people enter ${ageOf(g)}!` : ""}`;
      }, true);
    }
  }

  add("buy food", "Buy 10 food", { gold: 6 }, () => {
    g.food += 10;
    return "You buy 10 food.";
  }, true);
  add("buy wood", "Buy 10 wood", { gold: 8 }, () => {
    g.wood += 10;
    return "You buy 10 wood.";
  }, true);

  for (const r of g.rivals) {
    if (r.mood > -2) {
      const gold = tradeOf(g);
      add(`trade ${r.name}`, `Trade with ${r.name}: ${gold} gold`, { wood: 5 }, () => {
        g.gold += gold;
        const more = deal(r, r.character === "curious" ? 2 : 1);
        return `You trade with ${r.name} and get ${gold} gold. They are ${moodOf(r)}.${more}`;
      });
    }
  }

  for (const r of g.rivals.filter(r => r.mood < 5)) {
    add(`gift ${r.name}`, `Give a gift to ${r.name}: they are ${moodOf(r)}`, { gold: 7 + Math.floor(20 * g.turn / g.turns) }, () => {
      const more = deal(r, r.character === "greedy" ? 3 : r.character === "touchy" ? 1 : 2);
      const isOff = r.coming > 0 && r.mood > -2;
      r.coming = isOff ? 0 : r.coming;
      return `${capital(r.name)} take your gift. They are ${moodOf(r)}.${isOff ? " Their soldiers go home." : ""}${more}`;
    }, true);
  }

  for (const r of g.rivals) {
    add(`attack ${r.name}`, `Attack ${r.name}: they are ${compare(strengthOf(g), homeOf(r))}`, {}, () => attack(g, r));
  }

  return all;
};
// Peoples fight harder in their own towns, and hardest for the last one.
const homeOf = r => r.power * (r.towns === 1 ? 1.6 : 1.2);
const luck = () => 0.75 + random() / 2;
const attack = (g, r) => {
  r.mood = -5;
  // A few soldiers don't do much harm.
  const harm = 0.1 * Math.min(1, strengthOf(g) / homeOf(r));
  if (strengthOf(g) * luck() <= homeOf(r) * luck()) {
    const lost = Math.ceil(g.soldiers / 2);
    g.soldiers -= lost;
    r.power *= 1 - harm;
    return `You attack ${r.name}, and they are too strong. You lose ${count(lost, "soldier")}.`;
  }

  const lost = Math.ceil(g.soldiers / 5);
  g.soldiers -= lost;
  r.towns--;
  r.power *= 0.6;
  r.coming = 0;
  const name = freeName(g);
  g.towns.push(name);
  g.people += 2;
  g.farm++;

  const gold = between(5, 12);
  g.gold += gold;
  const news = `You win against ${r.name}, and lose ${count(lost, "soldier")}. You get their town, which is called ${name} now, and ${gold} gold.`;
  if (r.towns > 0) {
    return news;
  }

  g.rivals = g.rivals.filter(other => other !== r);
  const theirs = Object.keys(works).filter(work => g.works[work] === r.name);
  theirs.forEach(work => { g.works[work] = mine; });
  return `${news} It was their last town, and ${r.name} join your people.${theirs.length > 0 ? ` ${capital(join(theirs))} ${theirs.length === 1 ? "is" : "are"} yours now.` : ""}`;
};

// Things in which the user decides. Each has an answer that costs nothing. "them" is another people, for those that need one.
const questions = {
  strangers: {
    ask: () => "Strangers ask to live with you.",
    answers: g => [
      ["Let them in", { food: 6 }, () => {
        const many = Math.max(0, Math.min(3, roomOf(g) - g.people));
        g.people += many;
        return many > 0 ? `${count(many, "stranger")} ${many === 1 ? "stays" : "stay"} with you.` : "There is no room for them, so they eat and go on.";
      }],
      ["Send them away", {}, () => "They go on to another people."],
    ],
  },
  scholar: {
    ask: () => "A traveling scholar offers old books.",
    answers: g => [
      ["Buy the books", { gold: 10 }, () => {
        const many = 8 + Math.floor(40 * g.turn / g.turns);
        g.knowledge += many;
        return `You get ${many} knowledge.`;
      }],
      ["Say no", {}, () => "The scholar goes on."],
    ],
  },
  forest: {
    ask: () => "There is a very old forest near your town.",
    answers: g => [
      ["Cut it down", {}, () => {
        g.wood += 18;
        return "You get 18 wood.";
      }],
      ["Leave it, and study its plants", {}, () => {
        g.knowledge += 9;
        return "You get 9 knowledge.";
      }],
    ],
  },
  festival: {
    ask: () => "Your people want a festival.",
    answers: g => [
      ["Hold one", { food: 8, gold: 4 }, () => {
        const isRoom = g.people < roomOf(g);
        g.people += isRoom ? 1 : 0;
        g.knowledge += 5;
        return `Everyone sings and tells stories. You get 5 knowledge${isRoom ? ", and a guest stays with you" : ""}.`;
      }],
      ["Let them work", {}, () => {
        g.wood += 5;
        return "You get 5 wood, and some long faces.";
      }],
    ],
  },
  ruins: {
    ask: () => "Hunters find an old ruin. It could be dangerous.",
    answers: g => [
      ["Look inside", {}, () => {
        if (isChance(65)) {
          const gold = between(10, 20);
          g.gold += gold;
          return `You find ${gold} gold.`;
        }

        const lost = Math.min(g.soldiers, 2);
        g.soldiers -= lost;
        return lost > 0 ? `The roof comes down, and you lose ${count(lost, "soldier")}.` : "The roof comes down, and everyone runs home.";
      }],
      ["Stay away", {}, () => "You will never know what was in it."],
    ],
  },
  flood: {
    ask: () => "The river is rising.",
    answers: g => [
      ["Build a dam", { wood: 10 }, () => "The dam holds."],
      ["Hope for the best", {}, () => {
        if (g.farm > 1 && isChance(60)) {
          g.farm--;
          return "The water takes one of your farms.";
        }

        return "The water goes down again.";
      }],
    ],
  },
  hunger: {
    needsThem: true,
    ask: (g, them) => `${capital(them.name)} are hungry, and ask you for food.`,
    answers: (g, them) => [
      ["Give them 10 food", { food: 10 }, () => `They won't forget that.${deal(them, 3)} They are ${moodOf(them)}.`],
      ["Say no", {}, () => `They go home.${deal(them, them.character === "touchy" ? -3 : -1)} They are ${moodOf(them)}.`],
    ],
  },
  secret: {
    needsThem: true,
    ask: (g, them) => `One of your people could take secrets from ${them.name}.`,
    answers: (g, them) => [
      ["Try it", {}, () => {
        const many = 6 + Math.floor(30 * g.turn / g.turns);
        if (isChance(55)) {
          g.knowledge += many;
          return `Nobody sees it, and you get ${many} knowledge.`;
        }

        return `They find out!${deal(them, -3)} They are ${moodOf(them)}.`;
      }],
      ["Tell them about it", {}, () => `They thank you.${deal(them, 1)} They are ${moodOf(them)}.`],
    ],
  },
};
const themOf = g => g.rivals.find(r => r.name === g.question?.them);
const answersOf = g => questions[g.question.name].answers(g, themOf(g)).map(([text, costs, run], i) => ({
  key: `answer ${i + 1}`, text, costs, isQuick: true,
  run() {
    g.question = null;
    return run();
  },
}));
const askOf = g => questions[g.question.name].ask(g, themOf(g));

// Fewer towns have room for fewer buildings.
const loseTown = g => {
  const name = g.towns.pop();
  for (const [kind, { most }] of Object.entries(buildings)) {
    g[kind] = Math.min(g[kind], most * g.towns.length);
  }

  return name;
};
const raid = (g, r) => {
  if (defenseOf(g) * luck() >= r.power * luck()) {
    const lost = Math.min(g.soldiers, Math.ceil(g.soldiers / 6));
    g.soldiers -= lost;
    r.power *= 0.7;
    change(r, 1);
    return `${capital(r.name)} attack, and you drive them off${lost > 0 ? `. You lose ${count(lost, "soldier")}` : ""}.`;
  }

  g.soldiers = Math.floor(g.soldiers / 2);
  r.power *= 0.85;
  change(r, 2);
  if (g.towns.length > 1) {
    r.towns++;
    return `${capital(r.name)} attack and win. They take your town of ${loseTown(g)}.`;
  }

  g.wood = Math.floor(g.wood / 2);
  g.gold = Math.floor(g.gold / 2);
  g.people = Math.max(0, g.people - 2);
  if (g.people < 1) {
    g.over = "lost";
    return `${capital(r.name)} attack and win. Your last people leave ${g.towns[0]}.`;
  }

  return `${capital(r.name)} attack and win. 2 of your people are gone, and half of your wood and gold.`;
};
const chances = [
  g => {
    const food = 6 + 2 * g.farm;
    g.food += food;
    return `A good harvest brings ${food} more food.`;
  },
  g => {
    const lost = Math.min(g.wood, 4 + 2 * g.towns.length);
    g.wood -= lost;
    return lost > 0 ? `A storm takes ${lost} wood.` : "A storm goes by.";
  },
  g => {
    if (g.people >= roomOf(g)) {
      return "Travelers come by, but there is no room for them.";
    }

    g.people++;
    return "A traveler stays and joins your people.";
  },
  g => {
    const gold = 4 + 2 * g.towns.length;
    g.gold += gold;
    return `Children find ${gold} gold in a cave.`;
  },
  g => {
    const lost = Math.min(g.people - 2, knows(g, "medicine") ? 1 : Math.ceil(g.people / 6));
    if (lost < 1) {
      return "Some people are sick, and get well again.";
    }

    g.people -= lost;
    return `A sickness takes ${lost} of your people.`;
  },
  g => {
    const knowledge = 3 + 2 * g.towns.length;
    g.knowledge += knowledge;
    return `An old teacher visits, and you get ${knowledge} knowledge.`;
  },
];

// The rest of the world, after what the user did.
const endTurn = g => {
  const news = [];
  const income = incomeOf(g);
  for (const kind of goods) {
    g[kind] += income[kind];
  }

  if (g.food < 0) {
    g.food = 0;
    if (g.people > 1) {
      g.people--;
      news.push("There isn't enough food, and one of your people leaves.");
    }
  } else if (g.people > roomOf(g)) {
    g.people--;
    news.push("There isn't enough room, and one of your people leaves.");
  } else if (g.people < roomOf(g) && g.food >= g.people + 4) {
    g.food -= Math.ceil(g.people / 2) + 2;
    g.people++;
    news.push(`Your people grow to ${g.people}.`);
  }

  if (events.value && isChance(14)) {
    news.push(pick(chances)(g));
  } else if (choices.value && isChance(12)) {
    const name = pick(Object.keys(questions).filter(q => !questions[q].needsThem || g.rivals.length > 0));
    g.question = { name, them: questions[name].needsThem ? pick(g.rivals).name : null };
  }

  const { growth, raids, towns } = levelOf(g);
  const speed = growth * lateOf(g) / paceOf(g);
  for (const r of g.rivals) {
    r.power += growth * (0.3 + 1.2 * g.turn / paceOf(g)) * (0.6 + random() * 0.8);
    r.skills = Math.min(r.skills + (isChance(speed * (r.character === "curious" ? 1700 : 1200)) ? 1 : 0), 14);
    if (r.towns < towns && isChance(speed * 320)) {
      r.towns++;
    }

    const work = isChance(speed * 90) ? Object.keys(works).find(w => !g.works[w] && r.skills >= works[w].least) : null;
    if (work) {
      g.works[work] = r.name;
      r.works++;
      news.push(`${capital(r.name)} finish ${work}. Nobody else can build it now.`);
    }

    // Loyal friends stay friends.
    if (isChance(12) && !(r.character === "loyal" && r.mood >= 2)) {
      const isDown = g.towns.length > r.towns + 1 || r.character === "greedy" || r.character === "touchy";
      const by = isDown ? has(g, "the Grand Theater") ? 0 : -1 : has(g, "the Grand Theater") ? 1 : pick([-1, 1]);
      const before = moodOf(r);
      change(r, by);
      if (moodOf(r) !== before && r.coming === 0) {
        news.push(`${capital(r.name)} are ${moodOf(r)} now.`);
      }
    }

    if (r.coming > 0) {
      r.coming--;
      if (r.coming === 0) {
        news.push(raid(g, r));
        if (g.over) {
          break;
        }
      } else {
        news.push(`The soldiers of ${r.name} come next turn.`);
      }
    } else if (g.turn > g.turns / 10 && r.mood <= (r.character === "peaceful" ? -4 : -2) && r.power > defenseOf(g) * 0.7 && isChance(raids * (r.character === "warlike" ? 2 : 1))) {
      r.coming = 2;
      news.push(`Watch out: ${r.name} gather soldiers to attack you in 2 turns. They are ${compare(defenseOf(g), r.power)} at home. A gift may stop them.`);
    }
  }

  g.turn++;
  return news;
};
// Points say little about games of another length, or that were harder.
const bestKey = g => `best ${g.level} ${g.turns}`;
const bestOf = g => store.get(bestKey(g), 0);
const rankOf = g => 1 + g.rivals.filter(r => theirScore(r) > scoreOf(g)).length;
// Whether it is over, and what to say then.
const ending = g => {
  g.over ||= g.ship >= shipParts ? "stars" : g.rivals.length === 0 && !g.isShared ? "alone" : g.turn > g.turns ? "time" : "";
  if (!g.over) {
    return [];
  }

  const score = scoreOf(g);
  const best = g === game ? bestOf(g) : 0;
  if (g === game && score > best) {
    store.set(bestKey(g), score);
  }

  const place = rankOf(g);
  return [
    g.over === "stars" ? "Your ship flies to the stars. You win!"
      : g.over === "alone" ? "All peoples are one now. You win!"
        : g.over === "lost" ? "The game is over, and you have lost."
          : `The last turn is over. ${place === 1 ? "You have the most points. You win!" : `You are number ${place} of ${g.rivals.length + 1}.`}`,
    g.over === "time" && g.rivals.length > 0 ? `${capital(join(g.rivals.slice().sort((a, b) => theirScore(b) - theirScore(a)).map((r, i) => i === 0 ? `${r.name} have ${count(theirScore(r), "point")}` : `${r.name} ${theirScore(r)}`)))}.` : "",
    `You have ${count(score, "point")}${best === 0 ? "" : score > best ? `, your best so far in such a game. It was ${best} before` : `. Your best in such a game is ${best}`}.`,
  ];
};

const missing = (g, costs) => Object.entries(costs).filter(([kind, many]) => g[kind] < many).map(([kind, many]) => `${many - g[kind]} more ${kind}`);
const totalsOf = g => `${join(goods.map(kind => `${g[kind]} ${kind}`))}.`;
const leftOf = g => g.turns - g.turn + 1;
// Does one thing in a game, and what comes after when it takes a turn. The answer is what happened, or a problem as a text.
const step = (g, choice, isTurn = !choice.isQuick) => {
  const problem = problemOf(g, choice);
  if (problem) {
    return problem;
  }

  const news = [choice.run()];
  for (const [kind, many] of Object.entries(choice.costs)) {
    g[kind] -= many;
  }

  if (isTurn) {
    if (!isFinished(g)) {
      news.push(...endTurn(g));
    }

    const isOver = isFinished(g);
    if (!isOver) {
      news.push(leftOf(g) === 10 ? "10 turns are left." : leftOf(g) === 1 ? "This is the last turn." : "");
    }

    if (!isOver && g.food + incomeOf(g).food < 0) {
      news.push("Food is running out.");
    }
  }

  return news.filter(n => n);
};
// What a choice needs besides what it costs.
const needOf = (g, choice) => choice.key === "town" && g.people < 4 ? "4 people" : choice.key.startsWith("attack ") && g.soldiers < 2 ? "2 soldiers" : "";
const problemOf = (g, choice) => {
  const lack = missing(g, choice.costs);
  const need = needOf(g, choice);
  return lack.length > 0 ? `You need ${join(lack)}` : need ? `You need ${need} for that` : "";
};
// The same for the user's own game, which is kept and shown. The answer is a problem, when it can't be done.
const act = choice => {
  const g = game;
  const before = { game: JSON.stringify(g), best: bestOf(g) };
  const [towns, isAnswer] = [g.towns.length, Boolean(g.question)];
  const news = step(g, choice);
  if (typeof news === "string") {
    return news;
  }

  isChoosing = false;
  history = [...history, before].slice(-mostBack);
  news.push(...ending(g));
  if (totals.value && !g.over) {
    news.push(totalsOf(g));
  }

  if (g.over) {
    g.question = null;
  } else if (g.question) {
    news.push(`${askOf(g)} What do you do?`);
  }

  playFor(g, choice, g.towns.length < towns, isAnswer);
  g.news = news.join(" ");
  save();
  refresh();
  return "";
};
const mostBack = 20;
// One sound at most, for what matters most. The words say the same.
const playFor = (g, choice, isTownLost, isAnswer) => {
  const sound = g.over ? g.over === "lost" || (g.over === "time" && rankOf(g) > 1) ? "lost" : "won"
    : isTownLost ? "lost"
      : g.rivals.some(r => r.coming === 2) && !choice.isQuick ? "warning"
        : choice.key.startsWith("learn ") ? "learned"
          : !isAnswer && (choice.key === "town" || choice.key === "ship" || choice.key.startsWith("work ") || buildings[choice.key]) ? "built" : null;
  if (sounds.value && sound) {
    applecat.play(`${sound}.wav`);
  }
};
const undo = () => {
  const last = history.pop();
  if (!last) {
    return "There is nothing to take back";
  }

  isChoosing = false;
  game = JSON.parse(last.game);
  store.set(bestKey(game), last.best);
  save();
  refresh();
  return "";
};
// What happened, and after the end also what can be done then.
const newsWith = hint => game.over ? `${game.news} ${hint}` : game.news;
const undone = () => `You take that back. Turn ${game.turn} of ${game.turns}. ${totalsOf(game)}${game.question ? ` ${askOf(game)} What do you do?` : ""}`;
const isFinished = g => g.over !== "" || g.ship >= shipParts || (g.rivals.length === 0 && !g.isShared) || g.turn > g.turns;

const signed = many => many < 0 ? `${-many} less` : `${many} more`;
// The turn in which a game ended. What takes no turn to win with ends it at once.
const lastTurn = g => Math.max(1, Math.min(g.turns, g.over === "lost" || g.over === "time" ? g.turn - 1 : g.turn));
const statusOf = g => {
  const income = incomeOf(g);
  return [
    g.over ? `The game ended in turn ${lastTurn(g)} of ${g.turns}, in ${ageOf(g)}.` : `Turn ${g.turn} of ${g.turns}, the year ${yearOf(g)}, in ${ageOf(g)}.`,
    g.folk === "mixed" ? "" : `You lead ${folks[g.folk].are}: ${folks[g.folk].does}.`,
    `You ${g.over ? "had" : "have"} ${count(g.people, "person", "people")}${g.over ? "" : ` with room for ${roomOf(g)}`}, ${count(g.soldiers, "soldier")}, and ${count(g.towns.length, "town")}: ${join(g.towns)}.`,
    g.over ? "" : `${goods.map(kind => `${capital(kind)} ${g[kind]}, ${signed(income[kind])} each turn`).join(". ")}.`,
    `Buildings: ${join(Object.keys(buildings).filter(kind => g[kind] > 0).map(kind => count(g[kind], kind, plural[kind]))) || "none"}.`,
    g.skills.length > 0 ? `You know ${join(g.skills)}.` : "",
    worksOf(g).length > 0 ? `You built ${join(worksOf(g))}.` : "",
    g.ship > 0 ? `The ship to the stars has ${g.ship} of ${shipParts} parts.` : "",
    `${count(scoreOf(g), "point")}.`,
  ].filter(s => s).join(" ");
};
const peoplesOf = g => g.rivals.length === 0 ? "There are no other peoples any more." : g.rivals.map(r =>
  `${capital(r.name)}: ${moodOf(r)}, ${count(r.towns, "town")}, ${g.over ? "" : `${compare(strengthOf(g), homeOf(r))}, `}${count(theirScore(r), "point")}.${knowsWell(r) ? ` They are ${characters[r.character]}.` : ""}${r.coming > 0 && !g.over ? ` Their soldiers come in ${count(r.coming, "turn")}.` : ""}`).join(" ");

const costsOf = costs => join(Object.entries(costs).map(([kind, many]) => `${many} ${kind}`));
const rowOf = (g, choice) => {
  const price = costsOf(choice.costs);
  // Enter tells how much more it needs.
  return { key: choice.key, choice, text: `${choice.text}${price ? `. Costs ${price}` : ""}${missing(g, choice.costs).length > 0 ? ". Not enough yet" : ""}${needOf(g, choice) ? `. Needs ${needOf(g, choice)}` : ""}` };
};
// Who to lead next. It is there after a game, before the first one, and when the user wants another.
let isChoosing = false;
let nextLevel = null;
const levelNow = () => nextLevel ?? level.value;
const startRows = () => [
  ...Object.keys(folks).sort((a, b) => (b === folk.value) - (a === folk.value)).map(who => ({
    key: `new ${who}`, text: `New game with ${who === "mixed" ? "ordinary people" : folks[who].are}: ${folks[who].does}`,
    run() {
      const problem = start(who, levelNow());
      if (problem) {
        hear(problem);
      } else {
        showOther();
      }
    },
  })),
  { key: "level", text: `How hard it will be: ${levelNow()}. ${isWindow() ? "Enter" : "Its number"} changes it`, run() {
    const all = Object.keys(levels);
    nextLevel = all[(all.indexOf(levelNow()) + 1) % all.length];
    refresh();
    hear(nextLevel);
  } },
  ...(!game || game.over ? [] : [{ key: "back", text: `Go back to your game in ${nameOf(game)}`, run() {
    isChoosing = false;
    showOther();
  } }]),
  ...(game?.over && history.length > 0 ? [{ key: "undo", text: "Take back your last turn, and go on", run() {
    const problem = undo();
    showOther(problem || undone());
  } }] : []),
  ...(game?.over ? [{ key: "ended", text: `How your last game ended: ${game.news}` }] : []),
];
const rowsOf = g => !g || g.over || isChoosing ? startRows() : [
  ...choicesOf(g).map(choice => rowOf(g, choice)),
  // For who reads and doesn't only hear it.
  { key: "status", text: statusOf(g) },
  { key: "peoples", text: peoplesOf(g) },
  ...(g.news ? [{ key: "news", text: g.news }] : []),
];
// AppleCat keeps the user at a row by its key. When a question comes or was answered, all choices are others, and the
// first one takes the key of the row that was pressed. So the user is at it, and not below them all.
const shownAs = new Map();
const shownKey = key => shownAs.get(key) ?? key;
let pressed = null;
const refresh = () => {
  const rows = rowsOf(game);
  if (pressed !== null && Boolean(game?.question) !== pressed.isQuestion) {
    const [mine, first] = [pressed.key, shownKey(rows[0].key)];
    const other = [...shownAs].find(([, shown]) => shown === mine)?.[0] ?? mine;
    shownAs.set(other, first);
    shownAs.set(rows[0].key, mine);
    pressed = null;
  }

  view.rows = rows.map(row => ({ ...row, key: shownKey(row.key) }));
};
// Games that are on are kept, and one that is over isn't.
// One in which nothing was done yet isn't worth keeping.
const isBegun = () => Boolean(game) && !game.over && (game.turn > 1 || history.length > 0);
const keep = () => {
  if (isBegun()) {
    kept = [game, ...kept];
  }

  game = null;
  history = [];
};
const start = (who, how) => {
  if (kept.length >= mostKept && isBegun()) {
    return `You have ${mostKept + 1} games. Delete one first, with /tribes games`;
  }

  const next = newGame(who, how);
  keep();
  game = next;
  isChoosing = false;
  game.news = `Your ${folks[game.folk].are} settle in ${nameOf(game)}, in the year ${yearOf(game)}. ${capital(join(game.rivals.map(r => r.name)))} live nearby. Choose what to do. Learning, buying and gifts take no time. ${totalsOf(game)}`;
  store.set("games", kept);
  save();
  return "";
};
// A terminal has numbers to type, and the names of the buttons.
const isWindow = () => applecat.can("windows");
// In a terminal it is written too, since not everyone there hears it.
const hear = words => isWindow() ? applecat.speak(words) : applecat.print(words, { speak: true });
const pressIt = () => isWindow() ? "press Enter" : "type its number";
const undoIt = () => isWindow() ? "Alt+U takes back your last turn." : "/tribes undo takes back your last turn.";
const none = () => `There is no game now. Choose who you lead, and ${pressIt()}`;
const wordsNow = () => !game ? `Choose who you lead, and ${pressIt()}.`
  : game.over ? `The game is over. Choose who you lead next, and ${pressIt()}.`
    : isChoosing ? `Choose who you lead, and ${pressIt()}. ${isBegun() ? `Your game in ${nameOf(game)} is kept.` : ""}`.trim()
      : game.turn > 1 ? `Turn ${game.turn} of ${game.turns}. ${game.news}` : game.news;
const show = (words = wordsNow()) => {
  if (!view.isOpen) {
    shownAs.clear();
  }

  refresh();
  view.show();
  // The window says its own name first.
  applecat.after(1, () => {
    if (view.isOpen) {
      hear(words);
    }
  });
};
// Shows other rows in a new window, where the user is at the first one. The old one needs a moment to close.
const showOther = words => {
  view.close();
  applecat.after(0.3, () => show(words));
};
// Lets the user choose who to lead. The game that was on is kept.
const again = () => {
  isChoosing = true;
  showOther();
};

const labelOf = g => `${nameOf(g)}: ${g.folk === "mixed" ? "" : `${folks[g.folk].are}, `}${g.level}, ${g.over ? "over" : `turn ${g.turn} of ${g.turns}`}, ${ageOf(g)}, ${count(scoreOf(g), "point")}`;
const gameRows = () => [...(game ? [game] : []), ...kept].map(g => ({ key: nameOf(g), text: `${labelOf(g)}${g === game && !g.over ? ". This is the one you play now" : ""}`, name: nameOf(g) }));
const goOn = name => {
  isChoosing = false;
  if (game && nameOf(game) === name) {
    return;
  }

  const next = kept.find(g => nameOf(g) === name);
  kept = kept.filter(g => g !== next);
  keep();
  game = next;
  store.set("games", kept);
  save();
};
const forget = async name => {
  if (!await applecat.confirm("Delete a game", `This deletes your game in ${name}. It can't be brought back.`, "Delete")) {
    return false;
  }

  if (game && nameOf(game) === name) {
    game = null;
    history = [];
    save();
    view.close();
  }

  kept = kept.filter(g => nameOf(g) !== name);
  store.set("games", kept);
  saved.rows = gameRows();
  return true;
};
const saved = applecat.list("Tribes, your games", {
  empty: "You have no games",
  buttons: {
    "_Go on with it": { closes: true, run(row) {
      goOn(row.name);
      showOther();
    } },
    "_Delete": { run: row => void forget(row.name) },
  },
});
const press = row => {
  pressed = { key: row.key, isQuestion: Boolean(game.question) };
  const problem = act(row.choice);
  pressed = null;
  if (game.over && !problem) {
    showOther(newsWith(`Choose who you lead next, and ${pressIt()}. ${undoIt()}`));
  } else {
    hear(problem || game.news);
  }
};
const view = applecat.list("Tribes", {
  empty: "There is no game now",
  buttons: {
    // The last rows are only for reading.
    "_Do it": { run: row => row.run ? row.run() : row.choice ? press(row) : hear(row.text) },
    "_How am I doing": { needsRow: false, run: () => hear(game ? statusOf(game) : none()) },
    "_Other peoples": { needsRow: false, run: () => hear(game ? peoplesOf(game) : none()) },
    "_What happened": { needsRow: false, run: () => hear(game?.news || none()) },
    "_Undo": { needsRow: false, run() {
      const isOver = Boolean(game?.over);
      const problem = undo();
      if (isOver && !problem) {
        showOther(undone());
      } else {
        hear(problem || undone());
      }
    } },
    "_Games": { needsRow: false, run: () => saved.show(gameRows()) },
    "_New game": { needsRow: false, run: again },
  },
});

// Games with a channel. In a vote, everyone leads one people, and most votes win. Otherwise everyone has their own.
const groups = new Map();
const mostPlayers = 6;
const startOf = "Tribes in ";
const isWhisper = /^Tribes in [^\s\w]\S*: /;
const isOn = group => groups.get(group.place) === group;
const channelOf = group => {
  const network = applecat.network(group.network);
  const where = network?.isConnected ? network.find(group.channel) : null;
  return where?.person(network.nick) ? where : null;
};
const drop = group => {
  applecat.stop(group.timer ?? 0);
  groups.delete(group.place);
};
const later = (group, time, run) => {
  applecat.stop(group.timer ?? 0);
  group.ends = Date.now() + time * 1000;
  group.timer = applecat.after(time, () => channelOf(group) ? run() : waitFor(group, time, run, mostTries));
};
// The connection can be gone for a moment. The game waits 2 minutes for it, and then everyone has the whole time again.
const mostTries = 12;
const waitFor = (group, time, run, tries) => {
  if (!isOn(group)) {
    return;
  }

  if (channelOf(group)) {
    later(group, time, run);
    tell(group, [`I was away for a moment, and the game goes on. There are ${count(time, "second")} from now.`]);
  } else if (tries > 0) {
    group.timer = applecat.after(10, () => waitFor(group, time, run, tries - 1));
  } else {
    drop(group);
    const words = `The game of tribes in ${group.channel} is over, since you aren't there any more.`;
    const where = applecat.network(group.network)?.find(group.channel);
    where ? where.print(words) : applecat.print(words);
  }
};
// Sentences go into as few messages as they fit in, since a server cuts off what is too long. A long one goes on in the next.
const partsOf = (sentence, room) => {
  const parts = [];
  let rest = sentence;
  while (rest.length > room) {
    const end = rest.lastIndexOf(" ", room);
    parts.push(rest.slice(0, end > 0 ? end : room));
    rest = rest.slice(end > 0 ? end + 1 : room);
  }

  return [...parts, rest];
};
const pack = (sentences, room = 370) => sentences.filter(s => s).flatMap(s => partsOf(s, room)).reduce((messages, sentence) => {
  if (messages.length > 0 && messages.at(-1).length + sentence.length < room) {
    messages.push(`${messages.pop()} ${sentence}`);
  } else {
    messages.push(sentence);
  }

  return messages;
}, []);
const tell = (group, sentences) => {
  const where = channelOf(group);
  return where ? pack(sentences).map(m => where.say(m))[0] : false;
};
const whisper = (group, player, sentences) => {
  const where = channelOf(group);
  if (where && player.isYou) {
    where.print(sentences.filter(s => s).join(" "), { speak: true });
  } else if (where) {
    const start = `${startOf}${where.name}: `;
    pack(sentences, 360 - start.length).forEach(m => where.network.send("NOTICE", player.nick, `${start}${m}`));
  }
};

// Three things that can be done now and make sense: something to build, something to learn, and something else.
const peopleOf = nick => `the people of ${nick}`;
const isBuilt = key => key === "town" || key === "ship" || key.startsWith("work ") || Boolean(buildings[key]);
const offersOf = (g, others = []) => {
  const all = choicesOf(g).filter(c => problemOf(g, c) === "");
  if (g.question) {
    return all;
  }

  const isGood = c => {
    const them = g.rivals.find(r => c.key.endsWith(` ${r.name}`));
    return c.key.startsWith("attack ") ? strengthOf(g) > homeOf(them) * 0.8
      : c.key.startsWith("gift ") ? them.mood < 0 || them.coming > 0
        : !c.key.startsWith("buy ") && !isBuilt(c.key) && !c.key.startsWith("learn ");
  };
  const kinds = { build: all.filter(c => isBuilt(c.key)), learn: all.filter(c => c.key.startsWith("learn ")), other: [...all.filter(isGood), ...others] };
  // What is needed now comes first: something against soldiers on their way, and food.
  const enemy = g.rivals.find(r => r.coming > 0);
  const help = enemy ? all.find(c => c.key === `gift ${enemy.name}`) ?? all.find(c => c.key === "soldiers") ?? all.find(c => c.key === "wall") : null;
  const offers = [...(help ? [help] : []), ...(g.food + incomeOf(g).food * 2 < 0 ? all.filter(c => c.key === "food" || c.key === "farm") : [])];
  for (const kind of ["build", "learn", "other", "build", "other", "other"]) {
    const left = kinds[kind].filter(c => !offers.includes(c));
    if (offers.length < 3 && left.length > 0) {
      offers.push(pick(left));
    }
  }

  return offers.slice(0, 3);
};
// In one sentence, so that they come in one message.
const saysOf = offers => offers.map((c, i) => `${i + 1}: ${c.text}.`).join(" ");
const numbersOf = offers => join(offers.map((_, i) => String(i + 1)), "or");

// One turn of a vote: what there is to choose, and then what most people chose.
const askAll = (group, news) => {
  const g = group.game;
  group.votes = new Map();
  group.offers = offersOf(g);
  later(group, group.seconds, () => countVotes(group));
  return tell(group, [...news, `Turn ${g.turn} of ${g.turns}.`, `${g.question ? `${askOf(g)} ` : ""}${saysOf(group.offers)} Say ${numbersOf(group.offers)}.`]);
};
const countVotes = group => {
  const g = group.game;
  const votes = [...group.votes.values()];
  group.missed = votes.length > 0 ? 0 : group.missed + 1;
  if (group.missed > 1) {
    drop(group);
    return tell(group, [`Nobody chose again, so the game is over at turn ${g.turn} of ${g.turns}, with ${count(scoreOf(g), "point")}.`]);
  }

  const many = group.offers.map((_, i) => votes.filter(v => v === i).length);
  const most = Math.max(...many);
  const at = pick(many.flatMap((n, i) => n === most ? [i] : []));
  const isTie = many.filter(n => n === most).length > 1;
  const said = votes.length === 0 ? `Nobody chose, so it is ${at + 1}.` : isTie ? `It is a tie, and ${at + 1} is drawn.` : `${at + 1} wins with ${count(most, "vote")}.`;
  // Answers take no turn, and anything else does here.
  const news = step(g, group.offers[at], !g.question);
  const end = ending(g);
  if (g.over) {
    drop(group);
    return tell(group, [said, ...news, ...end]);
  }

  return askAll(group, [said, ...news, totalsOf(g)]);
};

// A game where everyone leads their own people. All choose at the same time, so nobody waits for the others.
const seat = (group, key, nick, isYou) => {
  if (group.players.some(p => p.key === key)) {
    return true;
  }

  if (group.players.length >= mostPlayers) {
    return false;
  }

  const taken = () => group.players.flatMap(p => p.game.towns);
  const g = Object.assign(newGame(group.folk, group.level, taken()), { isShared: true, turns: group.turns, rivals: [], taken });
  group.players.push({ key, nick, isYou, game: g, vote: null, missed: 0 });
  return true;
};
const peaceful = 5;
const withOthers = (group, player) => {
  const g = player.game;
  return group.players.filter(p => p !== player).flatMap(other => [
    ...(g.wood >= 5 ? [{ key: `trade ${other.nick}`, text: `Trade with ${other.nick}: ${tradeOf(g)} gold for you, and 4 for them`, costs: { wood: 5 }, other, run() {
      g.gold += tradeOf(g);
      other.game.gold += 4;
      group.news.push(`${player.nick} trades with ${other.nick}.`);
      return `You trade with ${other.nick}.`;
    } }] : []),
    ...(g.turn > peaceful && g.soldiers >= 2 && other.game.towns.length > 1 && strengthOf(g) > defenseOf(other.game) * 0.8
      ? [{ key: `attack ${other.nick}`, text: `Attack ${other.nick}, who is ${compare(strengthOf(g), defenseOf(other.game))} at home`, costs: {}, other, run: () => fight(group, player, other) }] : []),
  ]);
};
const fight = (group, player, other) => {
  const [g, its] = [player.game, other.game];
  // Someone else may have been there first, in the same turn.
  if (its.towns.length < 2) {
    return `Someone else took a town from ${other.nick} first, and nobody takes the last one. Your soldiers go home.`;
  }

  if (strengthOf(g) * luck() <= defenseOf(its) * luck()) {
    const lost = Math.ceil(g.soldiers / 2);
    g.soldiers -= lost;
    its.soldiers -= Math.floor(its.soldiers / 5);
    group.news.push(`${player.nick} attacks ${other.nick}, and is driven off.`);
    return `You are driven off by ${other.nick}, and lose ${count(lost, "soldier")}.`;
  }

  g.soldiers -= Math.ceil(g.soldiers / 5);
  its.soldiers = Math.floor(its.soldiers / 2);
  its.people = Math.max(1, its.people - 2);
  const town = loseTown(its);
  g.towns.push(town);
  g.people += 2;
  group.news.push(`${player.nick} attacks ${other.nick}, and takes the town of ${town}.`);
  return `You take the town of ${town} from ${other.nick}.`;
};
const standings = group => {
  const sorted = group.players.slice().sort((a, b) => scoreOf(b.game) - scoreOf(a.game));
  return `${join(sorted.map(p => `${p.nick} has ${scoreOf(p.game)}`))} points.`;
};
const giveChoices = (group, player, news = []) => {
  const g = player.game;
  player.vote = null;
  player.offers = offersOf(g, withOthers(group, player));
  whisper(group, player, [...news, totalsOf(g), `${g.question ? `${askOf(g)} ` : ""}${saysOf(player.offers)}`]);
};
const begin = group => {
  group.players = group.players.filter(p => channelOf(group)?.person(p.nick));
  if (group.players.length < 2) {
    drop(group);
    return tell(group, ["Nobody else joined, so there is no game now."]);
  }

  group.phase = "play";
  group.news = [];
  const told = tell(group, [`${join(group.players.map(p => p.nick))} each lead a people, for ${count(group.turns, "turn")}. Your choices come in a notice, which only you see. Say 1, 2 or 3 here. Nobody can attack before turn ${peaceful + 1}. Most points win.`, `Turn 1 of ${group.turns}.`]);
  group.players.forEach(p => giveChoices(group, p, [`You lead the people of ${nameOf(p.game)}.`]));
  later(group, group.seconds, () => endRound(group));
  return told;
};
const endRound = group => {
  const heard = new Map();
  group.news = [];
  const turn = group.players[0].game.turn;
  // Who is first can win a great work or a fight, so it is someone else each time.
  const order = group.players.map(player => ({ player, at: random() })).sort((a, b) => a.at - b.at).map(({ player }) => player);
  for (const player of order) {
    const g = player.game;
    player.missed = player.vote === null ? player.missed + 1 : 0;
    const food = choicesOf(g).find(c => c.key === "food");
    let choice = player.vote === null ? food ?? player.offers.at(-1) : player.offers[player.vote];
    const other = choice.other?.nick;
    // Another one may have finished the same great work a moment ago.
    const work = choice.key.startsWith("work ") ? choice.key.slice(5) : "";
    const isLate = work !== "" && Boolean(g.works[work]);
    // And someone may have left since the choices were given.
    const isGone = choice.other !== undefined && !group.players.includes(choice.other);
    choice = isLate || isGone ? food : choice;
    // An answer to a question is given, and the turn goes on by itself, so that all stay together.
    const news = step(g, choice, true);
    heard.set(player, [player.vote === null ? "You didn't choose in time." : "", isLate ? `${capital(g.works[work])} were faster with ${work}.` : "", isGone ? `${other} isn't in the game any more.` : "", ...(typeof news === "string" ? [`${news}.`, ...endTurn(g)] : news)]);
    if (work && !isLate) {
      group.players.filter(p => p !== player).forEach(p => { p.game.works[work] = peopleOf(player.nick); });
      group.news.push(`${player.nick} finishes ${work}!`);
    }
  }

  const gone = group.players.filter(p => p.missed > 1 || !channelOf(group)?.person(p.nick));
  group.players = group.players.filter(p => !gone.includes(p));
  // Someone who isn't in the channel any more leaves too, and that isn't for not choosing.
  const isHere = p => Boolean(channelOf(group)?.person(p.nick));
  const [slow, away] = [gone.filter(isHere), gone.filter(p => !isHere(p))].map(ps => ps.map(p => p.nick));
  const news = [
    ...group.news,
    slow.length > 0 ? `${join(slow)} didn't choose again, and ${slow.length === 1 ? "leaves" : "leave"} the game.` : "",
    away.length > 0 ? `${join(away)} ${away.length === 1 ? "isn't" : "aren't"} here any more.` : "",
  ];
  // All turns are at the same time, so two can get there at once.
  const flying = group.players.filter(p => p.game.ship >= shipParts);
  if (group.players.length < 2 || turn >= group.turns || flying.length > 0) {
    drop(group);
    const best = Math.max(...group.players.map(p => scoreOf(p.game)));
    const winners = flying.length > 0 ? flying : group.players.filter(p => scoreOf(p.game) === best);
    return tell(group, [...news, flying.length === 0 ? "" : flying.length === 1 ? `The ship of ${flying[0].nick} flies to the stars.` : `The ships of ${join(flying.map(p => p.nick))} fly to the stars.`, group.players.length === 0 ? "Nobody is left, so the game is over." : `The game is over. ${join(winners.map(p => p.nick))} ${winners.length === 1 ? "wins" : "win"}! ${standings(group)}`]);
  }

  const told = tell(group, [...news, turn % 5 === 0 ? standings(group) : "", `Turn ${turn + 1} of ${group.turns}.`]);
  group.players.forEach(p => giveChoices(group, p, heard.get(p)));
  later(group, group.seconds, () => endRound(group));
  return told;
};
const goOnNow = group => group.kind === "vote" ? countVotes(group) : group.phase === "join" ? begin(group) : endRound(group);
const stateOf = group => {
  const left = count(Math.max(1, Math.ceil((group.ends - Date.now()) / 1000)), "second");
  if (group.kind === "vote") {
    return `${statusOf(group.game)} ${group.game.question ? `${askOf(group.game)} ` : ""}${saysOf(group.offers)} ${count(group.votes.size, "vote")} so far. Time left: ${left}.`;
  }

  if (group.phase === "join") {
    return `${join(group.players.map(p => p.nick))} ${group.players.length === 1 ? "plays" : "play"}. It starts in ${left}.`;
  }

  const you = group.players.find(p => p.isYou);
  const waiting = group.players.filter(p => p.vote === null).map(p => p.nick);
  return `${standings(group)} ${you ? `${statusOf(you.game)} ${saysOf(you.offers)} ` : ""}${join(waiting)} ${waiting.length === 1 ? "hasn't" : "haven't"} chosen yet. Time left: ${left}.`;
};
const howToPlay = isVote => isVote
  ? "Tribes: this channel leads a people from the Stone Age on. Each turn, say 1, 2 or 3 for one of the choices. The one with the most votes is done. People, towns, buildings and knowledge give points. Without enough food, people leave."
  : `Tribes: everyone leads their own people. Say "in" to join before it starts, and "out" to leave. Your choices come in a notice each turn: say 1, 2 or 3 here. Without a choice your people gather food. Towns, people, buildings and knowledge give points, and most points win.`;

applecat.on("message", ({ where, network, sender, text, kind, isOwn, isHistory, isPublic, isFromBot, relayedBy }) => {
  // The choices of the others, on their way to them. The user plays too, and shouldn't see them.
  if (isOwn && kind === "notice" && isWhisper.test(text)) {
    return false;
  }

  const group = !isHistory && isPublic ? groups.get(where.key) : null;
  if (!group) {
    return;
  }

  const said = applecat.plain(text).trim();
  // Not more than twice in a minute.
  if (/^\W*tribes\s+help\W*$/i.test(said)) {
    if (helps.value && Date.now() - group.helped >= 30_000) {
      group.helped = Date.now();
      applecat.after(0, () => tell(group, [howToPlay(group.kind === "vote")]));
    }

    return;
  }

  // What someone does, notices, and what bots or people behind a bridge say are no choices. Everything else is left alone.
  const word = /^[\s"'(]*([1-3]|in|out)[\s"').!]*$/i.exec(said)?.[1].toLowerCase();
  if (!word || kind !== "message" || isFromBot || relayedBy) {
    return;
  }

  const nick = isOwn ? network.nick : sender.name;
  const key = network.fold(nick);
  if (group.kind === "vote") {
    if (group.offers[word - 1]) {
      group.votes.set(key, word - 1);
    }

    return;
  }

  const player = group.players.find(p => p.key === key);
  if (word === "in" && group.phase === "join") {
    if (!seat(group, key, nick, isOwn) && !group.toldFull) {
      group.toldFull = true;
      applecat.after(0, () => tell(group, [`There is room for ${count(mostPlayers, "player")}, and they are all here.`]));
    }
  } else if (word === "out" && player) {
    group.players = group.players.filter(p => p !== player);
    // The answer comes after the message.
    applecat.after(0, () => {
      if (isOn(group) && group.phase === "play") {
        tell(group, [`${nick} leaves the game.`]);
        if (group.players.length < 2 || group.players.every(p => p.vote !== null)) {
          group.players.length === 0 ? drop(group) : endRound(group);
        }
      }
    });
  } else if (player?.offers?.[word - 1]) {
    player.vote = word - 1;
    const { turn } = player.game;
    applecat.after(0, () => {
      // Everyone has chosen, so there is nothing to wait for.
      if (isOn(group) && player.game.turn === turn && group.players.every(p => p.vote !== null)) {
        endRound(group);
      }
    });
  }
});
// Whoever changes nick keeps their people.
applecat.on("nickChanged", ({ network, oldNick, newNick }) => {
  const [old, key] = [network.fold(oldNick), network.fold(newNick)];
  for (const group of groups.values()) {
    if (group.network === network.key && group.kind === "vote" && group.votes.has(old)) {
      group.votes.set(key, group.votes.get(old));
      group.votes.delete(old);
    } else if (group.network === network.key && group.kind !== "vote") {
      const player = group.players.find(p => p.key === old);
      if (player) {
        Object.assign(player, { key, nick: newNick });
        for (const { game: g } of group.players) {
          Object.keys(g.works).filter(work => g.works[work] === peopleOf(oldNick)).forEach(work => { g.works[work] = peopleOf(newNick); });
        }
      }
    }
  }
});
applecat.on("unload", () => groups.clear());

const startGroup = async (where, kind, words) => {
  const time = /\btime (\d{1,3})\b/.exec(words)?.[1];
  const rest = words.replace(/\btime \d{1,3}\b/, "").split(" ").filter(w => w);
  const [who, how, many] = [rest.find(w => folks[w]), rest.find(w => levels[w]), rest.find(w => /^\d{1,3}$/.test(w))];
  if (rest.some(w => ![who, how, many].includes(w)) || (kind !== "vote" && how)) {
    return `Usage: /tribes ${kind}, or /tribes ${kind} 20 time 60 farmers`;
  }

  if (many !== undefined && (many < 5 || many > 100)) {
    return "A game with a channel has 5 to 100 turns";
  }

  if (time !== undefined && (time < 10 || time > 300)) {
    return "There can be 10 to 300 seconds to choose";
  }

  if (groups.has(where.key)) {
    return "There is a game here already. /tribes stop ends it";
  }

  const { network } = where;
  const group = { place: where.key, network: network.key, channel: where.name, kind, phase: "join", seconds: Number(time ?? seconds.value), turns: Number(many ?? rounds.value), folk: who ?? folk.value, level: how ?? level.value, votes: new Map(), offers: [], players: [], news: [], missed: 0, helped: 0, toldFull: false };
  if (!channelOf(group)) {
    return "You aren't in this channel now";
  }

  groups.set(where.key, group);
  const help = helps.value ? "For help, say \"tribes help\"." : "";
  let told;
  if (kind === "vote") {
    group.game = Object.assign(newGame(group.folk, group.level), { turns: group.turns });
    const g = group.game;
    told = askAll(group, [`Tribes! This channel leads the ${folks[g.folk].are} of ${nameOf(g)} together, for ${count(g.turns, "turn")}. There are ${count(group.seconds, "second")} for each choice, and most votes win.`, `${capital(join(g.rivals.map(r => r.name)))} live nearby.`, help, totalsOf(g)]);
  } else {
    seat(group, network.fold(network.nick), network.nick, true);
    later(group, joining.value, () => begin(group));
    told = tell(group, [`Tribes! Everyone leads their own people, for ${count(group.turns, "turn")}. Say "in" to join ${network.nick}. It starts in ${count(joining.value, "second")}.`, help]);
  }

  // Nobody can play what they didn't hear of, such as in a channel where you may not speak.
  const isSent = await told;
  if (isSent === false && isOn(group)) {
    drop(group);
  }

  return isSent;
};

const helpPage = () => [
  "You lead a small people. Help them grow, learn and stay safe, from the Stone Age to the stars. The other peoples are played by AppleCat.",
  "## How to play",
  `\`/tribes\` goes on with the game you had. It has a list of what you can do. ${isWindow() ? "Go to one and press Enter" : "Type the number of one"}. That takes one turn, and then you are told what happened. Learning, buying and gifts take no time, so you can do more in the same turn.`,
  isWindow() ? "Type the first letter to go to a row faster: B for build, L for learn, T for train and trade, G for gather and gifts, A for attack." : "",
  isWindow() ? "## Keys in the window" : "",
  !isWindow() ? "" : "- Enter: do it\n- Alt+H: how you are doing\n- Alt+O: the other peoples\n- Alt+W: what happened last\n- Alt+U: take back the last thing you did\n- Alt+G: your other games\n- Alt+N: a new game",
  "## Ways to win",
  `- Learn everything up to rockets, and build the ${shipParts} parts of the ship to the stars.\n- Win against all other peoples.\n- Have the most points when the last turn is over. People, towns, buildings and what you know give points.\n\nWhen a game is over, the list has who you can lead next, and choosing one starts a new game. ${undoIt()} That works when you lost, too.`,
  "## What you need",
  "- Food: everyone eats 1 each turn. With enough food and room, your people grow. Without food, they leave.\n- Wood: for buildings and new towns.\n- Gold: for gifts, and to buy food and wood.\n- Knowledge: for learning.",
  "## Who you lead",
  Object.values(folks).filter(f => f.are !== "people").map(f => `- ${capital(f.are)}: ${f.does}`).join("\n"),
  "## Great works",
  `There is only one of each, and another people can finish it first.\n\n${Object.entries(works).map(([name, w]) => `- ${capital(name)}, after ${w.after}: ${w.does}`).join("\n")}`,
  "## Good to know",
  `- Each town has room for ${buildings.farm.most} farms, ${buildings.workshop.most} workshops, and one market, library and wall. Then you need another town.\n- Libraries early on help all game long.\n- Peoples who are angry can attack. You hear of it 2 turns before, so you can train soldiers or give a gift. In the first tenth of a game nobody does.\n- Trading makes friends.\n- Each people has a character. Deal with them twice to find out.\n- Now and then something happens and you decide. The list then has only the answers.\n- A new game keeps the one you had. \`/tribes games\` has them all.`,
  "## With a channel",
  `- \`/tribes vote\`: the whole channel leads one people. Each turn there are three choices, everyone says 1, 2 or 3, and the most votes win.\n- \`/tribes together\`: everyone who says "in" leads their own people. Their choices come in a private notice each turn, and all choose at the same time. They can trade, and attack each other after turn ${peaceful}.\n- After either, you can put how many turns, how many seconds, and who is led: \`/tribes vote 20 time 60 farmers\`.\n- \`/tribes next\` goes on without waiting, \`/tribes again\` tells only you how it is, and \`/tribes stop\` ends it.`,
  "## Commands",
  "- `/tribes new farmers hard` starts a game without asking. The words are farmers, traders, builders, scholars or fighters, and easy, normal or hard.\n- `/tribes do build a farm` does what a row says, without the window. The first words are enough.\n- `/tribes status`, `/tribes peoples` and `/tribes last` tell what the buttons do.\n- `/tribes undo` takes back the last thing you did.\n- `/tribes games` shows your games, `/tribes play windmere` goes on with one, and `/tribes delete windmere` deletes it.\n- `/tribes tell` tells this channel or private chat how you are doing.",
].filter(part => part).join("\n\n");

applecat.command("tribes", {
  usage: "[new [WHO] [LEVEL], do WHAT, undo, status, peoples, last, games, play TOWN, delete TOWN, tell, vote, together, next, again, stop, help or help channel]",
  about: "Opens a game in which you lead a people from the Stone Age to the stars. Enter on a row does it, and takes a turn. It goes on where you were the last time. new starts another game and keeps this one, do does what a row says, such as /tribes do build a farm, undo takes it back, status tells how you are doing, peoples tells of the others, last tells what happened, games has all your games, tell tells this channel how you are doing. vote lets this channel lead one people, and together gives everyone their own. next goes on, again tells only you how that is, and stop ends it. help tells how to play",
  complete: ws => ws.length === 1 ? ["new", "do", "undo", "status", "peoples", "last", "games", "play", "delete", "tell", "vote", "together", "next", "again", "stop", "help"]
    : /^(new|vote|together)$/i.test(ws[0]) ? [...Object.keys(folks), ...Object.keys(levels)] : /^(play|delete)$/i.test(ws[0]) ? gameRows().map(r => r.name) : [],
  async run(text, where) {
    const what = text.trim().toLowerCase().replace(/\s+/g, " ");
    if (what === "help") {
      applecat.page("Tribes", helpPage());
      return;
    }

    if (what === "new" || (what === "" && !game)) {
      again();
      return;
    }

    if (what === "") {
      isChoosing = false;
      show();
      return;
    }

    if (what.startsWith("new ")) {
      const words = what.split(" ").slice(1);
      const [who, how] = [words.find(w => folks[w]), words.find(w => levels[w])];
      if (words.some(w => w !== who && w !== how)) {
        return `Usage: /tribes new farmers hard. The words are ${join(Object.keys(folks), "or")}, and ${join(Object.keys(levels), "or")}`;
      }

      const problem = start(who, how);
      if (problem) {
        return problem;
      }

      showOther();
      return;
    }

    if (what === "games") {
      saved.show(gameRows());
      return;
    }

    const wantedGame = /^(play|delete) (.+)$/.exec(what);
    if (wantedGame) {
      const its = gameRows().filter(r => r.name.toLowerCase().startsWith(wantedGame[2]));
      if (its.length !== 1) {
        return "There is no such game. /tribes games shows yours";
      }

      if (wantedGame[1] === "delete") {
        return await forget(its[0].name) ? undefined : "The game is still there";
      }

      goOn(its[0].name);
      showOther();
      return;
    }

    const kind = /^(vote|together)( |$)/.exec(what)?.[1];
    if (kind || /^(next|again|stop|help (channel|chan))$/.test(what)) {
      if (where.kind !== "channel") {
        return "This is for a channel. Only /tribes is your own game";
      }

      const group = groups.get(where.key);
      if (kind) {
        return await startGroup(where, kind, what.slice(kind.length).trim());
      }

      if (what.startsWith("help")) {
        return where.say(howToPlay(group?.kind !== "together"));
      }

      if (!group) {
        return "There is no game with this channel now. /tribes vote starts one";
      }

      if (what === "again") {
        where.print(stateOf(group));
        return;
      }

      if (what === "stop") {
        drop(group);
        return where.say("The game was stopped.");
      }

      return goOnNow(group);
    }

    if (/^(status|peoples|last|tell|undo|do( .*)?)$/.test(what) && !game) {
      return "There is no game now. /tribes starts one";
    }

    if (what === "status" || what === "peoples" || what === "last") {
      where.print(what === "status" ? statusOf(game) : what === "peoples" ? peoplesOf(game) : game.news);
      return;
    }

    if (what === "tell") {
      return where.kind === "server" || where.kind === "window" ? "This is for a channel or a private chat"
        : where.say(`In Tribes, I lead the ${folks[game.folk].are} of ${nameOf(game)}: ${game.over ? "the game is over" : `turn ${game.turn} of ${game.turns}`}, in ${ageOf(game)}, with ${count(game.towns.length, "town")}, ${count(game.people, "person", "people")} and ${count(scoreOf(game), "point")}.`);
    }

    if (what === "undo") {
      const problem = undo();
      if (problem) {
        return problem;
      }

      where.print(undone());
      return;
    }

    const wanted = /^do (.+)$/.exec(what)?.[1];
    if (!wanted) {
      return "Usage: /tribes, /tribes new, /tribes do build a farm, /tribes undo, /tribes status, /tribes games, /tribes vote, or /tribes together. /tribes help tells more";
    }

    if (game.over) {
      return `The game is over. /tribes new starts another${history.length > 0 ? ", and /tribes undo takes back your last turn" : ""}`;
    }

    // The answers to a question can be said by number. "gift fox" and "farm" are enough too.
    const plain = words => words.toLowerCase().replace(/:/g, " ").replace(/\b(a|an|the|with|to|some|\d+)\b/g, " ").replace(/\s+/g, " ").trim();
    const all = choicesOf(game);
    const said = all.filter(c => c.key === `answer ${wanted}` || (plain(wanted) !== "" && plain(c.text).startsWith(plain(wanted))));
    const named = said.length > 0 ? said : all.filter(c => plain(wanted) !== "" && plain(c.key).startsWith(plain(wanted)));
    // "great library" and "fox" are somewhere in it.
    const found = named.length > 0 ? named : all.filter(c => plain(wanted) !== "" && ` ${plain(c.key)}`.includes(` ${plain(wanted)}`));
    if (found.length === 0) {
      return game.question ? `${askOf(game)} You can say ${join(all.map(c => `/tribes do ${c.text.toLowerCase()}`), "or")}` : "You can't do that now. /tribes shows what you can do";
    }

    if (found.length > 1) {
      return `Which one? ${join(found.map(c => c.text.replace(/: .*/, "")), "or")}`;
    }

    const problem = act(found[0]);
    if (problem) {
      return problem;
    }

    where.print(newsWith("/tribes new starts another game, and /tribes undo takes back your last turn."));
  },
});

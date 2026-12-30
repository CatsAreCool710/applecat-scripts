// Lead a people from the Stone Age to the stars with /tribes, alone in a window or with a channel
// @version 1.2.0
// @change 1.2.0 A setting shows what can be chosen in three colors to those who see the channel, with the same words. It is off at first
// @change 1.1.1 The other peoples have equal chances
// @change 1.1.1 A trade route lasts until they are angry or attack
// @change 1.1.1 In a new long game, there are things to learn until much later
// @change 1.1.1 Tells which answer counts when you miss a question
// @change 1.1.1 Tells which soldiers you lose in a fight, and how many buildings
// @change 1.1.1 Changing the name of a town keeps the news right after undo
// @change 1.1.1 A sixth channel can't replace a saved game
// @change 1.1.1 Takes commands also when a saved game is damaged
// @change 1.1.1 Short turns leave time for notices
// @change 1.1.1 Your moves wait for the connection to come back, and the game isn't lost
// @change 1.1.1 A change of nick no longer leaves two players with one name
// @change 1.1.1 Tab offers the next word of its commands
// @change 1.1.1 Says when you were kicked from the channel, and not that you left
// @change 1.1.0 Alt+R repeats a thing for several turns, and Alt+A gives advice
// @change 1.1.0 Turns can be taken back after a restart too
// @change 1.1.0 Scouts explore and meet others, angry peoples can be asked for peace, and good friends can become allies
// @change 1.1.0 There are goals, the story of your people, a list of your best games, and a first lesson
// @change 1.1.0 Alt+X has more to turn on for a new game: seasons, disasters, trade routes, great people, ways to rule, your own names, happiness, and archers and riders
// @change 1.1.0 The settings are on four tabs, and Alt+T opens them. What you choose in the game changes them too
// @change 1.1.0 A game with a channel can be paused and go on later
// @change 1.0.1 Ends when you leave the channel, and tells you so, and says how to play only to people and not to bots
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @uses game_functions 1.1.0
// @group Channel games
// @apps gui cli
// @file built.wav Sound of a building that is ready; made for this script; GPL-3.0-or-later
// @file learned.wav Sound of something learned; made for this script; GPL-3.0-or-later
// @file warning.wav Sound of soldiers on their way; made for this script; GPL-3.0-or-later
// @file won.wav Sound of a won game; made for this script; GPL-3.0-or-later
// @file lost.wav Sound of a lost town or game; made for this script; GPL-3.0-or-later
//
// It says nothing to any channel unless the user asks, and it asks no site. The user's own games are kept on
// this computer after every turn, and so is a game with a channel, with the nicks of its players. While a game
// with a channel is on, messages there that are only 1, 2 or 3 are for it. When everyone leads their own people, they get their choices in a notice that isn't shown to the user.

applecat.help(`
Lead a small people from the Stone Age to the stars. Find food, build, learn, trade or fight. You can play alone against other peoples, or with a channel. Your own game is kept, and goes on where you were.
- \`/tribes\`: goes on with your game, or starts one
- \`/tribes new\`: lists who you can lead, and starts another game
- \`/tribes do build a farm\`: does one thing without the list
- \`/tribes help\`: tells how to play
- \`/set tribes.level hard\`: makes new games harder
- \`/set tribes.turns 40\`: makes new games shorter
- \`/set tribes.colors on\`: the channel sees the three choices of a turn in three colors. Some channels don't let colored messages through, so leave it off there
See: rather, wordchain

## /tribes
{desktop:Enter on a row does it, and takes a turn. Learning, buying and gifts take none.}{terminal:Type the number of what to do. That takes a turn, but learning, buying and gifts take none.}
- \`/tribes\`: goes on with your game, or starts one
- \`/tribes new farmers hard\`: starts a game at once. Leave out either word for what your settings say
- \`/tribes do gift fox\`: does one thing without the list. The first words are enough
- \`/tribes do gather food 5 times\`: does it for 5 turns, until something happens
- \`/tribes advice\`: tells what would be good now, and why
- \`/tribes lesson\`: teaches you to play, one thing at a time
- \`/tribes level hard\`: changes how hard your next game is
- \`/tribes extras\`: lists what else your next game can have. \`/tribes seasons on\` turns one on, and so do happiness, army, disasters, routes, leaders, rule and names
- \`/tribes settings\`: opens all settings of Tribes
- \`/tribes name people Cat Folk\`: gives your people a name. \`/tribes name windmere Catville\` gives a town another one, and \`/tribes name\` asks for all
- \`/tribes story\`: tells what your people did until now. \`/tribes goals\` shows what you can try to reach, and \`/tribes best\` your best games
- \`/tribes undo\`: takes back the last thing you did, up to 20 times
- \`/tribes status\`: tells how you are doing. \`/tribes peoples\` tells of the others, and \`/tribes last\` what happened last
- \`/tribes games\`: shows your games
- \`/tribes play windmere\`: goes on with the game of that town, and \`/tribes delete windmere\` deletes it
- \`/tribes tell\`: tells this channel or private chat how you are doing
- \`/tribes vote\`: this channel leads one people together, and most votes win
- \`/tribes together 20 time 60\`: everyone who joins leads their own people, for 20 turns with 60 seconds each
- \`/tribes next\`: goes on in the channel without waiting
- \`/tribes again\`: tells only you how the game with the channel is
- \`/tribes pause\`: keeps the game with the channel for later, and \`/tribes resume\` goes on with it. Players whose account isn't known say in again then. You can have games with up to five channels at a time, including paused games
- \`/tribes stop\`: ends the game with the channel
- \`/tribes help channel\`: tells the channel how to play

## rivals
How many other peoples there are in a new game: 1, 2, 3, 4 or 5. With fewer there is more room for you, and with more there are more to trade with.
- \`/set tribes.rivals 5\`: a full world

## level
On easy, the other peoples grow slowly, attack less, and learning costs less. On hard, they get further than you unless you plan well.
- \`/set tribes.level easy\`: for a first game

## folk
Each people is good at something, such as farmers, who get more food from each farm.
- \`/set tribes.folk scholars\`: leads scholars, who learn faster

## happiness
Hunger and lost fights make your people unhappy, and then they work less. Festivals and great works cheer them up.
- \`/set tribes.happiness on\`: for new games

## army
Archers are better at home, and riders are better away from it.
- \`/set tribes.army on\`: for new games

## seasons
Farms bring 1 more food in summer and autumn, and 2 less in winter. Each season has 3 turns, and you hear when winter is near.
- \`/set tribes.seasons on\`: for new games

## disasters
A drought, a plague or a volcano comes 4 turns after a warning. Who gets ready for it has little harm.
- \`/set tribes.disasters on\`: for new games

## routes
A people who like you can get a trade route, which brings gold each turn until they are angry or send soldiers.
- \`/set tribes.routes on\`: for new games

## leaders
Now and then someone such as an inventor or a general helps you for 20 turns.
- \`/set tribes.leaders on\`: for new games

## rule
You choose a council, a king or queen, or everyone together. Each is good for something else.
- \`/set tribes.rule on\`: for new games

## names
You are asked for a name for your people, and for each new town. A town can't be called a number or something the game counts, such as food.
- \`/set tribes.names on\`: for new games

## repeats
{desktop:Alt+R does what a row says this many times.}{terminal:Repeat it does something this many times.} It stops when something happens.
- \`/set tribes.repeats 10\`: up to 10 turns at once
`);

// Numbers to choose from in the settings. With offered ones, any other can be typed as well.
const offered = (what, ...numbers) => Object.fromEntries(numbers.map(n => [`${n} ${what}`, n]));
// The settings window has these on tabs.
const setNames = ["turns", "rivals", "level", "folk", "happiness", "army", "seasons", "disasters", "routes", "leaders", "rule", "names", "events", "choices", "repeats", "totals", "sounds", "lesson", "records", "seconds", "joining", "rounds", "helps", "colors"];
const turns = applecat.setting("turns", { tab: "New game", about: "Turns in a new game", default: 80, least: 30, most: 300, presets: offered("turns", 30, 40, 60, 80, 100, 120, 160, 200, 250, 300) });
const rivals = applecat.setting("rivals", { tab: "New game", about: "Other peoples in a new game", default: "3", choices: ["1", "2", "3", "4", "5"] });
const level = applecat.setting("level", { tab: "New game", about: "How hard a new game is", default: "normal", choices: { easy: "Easy", normal: "Normal", hard: "Hard" } });
const folkNames = { mixed: "A bit of everything", farmers: "Farmers", traders: "Traders", builders: "Builders", scholars: "Scholars", fighters: "Fighters" };
const folk = applecat.setting("folk", {
  tab: "New game",
  about: "Who you lead in a new game", default: "mixed",
  choices: folkNames,
});
const happiness = applecat.setting("happiness", { tab: "More for a new game", about: "In a new game, let your people be happy or unhappy, which changes how well they work", default: false });
const army = applecat.setting("army", { tab: "More for a new game", about: "In a new game, have archers and riders besides soldiers", default: false });
const seasons = applecat.setting("seasons", { tab: "More for a new game", about: "In a new game, have seasons: more food in summer and autumn, and less in winter", default: false });
const disasters = applecat.setting("disasters", { tab: "More for a new game", about: "In a new game, have droughts, plagues and volcanoes, with a warning before", default: false });
const routes = applecat.setting("routes", { tab: "More for a new game", about: "In a new game, have trade routes with friends, which bring gold each turn", default: false });
const leaders = applecat.setting("leaders", { tab: "More for a new game", about: "In a new game, let great people join you for some time, such as an inventor", default: false });
const rule = applecat.setting("rule", { tab: "More for a new game", about: "In a new game, choose who rules: a council, a king or queen, or everyone", default: false });
const names = applecat.setting("names", { tab: "More for a new game", about: "In a new game, ask for the names of your people and towns", default: false });
const events = applecat.setting("events", { tab: "While you play", about: "Let things happen by chance, such as a good harvest or a storm", default: true });
const choices = applecat.setting("choices", { tab: "While you play", about: "Let things happen in which you decide, such as strangers who ask to stay", default: true });
const repeats = applecat.setting("repeats", { tab: "While you play", about: "How many times Repeat it does something, if nothing happens", default: 5, least: 2, most: 20, presets: offered("times", 2, 3, 4, 5, 6, 8, 10, 15, 20) });
const totals = applecat.setting("totals", { tab: "While you play", about: "Say after each turn how much food, wood, gold and knowledge there is", default: true });
const sounds = applecat.setting("sounds", { tab: "While you play", about: "Play a sound when something is built or learned, for a warning, and at the end", default: false });
const lesson = applecat.setting("lesson", { tab: "While you play", about: "Offer the first lesson in the list for a new game", default: true });
const records = applecat.setting("records", { tab: "While you play", about: "Keep a list of your 10 best games", default: true });
const seconds = applecat.setting("seconds", { tab: "With a channel", about: "With a channel: seconds to choose in each turn", default: 40, least: 10, most: 300, presets: offered("seconds", 10, 20, 30, 40, 60, 90, 120, 180, 300) });
const joining = applecat.setting("joining", { tab: "With a channel", about: "With a channel: seconds to join a game where everyone leads their own people", default: 30, least: 5, most: 300, presets: offered("seconds", 5, 10, 20, 30, 45, 60, 90, 120, 300) });
const rounds = applecat.setting("rounds", { tab: "With a channel", about: "With a channel: turns in a game", default: 25, least: 5, most: 100, presets: offered("turns", 5, 10, 15, 20, 25, 30, 40, 50, 75, 100) });
const helps = applecat.setting("helps", { tab: "With a channel", about: "Tell the channel how to play when someone there says tribes help during a game", default: true });
const colors = applecat.setting("colors", { tab: "With a channel", about: "Show what can be chosen in three colors to those who see the channel, with the same words", default: false });

const { count, join } = applecat.phrases;
const { channelGames, shuffled } = applecat.use("game_functions");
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

// Three turns each. Over a year, farms bring as much as without them.
const seasonsOfYear = ["spring", "summer", "autumn", "winter"];
const turnOfYear = g => (g.turn - 1) % 12;
const seasonOf = g => g.hasSeasons ? seasonsOfYear[Math.floor(turnOfYear(g) / 3)] : "";
const farmInSeason = { spring: 0, summer: 1, autumn: 1, winter: -2 };
const seasonDoes = { spring: "and farms bring as much as usual", summer: "with 1 more food from each farm", autumn: "with 1 more food from each farm", winter: "with 2 less food from each farm" };
// Great people, who help for some time.
const greats = {
  farmer: { are: "a wise farmer", does: "3 more food each turn" },
  inventor: { are: "an inventor", does: "3 more knowledge each turn" },
  merchant: { are: "a merchant", does: "3 more gold each turn" },
  builder: { are: "a master builder", does: "3 less wood for everything you build" },
  general: { are: "a general", does: "your soldiers fight a fifth better" },
  healer: { are: "a healer", does: "nobody dies of sickness" },
};
const greatNames = ["Mira", "Tarin", "Olen", "Sella", "Bram", "Runa", "Kesta", "Ivo", "Dalia", "Joren"];
const greatTurns = 20;
const mostGreats = 2;
const isLedBy = (g, kind) => g.greats.some(p => p.kind === kind);
// Who rules. It can be changed after some turns.
const rules = {
  council: { are: "a council", does: "1 more knowledge from each town" },
  king: { are: "a king or queen", does: "your soldiers fight a fifth better" },
  everyone: { are: "everyone together", does: "1 more gold from each town" },
};
const ruleTurns = 10;

const levelOf = g => levels[g.level] ?? levels.normal;
// In a short game the others get as far as in the first part of a usual one, since the user can't do more either.
const paceOf = g => Math.max(g.turns, 80);
// They begin slowly, and do more later on.
const lateOf = g => 0.5 + g.turn / paceOf(g);
// Learning costs more in a long game, so that it lasts.
const skillCost = (g, name) => Math.round(skills[name].cost * (g.folk === "scholars" ? 0.9 : 1) * levelOf(g).learning * Math.max(0.5, Math.min(g.turns / 80, g.longLearning ? 3.75 : 2)));
const knows = (g, skill) => g.skills.includes(skill);
// Whose a great work is: a name, or this for the one who plays. Nobody can be called so.
const mine = "*";
const has = (g, work) => g.works[work] === mine;
const worksOf = g => Object.keys(works).filter(work => has(g, work));
const foodOfFarm = g => (knows(g, "the plow") ? 1 : 0) + (knows(g, "steam") ? 1 : 0) + (g.folk === "farmers" ? 1 : 0);
const woodOfWorkshop = g => (knows(g, "iron") ? 1 : 0) + (knows(g, "steam") ? 2 : 0);
const goldOfMarket = g => (knows(g, "electricity") ? 2 : 0) + (g.folk === "traders" ? 1 : 0);
const knowledgeOfLibrary = g => (knows(g, "printing") ? 2 : 0) + (knows(g, "electricity") ? 2 : 0) + (g.folk === "scholars" ? 1 : 0);
const roomOf = g => g.towns.length * (4 + (knows(g, "pottery") ? 3 : 0) + (knows(g, "medicine") ? 3 : 0)) + (has(g, "the Hanging Gardens") ? 8 : 0) + 2 * g.land;
// What each turn brings, after everyone has eaten.
const incomeOf = g => ({
  food: g.towns.length * 3 + g.farm * (3 + foodOfFarm(g) + (farmInSeason[seasonOf(g)] ?? 0)) + (isLedBy(g, "farmer") ? 3 : 0) - g.people - Math.floor(armyOf(g) / 4),
  wood: Math.round(workOf(g) * (Math.ceil(g.people / 2) + g.workshop * (2 + woodOfWorkshop(g)) + (has(g, "the River Dam") ? 12 : 0))),
  gold: Math.round(workOf(g) * (g.towns.length + g.market * (3 + goldOfMarket(g)) + (has(g, "the Lighthouse") ? 6 : 0) + routesOf(g).length * routeGold(g) + (g.rule === "everyone" ? g.towns.length : 0) + (isLedBy(g, "merchant") ? 3 : 0))),
  knowledge: Math.round(workOf(g) * (g.towns.length + Math.floor(g.people / 4) + g.library * (3 + knowledgeOfLibrary(g)) + (has(g, "the Great Library") ? 5 : 0) + (g.rule === "council" ? g.towns.length : 0) + (isLedBy(g, "inventor") ? 3 : 0))),
});
const weaponsOf = g => (knows(g, "flight") ? 4 : knows(g, "gunpowder") ? 3 : knows(g, "iron") ? 2 : knows(g, "bronze") ? 1.5 : 1)
  * (isLedBy(g, "general") ? 1.2 : 1) * (g.rule === "king" ? 1.2 : 1);
const mostRoutes = 3;
const routesOf = g => g.rivals.filter(r => r.hasRoute);
const routeGold = g => 3 + (knows(g, "sailing") ? 2 : 0);
const troops = { soldiers: "soldier", archers: "archer", riders: "rider" };
const armyOf = g => g.soldiers + g.archers + g.riders;
const troopsOf = g => join(Object.entries(troops).filter(([kind]) => kind === "soldiers" || g[kind] > 0).map(([kind, one]) => count(g[kind], one)));
// Away from home. Riders are best at that, and archers at home.
const strengthOf = g => (g.soldiers + g.archers * 0.5 + g.riders * 1.8) * weaponsOf(g);
const alliesOf = g => g.rivals.filter(r => r.isAlly);
// At home the people help, and so do walls and allies.
const defenseOf = g => (g.soldiers + g.archers * 1.8 + g.riders * 0.5) * weaponsOf(g) + g.people / 2 + g.wall * 5 + (has(g, "the Long Wall") ? 20 : 0)
  + alliesOf(g).reduce((all, r) => all + r.power * 0.3, 0);
// Takes soldiers away, from the largest kind first, and tells how many are gone.
const lose = (g, many) => {
  const lost = Math.min(many, armyOf(g));
  for (let i = 0; i < lost; i++) {
    g[Object.keys(troops).reduce((most, kind) => g[kind] > g[most] ? kind : most)]--;
  }

  return lost;
};
// The kinds lost can be different in the same fight.
const losses = (g, many) => {
  const before = Object.entries(troops).map(([kind, one]) => [kind, one, g[kind]]);
  if (!lose(g, many)) return "";
  return join(before.filter(([kind, , had]) => had > g[kind]).map(([kind, one, had]) => count(had - g[kind], one)));
};
// How happy the people are, from 0 to 10, in a game that has this. It goes to the middle by itself, and lower with many people.
const cheer = (g, by) => {
  if (g.joy !== null) {
    g.joy = Math.max(0, Math.min(10, g.joy + by));
  }
};
const feels = g => g.joy <= 3 ? "unhappy" : g.joy >= 8 ? "happy" : "content";
const workOf = g => g.joy === null ? 1 : g.joy <= 3 ? 0.75 : g.joy >= 8 ? 1.15 : 1;
// What the story of a people will tell.
const note = (g, text) => {
  if (g.story.length < 300) {
    g.story.push({ turn: g.turn, year: yearOf(g), text });
  }
};
const ageOf = g => ages.find(([least]) => g.skills.length >= least)[1];
const scoreOf = g => g.people + g.towns.length * 5 + g.farm + g.workshop + g.market + g.library + g.wall + g.skills.length * 4 + worksOf(g).length * 8 + g.ship * 10 + Math.floor(armyOf(g) / 2) + Math.floor(g.gold / 10);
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

// What a game has besides, each only when the user wants it.
const extras = has => ({
  joy: has.happiness ? 6 : null, hasArmy: Boolean(has.army), archers: 0, riders: 0, land: 0, seen: { hills: 0, forest: 0, sea: 0 }, wars: 0, story: [],
  hasSeasons: Boolean(has.seasons), hasDisasters: Boolean(has.disasters), disaster: null, hasRoutes: Boolean(has.routes), hasLeaders: Boolean(has.leaders), greats: [],
  rule: has.rule ? "" : null, ruleSince: 0, isNamed: Boolean(has.names), called: "", lesson: null,
});
const switches = { happiness, army, seasons, disasters, routes, leaders, rule, names };
const usually = () => Object.fromEntries(Object.entries(switches).map(([name, { value }]) => [name, value]));
// A game that was kept by another version, or by hand, may not fit.
const isWhole = g => g?.kind === 1 && Array.isArray(g.rivals) && Array.isArray(g.towns) && g.towns.length > 0 && Array.isArray(g.skills)
  && g.rivals.every(r => typeof r?.name === "string" && r.name.trim()
    && ["towns", "power", "skills", "mood", "coming"].every(key => Number.isFinite(r[key]))
    && ["deals", "works", "truce"].every(key => r[key] === undefined || Number.isFinite(r[key]))
    && (r.character === undefined || known(characters, r.character)))
  && (g.story === undefined || (Array.isArray(g.story) && g.story.every(s => typeof s?.text === "string" && typeof s.year === "string" && Number.isFinite(s.turn))))
  && (g.greats === undefined || (Array.isArray(g.greats) && g.greats.every(p => known(greats, p?.kind) && typeof p.name === "string" && Number.isFinite(p.until))))
  && (g.seen === undefined || ["hills", "forest", "sea"].every(place => Number.isFinite(g.seen?.[place])))
  && ["turn", "turns", "people", "soldiers", ...goods, ...Object.keys(buildings), "ship"].every(kind => Number.isFinite(g[kind]));
// What belongs to a name that isn't there would stop the game from opening, so it is left out.
const known = (all, name) => typeof name === "string" && Object.hasOwn(all, name);
const mended = g => Object.assign(g, {
  folk: known(folks, g.folk) ? g.folk : "mixed",
  level: known(levels, g.level) ? g.level : "normal",
  question: known(questions, g.question?.name) && (!questions[g.question.name].needsThem || themOf(g)) ? g.question : null,
  disaster: known(dangers, g.disaster?.kind) ? g.disaster : null,
  rule: g.rule === null || known(rules, g.rule) ? g.rule : "",
  lesson: lessons[g.lesson] ? g.lesson : null,
});
const fitting = g => !isWhole(g) ? null : mended({
  folk: "mixed", question: null, ...extras({}), ...g,
  // The first version had another word for the user's own.
  works: Object.fromEntries(Object.entries(g.works ?? {}).map(([work, whose]) => [work, whose === "you" ? mine : whose])),
  rivals: g.rivals.map(r => ({ character: pick(Object.keys(characters)), deals: 0, works: 0, isAlly: false, truce: 0, hasRoute: false, ...r })),
});
// The user's game, others that were begun, and what the user did in this one until now, to take it back.
// They are read at the end of the script, when all that a game can have is known.
const mostKept = 9;
let game = null;
let kept = [];
let history = [];

// The last turns are kept too, so that they can be taken back after a restart.
const save = () => {
  store.set("game", game);
  store.set("undo", history.slice(-10));
};
const nameOf = g => g.towns[0];
// The name that the user gave them, or what they are.
const whoOf = g => g.called || folks[g.folk].are;
// A name that no town in the game has. When everyone leads their own people, that is one no player's town has.
const freeName = (g, taken = [...g.towns, ...(g.taken?.() ?? [])]) => {
  const free = townNames.filter(n => !taken.includes(n));
  const more = townNames.flatMap(n => [`New ${n}`, `Old ${n}`, `Upper ${n}`, `Lower ${n}`]).filter(n => !taken.includes(n));
  return pick(free.length > 0 ? free : more);
};
const newGame = (who = folk.value, how = level.value, taken = [game, ...kept].filter(g => g).map(nameOf), also = usually()) => ({
  ...extras(also),
  kind: 1, turn: 1, turns: turns.value, longLearning: true, level: how, folk: who, works: {}, question: null,
  people: 4, food: 12, wood: 10, gold: 5, knowledge: 0, soldiers: 2,
  towns: [pick(townNames.filter(n => !taken.includes(n)))], farm: 1, workshop: 0, market: 0, library: 0, wall: 0, ship: 0,
  skills: [], news: "", over: "",
  rivals: shuffled(peoples, random).slice(0, Number(rivals.value)).map(name => ({ name, towns: 2, power: between(7, 11), skills: 0, works: 0, mood: between(-1, 1), coming: 0, character: pick(Object.keys(characters)), deals: 0, isAlly: false, truce: 0, hasRoute: false })),
});

// What the user can do. Those that take no time leave the turn as it is.
const lessWood = g => (g.folk === "builders" ? 2 : 0) + (isLedBy(g, "builder") ? 3 : 0);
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
        cheer(g, 2);
        note(g, `You finished ${name}.`);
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
      note(g, `You started the town of ${name}.`);
      return `You start the town of ${name}, and find ${found[2]}: ${found[1]} ${found[0]}.`;
    });
  }

  const trained = g.folk === "fighters" ? 3 : 2;
  add("soldiers", `Train ${trained} soldiers`, { food: 4, wood: 4 }, () => {
    g.soldiers += trained;
    return `You have ${troopsOf(g)} now.`;
  });
  if (g.hasArmy) {
    add("archers", `Train ${trained} archers: best at guarding your towns`, { food: 3, wood: 6 }, () => {
      g.archers += trained;
      return `You have ${troopsOf(g)} now.`;
    });
    add("riders", `Train ${trained} riders: best at attacking`, { food: 8, wood: 3 }, () => {
      g.riders += trained;
      return `You have ${troopsOf(g)} now.`;
    });
  }

  if (g.disaster && !g.disaster.isReady) {
    const { gets, costs } = dangers[g.disaster.kind];
    add("ready", `Get ready for the ${g.disaster.kind}: ${gets}`, costs(g), () => {
      g.disaster.isReady = true;
      return `You get ready, and the ${g.disaster.kind} can do much less harm now.`;
    });
  }

  if (g.rule !== null && (g.rule === "" || g.turn - g.ruleSince >= ruleTurns)) {
    for (const [name, { are, does }] of Object.entries(rules).filter(([name]) => name !== g.rule)) {
      add(`rule ${name}`, `Let ${are} rule: ${does}`, {}, () => {
        Object.assign(g, { rule: name, ruleSince: g.turn });
        note(g, `From then on, ${are} ruled.`);
        return `${capital(are)} ${name === "council" || name === "king" ? "rules" : "rule"} now: ${does}. You can change it after ${ruleTurns} turns.`;
      });
    }
  }

  if (g.joy !== null) {
    add("festival", `Hold a festival: your people are ${feels(g)}`, { food: 8, gold: 4 }, () => {
      cheer(g, 3);
      return `Everyone sings and dances. Your people are ${feels(g)}.`;
    });
  }

  for (const [place, { are, after, finds }] of Object.entries(places)) {
    if ((!after || knows(g, after)) && g.seen[place] < mostScouted) {
      add(`scout ${place}`, `Send scouts ${are}: they may find ${finds}`, { food: 4 }, () => explore(g, place));
    }
  }

  if (knows(g, "rockets")) {
    add("ship", `Build part ${g.ship + 1} of ${shipParts} of the ship to the stars`, { wood: 45 - lessWood(g), gold: 25 }, () => {
      g.ship++;
      note(g, `Part ${g.ship} of the ship to the stars was ready.`);
      return `Part ${g.ship} of ${shipParts} of the ship to the stars is ready.`;
    });
  }

  for (const [name, { after, does }] of Object.entries(skills)) {
    if (!knows(g, name) && after.every(s => knows(g, s))) {
      add(`learn ${name}`, `Learn ${name}: ${does}`, { knowledge: skillCost(g, name) }, () => {
        const before = ageOf(g);
        g.skills.push(name);
        if (ageOf(g) !== before) {
          note(g, `Your people entered ${ageOf(g)}.`);
        }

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

  for (const r of g.rivals.filter(r => r.mood <= -2 && r.truce <= g.turn)) {
    add(`peace ${r.name}`, `Ask ${r.name} for peace: they are ${moodOf(r)}`, {}, () => {
      // Those who fear you agree sooner.
      const chance = 40 + (defenseOf(g) >= r.power ? 30 : 0) + (r.character === "peaceful" ? 20 : r.character === "warlike" ? -20 : 0);
      if (!isChance(chance)) {
        return `${capital(r.name)} don't want peace now.`;
      }

      Object.assign(r, { mood: 0, coming: 0, truce: g.turn + peaceTurns });
      note(g, `You made peace with ${r.name}.`);
      return `${capital(r.name)} agree. They won't attack you for ${peaceTurns} turns.`;
    });
  }

  for (const r of g.rivals.filter(r => r.mood >= 4 && !r.isAlly && alliesOf(g).length < mostAllies)) {
    add(`ally ${r.name}`, `Make an alliance with ${r.name}: they help when you are attacked`, { gold: 10 }, () => {
      r.isAlly = true;
      note(g, `${capital(r.name)} became your allies.`);
      return `${capital(r.name)} are your allies now. They help you, as long as they are your friends.`;
    });
  }

  for (const r of g.rivals.filter(r => g.hasRoutes && !r.hasRoute && r.mood >= 2 && routesOf(g).length < mostRoutes)) {
    add(`route ${r.name}`, `Set up a trade route with ${r.name}: ${routeGold(g)} more gold each turn, until they are angry or send soldiers`, { wood: 10, gold: 4 }, () => {
      r.hasRoute = true;
      note(g, `A trade route to ${r.name} was opened.`);
      return `Your carts go to ${r.name} and back now. That brings ${routeGold(g)} gold each turn, until they are angry or send soldiers.`;
    });
  }

  for (const r of g.rivals.filter(r => !r.isAlly)) {
    add(`attack ${r.name}`, `Attack ${r.name}: they are ${compare(strengthOf(g), homeOf(r))}`, {}, () => attack(g, r));
  }

  // A lesson is about one thing at a time.
  return g.lesson === null ? all : all.filter(c => lessons[g.lesson].fits(c.key));
};
// What can come after a warning. Who gets ready for it has little harm.
const dangerTurns = 4;
const moreLater = g => Math.floor(10 * g.turn / g.turns);
const dangers = {
  drought: {
    sign: "It hasn't rained for a long time", gets: "dig wells", costs: g => ({ wood: 8 + moreLater(g) }),
    comes(g) {
      const lost = Math.ceil(g.food * (g.disaster.isReady ? 0.1 : 0.7));
      g.food -= lost;
      if (!lost) return g.disaster.isReady ? "The drought is here. Your wells help." : "The drought is here.";
      return `The drought is here. ${g.disaster.isReady ? "Your wells help, and you" : "You"} lose ${lost} food.`;
    },
  },
  plague: {
    sign: "Travelers tell of a plague", gets: "build a house for the sick", costs: g => ({ wood: 5 + moreLater(g), gold: 5 }),
    comes(g) {
      const lost = isLedBy(g, "healer") || g.disaster.isReady ? 0 : Math.max(0, Math.min(g.people - 1, Math.ceil(g.people / (knows(g, "medicine") ? 8 : 4))));
      g.people -= lost;
      cheer(g, lost > 0 ? -1 : 0);
      return lost > 0 ? `The plague is here, and takes ${lost} of your people.` : "The plague is here, and everyone gets well again.";
    },
  },
  volcano: {
    sign: "The mountain near your town smokes", gets: "bring everything to a safe place", costs: g => ({ food: 6 + moreLater(g) }),
    comes(g) {
      const wood = Math.floor(g.wood * (g.disaster.isReady ? 0.1 : 0.4));
      g.wood -= wood;
      const gone = {};
      for (let i = 0; i < (g.disaster.isReady ? 0 : 2); i++) {
        const kinds = Object.keys(buildings).filter(kind => g[kind] > (kind === "farm" ? 1 : 0));
        if (kinds.length > 0) {
          const kind = pick(kinds);
          g[kind]--;
          gone[kind] = (gone[kind] ?? 0) + 1;
        }
      }

      const lost = Object.entries(gone).map(([kind, many]) => many === 1 ? `a ${kind}` : count(many, kind, plural[kind]));
      if (wood) lost.unshift(`${wood} wood`);
      return `The volcano throws out fire and stones.${lost.length ? ` You lose ${join(lost)}.` : ""}`;
    },
  },
};
const peaceTurns = 12;
const mostAllies = 2;
// Where scouts can go. After a few times there is nothing new.
const mostScouted = 4;
const places = {
  hills: { are: "into the hills", finds: "gold or good land" },
  forest: { are: "into the forest", finds: "food, wood or old things" },
  sea: { are: "across the sea", finds: "gold and new things to learn", after: "sailing" },
};
// They find something, meet someone, or don't all come back.
const explore = (g, place) => {
  g.seen[place]++;
  const many = 6 + Math.floor(24 * g.turn / g.turns);
  const start = `Your scouts go ${places[place].are}`;
  const land = () => {
    g.land++;
    note(g, `Your scouts found good land ${place === "hills" ? "in the hills" : place === "sea" ? "across the sea" : "in the forest"}.`);
    return "find good land. There is room for 2 more people";
  };
  const found = (kind, much, what) => () => {
    g[kind] += much;
    return `find ${what}: ${much} ${kind}`;
  };
  const finds = {
    hills: [found("gold", many + 4, "a river with gold in it"), land],
    forest: [found("food", many + 6, "berries and wild animals"), found("wood", many + 6, "tall trees"), found("knowledge", many, "stones with old signs on them")],
    sea: [found("gold", many + 10, "a chest on a beach"), found("knowledge", many + 6, "people who know other things than you"), land],
  }[place];
  const last = g.seen[place] >= mostScouted ? ` You know ${place === "sea" ? "the sea" : `the ${place}`} well now.` : "";
  if (isChance(15)) {
    const lost = lose(g, 1);
    return `${start}, and ${lost > 0 ? "one of them doesn't come back" : "come back with nothing"}.${last}`;
  }

  if (isChance(40)) {
    meet(g, place);
    return `${start}.${last}`;
  }

  return `${start}, and ${pick(finds)()}.${last}`;
};
// Lets something happen in which the user decides. With a place, it is one of those that scouts can meet there.
const meet = (g, place) => {
  const all = Object.keys(questions).filter(q => (!questions[q].needsThem || g.rivals.length > 0) && (place ? questions[q].at?.includes(place) : !questions[q].isAway));
  const name = pick(all);
  g.question = { name, them: questions[name].needsThem ? pick(g.rivals).name : null };
};
// Peoples fight harder in their own towns, and hardest for the last one.
const homeOf = r => r.power * (r.towns === 1 ? 1.6 : 1.2);
const luck = () => 0.75 + random() / 2;
const attack = (g, r) => {
  r.mood = -5;
  r.truce = 0;
  g.wars++;
  // A few soldiers don't do much harm.
  const harm = 0.1 * Math.min(1, strengthOf(g) / homeOf(r));
  if (strengthOf(g) * luck() <= homeOf(r) * luck()) {
    const lost = losses(g, Math.ceil(armyOf(g) / 2));
    cheer(g, -1);
    note(g, `You attacked ${r.name}, and lost.`);
    r.power *= 1 - harm;
    return `You attack ${r.name}, and they are too strong. You lose ${lost}.`;
  }

  const lost = losses(g, Math.ceil(armyOf(g) / 5));
  cheer(g, 1);
  r.towns--;
  r.power *= 0.6;
  r.coming = 0;
  const name = freeName(g);
  g.towns.push(name);
  g.people += 2;
  g.farm++;

  const gold = between(5, 12);
  g.gold += gold;
  const news = `You win against ${r.name}, and lose ${lost}. You get their town, which is called ${name} now, and ${gold} gold.`;
  note(g, `You won against ${r.name}${r.towns > 0 ? "" : ", and they joined your people"}.`);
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
    at: ["sea"],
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
        cheer(g, 2);
        return `Everyone sings and tells stories. You get 5 knowledge${isRoom ? ", and a guest stays with you" : ""}.`;
      }],
      ["Let them work", {}, () => {
        g.wood += 5;
        cheer(g, -1);
        return "You get 5 wood, and some long faces.";
      }],
    ],
  },
  ruins: {
    at: ["hills", "forest"], good: 0,
    ask: () => "Hunters find an old ruin. It could be dangerous.",
    answers: g => [
      ["Look inside", {}, () => {
        if (isChance(65)) {
          const gold = between(10, 20);
          g.gold += gold;
          return `You find ${gold} gold.`;
        }

        const lost = losses(g, 2);
        return lost ? `The roof comes down, and you lose ${lost}.` : "The roof comes down, and everyone runs home.";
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
    needsThem: true, good: 1,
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
  wolves: {
    at: ["hills", "forest"],
    ask: () => "Wolves come close at night.",
    answers: g => [
      ["Light big fires", { wood: 4 }, () => "The wolves stay away."],
      ["Hunt them", {}, () => {
        if (isChance(armyOf(g) >= 4 ? 75 : 45)) {
          g.food += 12;
          return "The hunt goes well, and you get 12 food.";
        }

        const lost = losses(g, 1);
        return lost ? `The wolves are faster, and you lose ${lost}.` : "The wolves are faster, and everyone runs home.";
      }],
    ],
  },
  merchant: {
    at: ["hills", "forest"],
    ask: () => "A merchant with a broken cart asks you for help.",
    answers: g => [
      ["Mend the cart", { wood: 6 }, () => {
        const gold = 10 + Math.floor(15 * g.turn / g.turns);
        g.gold += gold;
        return `The merchant thanks you with ${gold} gold.`;
      }],
      ["Go on", {}, () => "The merchant looks after you for a long time."],
    ],
  },
  bandits: {
    at: ["hills", "sea"],
    ask: () => "Bandits stand in the way, and want your gold.",
    answers: g => [
      ["Give them 8 gold", { gold: 8 }, () => "They let you pass."],
      ["Fight them", {}, () => {
        if (isChance(Math.min(85, 35 + strengthOf(g) * 3))) {
          const gold = 10 + Math.floor(15 * g.turn / g.turns);
          g.gold += gold;
          return `You drive them off, and find ${gold} gold in their camp.`;
        }

        const lost = losses(g, 2);
        return `They are too many${lost ? `, and you lose ${lost}` : ", and everyone runs home"}.`;
      }],
    ],
  },
  hermit: {
    at: ["hills", "forest"],
    ask: () => "An old woman who lives alone offers to tell you what she knows.",
    answers: g => [
      ["Share a meal with her", { food: 6 }, () => {
        const many = 7 + Math.floor(30 * g.turn / g.turns);
        g.knowledge += many;
        return `She talks all night, and you get ${many} knowledge.`;
      }],
      ["Say goodbye", {}, () => "She smiles, and closes her door."],
    ],
  },
  musicians: {
    at: ["forest", "sea"],
    ask: () => "Musicians without a home would like to play for you.",
    answers: g => [
      ["Let them play", { food: 5 }, () => {
        cheer(g, 2);
        g.knowledge += 4;
        return "They play until the morning, and you get 4 knowledge.";
      }],
      ["Ask them to go", {}, () => "You hear them play far away."],
    ],
  },
  child: {
    needsThem: true, at: ["hills", "forest"],
    ask: (g, them) => `You find a lost child of ${them.name}.`,
    answers: (g, them) => [
      ["Take the child home", { food: 3 }, () => `Everyone there is glad.${deal(them, 3)} They are ${moodOf(them)}.`],
      ["Tell them where the child is", {}, () => `They come at once.${deal(them, 1)} They are ${moodOf(them)}.`],
    ],
  },
  storm: {
    isAway: true, at: ["sea"],
    ask: () => "A storm catches your boat.",
    answers: g => [
      ["Throw food overboard", { food: 6 }, () => "The boat gets lighter, and comes home."],
      ["Hold on", {}, () => {
        if (isChance(55)) {
          g.gold += 9;
          return "The storm takes you to an island, where you find 9 gold.";
        }

        const lost = losses(g, 1);
        return lost ? `The boat comes home without ${lost}.` : "The boat comes home, with nothing in it.";
      }],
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
    const helpers = alliesOf(g).map(a => a.name);
    const lost = losses(g, Math.ceil(armyOf(g) / 6));
    r.power *= 0.7;
    change(r, 1);
    cheer(g, 1);
    note(g, `${capital(r.name)} attacked, and you drove them off.`);
    return `${capital(r.name)} attack, and you drive them off${helpers.length > 0 ? ` with the help of ${join(helpers)}` : ""}${lost ? `. You lose ${lost}` : ""}.`;
  }

  lose(g, Math.ceil(armyOf(g) / 2));
  r.power *= 0.85;
  change(r, 2);
  cheer(g, -2);
  if (g.towns.length > 1) {
    r.towns++;
    const town = loseTown(g);
    note(g, `${capital(r.name)} took your town of ${town}.`);
    return `${capital(r.name)} attack and win. They take your town of ${town}.`;
  }

  note(g, `${capital(r.name)} attacked, and won.`);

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
    const lost = isLedBy(g, "healer") ? 0 : Math.min(g.people - 2, knows(g, "medicine") ? 1 : Math.ceil(g.people / 6));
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
    cheer(g, -2);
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

  if (g.joy !== null && isChance(25)) {
    const [before, usual] = [feels(g), Math.max(2, 6 - Math.floor(g.people / 15))];
    cheer(g, Math.sign(usual - g.joy));
    if (feels(g) === "unhappy" && before !== "unhappy") {
      news.push("Your people are unhappy now, and work less. A festival would help.");
    }
  }

  if (g.question || g.lesson !== null) {
    // Scouts met someone, and that is enough for one turn. In a lesson nothing happens by itself.
  } else if (events.value && isChance(14)) {
    news.push(pick(chances)(g));
  } else if (choices.value && isChance(12)) {
    meet(g);
  }

  const { growth, raids, towns } = levelOf(g);
  const speed = growth * lateOf(g) / paceOf(g);
  for (const r of g.lesson === null ? g.rivals : []) {
    r.power += growth * (0.3 + 1.2 * g.turn / paceOf(g)) * (0.6 + random() * 0.8);
    r.skills = Math.min(r.skills + (isChance(speed * (r.character === "curious" ? 1700 : 1200)) ? 1 : 0), 14);
    if (r.towns < towns && isChance(speed * 320)) {
      r.towns++;
    }

    const work = isChance(speed * 90) ? Object.keys(works).find(w => !g.works[w] && r.skills >= works[w].least) : null;
    if (work) {
      g.works[work] = r.name;
      r.works++;
      note(g, `${capital(r.name)} finished ${work}.`);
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

    if (r.isAlly && r.mood < 2) {
      r.isAlly = false;
      news.push(`${capital(r.name)} aren't your allies any more.`);
    }

    if (r.hasRoute && (r.mood <= -2 || r.coming > 0)) {
      r.hasRoute = false;
      news.push(`Your trade route to ${r.name} is over.`);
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
    } else if (g.turn > g.turns / 10 && r.truce <= g.turn && r.mood <= (r.character === "peaceful" ? -4 : -2) && r.power > defenseOf(g) * 0.7 && isChance(raids * (r.character === "warlike" ? 2 : 1))) {
      r.coming = 2;
      news.push(`Watch out: ${r.name} gather soldiers to attack you in 2 turns. They are ${compare(defenseOf(g), r.power)} at home. A gift may stop them, or asking for peace.`);
    }
  }

  if (g.over) {
    g.turn++;
    return news;
  }

  if (g.disaster) {
    const { kind } = g.disaster;
    g.disaster.turns--;
    if (g.disaster.turns === 0) {
      news.push(dangers[kind].comes(g));
      note(g, `There was a ${kind}.`);
      g.disaster = null;
    } else if (g.disaster.turns === 1) {
      news.push(`The ${kind} comes next turn${g.disaster.isReady ? "" : ", and you aren't ready"}.`);
    }
  } else if (g.hasDisasters && g.lesson === null && g.turn > 6 && leftOf(g) > dangerTurns + 1 && isChance(6)) {
    const kind = pick(Object.keys(dangers));
    g.disaster = { kind, turns: dangerTurns, isReady: false };
    news.push(`${dangers[kind].sign}. A ${kind} comes in ${dangerTurns} turns, and you can get ready for it.`);
  }

  if (g.hasLeaders && g.lesson === null) {
    const old = g.greats.filter(p => p.until <= g.turn);
    g.greats = g.greats.filter(p => !old.includes(p));
    old.forEach(p => news.push(`${p.name}, ${greats[p.kind].are}, is old now and stops working.`));
    if (old.length === 0 && g.greats.length < mostGreats && isChance(7)) {
      const kind = pick(Object.keys(greats).filter(k => !isLedBy(g, k)));
      const name = pick(greatNames.filter(n => !g.greats.some(p => p.name === n)));
      g.greats.push({ kind, name, until: g.turn + greatTurns });
      note(g, `${name}, ${greats[kind].are}, joined your people.`);
      news.push(`${name}, ${greats[kind].are}, joins your people. For ${greatTurns} turns: ${greats[kind].does}.`);
    }
  }

  const before = seasonOf(g);
  g.turn++;
  if (seasonOf(g) !== before) {
    news.push(`${capital(seasonOf(g))} comes, ${seasonDoes[seasonOf(g)]}.`);
  } else if (g.hasSeasons && turnOfYear(g) === 7) {
    news.push("Winter is near. It begins in 2 turns, with 2 less food from each farm.");
  }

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
  // A lesson isn't a game that counts.
  const isMine = g === game && g.lesson === null;
  const best = isMine ? bestOf(g) : 0;
  if (isMine && score > best) {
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
const needOf = (g, choice) => choice.key === "town" && g.people < 4 ? "4 people" : choice.key.startsWith("attack ") && armyOf(g) < 2 ? "2 soldiers"
  : choice.key.startsWith("scout ") && armyOf(g) < 1 ? "a soldier" : "";
const problemOf = (g, choice) => {
  const lack = missing(g, choice.costs);
  const need = needOf(g, choice);
  return lack.length > 0 ? `You need ${join(lack)}` : need ? `You need ${need} for that` : "";
};
// The same for the user's own game, which is kept and shown. The answer is a problem, when it can't be done.
// What happened besides is kept for a moment, for who does the same thing several times.
let besides = [];
const act = (choice, isSilent = false) => {
  const g = game;
  const { story, ...rest } = g;
  const before = { game: JSON.stringify(rest), story: story.length, best: bestOf(g), goals: store.get("goals", []) };
  const [towns, isAnswer, isLesson] = [g.towns.length, Boolean(g.question), g.lesson !== null];
  const news = step(g, choice);
  if (typeof news === "string") {
    return news;
  }

  isChoosing = false;
  history = [...history, before].slice(-mostBack);
  news.push(...ending(g), ...(isLesson ? [] : reached(g)));
  if (g.over) {
    g.question = null;
    if (records.value && !isLesson) {
      before.records = bestGames();
      news.push(addRecord(g));
    }

    note(g, news.find(n => /You win!|you have lost|The last turn is over/.test(n)) ?? "The game was over.");
  }

  // What dealing with a people tells comes with what was done.
  besides = [/You know them better now: .*$/.exec(news[0])?.[0], ...news.slice(1)].filter(n => n);
  if (totals.value && !g.over) {
    news.push(totalsOf(g));
  }

  if (isLesson && !g.over) {
    g.lesson = g.lesson + 1 < lessons.length ? g.lesson + 1 : null;
    const next = g.lesson === null ? lessonEnd() : lessons[g.lesson].say();
    besides.push(next);
    news.push(next);
  }

  if (g.question) {
    news.push(`${askOf(g)} What do you do?`);
  }

  if (!isSilent) {
    playFor(g, choice, g.towns.length < towns, isAnswer);
  }

  g.news = news.filter(n => n).join(" ");
  // Who does it several times keeps and shows it once, at the end.
  if (!isSilent) {
    save();
    refresh();
  }

  return "";
};
// The best games of the user, with the best first.
const mostRecords = 10;
const bestGames = () => [store.get("records", [])].flat().filter(r => Number.isFinite(r?.score));
const addRecord = g => {
  const its = { score: scoreOf(g), who: whoOf(g), town: nameOf(g), level: g.level, turns: g.turns, turn: lastTurn(g), over: g.over, rank: rankOf(g) };
  const all = [...bestGames(), its].sort((a, b) => b.score - a.score).slice(0, mostRecords);
  store.set("records", all);
  const place = all.indexOf(its) + 1;
  return place > 0 && all.length > 1 ? `It is number ${place} in the list of your best games.` : "";
};
const howItEnded = r => r.over === "stars" ? `reached the stars in turn ${r.turn} of ${r.turns}`
  : r.over === "alone" ? `won against all others in turn ${r.turn} of ${r.turns}`
    : r.over === "lost" ? `lost everything in turn ${r.turn} of ${r.turns}`
      : r.rank === 1 ? `had the most points after ${count(r.turns, "turn")}` : `were number ${r.rank} after ${count(r.turns, "turn")}`;
const recordsPage = () => bestGames().map((r, i) => `${i + 1}. ${count(r.score, "point")}: the ${r.who} of ${r.town}, ${r.level}, ${howItEnded(r)}`).join("\n")
  || `There is no game here yet. ${records.value ? "Each one that you play to the end can get here." : "The setting tribes.records is off, so none are kept."}`;
const showRecords = () => applecat.page("Tribes, your best games", recordsPage());
// Does the same thing for some turns, until something happens that the user should know of. It is taken back in one go.
const learnable = g => g.question ? [] : choicesOf(g).filter(c => c.key.startsWith("learn ") && problemOf(g, c) === "");
const repeat = (choice, times) => {
  // What can go wrong, an answer, and what is enough once, such as a gift, is done once.
  if (game.question || /^(attack|scout|peace|ally|gift|learn|work|route|rule) /.test(choice.key) || ["town", "ship", "ready", "festival"].includes(choice.key)) {
    return act(choice);
  }

  const before = history;
  const known = learnable(game).map(c => c.key);
  const news = [];
  let [done, start, more] = [0, null, ""];
  for (let now = choice; done < times && !more; now = choicesOf(game).find(c => c.key === choice.key)) {
    const problem = now ? act(now, true) : "You can't do that any more now";
    if (problem) {
      if (done === 0) {
        return problem;
      }

      news.push(`${problem}.`);
      break;
    }

    done++;
    start ??= history.at(-1);
    // These are told once at the end, and it goes on.
    const usual = [/^Your people grow to/, /^(Spring|Summer|Autumn|Winter) comes/].map(kind => [kind, besides.filter(n => kind.test(n))]).filter(([, found]) => found.length > 0);
    const rest = besides.filter(n => !usual.some(([, found]) => found.includes(n)));
    const [learn] = game.over ? [] : learnable(game).filter(c => !known.includes(c.key));
    more = game.over || game.question || rest.length > 0 || learn;
    for (const [kind, found] of usual) {
      news.splice(0, news.length, ...news.filter(n => !kind.test(n)), ...found);
    }

    news.push(...rest, learn ? `You can learn ${learn.key.slice(6)} now.` : "");
  }

  if (history.at(-1).records) {
    start.records = history.at(-1).records;
  }

  history = [...before.slice(-(mostBack - 1)), start];
  const what = choice.text.replace(/: .*/, "").replace(/\b\d+ /g, "");
  game.news = [`${what}, ${done === 1 ? "once" : `${done} times`}.`, ...news, totals.value && !game.over ? totalsOf(game) : "", game.question ? `${askOf(game)} What do you do?` : ""].filter(n => n).join(" ");
  save();
  refresh();
  if (sounds.value && (game.over || game.rivals.some(r => r.coming === 2))) {
    playFor(game, choice, false, true);
  }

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
  // Fitting, since it may be from an older version.
  game = fitting({ ...JSON.parse(last.game), story: (game?.story ?? []).slice(0, last.story ?? 0) });
  store.set(bestKey(game), last.best);
  store.set("goals", last.goals ?? store.get("goals", []));
  if (last.records) {
    store.set("records", last.records);
  }

  save();
  refresh();
  return "";
};
// What happened, and after the end also what can be done then.
const newsWith = hint => game.over ? `${game.news} ${hint}` : game.news;
const undone = () => `You take that back. Turn ${game.turn} of ${game.turns}. ${totalsOf(game)}${game.question ? ` ${askOf(game)} What do you do?` : ""}`;
const isFinished = g => g.over !== "" || g.ship >= shipParts || (g.rivals.length === 0 && !g.isShared) || g.turn > g.turns;

// The first lesson: one thing at a time, and nothing happens by itself.
const goTo = what => isWindow() ? `Go to "${what}" with the arrow keys, and press Enter.` : `Type the number of "${what}".`;
const lessons = [
  { fits: key => key === "food", say: () => `Everyone eats 1 food each turn, so food comes first. ${isWindow() ? "The list has what you can do. You are at the first row, which gathers food. Press Enter." : goTo("Gather food")}` },
  { fits: key => key === "wood", say: () => "That took a turn. At the end of each turn you also get a little of everything by yourself. Now gather wood, which you need for building." },
  { fits: key => key === "farm", say: () => "With wood you can build. A farm brings food each turn, so that you don't have to gather it. Build one now." },
  { fits: key => key.startsWith("learn "), say: () => `You also have some knowledge now. Learning takes no turn, so you can do it besides. Choose something to learn. ${isWindow() ? "The arrow keys go through the list." : ""}`.trim() },
  { fits: key => key.startsWith("trade "), say: () => "Other peoples live near you. Trade with one of them. It brings gold, and they like you better." },
  { fits: key => key === "soldiers", say: () => "Peoples who are angry can attack you. You always hear of it 2 turns before. Train some soldiers, to be safe." },
  { fits: key => key === "town", say: () => "Each town has room for a few people and buildings. For more you need another one. Start a new town." },
];
const lessonEnd = () => `That was the lesson, and now you can do everything. You win with a ship to the stars, by beating all others, or with the most points at the end. ${isWindow() ? "Alt+A gives advice, Alt+H tells how you are doing, and Alt+U takes back a turn. Go on with this game, or press Alt+N for a new one." : "/tribes advice gives advice, and /tribes status tells how you are doing. Go on with this game, or start a new one with /tribes new."}`;
const teach = () => {
  const problem = start("mixed", "easy", {});
  if (problem) {
    return problem;
  }

  Object.assign(game, { lesson: 0, food: 30, wood: 30, gold: 10, knowledge: 20 });
  game.news = `This is your first lesson. You lead a small people in the town of ${nameOf(game)}. ${lessons[0].say()}`;
  save();
  return "";
};

// What to try for. Each is told of once, the first time.
const goals = {
  town: { are: "Start a second town", is: g => g.towns.length >= 2 },
  explorer: { are: "Explore the hills, the forest and the sea to the end", is: g => Object.values(g.seen).every(many => many >= mostScouted) },
  ally: { are: "Make an alliance", is: g => alliesOf(g).length > 0 },
  works: { are: "Build 3 great works in one game", is: g => worksOf(g).length >= 3 },
  rich: { are: "Have 150 gold", is: g => g.gold >= 150 },
  crowd: { are: "Lead 50 people", is: g => g.people >= 50 },
  wise: { are: "Learn everything there is", is: g => g.skills.length >= Object.keys(skills).length },
  stars: { are: "Reach the stars", is: g => g.over === "stars" },
  early: { are: "Reach the stars in the first three quarters of a game", is: g => g.over === "stars" && g.turn <= g.turns * 0.75 },
  peace: { are: "Win without ever attacking anyone", is: g => isWon(g) && g.wars === 0 },
  alone: { are: "Win against all other peoples", is: g => g.over === "alone" },
  hard: { are: "Win a hard game", is: g => isWon(g) && g.level === "hard" },
};
const isWon = g => g.over === "stars" || g.over === "alone" || (g.over === "time" && rankOf(g) === 1);
const reached = g => {
  const before = store.get("goals", []);
  const now = Object.keys(goals).filter(name => !before.includes(name) && goals[name].is(g));
  if (now.length > 0) {
    store.set("goals", [...before, ...now]);
  }

  return now.map(name => `You reach a goal: ${goals[name].are.toLowerCase()}!`);
};
const goalsPage = () => {
  const done = store.get("goals", []);
  const [has, open] = [true, false].map(is => Object.keys(goals).filter(name => done.includes(name) === is).map(name => `- ${goals[name].are}`).join("\n"));
  return `You have reached ${Object.keys(goals).filter(name => done.includes(name)).length} of ${count(Object.keys(goals).length, "goal")}.\n\n${open ? `## Still to reach\n\n${open}\n\n` : ""}${has ? `## Reached\n\n${has}` : ""}`;
};
const storyPage = g => `The ${whoOf(g)} of ${nameOf(g)}, ${g.over ? "from the beginning to the end" : `until turn ${g.turn} of ${g.turns}`}.\n\n${g.story.map(s => `- ${s.year}, turn ${s.turn}: ${s.text}`).join("\n") || "Nothing much has happened yet."}`;

// What would be good to do now, and why. It isn't always the best, but whoever follows it does well.
const adviceOf = g => {
  const all = choicesOf(g);
  const can = key => all.find(c => c.key === key && problemOf(g, c) === "");
  const best = (keys, why) => {
    const choice = keys.map(can).find(c => c);
    return choice ? { choice, why } : null;
  };
  if (g.question) {
    const good = all[questions[g.question.name].good ?? 0];
    return problemOf(g, good) === "" ? { choice: good, why: "that mostly turns out well" } : { choice: all.find(c => problemOf(g, c) === ""), why: "the other one costs more than you have" };
  }

  if (g.lesson !== null) {
    return { choice: all[0], why: "that is what the lesson is about now" };
  }

  const income = incomeOf(g);
  const isWinterNear = g.hasSeasons && [7, 8].includes(turnOfYear(g)) && g.food + 3 * (income.food - 3 * g.farm) < 0;
  const enemy = g.rivals.find(r => r.coming > 0);
  const isWeak = enemy && defenseOf(g) < enemy.power * 1.2;
  const foodLeft = income.food < 0 ? Math.floor(g.food / -income.food) : Infinity;
  const friend = g.rivals.find(r => r.mood >= 4 && !r.isAlly);
  const angry = g.rivals.find(r => r.mood <= -2 && r.truce <= g.turn && r.power > defenseOf(g) * 0.7);
  const skill = learnable(g).sort((a, b) => a.costs.knowledge - b.costs.knowledge)[0];
  const guards = g.hasArmy ? ["archers", "soldiers"] : ["soldiers"];
  const { most } = buildings.farm;
  return (skill ? { choice: skill, why: "you know enough for it, and it takes no time" } : null)
    ?? (isWeak ? best([`gift ${enemy.name}`], "then their soldiers may go home, and it takes no time") ?? best([...guards, `peace ${enemy.name}`, "wall"], `${enemy.name} are coming`) : null)
    ?? (foodLeft < 3 ? best(["farm", "buy food", "food"], foodLeft === 0 ? "there isn't enough food for the next turn" : `your food runs out in ${count(foodLeft, "turn")}`) : null)
    ?? best(["ready"], g.disaster ? `the ${g.disaster.kind} comes in ${count(g.disaster.turns, "turn")}` : "")
    ?? (isWinterNear ? best(["buy food", "food"], "winter comes soon, and you have too little food for it") : null)
    ?? (g.rule === "" ? best(["rule council"], "it brings knowledge in every turn") : null)
    ?? (g.joy !== null && g.joy <= 3 ? best(["festival"], "your people are unhappy, and work less") : null)
    ?? best(["ship"], "it brings you nearer to the stars")
    ?? best(Object.keys(works).map(w => `work ${w}`), "there is only one, and another people may be faster")
    ?? best(["library"], "knowledge helps you all game long")
    ?? (g.farm < Math.min(2, most) * g.towns.length ? best(["farm"], "with more food your people grow") : null)
    ?? best(["market"], "it brings gold in every turn")
    ?? best(g.rivals.map(r => `route ${r.name}`), "it brings gold in every turn")
    ?? best(["town"], "then there is room for more people and buildings")
    ?? best(["workshop"], "it brings wood in every turn")
    ?? (angry ? best([`gift ${angry.name}`], `${angry.name} are ${moodOf(angry)}`) : null)
    ?? (friend && alliesOf(g).length < mostAllies ? best([`ally ${friend.name}`], "they will help when you are attacked") : null)
    ?? (armyOf(g) < g.turn / 6 ? best(guards, "you have few soldiers for this time") : null)
    ?? best(["farm"], "with more food your people grow")
    ?? best(["wall"], "it helps a town against attackers")
    ?? (g.food > g.people + 8 && armyOf(g) > 1 ? best(Object.keys(places).map(p => `scout ${p}`), "you have food to spare, and they may find something good") : null)
    ?? (g.gold < 20 ? best(g.rivals.map(r => `trade ${r.name}`), "it brings gold, and makes friends") : null)
    ?? (g.food < g.wood ? best(["food"], "you have less food than wood") : best(["wood"], "you need wood for almost everything you build"));
};
const adviceText = g => {
  const { choice, why } = adviceOf(g);
  return `${choice.text.replace(/: .*/, "")}, because ${why}.`;
};

const signed = many => many < 0 ? `${-many} less` : `${many} more`;
// The turn in which a game ended. What takes no turn to win with ends it at once.
const lastTurn = g => Math.max(1, Math.min(g.turns, g.over === "lost" || g.over === "time" ? g.turn - 1 : g.turn));
const statusOf = g => {
  const income = incomeOf(g);
  return [
    g.over ? `The game ended in turn ${lastTurn(g)} of ${g.turns}, in ${ageOf(g)}.` : `Turn ${g.turn} of ${g.turns}, the year ${yearOf(g)}, in ${ageOf(g)}.${g.hasSeasons ? ` It is ${seasonOf(g)}.` : ""}`,
    g.folk === "mixed" ? g.called ? `You lead the ${g.called}.` : "" : `You lead ${g.called ? `the ${g.called}, who are ` : ""}${folks[g.folk].are}: ${folks[g.folk].does}.`,
    g.rule && !g.over ? `${capital(rules[g.rule].are)} ${g.rule === "everyone" ? "rule" : "rules"}: ${rules[g.rule].does}.` : "",
    g.over ? "" : g.greats.map(p => `${p.name}, ${greats[p.kind].are}, helps you for ${count(p.until - g.turn + 1, "more turn")}: ${greats[p.kind].does}.`).join(" "),
    g.disaster && !g.over ? `A ${g.disaster.kind} comes in ${count(g.disaster.turns, "turn")}, and you are ${g.disaster.isReady ? "ready" : "not ready"}.` : "",
    `You ${g.over ? "had" : "have"} ${count(g.people, "person", "people")}${g.over ? "" : ` with room for ${roomOf(g)}`}, ${troopsOf(g)}, and ${count(g.towns.length, "town")}: ${join(g.towns)}.`,
    g.joy === null || g.over ? "" : `Your people are ${feels(g)}.`,
    g.over ? "" : `${goods.map(kind => `${capital(kind)} ${g[kind]}, ${signed(income[kind])} each turn`).join(". ")}.`,
    `Buildings: ${join(Object.keys(buildings).filter(kind => g[kind] > 0).map(kind => count(g[kind], kind, plural[kind]))) || "none"}.`,
    g.skills.length > 0 ? `You know ${join(g.skills)}.` : "",
    worksOf(g).length > 0 ? `You built ${join(worksOf(g))}.` : "",
    g.ship > 0 ? `The ship to the stars has ${g.ship} of ${shipParts} parts.` : "",
    `${count(scoreOf(g), "point")}.`,
  ].filter(s => s).join(" ");
};
const peoplesOf = g => g.rivals.length === 0 ? "There are no other peoples any more." : g.rivals.map(r =>
  `${capital(r.name)}: ${r.isAlly ? "your allies" : moodOf(r)}${r.hasRoute && !g.over ? ", with a trade route" : ""}${r.truce > g.turn && !g.over ? `, at peace with you for ${count(r.truce - g.turn, "turn")}` : ""}, ${count(r.towns, "town")}, ${g.over ? "" : `${compare(strengthOf(g), homeOf(r))}, `}${count(theirScore(r), "point")}.${knowsWell(r) ? ` They are ${characters[r.character]}.` : ""}${r.coming > 0 && !g.over ? ` Their soldiers come in ${count(r.coming, "turn")}.` : ""}`).join(" ");

const costsOf = costs => join(Object.entries(costs).map(([kind, many]) => `${many} ${kind}`));
const rowOf = (g, choice) => {
  const price = costsOf(choice.costs);
  // Enter tells how much more it needs.
  return { key: choice.key, choice, text: `${choice.text}${price ? `. Costs ${price}` : ""}${missing(g, choice.costs).length > 0 ? ". Not enough yet" : ""}${needOf(g, choice) ? `. Needs ${needOf(g, choice)}` : ""}` };
};
// Who to lead next. It is there after a game, before the first one, and when the user wants another.
let isChoosing = false;
// What the next game has is in the settings, so that the lists here and the settings window always tell the same.
const isNext = name => switches[name].value;
const onOff = is => is ? "on" : "off";
const extra = {
  happiness: { are: "Happy and unhappy people", does: "happy ones work more, and unhappy ones less" },
  army: { are: "Archers and riders", does: "archers guard best, and riders attack best" },
  seasons: { are: "Seasons", does: "more food in summer and autumn, and less in winter" },
  disasters: { are: "Disasters", does: "droughts, plagues and volcanoes, with a warning before" },
  routes: { are: "Trade routes", does: "friends bring you gold each turn" },
  leaders: { are: "Great people", does: "now and then someone such as an inventor helps you for some time" },
  rule: { are: "Ways to rule", does: "a council, a king or queen, or everyone together" },
  names: { are: "Your own names", does: "you are asked for the names of your people and towns" },
};
const nexts = {
  level: { are: "How hard your next game is", now: () => level.value, words: Object.keys(levels) },
  ...Object.fromEntries(Object.keys(switches).map(name => [name, { are: `${extra[name].are} in your next game`, now: () => onOff(isNext(name)), words: ["off", "on"] }])),
};
// Changes it to that, or else to the one after what it is now, and tells what it is then.
const setNext = (name, to) => {
  const { are, now, words } = nexts[name];
  const word = to ?? words[(words.indexOf(now()) + 1) % words.length];
  applecat.set(`tribes.${name}`, word);
  return `${are}: ${word}`;
};
const extraRows = () => Object.keys(extra).map(name => ({ key: name, name, text: `${extra[name].are}: ${onOff(isNext(name))}. That is: ${extra[name].does}` }));
const setAll = to => {
  Object.keys(extra).forEach(name => setNext(name, to));
  return `Everything here is ${to} in your next game`;
};
const extrasList = applecat.list("Tribes, more for your next game", {
  empty: "There is nothing here",
  buttons: {
    "_Change it": { run: row => hear(setNext(row.name)) },
    "_All on": { needsRow: false, run: () => hear(setAll("on")) },
    "All o_ff": { needsRow: false, run: () => hear(setAll("off")) },
  },
});
const showExtras = () => extrasList.show(extraRows());
// Also when it was changed in the settings window or with /set.
applecat.on("settingChanged", () => {
  if (view.isOpen) {
    refresh();
  }

  if (extrasList.isOpen) {
    extrasList.rows = extraRows();
  }
});
const startRows = () => [
  ...Object.keys(folks).sort((a, b) => (b === folk.value) - (a === folk.value)).map(who => ({
    key: `new ${who}`, text: `New game with ${who === "mixed" ? "ordinary people" : folks[who].are}: ${folks[who].does}`,
    async run() {
      const problem = start(who, level.value, usually());
      if (problem) {
        hear(problem);
        return;
      }

      const wrong = await nameNew();
      showOther(wrong ? `${wrong}. ${wordsNow()}` : undefined);
    },
  })),
  { key: "level", text: `${nexts.level.are}: ${level.value}. ${isWindow() ? "Enter or Alt+E" : "Its number"} changes it`, run: () => hear(setNext("level")) },
  { key: "extras", text: `More for your next game: ${join(Object.keys(extra).filter(isNext).map(name => extra[name].are.toLowerCase())) || "nothing yet"}. ${isWindow() ? "Enter or Alt+X" : "Its number"} shows what there is`, run: () => showExtras() },
  ...(lesson.value ? [{ key: "lesson", text: "First lesson: learn to play in a few minutes", run() {
    const problem = teach();
    if (problem) {
      hear(problem);
    } else {
      showOther();
    }
  } }] : []),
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
  if (pressed !== null && (Boolean(game?.question) !== pressed.isQuestion || (game?.lesson ?? null) !== pressed.lesson)) {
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
const settle = g => {
  g.story = [];
  g.news = `${g.called ? `The ${g.called}` : `Your ${folks[g.folk].are}`} settle in ${nameOf(g)}, in the year ${yearOf(g)}. ${capital(join(g.rivals.map(r => r.name)))} live nearby. Choose what to do. Learning, buying and gifts take no time. ${totalsOf(g)}`;
  note(g, `${g.called ? `The ${g.called}` : "Your people"} settled in ${nameOf(g)}.`);
};
const start = (who, how, also) => {
  if (kept.length >= mostKept && isBegun()) {
    return `You have ${mostKept + 1} games. Delete one first, with /tribes games`;
  }

  const next = newGame(who, how, undefined, also);
  keep();
  game = next;
  isChoosing = false;
  settle(game);
  store.set("games", kept);
  save();
  return "";
};
// Names that the user gives. They are words, so that they can be typed in a command and read in a sentence.
const nameProblem = (name, others) => name.length > 30 ? "A name can have 30 letters at most"
  : !/^[\p{L}\p{N}][\p{L}\p{M}\p{N}' .-]*$/u.test(name) ? "A name has only letters, numbers and spaces"
    : others.some(o => o.toLowerCase() === name.toLowerCase()) ? `${name} is there already` : "";
// Changes it in what can be taken back too, so that it stays when the user does that.
const renameAll = (g, from, to) => {
  // Only as a whole name: Oakford isn't New Oakford, and a town called A isn't every a.
  const names = [...new Set([...g.towns, from])].sort((a, b) => b.length - a.length).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const called = new RegExp(`(?<![\\p{L}\\p{N}])(?:${names.join("|")})(?![\\p{L}\\p{N}])`, "gu");
  const inText = text => text.replace(called, name => name === from ? to : name);
  const change = its => {
    its.towns = its.towns.map(n => n === from ? to : n);
    its.news = inText(its.news);
  };
  change(g);
  g.story.forEach(s => { s.text = inText(s.text); });
  history.forEach(h => {
    const its = JSON.parse(h.game);
    change(its);
    h.game = JSON.stringify(its);
  });
};
const tidy = name => String(name ?? "").trim().replace(/\s+/g, " ");
const counted = new Set([...goods, ...Object.keys(troops), ...Object.values(troops), ...Object.keys(buildings), ...Object.values(plural),
  "person", "people", "town", "towns", "turn", "turns", "point", "points", "skill", "skills", "part", "parts", "ship", "stranger", "strangers"]);
// The answer is a problem, or nothing.
const callTown = (g, from, name) => {
  const to = tidy(name);
  if (to === "" || to === from) {
    return "";
  }

  if (/^\p{N}+$/u.test(to) || counted.has(to.toLowerCase())) {
    return "Give the town a name other than a number or something the game counts";
  }

  const problem = nameProblem(to, [...g.towns.filter(n => n !== from), ...kept.map(nameOf)]);
  if (!problem) {
    renameAll(g, from, to);
  }

  return problem;
};
const callPeople = (g, name) => {
  // They are told of as "the" and their name.
  const to = tidy(name).replace(/^the /i, "");
  const problem = to === "" ? "" : nameProblem(to, []);
  if (!problem) {
    g.called = to;
    history.forEach(h => { h.game = JSON.stringify({ ...JSON.parse(h.game), called: to }); });
  }

  return problem;
};
// When a game with own names begins, and when it gets another town.
const nameNew = async () => {
  const g = game;
  if (!g.isNamed) {
    return "";
  }

  const answer = await applecat.ask("Name your people", { people: { about: "Your people, such as Cat Folk", default: "" }, town: { about: "Your first town", default: nameOf(g) } }, { text: "What you leave as it is stays so.", yes: "Start" });
  if (!answer || game !== g) {
    return "";
  }

  const problem = callPeople(g, answer.people) || callTown(g, nameOf(g), answer.town);
  settle(g);
  save();
  return problem;
};
const nameTown = async () => {
  const g = game;
  const from = g.towns.at(-1);
  const answer = await applecat.ask("Name your new town", { town: { about: "Its name", default: from } }, { yes: "Name it" });
  if (!answer || game !== g) {
    return "";
  }

  const problem = callTown(g, from, answer.town);
  save();
  refresh();
  return problem;
};
const mostNamed = 12;
const askNames = async () => {
  const g = game;
  if (!g) {
    return none();
  }

  const towns = g.towns.slice(0, mostNamed);
  const answer = await applecat.ask("Tribes, your names", {
    people: { about: "Your people, such as Cat Folk", default: g.called },
    ...Object.fromEntries(towns.map((name, i) => [`town${i + 1}`, { about: `Town ${i + 1}`, default: name }])),
  }, { yes: "Change them" });
  if (!answer || game !== g) {
    return "";
  }

  const problems = [callPeople(g, answer.people), ...towns.map((name, i) => callTown(g, name, answer[`town${i + 1}`]))].filter(p => p);
  save();
  refresh();
  return problems.length > 0 ? problems.join(". ") : `You lead the ${whoOf(g)} of ${join(g.towns)}.`;
};
// A terminal has numbers to type, and the names of the buttons.
const isWindow = () => applecat.can("windows");
// In a terminal it is written too, since not everyone there hears it.
const hear = words => isWindow() ? applecat.speak(words) : applecat.print(words, { speak: true });
const pressIt = () => isWindow() ? "press Enter" : "type its number";
const undoIt = () => isWindow() ? "Alt+U takes back your last turn." : "/tribes undo takes back your last turn.";
const none = () => `There is no game now. Choose who you lead, and ${pressIt()}`;
const levelHint = () => isWindow() ? " Alt+E changes how hard it is, and Alt+X shows what else a game can have." : "";
const wordsNow = () => !game ? `Choose who you lead, and ${pressIt()}.${levelHint()}${lesson.value && bestGames().length === 0 ? " The first lesson is at the end of the list." : ""}`
  : game.over ? `The game is over. Choose who you lead next, and ${pressIt()}.${levelHint()}`
    : isChoosing ? `Choose who you lead, and ${pressIt()}.${levelHint()}${isBegun() ? ` Your game in ${nameOf(game)} is kept.` : ""}`
      : game.turn > 1 ? `Turn ${game.turn} of ${game.turns}. ${game.news}` : game.news;
let willSay = 0;
const show = (words = wordsNow()) => {
  if (!view.isOpen) {
    shownAs.clear();
  }

  refresh();
  view.show();
  // The window says its own name first. What would have been said about another one is old by now.
  applecat.stop(willSay);
  willSay = applecat.after(1, () => {
    if (view.isOpen) {
      hear(words);
    }
  });
};
// Shows other rows in a new window, where the user is at the first one. The old one needs a moment to close.
const showOther = words => {
  view.close();
  applecat.stop(willSay);
  applecat.after(0.3, () => show(words));
};
// Lets the user choose who to lead. The game that was on is kept.
const again = () => {
  isChoosing = true;
  showOther();
};

const labelOf = g => `${nameOf(g)}: ${g.called || g.folk !== "mixed" ? `${whoOf(g)}, ` : ""}${g.level}, ${g.lesson !== null ? "the first lesson, " : ""}${g.over ? "over" : `turn ${g.turn} of ${g.turns}`}, ${ageOf(g)}, ${count(scoreOf(g), "point")}`;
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
const tellStory = () => applecat.page(`The story of ${nameOf(game)}`, storyPage(game));
const showGoals = () => applecat.page("Tribes, your goals", goalsPage());
// Whether the user has a town now that wants a name.
const isNewTown = before => game.isNamed && !game.over && game.towns.length > before;
const press = (row, times = 1) => {
  const towns = game.towns.length;
  applecat.stop(willSay);
  pressed = { key: row.key, isQuestion: Boolean(game.question), lesson: game.lesson };
  const problem = times > 1 ? repeat(row.choice, times) : act(row.choice);
  pressed = null;
  if (game.over && !problem) {
    showOther(newsWith(`Choose who you lead next, and ${pressIt()}. ${undoIt()}`));
  } else if (!problem && isNewTown(towns)) {
    void nameTown().then(wrong => hear([wrong ? `${wrong}.` : "", game.news].filter(n => n).join(" ")));
  } else {
    hear(problem || game.news);
  }
};
const view = applecat.list("Tribes", {
  empty: "There is no game now",
  buttons: {
    // The last rows are only for reading.
    "_Do it": { run: row => row.run ? row.run() : row.choice ? press(row) : hear(row.text) },
    "_Repeat it": { run: row => row.run ? row.run() : row.choice ? press(row, repeats.value) : hear(row.text) },
    "_Advice": { needsRow: false, run: () => hear(!game ? none() : game.over ? wordsNow() : adviceText(game)) },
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
    "_Story": { needsRow: false, run: () => game ? tellStory() : hear(none()) },
    "Goa_ls": { needsRow: false, run: () => showGoals() },
    "_Games": { needsRow: false, run: () => saved.show(gameRows()) },
    "_New game": { needsRow: false, run: again },
    "Chang_e how hard": { needsRow: false, run: () => hear(setNext("level")) },
    "E_xtras": { needsRow: false, run: () => showExtras() },
    "Na_mes": { needsRow: false, run: () => void askNames().then(words => words && hear(words)) },
    "_Best games": { needsRow: false, run: () => showRecords() },
    "Se_ttings": { needsRow: false, run: () => applecat.openSettings() },
  },
});

// Games with a channel. In a vote, everyone leads one people, and most votes win. Otherwise everyone has their own.
const mostPlayers = 6;
// They are kept after every turn, so that they can go on when AppleCat was closed. Nothing goes on by itself.
const mostPaused = 5;
const paused = () => store.get("channels", []);
const pausedAt = place => paused().find(g => g.place === place);
const forgetPaused = place => {
  if (pausedAt(place)) {
    store.set("channels", paused().filter(g => g.place !== place));
  }
};
const keepGroup = ({ place, network, channel, kind, seconds, turns, folk, level, also, missed, game, players }) => store.set("channels", [
  { place, network, channel, kind, seconds, turns, folk, level, also, missed, game, players: players.map(({ key, nick, isYou, missed, game, who }) => ({ key, nick, isYou, missed, account: who?.account ?? null, game: { ...game, taken: undefined } })) },
  ...paused().filter(g => g.place !== place),
]);
const groups = channelGames({
  name: "Tribes",
  people: ["players", "votes"],
  seats: "players",
  replaced: (group, player) => leaveGroup(group, player),
  // Who is behind a bridge can't get a notice, and isn't in the channel.
  bridged: false,
  heard: (group, said) => takeChoice(group, said),
  help: group => howToPlay(group.kind === "vote"),
  helps: () => helps.value,
  // Great works are told with the nick of who built them.
  renamed: (group, { old, nick }) => renameWorks(group, old, nick),
  // Whoever left, or lost the connection, can go on later.
  ended(group) {
    if (group.after === "forget") {
      forgetPaused(group.place);
    } else if (group.after !== "keep" && pausedAt(group.place)) {
      applecat.after(0, () => (applecat.network(group.network)?.find(group.channel) ?? applecat.current)?.print(`It is kept, and /tribes resume in ${group.channel} goes on with it.`, { speak: true }));
    }
  },
});
const { isOn, say: tell } = groups;
const drop = (group, isKept = false) => {
  group.after = isKept ? "keep" : "forget";
  groups.drop(group);
};
const later = groups.time;
const whisper = (group, player, sentences) => groups.whisper(group, player, sentences);

// Three things that can be done now and make sense: something to build, something to learn, and something else.
const peopleOf = nick => `the people of ${nick}`;
const isBuilt = key => key === "town" || key === "ship" || key.startsWith("work ") || Boolean(buildings[key]);
const offersOf = (g, others = []) => {
  const all = choicesOf(g).filter(c => problemOf(g, c) === "");
  if (g.question) {
    // Leave the safer answer last, if the player can afford it.
    return ["flood", "wolves", "bandits", "storm"].includes(g.question.name) ? all.reverse() : all;
  }

  const isGood = c => {
    const them = g.rivals.find(r => c.key.endsWith(` ${r.name}`));
    return c.key.startsWith("attack ") ? strengthOf(g) > homeOf(them) * 0.8
      : c.key.startsWith("gift ") || c.key.startsWith("peace ") ? them.mood < 0 || them.coming > 0
        : c.key === "festival" ? g.joy < 6
        : !c.key.startsWith("buy ") && !isBuilt(c.key) && !c.key.startsWith("learn ");
  };
  const kinds = { build: all.filter(c => isBuilt(c.key)), learn: all.filter(c => c.key.startsWith("learn ")), other: [...all.filter(isGood), ...others] };
  // What is needed now comes first: something against soldiers on their way, and food.
  const enemy = g.rivals.find(r => r.coming > 0);
  const ready = all.find(c => c.key === "ready");
  const help = enemy ? all.find(c => c.key === `gift ${enemy.name}`) ?? all.find(c => c.key === "soldiers") ?? all.find(c => c.key === "wall") : null;
  const offers = [...(help ? [help] : []), ...(ready ? [ready] : []), ...(g.food + incomeOf(g).food * 2 < 0 ? all.filter(c => c.key === "food" || c.key === "farm") : [])];
  for (const kind of ["build", "learn", "other", "build", "other", "other"]) {
    const left = kinds[kind].filter(c => !offers.includes(c));
    if (offers.length < 3 && left.length > 0) {
      offers.push(pick(left));
    }
  }

  return offers.slice(0, 3);
};
// In one sentence, so that they come in one message.
// For who looks at the channel. The words stay the same, since many people listen or see no colors.
const inks = ["00,02", "01,07", "00,03"];
const ink = (i, text) => colors.value ? `\x03${inks[i % inks.length]}${text}\x0f` : text;
const saysOf = offers => offers.map((c, i) => ink(i, `${i + 1}: ${c.text}.`)).join(" ");
const numbersOf = offers => join(offers.map((_, i) => String(i + 1)), "or");

// One turn of a vote: what there is to choose, and then what most people chose.
const askAll = (group, news) => {
  const g = group.game;
  group.votes = new Map();
  group.offers = offersOf(g);
  keepGroup(group);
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
const townsOf = group => group.players.flatMap(p => p.game.towns);
const seat = (group, key, nick, isYou) => {
  if (group.players.some(p => p.key === key)) {
    return true;
  }

  if (group.players.length >= mostPlayers) {
    return false;
  }

  const g = Object.assign(newGame(group.folk, group.level, townsOf(group), group.also), { isShared: true, turns: group.turns, rivals: [], taken: () => townsOf(group) });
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
    ...(g.turn > peaceful && armyOf(g) >= 2 && other.game.towns.length > 1 && strengthOf(g) > defenseOf(other.game) * 0.8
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
    const lost = losses(g, Math.ceil(armyOf(g) / 2));
    lose(its, Math.floor(armyOf(its) / 5));
    group.news.push(`${player.nick} attacks ${other.nick}, and is driven off.`);
    return `You are driven off by ${other.nick}, and lose ${lost}.`;
  }

  lose(g, Math.ceil(armyOf(g) / 5));
  lose(its, Math.ceil(armyOf(its) / 2));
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
const choicesFor = player => player.game.question
  ? `${askOf(player.game)} ${saysOf(player.offers)} Without an answer it is ${player.offers.length}.`
  : saysOf(player.offers);
const giveChoices = (group, player, news = []) => {
  const g = player.game;
  player.vote = null;
  player.offers = offersOf(g, withOthers(group, player));
  whisper(group, player, [...news, totalsOf(g), choicesFor(player)]);
};
// Give the notices time to reach the last player too.
const roundTime = group => Math.max(group.seconds, 10 + 5 * group.players.length);
const timeNotice = group => roundTime(group) > group.seconds ? `With ${group.players.length} players a turn has at least ${roundTime(group)} seconds.` : "";
const waitForChoices = group => later(group, roundTime(group), () => endRound(group));
const begin = group => {
  group.players = group.players.filter(p => groups.here(group, p));
  if (group.players.length < 2) {
    drop(group);
    return tell(group, ["Nobody else joined, so there is no game now."]);
  }

  group.phase = "play";
  group.news = [];
  const told = tell(group, [`${join(group.players.map(p => p.nick))} each lead a people, for ${count(group.turns, "turn")}. Your choices come in a notice, which only you see. Say 1, 2 or 3 here. Nobody can attack before turn ${peaceful + 1}. Most points win.`, timeNotice(group), `Turn 1 of ${group.turns}.`]);
  keepGroup(group);
  group.players.forEach(p => giveChoices(group, p, [`You lead the people of ${nameOf(p.game)}.`]));
  waitForChoices(group);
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

  const gone = group.players.filter(p => p.missed > 1 || !groups.here(group, p));
  group.players = group.players.filter(p => !gone.includes(p));
  // Someone who isn't in the channel any more leaves too, and that isn't for not choosing.
  const isHere = p => groups.here(group, p);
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
  keepGroup(group);
  group.players.forEach(p => giveChoices(group, p, heard.get(p)));
  waitForChoices(group);
  return told;
};
// A place in a game from before belongs to who had it, and someone else can have the nick by now.
const secondsToSay = 60;
const comeBack = (group, player, account) => {
  if (player.account && !(account && applecat.network(group.network)?.same(account, player.account))) {
    if (!player.isTold) {
      player.isTold = true;
      groups.soon(group, () => tell(group, [`${player.nick}, this place belongs to someone with an account. If that is you, log in to it, and say "in" again.`]));
    }

    return;
  }

  group.waiting = group.waiting.filter(p => p !== player);
  group.players.push(player);
  if (group.waiting.length === 0) {
    groups.soon(group, () => goOnAgain(group));
  }
};
const goOnAgain = group => {
  group.phase = "play";
  const told = tell(group, [`Tribes goes on, with ${join(group.players.map(p => p.nick))}!`, `Turn ${group.players[0].game.turn} of ${group.turns}. Your choices come in a notice.`, timeNotice(group)]);
  group.players.forEach(p => giveChoices(group, p));
  waitForChoices(group);
  return told;
};
const waitForAll = group => {
  group.phase = "back";
  later(group, secondsToSay, () => {
    const missing = join(group.waiting.map(p => p.nick));
    groups.drop(group);
    return tell(group, [`${missing} didn't say "in", so the game stays where it was.`]);
  });
  return tell(group, ["The game of Tribes from before can go on!", `${join(group.waiting.map(p => p.nick))}, say "in" within ${count(secondsToSay, "second")} to go on with your people.`]);
};
const goOnNow = group => group.phase === "back" ? `The game waits for ${join(group.waiting.map(p => p.nick))} to say "in"` : group.kind === "vote" ? countVotes(group) : group.phase === "join" ? begin(group) : endRound(group);
const stateOf = group => {
  const left = count(groups.leftOf(group), "second");
  if (group.kind === "vote") {
    return `${statusOf(group.game)} ${group.game.question ? `${askOf(group.game)} ` : ""}${saysOf(group.offers)} ${count(group.votes.size, "vote")} so far. Time left: ${left}.`;
  }

  if (group.phase === "join") {
    return `${join(group.players.map(p => p.nick))} ${group.players.length === 1 ? "plays" : "play"}. It starts in ${left}.`;
  }

  if (group.phase === "back") {
    return `The game goes on when ${join(group.waiting.map(p => p.nick), "and")} ${group.waiting.length === 1 ? "has" : "have"} said "in". Time left: ${left}.`;
  }

  const you = group.players.find(p => p.isYou);
  const waiting = group.players.filter(p => p.vote === null).map(p => p.nick);
  return `${standings(group)} ${you ? `${statusOf(you.game)} ${choicesFor(you)} ` : ""}${join(waiting)} ${waiting.length === 1 ? "hasn't" : "haven't"} chosen yet. Time left: ${left}.`;
};
const howToPlay = isVote => isVote
  ? "Tribes: this channel leads a people from the Stone Age on. Each turn, say 1, 2 or 3 for one of the choices. The one with the most votes is done. People, towns, buildings and knowledge give points. Without enough food, people leave."
  : `Tribes: everyone leads their own people. Say "in" to join before it starts, and "out" to leave. Your choices come in a notice each turn: say 1, 2 or 3 here. Without a choice your people gather food. For a question the notice says which answer counts if you miss it. Towns, people, buildings and knowledge give points, and most points win.`;

const leaveGroup = (group, player, text) => {
  group.players = group.players.filter(p => p !== player);
  if (group.phase !== "play") return;
  if (group.players.length >= 2) keepGroup(group);
  const turn = group.players[0]?.game.turn;
  // The answer comes after the message.
  groups.soon(group, () => {
    if (text) tell(group, [text]);
    if (group.players[0]?.game.turn === turn && (group.players.length < 2 || group.players.every(p => p.vote !== null))) {
      group.players.length === 0 ? drop(group) : endRound(group);
    }
  });
};

// Everything else that people say is left alone.
const takeChoice = (group, { text, key, nick, isOwn, account }) => {
  const word = /^[\s"'(]*([1-3]|in|out)[\s"').!]*$/i.exec(text)?.[1].toLowerCase();
  if (!word) {
    return;
  }

  if (group.kind === "vote") {
    if (group.offers[word - 1]) {
      group.votes.set(key, word - 1);
    }

    return;
  }

  if (group.phase === "back") {
    const its = group.waiting.find(p => p.key === key);
    if (word === "in" && its) {
      comeBack(group, its, account);
    }

    return;
  }

  const player = group.players.find(p => p.key === key);
  if (word === "in" && group.phase === "join") {
    if (!seat(group, key, nick, isOwn) && !group.toldFull) {
      group.toldFull = true;
      groups.soon(group, () => tell(group, [`There is room for ${count(mostPlayers, "player")}, and they are all here.`]));
    }
  } else if (word === "out" && player) {
    leaveGroup(group, player, `${nick} leaves the game.`);
  } else if (player?.offers?.[word - 1]) {
    player.vote = word - 1;
    const { turn } = player.game;
    groups.soon(group, () => {
      // Everyone has chosen, so there is nothing to wait for.
      if (player.game.turn === turn && group.players.every(p => p.vote !== null)) {
        endRound(group);
      }
    });
  }
};
// The nick can be in small letters, as it is in the keys of a network.
const renameWorks = (group, oldNick, newNick) => {
  const fold = who => applecat.network(group.network)?.fold(who) ?? who;
  for (const { game: g } of group.players) {
    Object.keys(g.works).filter(work => fold(g.works[work]) === fold(peopleOf(oldNick))).forEach(work => { g.works[work] = peopleOf(newNick); });
  }
};

// What can be said for one game besides who is led, such as seasons.
const withChannel = Object.keys(switches).filter(name => name !== "names");
const saidIn = words => Object.fromEntries(words.filter(w => Object.hasOwn(switches, w)).map(w => [w, true]));
const startGroup = async (where, kind, words) => {
  const time = /\btime (\d{1,3})\b/.exec(words)?.[1];
  const rest = words.replace(/\btime \d{1,3}\b/, "").split(" ").filter(w => w);
  const [who, how, many] = [rest.find(w => known(folks, w)), rest.find(w => known(levels, w)), rest.find(w => /^\d{1,3}$/.test(w))];
  if (rest.some(w => ![who, how, many, ...withChannel].includes(w)) || (kind !== "vote" && how)) {
    return `Usage: /tribes ${kind}, or /tribes ${kind} 20 time 60 farmers`;
  }

  if (many !== undefined && (many < 5 || many > 100)) {
    return "A game with a channel has 5 to 100 turns";
  }

  if (time !== undefined && (time < 10 || time > 300)) {
    return "There can be 10 to 300 seconds to choose";
  }

  const problem = groups.whyNot(where);
  if (problem) {
    return problem;
  }

  if (pausedAt(where.key)) {
    return "There is a game here from before. /tribes resume goes on with it, and /tribes stop deletes it";
  }

  const kept = new Map(paused().map(g => [g.place, g.channel]));
  for (const game of groups.values()) kept.set(game.place, game.channel);
  if (kept.size >= mostPaused) {
    return `You already have games in ${join([...kept.values()])}. Use /tribes stop in one of those channels to end its game`;
  }

  const { network } = where;
  const group = {
    after: "forget",
    // Nobody there is asked for names.
    also: { ...usually(), ...saidIn(rest), names: false },
    kind, phase: "join", seconds: Number(time ?? seconds.value), turns: Number(many ?? rounds.value), folk: who ?? folk.value, level: how ?? level.value, votes: new Map(), offers: [], players: [], news: [], missed: 0, toldFull: false,
  };
  const help = helps.value ? "For help, say \"tribes help\"." : "";
  const isSent = await groups.begin(where, group, () => {
    if (kind === "vote") {
      group.game = Object.assign(newGame(group.folk, group.level, undefined, group.also), { turns: group.turns });
      const g = group.game;
      return askAll(group, [`Tribes! This channel leads the ${folks[g.folk].are} of ${nameOf(g)} together, for ${count(g.turns, "turn")}. There are ${count(group.seconds, "second")} for each choice, and most votes win.`, `${capital(join(g.rivals.map(r => r.name)))} live nearby.`, help, totalsOf(g)]);
    }

    seat(group, network.fold(network.nick), network.nick, true);
    later(group, joining.value, () => begin(group));
    return tell(group, [`Tribes! Everyone leads their own people, for ${count(group.turns, "turn")}. Say "in" to join ${network.nick}. It starts in ${count(joining.value, "second")}.`, help]);
  });
  // From here on, a game that can't go on is kept.
  group.after = "";
  return isSent;
};

// Goes on with a game from before, when the user asks for it.
const resume = async where => {
  const old = pausedAt(where.key);
  if (groups.has(where.key) || !old) {
    return old ? "It is on already. /tribes again tells how it is" : "There is no game here from before. /tribes vote starts one";
  }

  if (old.players.some(p => p.isYou) && old.players.some(p => !p.isYou && where.network.same(p.nick, where.network.nick))) {
    return `Another player has the nick ${where.network.nick} in this game. Change your nick and try /tribes resume again`;
  }

  const group = {
    ...old, game: fitting(old.game),
    // The user may have another nick now.
    players: old.players.map(p => ({ ...p, ...(p.isYou ? { nick: where.network.nick, key: where.network.fold(where.network.nick) } : {}), game: fitting(p.game), vote: null })),
    after: "keep", phase: "play", votes: new Map(), offers: [], news: [], toldFull: false,
  };
  if (group.kind === "vote" ? !group.game : group.players.some(p => !p.game)) {
    forgetPaused(where.key);
    return "The game from before can't be read. /tribes vote starts another";
  }

  group.players.forEach(p => { p.game.taken = () => townsOf(group); });
  old.players.filter(p => p.isYou).forEach(p => renameWorks(group, p.nick, where.network.nick));
  const { network } = where;
  if (new Set(group.players.map(p => network.fold(p.nick))).size < group.players.length) {
    return `Someone else in this game has the nick ${network.nick}. Take another one with /nick, and then /tribes resume goes on`;
  }

  const problem = groups.whyNot(where);
  if (problem) {
    return problem;
  }

  const goOn = async first => {
    const isSent = await groups.begin(where, group, first);
    group.after = "";
    return isSent;
  };

  if (group.kind === "vote") {
    return goOn(() => askAll(group, ["Tribes goes on!", totalsOf(group.game)]));
  }

  // Who isn't here now would lose their people.
  const away = group.players.filter(p => !where.person(p.nick)).map(p => p.nick);
  if (away.length > 0) {
    return `${join(away)} ${away.length === 1 ? "isn't" : "aren't"} here now, and the game can only go on with everyone`;
  }

  // Whoever has the account from before is known. The others say that it is them.
  const isKnown = ({ isYou, nick, account }) => {
    const now = isYou ? null : where.person(nick).account;
    return isYou || Boolean(account && now && network.same(account, now));
  };
  group.waiting = group.players.filter(p => !isKnown(p));
  group.players = group.players.filter(isKnown);
  return goOn(() => group.waiting.length > 0 ? waitForAll(group) : goOnAgain(group));
};

const helpPage = () => [
  "You lead a small people. Help them grow, learn and stay safe, from the Stone Age to the stars. The other peoples are played by AppleCat.",
  "## How to play",
  `\`/tribes\` goes on with the game you had. It has a list of what you can do. ${isWindow() ? "Go to one and press Enter" : "Type the number of one"}. That takes one turn, and then you are told what happened. Learning, buying and gifts take no time, so you can do more in the same turn.`,
  isWindow() ? "Type the first letter to go to a row faster: B for build, L for learn, T for train and trade, G for gather and gifts, A for attack." : "",
  isWindow() ? "## Keys in the window" : "",
  !isWindow() ? "" : "- Enter: do it\n- Alt+R: do it for several turns, until something happens\n- Alt+A: advice on what to do now, and why\n- Alt+H: how you are doing\n- Alt+O: the other peoples\n- Alt+W: what happened last\n- Alt+U: take back the last thing you did\n- Alt+S: the story of your people\n- Alt+L: your goals\n- Alt+G: your other games\n- Alt+N: a new game\n- Alt+E: how hard your next game is\n- Alt+X: all that your next game can have, such as seasons\n- Alt+M: names for your people and towns\n- Alt+B: your best games\n- Alt+T: all settings of Tribes",
  "## Ways to win",
  `- Learn everything up to rockets, and build the ${shipParts} parts of the ship to the stars.\n- Win against all other peoples.\n- Have the most points when the last turn is over. People, towns, buildings and what you know give points.\n\nWhen a game is over, the list has who you can lead next, and choosing one starts a new game. ${undoIt()} That works when you lost, too.`,
  "## What you need",
  "- Food: everyone eats 1 each turn. With enough food and room, your people grow. Without food, they leave.\n- Wood: for buildings and new towns.\n- Gold: for gifts, and to buy food and wood.\n- Knowledge: for learning.",
  "## Who you lead",
  Object.values(folks).filter(f => f.are !== "people").map(f => `- ${capital(f.are)}: ${f.does}`).join("\n"),
  "## Great works",
  `There is only one of each, and another people can finish it first.\n\n${Object.entries(works).map(([name, w]) => `- ${capital(name)}, after ${w.after}: ${w.does}`).join("\n")}`,
  "## Scouts",
  `Send them into the hills or the forest, and across the sea once you know sailing. They find something, or meet someone and you decide what to do. Sometimes one doesn't come back. After ${mostScouted} times you know a place well.`,
  "## Peace and allies",
  `- A people who are angry can be asked for peace. When they agree, they don't attack you for ${peaceTurns} turns.\n- Good friends can become your allies, up to ${mostAllies} at a time. They help when you are attacked, as long as they stay friends.`,
  "## If you want more",
  `All of these are off until you turn them on, ${isWindow() ? "with Alt+X" : "with /tribes extras"} or in the settings. They count from your next game on.\n\n- Happy and unhappy people: hunger and lost fights make them unhappy, and then they work less. Festivals, great works and won fights cheer them up.\n- Archers and riders: archers are best at guarding your towns, and riders at attacking.\n- Seasons: 3 turns each. Farms bring 1 more food in summer and autumn, and 2 less in winter. You hear when winter is near.\n- Disasters: a drought, a plague or a volcano. You hear of it ${dangerTurns} turns before, and can get ready.\n- Trade routes: friends bring you gold each turn, until they are angry or send soldiers. You can have ${mostRoutes}.\n- Great people: now and then someone such as an inventor helps you for ${greatTurns} turns, and there can be ${mostGreats} at a time.\n- Ways to rule: a council, a king or queen, or everyone together. You can change it after ${ruleTurns} turns.\n- Your own names: you are asked for the names of your people and towns.`,
  "## Good to know",
  `- Each town has room for ${buildings.farm.most} farms, ${buildings.workshop.most} workshops, and one market, library and wall. Then you need another town.\n- Libraries early on help all game long.\n- Peoples who are angry can attack. You hear of it 2 turns before, so you can train soldiers or give a gift. In the first tenth of a game nobody does.\n- Trading makes friends.\n- Each people has a character. Deal with them twice to find out.\n- Now and then something happens and you decide. The list then has only the answers.\n- A new game keeps the one you had. \`/tribes games\` has them all.`,
  "## With a channel",
  `- \`/tribes vote\`: the whole channel leads one people. Each turn there are three choices, everyone says 1, 2 or 3, and the most votes win.\n- \`/tribes together\`: everyone who says "in" leads their own people. Their choices come in a private notice each turn, and all choose at the same time. They can trade, and attack each other after turn ${peaceful}.\n- After either, you can put how many turns, how many seconds, and who is led: \`/tribes vote 20 time 60 farmers\`.\n- \`/tribes next\` goes on without waiting, \`/tribes again\` tells only you how it is, and \`/tribes stop\` ends it.\n- \`/tribes pause\` keeps it for later, and so does closing AppleCat. \`/tribes resume\` goes on. You can have games with up to five channels at a time, including paused games.`,
  "## Commands",
  "- `/tribes new farmers hard` starts a game without asking. The words are farmers, traders, builders, scholars or fighters, and easy, normal or hard. You can add what else it has, such as seasons.\n- `/tribes lesson` starts the first lesson.\n- `/tribes level hard` changes how hard your next game is. `/tribes extras` lists what else it can have, and `/tribes seasons on` turns one on. The others are happiness, army, disasters, routes, leaders, rule and names. `/tribes settings` opens all settings.\n- `/tribes name people Cat Folk` and `/tribes name windmere Catville` give names, and `/tribes name` asks for all of them.\n- `/tribes do build a farm` does what a row says, without the window. The first words are enough. `/tribes do gather food 5 times` does it for 5 turns, until something happens.\n- `/tribes advice` tells what would be good now. `/tribes story`, `/tribes goals` and `/tribes best` show those.\n- `/tribes status`, `/tribes peoples` and `/tribes last` tell what the buttons do.\n- `/tribes undo` takes back the last thing you did.\n- `/tribes games` shows your games, `/tribes play windmere` goes on with one, and `/tribes delete windmere` deletes it.\n- `/tribes tell` tells this channel or private chat how you are doing.",
].filter(part => part).join("\n\n");

game = fitting(store.get("game", null));
kept = [store.get("games", [])].flat().map(fitting).filter(g => g);
history = game ? [store.get("undo", [])].flat().filter(h => typeof h?.game === "string") : [];

applecat.command("tribes", {
  usage: "[new [WHO] [LEVEL] [seasons], lesson, level [LEVEL], extras, settings, seasons [on or off], do WHAT [5 times], advice, undo, status, peoples, last, story, goals, best, name people NAME, name TOWN NAME, games, play TOWN, delete TOWN, tell, vote, together, next, again, pause, resume, stop, help or help channel]",
  about: "Opens a game in which you lead a people from the Stone Age to the stars. Enter on a row does it, and takes a turn. It goes on where you were the last time. new starts another game and keeps this one, do does what a row says, such as /tribes do build a farm, undo takes it back, advice tells what would be good, story, goals and best show yours, lesson teaches you to play, level and extras change your next game, settings has everything that you can set, name gives your people and towns names, status tells how you are doing, peoples tells of the others, last tells what happened, games has all your games, tell tells this channel how you are doing. vote lets this channel lead one people, and together gives everyone their own. next goes on, again tells only you how that is, pause and resume keep it for later, and stop ends it. help tells how to play",
  complete: ws => ws.length === 1 ? ["new", "lesson", "extras", "settings", ...Object.keys(nexts), "do", "advice", "undo", "status", "peoples", "last", "story", "goals", "best", "name", "games", "play", "delete", "tell", "vote", "together", "next", "again", "pause", "resume", "stop", "help"]
    : /^(new|vote|together)$/i.test(ws[1]) ? [...Object.keys(folks), ...Object.keys(levels), ...Object.keys(switches)] : known(nexts, ws[1].toLowerCase()) ? nexts[ws[1].toLowerCase()].words : /^(play|delete)$/i.test(ws[1]) ? gameRows().map(r => r.name) : /^name$/i.test(ws[1]) ? ["people", ...(game?.towns ?? [])] : [],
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
      const [who, how] = [words.find(w => known(folks, w)), words.find(w => known(levels, w))];
      if (words.some(w => ![who, how, ...Object.keys(switches)].includes(w))) {
        return `Usage: /tribes new farmers hard. The words are ${join(Object.keys(folks), "or")}, and ${join(Object.keys(levels), "or")}. You can add ${join(Object.keys(switches))}`;
      }

      const problem = start(who, how ?? level.value, { ...usually(), ...saidIn(words) });
      if (problem) {
        return problem;
      }

      const wrong = await nameNew();
      showOther();
      return wrong || undefined;
    }

    if (what === "lesson") {
      const problem = teach();
      if (problem) {
        return problem;
      }

      showOther();
      return;
    }

    if (what === "extras") {
      showExtras();
      return;
    }

    if (what === "settings") {
      // A terminal has no window for them.
      if (isWindow()) {
        applecat.openSettings();
      } else {
        where.print(`/set tribes. and the name changes one, such as /set tribes.level hard. The names are ${join(setNames)}.`);
      }

      return;
    }

    if (what === "best") {
      showRecords();
      return;
    }

    if (what === "name" || what.startsWith("name ")) {
      if (!game) {
        return "There is no game now. /tribes starts one";
      }

      if (what === "name") {
        const words = await askNames();
        if (words) {
          where.print(words);
        }

        return;
      }

      // Names keep their capitals.
      const said = tidy(text).slice(5);
      const town = game.towns.filter(n => said.toLowerCase().startsWith(`${n.toLowerCase()} `)).sort((a, b) => b.length - a.length)[0];
      const isPeople = /^people ./i.test(said);
      if (!isPeople && !town) {
        return `Usage: /tribes name people Cat Folk, or /tribes name ${nameOf(game)} Catville`;
      }

      const wrong = isPeople ? callPeople(game, said.slice(7)) : callTown(game, town, said.slice(town.length + 1));
      if (wrong) {
        return wrong;
      }

      save();
      refresh();
      where.print(`You lead the ${whoOf(game)} of ${join(game.towns)}.`);
      return;
    }

    const [name, to, ...more] = what.split(" ");
    if (Object.hasOwn(nexts, name)) {
      const { words } = nexts[name];
      if (more.length > 0 || (to && !words.includes(to))) {
        return `Usage: /tribes ${name} ${words.at(-1)}. The words are ${join(words, "or")}`;
      }

      where.print(setNext(name, to));
      return;
    }

    if (what === "goals") {
      showGoals();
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
    if (kind || /^(next|again|stop|pause|resume|help (channel|chan))$/.test(what)) {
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

      if (what === "resume") {
        return resume(where);
      }

      if (what === "stop" && !group && pausedAt(where.key)) {
        forgetPaused(where.key);
        where.print("The game from before is deleted.");
        return;
      }

      if (!group) {
        return pausedAt(where.key) ? "There is a game here from before. /tribes resume goes on with it" : "There is no game with this channel now. /tribes vote starts one";
      }

      if (what === "pause") {
        const isKept = group.kind === "vote" || group.phase !== "join";
        drop(group, isKept);
        return where.say(isKept ? "The game stops for now, and can go on later." : "The game was stopped before it began.");
      }

      if (what === "again") {
        where.print(stateOf(group));
        return;
      }

      if (what === "stop") {
        drop(group);
        return where.say("The game was stopped.");
      }

      return groups.whyWait(group) ?? goOnNow(group);
    }

    if (/^(status|peoples|last|tell|undo|advice|story|do( .*)?)$/.test(what) && !game) {
      return "There is no game now. /tribes starts one";
    }

    if (what === "status" || what === "peoples" || what === "last") {
      where.print(what === "status" ? statusOf(game) : what === "peoples" ? peoplesOf(game) : game.news);
      return;
    }

    if (what === "story") {
      tellStory();
      return;
    }

    if (what === "advice") {
      where.print(game.over ? "The game is over. /tribes new starts another" : adviceText(game));
      return;
    }

    if (what === "tell") {
      return where.kind === "server" || where.kind === "window" ? "This is for a channel or a private chat"
        : where.say(`In Tribes, I lead the ${whoOf(game)} of ${nameOf(game)}: ${game.over ? "the game is over" : `turn ${game.turn} of ${game.turns}`}, in ${ageOf(game)}, with ${count(game.towns.length, "town")}, ${count(game.people, "person", "people")} and ${count(scoreOf(game), "point")}.`);
    }

    if (what === "undo") {
      const problem = undo();
      if (problem) {
        return problem;
      }

      where.print(undone());
      return;
    }

    const [, wanted, times] = /^do (.+?)(?: (\d{1,2}) times?)?$/.exec(what) ?? [];
    if (!wanted) {
      return "Usage: /tribes, /tribes new, /tribes do build a farm, /tribes advice, /tribes undo, /tribes status, /tribes games, /tribes vote, or /tribes together. /tribes help tells more";
    }

    if (times !== undefined && (times < 1 || times > 20)) {
      return "You can do something 1 to 20 times";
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

    const before = game.towns.length;
    const problem = times > 1 ? repeat(found[0], Number(times)) : act(found[0]);
    if (problem) {
      return problem;
    }

    if (isNewTown(before)) {
      const wrong = await nameTown();
      if (wrong) {
        where.print(`${wrong}.`);
      }
    }

    where.print(newsWith("/tribes new starts another game, and /tribes undo takes back your last turn."));
  },
});

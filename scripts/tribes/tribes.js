// Lead a people from the Stone Age to the stars with /tribes, a game for one in a window
// @version 1.0.0
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 2
// @group Games
// @apps gui cli
//
// It says nothing to any channel and asks no site. The game is kept on this computer after every turn.

const turns = applecat.setting("turns", { about: "Turns in a new game", default: 80, least: 30, most: 300 });
const rivals = applecat.setting("rivals", { about: "Other peoples in a new game", default: 3, least: 1, most: 5 });
const level = applecat.setting("level", { about: "How hard a new game is", default: "normal", choices: { easy: "Easy", normal: "Normal", hard: "Hard" } });
const events = applecat.setting("events", { about: "Let things happen by chance, such as a good harvest or a storm", default: true });
const totals = applecat.setting("totals", { about: "Say after each turn how much food, wood, gold and knowledge there is", default: true });

const { count, join } = applecat.phrases;
let random = Math.random;
const between = (least, most) => least + Math.floor(random() * (most - least + 1));
const pick = list => list[between(0, list.length - 1)];
const isChance = percent => random() * 100 < percent;
const capital = text => text[0].toUpperCase() + text.slice(1);

const goods = ["food", "wood", "gold", "knowledge"];
const levels = {
  easy: { growth: 0.8, raids: 8, learning: 1.3 },
  normal: { growth: 1.2, raids: 14, learning: 1.7 },
  hard: { growth: 1.6, raids: 20, learning: 2.1 },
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
const shipParts = 5;
const peoples = ["the Fox Clan", "the River People", "the Hill People", "the Owl Clan", "the Island People", "the Wolf Clan", "the Sand People", "the Forest People"];
const townNames = ["Oakford", "Stonebridge", "Greenhill", "Riverbend", "Northgate", "Applewood", "Silverlake", "Foxhollow", "Windmere", "Highfield", "Sunhaven", "Clearwater", "Ravenrock", "Goldport", "Maplevale", "Snowpeak"];

const levelOf = g => levels[g.level] ?? levels.normal;
// Learning costs more in a long game, so that it lasts.
const skillCost = (g, name) => Math.round(skills[name].cost * levelOf(g).learning * Math.max(0.5, Math.min(g.turns / 80, 2)));
const knows = (g, skill) => g.skills.includes(skill);
const foodOfFarm = g => (knows(g, "the plow") ? 1 : 0) + (knows(g, "steam") ? 1 : 0);
const woodOfWorkshop = g => (knows(g, "iron") ? 1 : 0) + (knows(g, "steam") ? 2 : 0);
const goldOfMarket = g => knows(g, "electricity") ? 2 : 0;
const knowledgeOfLibrary = g => (knows(g, "printing") ? 2 : 0) + (knows(g, "electricity") ? 2 : 0);
const roomOf = g => g.towns.length * (4 + (knows(g, "pottery") ? 3 : 0) + (knows(g, "medicine") ? 3 : 0));
// What each turn brings, after everyone has eaten.
const incomeOf = g => ({
  food: g.towns.length * 3 + g.farm * (3 + foodOfFarm(g)) - g.people - Math.floor(g.soldiers / 4),
  wood: Math.ceil(g.people / 2) + g.workshop * (2 + woodOfWorkshop(g)),
  gold: g.towns.length + g.market * (3 + goldOfMarket(g)),
  knowledge: g.towns.length + Math.floor(g.people / 4) + g.library * (3 + knowledgeOfLibrary(g)),
});
const weaponsOf = g => knows(g, "flight") ? 4 : knows(g, "gunpowder") ? 3 : knows(g, "iron") ? 2 : knows(g, "bronze") ? 1.5 : 1;
const strengthOf = g => g.soldiers * weaponsOf(g);
// At home the people help, and walls do.
const defenseOf = g => strengthOf(g) + g.people / 2 + g.wall * 5;
const ageOf = g => ages.find(([least]) => g.skills.length >= least)[1];
const scoreOf = g => g.people + g.towns.length * 5 + g.farm + g.workshop + g.market + g.library + g.wall + g.skills.length * 4 + g.ship * 10 + Math.floor(g.soldiers / 2) + Math.floor(g.gold / 10);
const theirScore = r => Math.round(r.towns * 9 + r.power / 2 + r.skills * 5);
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

let game = store.get("game", null);
// A game that was kept by another version, or by hand, may not fit.
if (game?.kind !== 1) {
  game = null;
}

const save = () => store.set("game", game);
const newGame = () => ({
  kind: 1, turn: 1, turns: turns.value, level: level.value,
  people: 4, food: 12, wood: 10, gold: 5, knowledge: 0, soldiers: 2,
  towns: [pick(townNames)], farm: 1, workshop: 0, market: 0, library: 0, wall: 0, ship: 0,
  skills: [], news: "", over: "",
  rivals: peoples.slice().sort(() => random() - 0.5).slice(0, rivals.value).map(name => ({ name, towns: 2, power: between(7, 11), skills: 0, mood: between(-1, 1), coming: 0 })),
});

// What the user can do. Those that take no time leave the turn as it is.
const costOf = (g, kind) => buildings[kind].cost + buildings[kind].more * g[kind];
const tradeOf = g => 8 + g.market + (knows(g, "sailing") ? 5 : 0) + (knows(g, "flight") ? 5 : 0);
const choicesOf = g => {
  const choices = [];
  const add = (key, text, costs, run, isQuick = false) => choices.push({ key, text, costs, run, isQuick });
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

  if (g.towns.length < townNames.length) {
    const many = g.towns.length;
    add("town", "Start a new town: room for more people and buildings", { food: 10 + 5 * many, wood: 8 + 6 * many }, () => {
      const name = pick(townNames.filter(n => !g.towns.includes(n)));
      g.towns.push(name);
      const found = pick([["food", 10, "good land"], ["wood", 10, "a deep forest"], ["gold", 8, "gold in the hills"], ["knowledge", 6, "old stones with signs on them"]]);
      g[found[0]] += found[1];
      return `You start the town of ${name}, and find ${found[2]}: ${found[1]} ${found[0]}.`;
    });
  }

  add("soldiers", "Train 2 soldiers", { food: 4, wood: 4 }, () => {
    g.soldiers += 2;
    return `You have ${g.soldiers} soldiers now.`;
  });

  if (knows(g, "rockets")) {
    add("ship", `Build part ${g.ship + 1} of ${shipParts} of the ship to the stars`, { wood: 45, gold: 25 }, () => {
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
        change(r, 1);
        return `You trade with ${r.name} and get ${gold} gold. They are ${moodOf(r)}.`;
      });
    }
  }

  for (const r of g.rivals.filter(r => r.mood < 5)) {
    add(`gift ${r.name}`, `Give a gift to ${r.name}: they are ${moodOf(r)}`, { gold: 7 + Math.floor(20 * g.turn / g.turns) }, () => {
      change(r, 2);
      const isOff = r.coming > 0 && r.mood > -2;
      r.coming = isOff ? 0 : r.coming;
      return `${capital(r.name)} take your gift. They are ${moodOf(r)}.${isOff ? " Their soldiers go home." : ""}`;
    }, true);
  }

  for (const r of g.rivals) {
    add(`attack ${r.name}`, `Attack ${r.name}: they are ${compare(strengthOf(g), homeOf(r))}`, {}, () => attack(g, r));
  }

  return choices;
};
// Peoples fight harder in their own towns, and hardest for the last one.
const homeOf = r => r.power * (r.towns === 1 ? 1.6 : 1.2);
const luck = () => 0.75 + random() / 2;
const attack = (g, r) => {
  if (g.soldiers < 2) {
    return null;
  }

  r.mood = -5;
  if (strengthOf(g) * luck() <= homeOf(r) * luck()) {
    const lost = Math.ceil(g.soldiers / 2);
    g.soldiers -= lost;
    r.power *= 0.9;
    return `You attack ${r.name}, and they are too strong. You lose ${count(lost, "soldier")}.`;
  }

  const lost = Math.ceil(g.soldiers / 5);
  g.soldiers -= lost;
  r.towns--;
  r.power *= 0.6;
  r.coming = 0;
  const free = townNames.filter(n => !g.towns.includes(n));
  const name = free.length > 0 ? pick(free) : "";
  if (name) {
    g.towns.push(name);
    g.people += 2;
    g.farm++;
  }

  const gold = between(5, 12);
  g.gold += gold;
  const news = `You win against ${r.name}, and lose ${count(lost, "soldier")}. You get ${name ? `their town, which is called ${name} now, and ` : ""}${gold} gold.`;
  if (r.towns > 0) {
    return news;
  }

  g.rivals = g.rivals.filter(other => other !== r);
  return `${news} It was their last town, and ${r.name} join your people.`;
};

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
  g.people -= 2;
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
  } else if (g.people < roomOf(g) && g.food >= g.people + 4) {
    g.food -= Math.ceil(g.people / 2) + 2;
    g.people++;
    news.push(`Your people grow to ${g.people}.`);
  }

  if (events.value && isChance(14)) {
    news.push(pick(chances)(g));
  }

  const { growth, raids } = levelOf(g);
  for (const r of g.rivals) {
    r.power += growth * (0.3 + 1.2 * g.turn / g.turns) * (0.6 + random() * 0.8);
    r.skills = Math.min(r.skills + (isChance(growth * 1200 / g.turns) ? 1 : 0), 14);
    if (r.towns < 7 && isChance(growth * 320 / g.turns)) {
      r.towns++;
    }

    if (isChance(12)) {
      const by = g.towns.length > r.towns + 1 ? -1 : pick([-1, 1]);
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
    } else if (r.mood <= -2 && r.power > defenseOf(g) * 0.7 && isChance(raids)) {
      r.coming = 2;
      news.push(`Watch out: ${r.name} gather soldiers to attack you in 2 turns. They are ${compare(defenseOf(g), r.power)} at home. A gift may stop them.`);
    }
  }

  g.turn++;
  return news;
};
const rankOf = g => 1 + g.rivals.filter(r => theirScore(r) > scoreOf(g)).length;
// Whether it is over, and what to say then.
const ending = g => {
  g.over ||= g.ship >= shipParts ? "stars" : g.rivals.length === 0 ? "alone" : g.turn > g.turns ? "time" : "";
  if (!g.over) {
    return [];
  }

  const score = scoreOf(g);
  const best = store.get("best", 0);
  if (score > best) {
    store.set("best", score);
  }

  const place = rankOf(g);
  return [
    g.over === "stars" ? "Your ship flies to the stars. You win!"
      : g.over === "alone" ? "All peoples are one now. You win!"
        : g.over === "lost" ? "The game is over, and you have lost."
          : `The last turn is over. ${place === 1 ? "You have the most points. You win!" : `You are number ${place} of ${g.rivals.length + 1}. ${capital(g.rivals.reduce((a, b) => theirScore(b) > theirScore(a) ? b : a).name)} have the most points.`}`,
    `You have ${count(score, "point")}${best === 0 ? "" : score > best ? `, your best so far. It was ${best} before` : `. Your best is ${best}`}.`,
  ];
};

const missing = (g, costs) => Object.entries(costs).filter(([kind, many]) => g[kind] < many).map(([kind, many]) => `${many - g[kind]} more ${kind}`);
const totalsOf = g => `${join(goods.map(kind => `${g[kind]} ${kind}`))}.`;
const leftOf = g => g.turns - g.turn + 1;
// Does what a row says, and what comes after. The answer is a problem, when it can't be done.
const act = choice => {
  const g = game;
  const lack = missing(g, choice.costs);
  if (lack.length > 0) {
    return `You need ${join(lack)}`;
  }

  if (choice.key === "town" && g.people < 4) {
    return "You need 4 people for that";
  }

  const done = choice.run();
  if (done === null) {
    return "You need 2 soldiers for that";
  }

  for (const [kind, many] of Object.entries(choice.costs)) {
    g[kind] -= many;
  }

  const news = [done];
  if (!choice.isQuick) {
    if (!isFinished(g)) {
      news.push(...endTurn(g));
    }

    const isOver = isFinished(g);
    if (!isOver) {
      news.push(leftOf(g) === 10 ? "10 turns are left." : leftOf(g) === 1 ? "This is the last turn." : "");
    }

    if (!isOver && incomeOf(g).food < 0 && g.food + incomeOf(g).food < 0) {
      news.push("Food is running out.");
    }
  }

  news.push(...ending(g));
  if (totals.value && !g.over) {
    news.push(totalsOf(g));
  }

  g.news = news.filter(n => n).join(" ");
  save();
  refresh();
  return "";
};
const isFinished = g => g.over !== "" || g.ship >= shipParts || g.rivals.length === 0 || g.turn > g.turns;

const signed = many => many < 0 ? `${-many} less` : `${many} more`;
const statusOf = g => {
  const income = incomeOf(g);
  return [
    g.over ? "The game is over." : `Turn ${g.turn} of ${g.turns}, the year ${yearOf(g)}, in ${ageOf(g)}.`,
    `You have ${count(g.people, "person", "people")} with room for ${roomOf(g)}, ${count(g.soldiers, "soldier")}, and ${count(g.towns.length, "town")}: ${join(g.towns)}.`,
    `${goods.map(kind => `${capital(kind)} ${g[kind]}, ${signed(income[kind])} each turn`).join(". ")}.`,
    `Buildings: ${join(Object.keys(buildings).filter(kind => g[kind] > 0).map(kind => count(g[kind], kind, plural[kind]))) || "none"}.`,
    g.skills.length > 0 ? `You know ${join(g.skills)}.` : "",
    g.ship > 0 ? `The ship to the stars has ${g.ship} of ${shipParts} parts.` : "",
    `${count(scoreOf(g), "point")}.`,
  ].filter(s => s).join(" ");
};
const peoplesOf = g => g.rivals.length === 0 ? "There are no other peoples any more." : g.rivals.map(r =>
  `${capital(r.name)}: ${moodOf(r)}, ${count(r.towns, "town")}, ${compare(strengthOf(g), homeOf(r))}, ${count(theirScore(r), "point")}.${r.coming > 0 ? ` Their soldiers come in ${count(r.coming, "turn")}.` : ""}`).join(" ");

const costsOf = costs => join(Object.entries(costs).map(([kind, many]) => `${many} ${kind}`));
const rowOf = (g, choice) => {
  const price = costsOf(choice.costs);
  // Enter tells how much more it needs.
  return { key: choice.key, choice, text: `${choice.text}${price ? `. Costs ${price}` : ""}${missing(g, choice.costs).length > 0 ? ". Not enough yet" : ""}` };
};
const rowsOf = g => !g ? [] : [
  ...(g.over ? [] : choicesOf(g).map(choice => rowOf(g, choice))),
  // For who reads and doesn't only hear it.
  { key: "status", text: statusOf(g) },
  { key: "peoples", text: peoplesOf(g) },
  ...(g.news ? [{ key: "news", text: g.news }] : []),
];
const refresh = () => {
  view.rows = rowsOf(game);
};
const start = () => {
  game = newGame();
  game.news = `Your people settle in ${game.towns[0]}, in the year ${yearOf(game)}. ${capital(join(game.rivals.map(r => r.name)))} live nearby. Choose what to do. Learning, buying and gifts take no time. ${totalsOf(game)}`;
  save();
};
const none = "There is no game now. New game starts one";
const show = () => {
  view.show(rowsOf(game));
  // The window says its own name first.
  applecat.after(1, () => applecat.speak(game.over || game.turn > 1 ? `${game.over ? "The game is over" : `Turn ${game.turn} of ${game.turns}`}. ${game.news}` : game.news));
};
// A game that is on is only thrown away when the user says so.
const again = async () => {
  if (game && !game.over && game.turn > 1 && !await applecat.confirm("New game", `This ends your game at turn ${game.turn} of ${game.turns}.`, "Start a new game")) {
    return false;
  }

  start();
  show();
  return true;
};
const view = applecat.list("Tribes", {
  empty: none,
  buttons: {
    // The last rows are only for reading.
    "_Do it": { run: row => applecat.speak(row.choice ? act(row.choice) || game.news : row.text) },
    "_How am I doing": { needsRow: false, run: () => applecat.speak(game ? statusOf(game) : none) },
    "_Other peoples": { needsRow: false, run: () => applecat.speak(game ? peoplesOf(game) : none) },
    "_What happened": { needsRow: false, run: () => applecat.speak(game?.news || none) },
    "_New game": { needsRow: false, run: () => again() },
  },
});

const helpPage = () => [
  "You lead a small people. Help them grow, learn and stay safe, from the Stone Age to the stars. The other peoples are played by AppleCat.",
  "## How to play",
  "`/tribes` opens the window, and goes on with the game you had. It has a list of what you can do. Go to one and press Enter. That takes one turn, and then you hear what happened. Learning, buying and gifts take no time, so you can do more in the same turn.",
  "Type the first letter to go to a row faster: B for build, L for learn, T for train and trade, G for gather and gifts, A for attack.",
  "## Keys in the window",
  "- Enter: do it\n- Alt+H: how you are doing\n- Alt+O: the other peoples\n- Alt+W: what happened last\n- Alt+N: a new game",
  "## Ways to win",
  `- Learn everything up to rockets, and build the ${shipParts} parts of the ship to the stars.\n- Win against all other peoples.\n- Have the most points when the last turn is over. People, towns, buildings and what you know give points.`,
  "## What you need",
  "- Food: everyone eats 1 each turn. With enough food and room, your people grow. Without food, they leave.\n- Wood: for buildings and new towns.\n- Gold: for gifts, and to buy food and wood.\n- Knowledge: for learning.",
  "## Good to know",
  `- Each town has room for ${buildings.farm.most} farms, ${buildings.workshop.most} workshops, and one market, library and wall. Then you need another town.\n- Libraries early on help all game long.\n- Peoples who are angry can attack. You hear of it 2 turns before, so you can train soldiers or give a gift.\n- Trading makes friends.`,
  "## Commands",
  "- `/tribes do build a farm` does what a row says, without the window. The first words are enough.\n- `/tribes status`, `/tribes peoples` and `/tribes last` tell what the buttons do.\n- `/tribes new` starts a new game.",
].join("\n\n");

applecat.command("tribes", {
  usage: "[new, do WHAT, status, peoples, last or help]",
  about: "Opens a game for one, in which you lead a people from the Stone Age to the stars. Enter on a row does it, and takes a turn. It goes on where you were the last time. new starts another game, do does what a row says, such as /tribes do build a farm, status tells how you are doing, peoples tells of the others, last tells what happened, and help tells how to play",
  complete: ws => ws.length === 1 ? ["new", "do", "status", "peoples", "last", "help"] : [],
  async run(text, where) {
    const what = text.trim().toLowerCase().replace(/\s+/g, " ");
    if (what === "help") {
      applecat.page("Tribes", helpPage());
      return;
    }

    if (what === "") {
      if (!game) {
        start();
      }

      show();
      return;
    }

    if (what === "new") {
      return await again() ? undefined : "The game goes on";
    }

    if (/^(status|peoples|last|do( .*)?)$/.test(what) && !game) {
      return "There is no game now. /tribes starts one";
    }

    if (what === "status" || what === "peoples" || what === "last") {
      where.print(what === "status" ? statusOf(game) : what === "peoples" ? peoplesOf(game) : game.news);
      return;
    }

    const wanted = /^do (.+)$/.exec(what)?.[1];
    if (!wanted) {
      return "Usage: /tribes, /tribes new, /tribes do build a farm, /tribes status, /tribes peoples, or /tribes last. /tribes help tells more";
    }

    if (game.over) {
      return "The game is over. /tribes new starts another";
    }

    const plain = words => words.toLowerCase().replace(/:/g, " ").replace(/\b(a|an|the|with|to|some|\d+)\b/g, " ").replace(/\s+/g, " ").trim();
    // "gift fox" and "farm" are enough too.
    const all = choicesOf(game);
    const said = all.filter(c => plain(c.text).startsWith(plain(wanted)));
    const found = said.length > 0 ? said : all.filter(c => plain(c.key).startsWith(plain(wanted)));
    if (plain(wanted) === "" || found.length === 0) {
      return "You can't do that now. /tribes shows what you can do";
    }

    if (found.length > 1) {
      return `Which one? ${join(found.map(c => c.text.replace(/: .*/, "")), "or")}`;
    }

    const problem = act(found[0]);
    if (problem) {
      return problem;
    }

    where.print(game.news);
  },
});

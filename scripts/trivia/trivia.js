// Hold a quiz in a channel with /trivia. The first right answer gets the point
// @version 1.1.0
// @change 1.1.0 /help script trivia tells how to use it, with examples of its commands and settings
// @change 1.0.3 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.2 Points count for every nick, also for one such as __proto__
// @change 1.0.1 Takes answers only from what everyone in the channel could read
// @change 1.0.1 Keeps networks apart by themselves and not by their names
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Games
// @apps gui cli
//
// Anyone in the channel can answer, by just saying it. Points are kept for each channel of each
// network, on this computer only. /trivia add puts in questions of your own.

applecat.help(`
Everyone in the channel can answer, you too, by just saying it. Capitals, accents and punctuation don't matter. Each channel has its own points, kept on this computer only.
- \`/trivia\`: starts a quiz of 10 questions in this channel
- \`/set trivia.seconds 45\`: gives more time for each question
See: unscramble, wordchain, rather

## /trivia
Everyone in the channel can answer, you too, by just saying it.
- \`/trivia\`: starts a quiz of 10 questions in this channel
- \`/trivia 5\`: asks 5. Up to 50 work
- \`/trivia stop\`: ends it, and tells the points
- \`/trivia scores\`: tells the channel who has the most points there
- \`/trivia add What is the capital of Peru? = Lima\`: adds a question of your own to all your quizzes. It can't be taken out again
- \`/trivia add How many legs does an ant have? = 6 | six\`: with two answers that are right. The first is the one that is told
`);

const seconds = applecat.setting("seconds", { about: "Seconds to answer a question", default: 30, least: 10, most: 300 });
const most = 50;
// A question, and its answers with a | between them. The first is the one that is told.
const questions = `
How many legs does a spider have? = 8 | eight
What is the largest ocean on Earth? = Pacific | Pacific Ocean
Which planet is closest to the Sun? = Mercury
Which planet is the largest in the Solar System? = Jupiter
What is the capital of Australia? = Canberra
What is the capital of Canada? = Ottawa
What is the capital of Japan? = Tokyo
What is the capital of Egypt? = Cairo
What is the capital of Norway? = Oslo
What is the capital of Portugal? = Lisbon
What is the capital of Kenya? = Nairobi
What is the capital of Turkey? = Ankara
On which continent is the Sahara? = Africa
Which country has the city of Florence? = Italy
Which country gave the Statue of Liberty to the United States? = France
What is the longest side of a right triangle called? = Hypotenuse
How many sides does a hexagon have? = 6 | six
How many degrees are in a circle? = 360
What is the square root of 144? = 12 | twelve
What is the smallest prime number? = 2 | two
How many minutes are in a full day? = 1440
What is the chemical symbol for gold? = Au
What is the chemical symbol for iron? = Fe
Which gas do plants take in from the air to make sugar? = Carbon dioxide | CO2
Which gas makes up most of the air? = Nitrogen
What is the hardest natural material? = Diamond
Which metal is liquid at room temperature? = Mercury | Quicksilver
At how many degrees Celsius does water boil at sea level? = 100 | a hundred | one hundred
What is the largest organ of the human body? = Skin
How many teeth does a grown person usually have, wisdom teeth included? = 32 | thirty two
Which part of the blood carries oxygen: red cells, white cells or platelets? = Red cells | red | red blood cells
What is the tallest animal? = Giraffe
What is the largest animal that has ever lived? = Blue whale
What is the fastest animal on land? = Cheetah
Which bird is the largest? = Ostrich
How many hearts does an octopus have? = 3 | three
What do bees make from nectar? = Honey
What is a young kangaroo called? = Joey
What is a group of wolves called? = Pack
Which mammal can truly fly? = Bat | Bats
Who wrote Romeo and Juliet? = William Shakespeare | Shakespeare
Who wrote Pride and Prejudice? = Jane Austen | Austen
Who wrote Frankenstein? = Mary Shelley | Shelley
Who painted the Mona Lisa? = Leonardo da Vinci | Leonardo | da Vinci
Which composer went on writing music after he lost his hearing? = Ludwig van Beethoven | Beethoven
How many keys does a full-size piano have? = 88 | eighty eight
How many strings does a violin have? = 4 | four
How many black and white squares are on a chessboard? = 64 | sixty four
Which chess piece can only move diagonally? = Bishop
How many players of one team are on the field in soccer? = 11 | eleven
In which sport can you score a slam dunk? = Basketball
How many rings are in the Olympic symbol? = 5 | five
In which year did people first land on the Moon? = 1969
Who was the first person to walk on the Moon? = Neil Armstrong | Armstrong
In which year did the Berlin Wall fall? = 1989
Which ship hit an iceberg and sank in 1912? = Titanic
Which writing system uses raised dots that are read by touch? = Braille
How many dots does a full cell of the original braille have? = 6 | six
What does the C in CPU stand for? = Central
How many bits are in a byte? = 8 | eight
Which number system uses only 0 and 1? = Binary
What are the two main ingredients of bread, besides yeast and salt? = Flour and water | water and flour
Which fruit is dried to make raisins? = Grapes | grape
Which spice is the most expensive by weight? = Saffron
What is the main ingredient of hummus? = Chickpeas | chickpea | garbanzo beans
What color do you get when you mix blue and yellow paint? = Green
Which color is at the outer edge of a rainbow? = Red
Which language has the most native speakers? = Mandarin Chinese | Mandarin | Chinese
How many years are in a millennium? = 1000 | a thousand | one thousand
`.trim().split("\n");

const { count } = applecat.phrases;
const placeOf = where => where.key;
const parse = line => {
  const at = line.lastIndexOf(" = ");
  const answers = at < 0 ? [] : line.slice(at + 3).split("|").map(a => a.trim()).filter(a => simple(a));
  return answers.length > 0 && line.slice(0, at).trim() ? { question: line.slice(0, at).trim(), answers } : null;
};
// The same answer, however it is written: "The Pacific!" is pacific.
const simple = text => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/^(?:the|a|an|its|it s|it is) (?=.)/, "");

const own = store.get("own", []);
// Without what objects bring along, since a nick can be __proto__ too.
const bare = scores => Object.assign(Object.create(null), scores);
let points = store.get("points", {});
// By the network itself, whatever it is called.
const upgrade = () => {
  points = applecat.rekey(points, (one, other) => {
    const both = bare(one);
    for (const [nick, score] of Object.entries(other)) {
      both[nick] = { nick: score.nick, points: score.points + (both[nick]?.points ?? 0) };
    }

    return both;
  });
  Object.keys(points).forEach(place => { points[place] = bare(points[place]); });
};
upgrade();
applecat.on("ready", upgrade);
const games = new Map();

const shuffled = list => {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [all[i], all[other]] = [all[other], all[i]];
  }

  return all;
};
const ranked = scores => Object.values(scores).sort((a, b) => b.points - a.points).slice(0, 5).map(s => `${s.nick} ${s.points}`).join(", ");

// The channel, as long as there is anyone to ask there.
const channelOf = game => {
  const network = applecat.network(game.network);
  const where = network?.isConnected ? network.find(game.channel) : null;
  return where?.person(network.nick) ? where : null;
};
const later = (game, time, run) => {
  applecat.stop(game.timer ?? 0);
  game.timer = applecat.after(time, () => {
    const where = channelOf(game);
    if (where) {
      run(where);
    } else {
      games.delete(game.place);
    }
  });
};
const end = (where, game, start) => {
  applecat.stop(game.timer ?? 0);
  games.delete(game.place);
  return where.say(`${start} ${Object.keys(game.scores).length > 0 ? `Points: ${ranked(game.scores)}.` : "Nobody got a point."}`);
};
const next = (where, game) => {
  if (game.left.length === 0) {
    end(where, game, "That was the last question.");
    return;
  }

  game.asked = parse(game.left.shift());
  game.number++;
  where.say(`Question ${game.number} of ${game.total}: ${game.asked.question}`);
  later(game, seconds.value, there => {
    const [answer] = game.asked.answers;
    game.asked = null;
    there.say(`Time's up. The answer was: ${answer}.`);
    later(game, 5, again => next(again, game));
  });
};

applecat.on("message", ({ where, network, sender, text, isOwn, isHistory, isPublic }) => {
  const game = !isHistory && isPublic ? games.get(placeOf(where)) : null;
  const said = game?.asked ? simple(applecat.plain(text)) : "";
  if (!said || !game.asked.answers.some(a => simple(a) === said)) {
    return;
  }

  // Taken at once, so that only the first one gets the point.
  const [answer] = game.asked.answers;
  const nick = isOwn ? network.nick : sender.name;
  game.asked = null;
  const all = points[game.place] ??= bare();
  for (const scores of [game.scores, all]) {
    const key = network.fold(nick);
    scores[key] = { nick, points: (scores[key]?.points ?? 0) + 1 };
  }

  store.set("points", points);

  // After what they said is in the list.
  later(game, 0, there => {
    there.say(`${nick} is right: ${answer}. That's ${count(game.scores[network.fold(nick)].points, "point")}.`);
    later(game, 5, again => next(again, game));
  });
});

applecat.command("trivia", {
  usage: "[NUMBER, stop, scores, or add QUESTION = ANSWER | ANOTHER ANSWER]",
  about: "Starts a quiz of 10 questions here, or as many as you say. stop ends it, scores tells who has the most points here, and add keeps a question of your own",
  complete: ws => ws.length === 1 ? ["stop", "scores", "add"] : null,
  run(text, where) {
    const [, word, rest] = /^(\S*)\s*([^]*)$/.exec(text);
    if (word.toLowerCase() === "add") {
      const made = parse(rest.replace(/\s+/g, " ").replace(/\s*=\s*(?=[^=]*$)/, " = "));
      if (!made) {
        return "Usage: /trivia add What is the capital of Peru? = Lima";
      }

      own.push(`${made.question} = ${made.answers.join(" | ")}`);
      store.set("own", own);
      where.print(`Added. There ${own.length === 1 ? "is" : "are"} ${count(own.length, "question")} of your own`);
      return;
    }

    if (where.kind !== "channel") {
      return "A quiz is held in a channel";
    }

    const place = placeOf(where);
    const game = games.get(place);
    switch (word.toLowerCase()) {
      case "stop":
        if (!game) {
          return "There is no quiz here";
        }

        return end(where, game, "The quiz was stopped.");
      case "scores":
        if (!points[place]) {
          return "Nobody has points here yet";
        }

        return where.say(`Most points in ${where.name}: ${ranked(points[place])}.`);
    }

    if (game) {
      return "There is a quiz here already. /trivia stop ends it";
    }

    const total = Number(word || 10);
    if (rest || !Number.isInteger(total) || total < 1 || total > most) {
      return `Usage: /trivia, or /trivia 5 for 5 questions, up to ${most}`;
    }

    const left = shuffled([...questions, ...own]).slice(0, total);
    const started = { place, network: where.network.key, channel: where.name, left, total: left.length, number: 0, scores: bare(), asked: null };
    games.set(place, started);
    const isSent = where.say(`Quiz time! ${count(started.total, "question")}, ${seconds.value} seconds for each. Just say the answer: the first right one gets the point.`);
    later(started, 3, there => next(there, started));
    return isSent;
  },
});
applecat.on("unload", () => games.clear());

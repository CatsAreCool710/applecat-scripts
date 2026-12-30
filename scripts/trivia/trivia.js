// Hold a quiz in a channel with /trivia. The first right answer gets the point
// @version 1.3.0
// @change 1.3.0 A setting shows questions and answers in color to those who see the channel, with the same words. It is off at first
// @change 1.2.1 Understands numbers such as 1,440, and 360 degrees
// @change 1.2.1 Says when you were kicked from the channel, and not that you left
// @change 1.2.0 Waits a few minutes when the connection is lost, and then goes on
// @change 1.2.0 Counts only what people say, and no bots, actions or notices, and who changes nick keeps their points
// @change 1.2.0 /trivia list shows the questions you added, where you can change and remove them, and /trivia remove takes one out
// @change 1.1.0 /help script trivia tells how to use it, with examples of its commands and settings
// @change 1.0.3 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.2 Points count for every nick, also for one such as __proto__
// @change 1.0.1 Takes answers only from what everyone in the channel could read
// @change 1.0.1 Keeps networks apart by themselves and not by their names
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @uses game_functions 1.1.0
// @uses common_functions 1.0.0
// @group Channel games
// @apps gui cli
//
// Anyone in the channel can answer, by just saying it. Points are kept for each channel of each
// network, on this computer only. /trivia add puts in questions of your own.

applecat.help(`
Everyone in the channel can answer, you too, by just saying it. Capitals, accents and punctuation don't matter. Each channel has its own points, kept on this computer only.
- \`/trivia\`: starts a quiz of 10 questions in this channel
- \`/set trivia.seconds 45\`: gives more time for each question
- \`/set trivia.colors on\`: the channel sees questions on blue, and right answers on green. Some channels don't let colored messages through, so leave it off there
See: unscramble, wordchain, rather

## /trivia
Everyone in the channel can answer, you too, by just saying it.
- \`/trivia\`: starts a quiz of 10 questions in this channel
- \`/trivia 5\`: asks 5. Up to 50 work
- \`/trivia stop\`: ends it, and tells the points
- \`/trivia scores\`: tells the channel who has the most points there
- \`/trivia add What is the capital of Peru? = Lima\`: adds a question of your own to all your quizzes
- \`/trivia add How many legs does an ant have? = 6 | six\`: with two answers that are right. The first is the one that is told
- \`/trivia list\`: shows the ones you added, where you can add, change and remove them
- \`/trivia remove Peru\`: takes out the one with these words
`);

const seconds = applecat.setting("seconds", { about: "Seconds to answer a question", default: 30, least: 10, most: 300 });
const colors = applecat.setting("colors", { about: "Show questions and answers in color to those who see the channel, with the same words", default: false });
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
How many degrees are in a circle? = 360 | three hundred sixty | three hundred and sixty
What is the square root of 144? = 12 | twelve
What is the smallest prime number? = 2 | two
How many minutes are in a full day? = 1440 | one thousand four hundred forty | one thousand four hundred and forty | fourteen hundred forty | fourteen hundred and forty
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
const { channelGames, scores, give, ranked, keptScores, shuffled } = applecat.use("game_functions");
const { simple: plain, ownList } = applecat.use("common_functions");
// The same answer, however it is written: "The Pacific!" is pacific.
const simple = text => plain(text.replace(/\b\d{1,3}(?:,\d{3})+\b/g, n => n.replaceAll(",", "")), { articles: false });
const parse = line => {
  const at = line.lastIndexOf(" = ");
  const answers = at < 0 ? [] : line.slice(at + 3).split("|").map(a => a.trim()).filter(a => simple(a));
  return answers.length > 0 && line.slice(0, at).trim() ? { question: line.slice(0, at).trim(), answers } : null;
};
const own = ownList("own", {
  title: "My questions for quizzes",
  what: "question",
  usage: "Usage: /trivia add What is the capital of Peru? = Lima",
  hint: "Write the question and its answer with an = between them, such as What is the capital of Peru? = Lima. More right answers go after it, with a | between them",
  read(text) {
    const made = parse(text.replace(/\s+/g, " ").replace(/\s*=\s*(?=[^=]*$)/, " = "));
    return made ? `${made.question} = ${made.answers.join(" | ")}` : null;
  },
});
const points = keptScores();
// For who looks at the channel. The words stay the same, since many people listen or see no colors.
const ink = (color, text) => colors.value ? `\x03${color}${text}\x0f` : text;
const games = channelGames({
  name: "Trivia",
  people: ["scores"],
  heard: (game, said) => answered(game, said),
  again: game => game.asked ? `The question is: ${ink("00,02", game.asked.question)}` : "",
});

const end = (where, game, start) => {
  games.drop(game);
  return where.say(`${start} ${ranked(game.scores) ? `Points: ${ranked(game.scores)}.` : "Nobody got a point."}`);
};
const next = (where, game) => {
  if (game.left.length === 0) {
    end(where, game, "That was the last question.");
    return;
  }

  game.asked = parse(game.left.shift());
  game.number++;
  where.say(`Question ${game.number} of ${game.total}: ${ink("00,02", game.asked.question)}`);
  games.time(game, seconds.value, there => {
    const [answer] = game.asked.answers;
    game.asked = null;
    there.say(`Time's up. The answer was: ${ink("00,03", answer)}.`);
    games.later(game, 5, again => next(again, game));
  });
};
const answered = (game, { text, nick, key }) => {
  if (!game.asked) return;
  const said = simple(text);
  const number = /^(\d+) (degrees|minutes)$/.exec(said);
  const shorter = number && simple(game.asked.question).split(" ").includes(number[2]) ? number[1] : "";
  if (!said || !game.asked.answers.some(a => simple(a) === said || (shorter && simple(a) === shorter))) {
    return;
  }

  // Taken at once, so that only the first one gets the point.
  const [answer] = game.asked.answers;
  game.asked = null;
  const total = give(game.scores, key, nick);
  points.give(game.place, key, nick);

  // After what they said is in the list.
  games.later(game, 0, there => {
    there.say(`${nick} is right: ${ink("00,03", answer)}. That's ${count(total, "point")}.`);
    games.later(game, 5, again => next(again, game));
  });
};

applecat.command("trivia", {
  about: "Starts a quiz of 10 questions here, or as many as you say. stop ends it, scores tells who has the most points here, add keeps a question of your own, list shows yours, and remove takes one out",
  words: { NUMBER: { least: 1, most, usual: 10 } },
  forms: {
    "[NUMBER]": { place: "channel", run({ number }, where) {
      const left = shuffled([...questions, ...own.all]).slice(0, number);
      const game = { left, total: left.length, number: 0, scores: scores(), asked: null };
      return begin(where, game);
    } },
    "stop": { place: "channel", run(_, where) {
      const game = games.get(where.key);
      return game ? end(where, game, "The quiz was stopped.") : "There is no quiz here";
    } },
    "scores": { place: "channel", run: (_, where) => points.of(where.key) ? where.say(`Most points in ${where.name}: ${points.ranked(where.key)}.`) : "Nobody has points here yet" },
    "add QUESTION": ({ question }, where) => own.add(question, where),
    "list": () => own.show(),
    "remove TEXT": ({ text }, where) => own.remove(text, where),
  },
});
const begin = async (where, game) => {
  const isSent = await games.begin(where, game, `Quiz time! ${count(game.total, "question")}, ${seconds.value} seconds for each. Just say the answer: the first right one gets the point.`);
  if (isSent === true) {
    games.later(game, 3, there => next(there, game));
  }

  return isSent;
};

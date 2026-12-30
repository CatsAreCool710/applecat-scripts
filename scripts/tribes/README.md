# tribes

Lead a small people from the Stone Age to the stars with `/tribes`. Find food, build, learn, make friends or fight, and see how far you get. You can play alone in a window, where AppleCat plays the other peoples, or with a channel.

- The window is a list of what you can do, with what each costs. Enter does the one you are at and takes a turn. Then you hear what happened.
- Learning, buying and gifts take no time, so you can do more in the same turn.
- The first letter goes to a row faster: B for build, L for learn, T for train and trade, G for gather and gifts, A for attack.
- Alt+R does the row you are at for several turns. It stops as soon as something happens, such as a warning, a question, or enough knowledge to learn something new. What is enough once, such as a gift, a festival or a new town, is done once. Alt+U takes all of it back at once.
- Alt+A tells what would be good to do now, and why.
- If you have never played, choose "First lesson" at the end of the list for a new game. It explains one thing at a time, and nothing bad happens in it.
- The last rows tell how you are doing, what the other peoples do, and what happened last, for who reads and doesn't only hear it.

It goes on where you were, also after AppleCat was closed. Alt+U takes back the last thing you did, up to 20 times, and up to 10 times after a restart. A new game keeps the one you had, so you can have up to 10 of them. Only one in which you did nothing yet isn't kept.

In a terminal the list has numbers, and you type the one of what you want to do.

## Who you lead

You choose this when you start a new game.

- Farmers: 1 more food from each farm
- Traders: 3 more gold from each trade, and 1 more from each market
- Builders: 2 less wood for everything they build
- Scholars: 1 more knowledge from each library, and learning costs a tenth less
- Fighters: 1 more soldier each time they train
- A bit of everything: good at nothing special

## Ways to win

- Learn everything up to rockets, and build the 5 parts of the ship to the stars.
- Win against all other peoples.
- Have the most points when the last turn is over. People, towns, buildings and what you know give points.

Your best points are kept for each length of a game and how hard it is. Alt+B shows your 10 best games: who you led, how hard it was, and how it ended.

You lose when your last people leave their last town.

When a game is over, the list has who you can lead next, and Enter on one starts a new game. The last row tells how the old one ended. Alt+U takes back your last turn, also when you lost.

## What you need

- Food: everyone eats 1 each turn. With enough food and room, your people grow. Without food or room, they leave.
- Wood: for buildings, new towns and soldiers.
- Gold: for gifts, and to buy food and wood.
- Knowledge: for learning.

Each town has room for 3 farms, 2 workshops, and one market, library and wall. Then you need another town.

There are six great works, such as the Great Library. There is only one of each, and another people can finish it before you do. Whoever wins against all of a people gets theirs.

Now and then something happens and you decide, such as strangers who ask to live with you. The list then has only the answers, and one of them is always free. Answering takes no time.

Peoples who are angry can attack. You hear of it 2 turns before, so there is time to train soldiers or give a gift. In the first tenth of a game nobody gathers soldiers against you. Trading makes friends. Each people has a character, such as greedy, loyal or easily offended. Deal with them twice, and you hear what it is.

## Scouts

You can send scouts into the hills or the forest, and across the sea once you know sailing. It costs 4 food, and you need a soldier for it. They find gold, food, wood, knowledge or good land, or they meet someone and you decide what to do: wolves, bandits, a merchant with a broken cart and others. Sometimes one doesn't come back. After 4 times you know a place well.

At home you can meet others by chance too. The setting `tribes.choices` turns that off. Scouts still meet them.

## Peace and allies

- A people who are angry with you can be asked for peace. When they agree, they don't attack you for 12 turns.
- Good friends can become your allies for 10 gold, up to 2 at a time. They help when you are attacked, as long as they stay friends.

## Goals and the story

There are 12 goals, such as reaching the stars or winning without ever attacking anyone. You hear when you reach one, and Alt+L shows them all. Alt+S shows the story of your people: each town, great work, new age, war and peace, with its year.

## If you want more

All of these are off until you turn them on. Alt+X in the window lists them. Enter turns one on or off, Alt+A turns all on, and Alt+F turns all off. The settings have them too, on the tab More for a new game. They stay on until you turn them off, and a game that you began stays as it is.

- **Happy and unhappy people**: hunger and lost fights make your people unhappy, and a large people is harder to please. Unhappy people work less, and happy ones more. Festivals, great works and won fights cheer them up.
- **Archers and riders**: besides soldiers. Archers are best at guarding your towns, and riders at attacking.
- **Seasons**: 3 turns each. Farms bring 1 more food in summer and autumn, and 2 less in winter. You hear when winter is near, so you can save food.
- **Disasters**: a drought, a plague or a volcano. You hear of it 4 turns before, and can get ready with wood, gold or food. Then there is little harm.
- **Trade routes**: a people who like you can get one, up to 3 at a time. Each brings 3 gold each turn, or 5 once you know sailing, until they are angry or send soldiers.
- **Great people**: now and then someone joins you for 20 turns, up to 2 at a time. A wise farmer, an inventor or a merchant brings 3 more food, knowledge or gold each turn. With a master builder you need less wood, with a general your soldiers fight better, and with a healer nobody dies of sickness.
- **Ways to rule**: a council brings knowledge, everyone together brings gold, and with a king or queen your soldiers fight better. You can change it after 10 turns.
- **Your own names**: you are asked for a name for your people, and for each new town. Without this, Alt+M gives them names at any time. A town can't be called a number or something the game counts, such as food.

## With a channel

There are two ways, and neither touches your own game.

- **The channel leads one people**, with `/tribes vote`. Each turn there are three choices, everyone says 1, 2 or 3, and the one with the most votes is done. When nobody chooses in two turns, the game is over.
- **Everyone leads their own people**, with `/tribes together`. Up to 6 people say "in" to join. Each turn everyone gets their own three choices in a private notice, and says 1, 2 or 3 in the channel. All choose at the same time, so nobody waits for a turn. They can trade with each other, and attack from turn 6 on. The most points win, or whoever flies to the stars first. Who goes first in a turn is drawn each time. Say "out" to leave. Without a choice your people gather food. If you get a question instead, the notice says which answer counts if you miss it. Who doesn't choose in two turns leaves too.

In `/tribes together` each turn lasts at least 10 seconds plus 5 for each player, so everyone has time to get the notice and choose.

After either, you can say how many turns, how many seconds to choose, and who is led: `/tribes vote 20 time 60 farmers`. You can add what else the game has, such as `seasons` or `disasters`.

The game is kept after every turn. When AppleCat was closed, or after `/tribes pause`, `/tribes resume` goes on with it. Nothing goes on by itself. When everyone leads their own people, all of them have to be there again. Whoever has the same account as before plays on at once, and the others say "in" within a minute. A place of someone with an account is only for that account. When someone doesn't come back in time, the game stays kept.

When your connection is gone, the game waits 2 minutes for it. Then everyone has the whole time again. When it stays away longer, or you leave the channel, the game stops there and is kept, and `/tribes resume` goes on with it.

## What it sends

- Alone: nothing. The games, your goals, your best points and your 10 best games are kept on this computer. `/tribes tell` says how you are doing in the channel or private chat you are in, only when you type it.
- With a channel: the game, once you start it. Messages that are only 1, 2, 3, in or out are taken as choices, and everything else is left alone.
- To each player of `/tribes together`: their choices, in a notice. AppleCat doesn't show you those of the others, since you play too. They can still be seen in the raw lines.
- During a game with a channel, whoever says "tribes help" there gets told how to play, at most twice in a minute. A setting turns that off.

A game with a channel is kept on this computer until it is over, with the name of the channel, and the nicks and accounts of those who play. `/tribes stop` deletes it.

It asks no site.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install tribes`.

## Commands

- `/tribes`: Opens the window, with the game you had or a new one.
- `/tribes new`: Lists who you can lead, and how hard it will be. Enter on one starts a new game. The one you had is kept.
- `/tribes new farmers hard`: Starts it without the list. You can leave out either word, and add what else it has, such as `seasons`.
- `/tribes lesson`: Starts the first lesson.
- `/tribes level hard`: Changes how hard your next game is, to `easy`, `normal` or `hard`. Without the word it goes to the next one.
- `/tribes extras`: Lists what else your next game can have, to turn it on or off.
- `/tribes seasons on`: Turns one of them on for your next game, or `off`. The others are `happiness`, `army`, `disasters`, `routes`, `leaders`, `rule` and `names`.
- `/tribes settings`: Opens all settings of Tribes.
- `/tribes name`: Asks for the names of your people and towns.
- `/tribes name people Cat Folk`: Gives your people a name.
- `/tribes name windmere Catville`: Gives a town another name.
- `/tribes do WHAT`: Does what a row says, without the window. The first words are enough.
- `/tribes do gather food 5 times`: Does it for 5 turns, or until something happens. It can be up to 20.
- `/tribes advice`: Tells what would be good to do now, and why.
- `/tribes status`: Tells how you are doing.
- `/tribes peoples`: Tells of the other peoples.
- `/tribes last`: Tells what happened last.
- `/tribes story`: Shows the story of your people.
- `/tribes goals`: Shows which goals you have reached, and which not yet.
- `/tribes best`: Shows your 10 best games.
- `/tribes undo`: Takes back the last thing you did.
- `/tribes games`: Shows your games. Enter goes on with one, and Alt+D deletes it.
- `/tribes play windmere`: Goes on with the game of that town.
- `/tribes delete windmere`: Deletes it. It asks first.
- `/tribes tell`: Tells the channel or private chat how you are doing.
- `/tribes vote`: The channel leads one people together.
- `/tribes together`: Everyone in the channel who joins leads their own people.
- `/tribes next`: Goes on in the channel without waiting.
- `/tribes again`: Tells only you how the game with the channel is, and what there is to choose.
- `/tribes pause`: Stops the game with the channel for now, and keeps it.
- `/tribes resume`: Goes on with it.
- `/tribes stop`: Ends the game with the channel, or deletes one that was kept.
- `/tribes help`: Tells how to play, in a window with headings.
- `/tribes help channel`: Tells the channel how to play.

## Keys in the window

- Enter or Alt+D: do it
- Alt+R: do it for several turns, until something happens
- Alt+A: advice on what to do now
- Alt+H: how you are doing
- Alt+O: the other peoples
- Alt+W: what happened last
- Alt+U: take back the last thing you did
- Alt+S: the story of your people
- Alt+L: your goals
- Alt+G: your games
- Alt+N: a new game
- Alt+E: how hard your next game is
- Alt+X: all that your next game can have, such as seasons
- Alt+M: names for your people and towns
- Alt+B: your best games
- Alt+T: all settings of Tribes

## Examples

- `/tribes do build a farm`: "You build a farm. Your people grow to 5. 9 food, 6 wood, 6 gold and 2 knowledge."
- `/tribes do learn pottery`: learns it, when you have the knowledge for it
- `/tribes do gift fox`: gives a gift to the Fox Clan

## Settings

They are on a page of their own in the settings, on four tabs. Alt+T in the window or `/tribes settings` opens it, and `/set tribes.level hard` changes one from the message box. What is on the first two tabs counts from the next new game on. The keys and lists in the window change these settings too, so both always tell the same.

For numbers there is a list to choose from. Where there are many, the list has some of them, and any other can be typed in the box after it.

### New game

- **Turns in a new game** (`tribes.turns`): 80 unless you change it, from 30 to 300. Learning costs more in a longer game, up to 300 turns, and less in a shorter one. Games already under way keep their costs. The other peoples don't grow faster in a short one.
- **Other peoples in a new game** (`tribes.rivals`): 3 unless you change it, from 1 to 5
- **How hard a new game is** (`tribes.level`): normal unless you change it. The others are easy and hard. The other peoples grow and attack more on hard, have more towns, and learning costs you more.
- **Who you lead in a new game** (`tribes.folk`): a bit of everything unless you change it. The others are farmers, traders, builders, scholars and fighters.

### More for a new game

- **In a new game, let your people be happy or unhappy** (`tribes.happiness`): off unless you change it
- **In a new game, have archers and riders besides soldiers** (`tribes.army`): off unless you change it
- **In a new game, have seasons** (`tribes.seasons`): off unless you change it
- **In a new game, have droughts, plagues and volcanoes** (`tribes.disasters`): off unless you change it
- **In a new game, have trade routes with friends** (`tribes.routes`): off unless you change it
- **In a new game, let great people join you for some time** (`tribes.leaders`): off unless you change it
- **In a new game, choose who rules** (`tribes.rule`): off unless you change it
- **In a new game, ask for the names of your people and towns** (`tribes.names`): off unless you change it

### While you play

- **Let things happen by chance, such as a good harvest or a storm** (`tribes.events`): on unless you change it
- **Let things happen in which you decide, such as strangers who ask to stay** (`tribes.choices`): on unless you change it
- **How many times Repeat it does something, if nothing happens** (`tribes.repeats`): 5 unless you change it, from 2 to 20
- **Say after each turn how much food, wood, gold and knowledge there is** (`tribes.totals`): on unless you change it
- **Play a sound when something is built or learned, for a warning, and at the end** (`tribes.sounds`): off unless you change it
- **Offer the first lesson in the list for a new game** (`tribes.lesson`): on unless you change it
- **Keep a list of your 10 best games** (`tribes.records`): on unless you change it

### With a channel

- **With a channel: seconds to choose in each turn** (`tribes.seconds`): 40 unless you change it, from 10 to 300
- **With a channel: seconds to join a game where everyone leads their own people** (`tribes.joining`): 30 unless you change it, from 5 to 300
- **With a channel: turns in a game** (`tribes.rounds`): 25 unless you change it, from 5 to 100
- **Tell the channel how to play when someone there says tribes help during a game** (`tribes.helps`): on unless you change it
- **Show what can be chosen in three colors to those who see the channel, with the same words** (`tribes.colors`): off unless you change it. The first choice of a turn is white on blue, the second black on orange and the third white on green, in the channel and in the private notices. The words stay the same, so nobody who listens misses anything. Some channels don't let colored messages through, so leave it off there.

## License

By Apple, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

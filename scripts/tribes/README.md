# tribes

Lead a small people from the Stone Age to the stars with `/tribes`. Find food, build, learn, make friends or fight, and see how far you get. You can play alone in a window, where AppleCat plays the other peoples, or with a channel.

- The window is a list of what you can do, with what each costs. Enter does the one you are at and takes a turn. Then you hear what happened.
- Learning, buying and gifts take no time, so you can do more in the same turn.
- The first letter goes to a row faster: B for build, L for learn, T for train and trade, G for gather and gifts, A for attack.
- The last rows tell how you are doing, what the other peoples do, and what happened last, for who reads and doesn't only hear it.

It goes on where you were, also after AppleCat was closed. Alt+U takes back the last thing you did, up to 20 times. A new game keeps the one you had, so you can have up to 10 of them. Only one in which you did nothing yet isn't kept.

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

Your best points are kept for each length of a game and how hard it is.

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

## With a channel

There are two ways, and neither touches your own game.

- **The channel leads one people**, with `/tribes vote`. Each turn there are three choices, everyone says 1, 2 or 3, and the one with the most votes is done. When nobody chooses in two turns, the game is over.
- **Everyone leads their own people**, with `/tribes together`. Up to 6 people say "in" to join. Each turn everyone gets their own three choices in a private notice, and says 1, 2 or 3 in the channel. All choose at the same time, so nobody waits for a turn. They can trade with each other, and attack from turn 6 on. The most points win, or whoever flies to the stars first. Who goes first in a turn is drawn each time. Say "out" to leave. Who doesn't choose in two turns leaves too.

After either, you can say how many turns, how many seconds to choose, and who is led: `/tribes vote 20 time 60 farmers`.

When your connection is gone, the game waits 2 minutes for it. Then everyone has the whole time again.

## What it sends

- Alone: nothing. The games and your best points are kept on this computer. `/tribes tell` says how you are doing in the channel or private chat you are in, only when you type it.
- With a channel: the game, once you start it. Messages that are only 1, 2, 3, in or out are taken as choices, and everything else is left alone.
- To each player of `/tribes together`: their choices, in a notice. AppleCat doesn't show you those of the others, since you play too. They can still be seen in the raw lines.
- During a game with a channel, whoever says "tribes help" there gets told how to play, at most twice in a minute. A setting turns that off.

It asks no site.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install tribes`.

## Commands

- `/tribes`: Opens the window, with the game you had or a new one.
- `/tribes new`: Lists who you can lead, and how hard it will be. Enter on one starts a new game. The one you had is kept.
- `/tribes new farmers hard`: Starts it without the list. You can leave out either word.
- `/tribes do WHAT`: Does what a row says, without the window. The first words are enough.
- `/tribes status`: Tells how you are doing.
- `/tribes peoples`: Tells of the other peoples.
- `/tribes last`: Tells what happened last.
- `/tribes undo`: Takes back the last thing you did.
- `/tribes games`: Shows your games. Enter goes on with one, and Alt+D deletes it.
- `/tribes play windmere`: Goes on with the game of that town.
- `/tribes delete windmere`: Deletes it. It asks first.
- `/tribes tell`: Tells the channel or private chat how you are doing.
- `/tribes vote`: The channel leads one people together.
- `/tribes together`: Everyone in the channel who joins leads their own people.
- `/tribes next`: Goes on in the channel without waiting.
- `/tribes again`: Tells only you how the game with the channel is, and what there is to choose.
- `/tribes stop`: Ends the game with the channel.
- `/tribes help`: Tells how to play, in a window with headings.
- `/tribes help channel`: Tells the channel how to play.

## Keys in the window

- Enter or Alt+D: do it
- Alt+H: how you are doing
- Alt+O: the other peoples
- Alt+W: what happened last
- Alt+U: take back the last thing you did
- Alt+G: your games
- Alt+N: a new game

## Examples

- `/tribes do build a farm`: "You build a farm. Your people grow to 5. 9 food, 6 wood, 6 gold and 2 knowledge."
- `/tribes do learn pottery`: learns it, when you have the knowledge for it
- `/tribes do gift fox`: gives a gift to the Fox Clan

## Settings

They are on a page of their own in the settings, and `/set tribes.level hard` changes one from the message box. The first four count from the next new game on.

- **Turns in a new game** (`tribes.turns`): 80 unless you change it, from 30 to 300. Learning costs more in a longer game, and less in a shorter one. The other peoples don't grow faster in a short one.
- **Other peoples in a new game** (`tribes.rivals`): 3 unless you change it, from 1 to 5
- **How hard a new game is** (`tribes.level`): normal unless you change it. The others are easy and hard. The other peoples grow and attack more on hard, have more towns, and learning costs you more.
- **Who you lead in a new game** (`tribes.folk`): a bit of everything unless you change it. The others are farmers, traders, builders, scholars and fighters.
- **Let things happen by chance, such as a good harvest or a storm** (`tribes.events`): on unless you change it
- **Let things happen in which you decide, such as strangers who ask to stay** (`tribes.choices`): on unless you change it
- **Play a sound when something is built or learned, for a warning, and at the end** (`tribes.sounds`): off unless you change it
- **With a channel: seconds to choose in each turn** (`tribes.seconds`): 40 unless you change it, from 10 to 300
- **With a channel: seconds to join a game where everyone leads their own people** (`tribes.joining`): 30 unless you change it, from 5 to 300
- **With a channel: turns in a game** (`tribes.rounds`): 25 unless you change it, from 5 to 100
- **Tell the channel how to play when someone there says tribes help during a game** (`tribes.helps`): on unless you change it
- **Say after each turn how much food, wood, gold and knowledge there is** (`tribes.totals`): on unless you change it

## License

By Apple, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

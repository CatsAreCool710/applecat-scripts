# tribes

Lead a small people from the Stone Age to the stars with `/tribes`. It is a game for one, in a window: find food, build, learn, make friends or fight, and see how far you get. The other peoples are played by AppleCat.

- The window is a list of what you can do, with what each costs. Enter does the one you are at and takes a turn. Then you hear what happened.
- Learning, buying and gifts take no time, so you can do more in the same turn.
- The first letter goes to a row faster: B for build, L for learn, T for train and trade, G for gather and gifts, A for attack.
- The last rows tell how you are doing, what the other peoples do, and what happened last, for who reads and doesn't only hear it.

It goes on where you were, also after AppleCat was closed.

## Ways to win

- Learn everything up to rockets, and build the 5 parts of the ship to the stars.
- Win against all other peoples.
- Have the most points when the last turn is over. People, towns, buildings and what you know give points.

You lose when your last people leave their last town.

## What you need

- Food: everyone eats 1 each turn. With enough food and room, your people grow. Without food, they leave.
- Wood: for buildings, new towns and soldiers.
- Gold: for gifts, and to buy food and wood.
- Knowledge: for learning.

Each town has room for 3 farms, 2 workshops, and one market, library and wall. Then you need another town.

Peoples who are angry can attack. You hear of it 2 turns before, so there is time to train soldiers or give a gift. Trading makes friends.

## What it sends

Nothing. It says nothing to any channel and asks no site. The game and your best points are kept on this computer.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install tribes`.

## Commands

- `/tribes`: Opens the window, with the game you had or a new one.
- `/tribes new`: Starts a new game. It asks first when one is on.
- `/tribes do WHAT`: Does what a row says, without the window. The first words are enough.
- `/tribes status`: Tells how you are doing.
- `/tribes peoples`: Tells of the other peoples.
- `/tribes last`: Tells what happened last.
- `/tribes help`: Tells how to play, in a window with headings.

## Keys in the window

- Enter or Alt+D: do it
- Alt+H: how you are doing
- Alt+O: the other peoples
- Alt+W: what happened last
- Alt+N: a new game

## Examples

- `/tribes do build a farm`: "You build a farm. Your people grow to 5. 9 food, 6 wood, 6 gold and 2 knowledge."
- `/tribes do learn pottery`: learns it, when you have the knowledge for it
- `/tribes do gift fox`: gives a gift to the Fox Clan

## Settings

They are on a page of their own in the settings, and `/set tribes.level hard` changes one from the message box. The first three count from the next new game on.

- **Turns in a new game** (`tribes.turns`): 80 unless you change it, from 30 to 300. Learning costs more in a longer game, and less in a shorter one.
- **Other peoples in a new game** (`tribes.rivals`): 3 unless you change it, from 1 to 5
- **How hard a new game is** (`tribes.level`): normal unless you change it. The others are easy and hard.
- **Let things happen by chance, such as a good harvest or a storm** (`tribes.events`): on unless you change it
- **Say after each turn how much food, wood, gold and knowledge there is** (`tribes.totals`): on unless you change it

## License

By Apple, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

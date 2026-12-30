# blanks

Make a silly story with your channel with `/blanks`. AppleCat has a story with words missing, and asks for them one by one, such as an animal or a color. Everyone fills them in without knowing the story, and then it is told with those words in it.

- Everyone in the channel can say a word, you too, by just saying it. The first one counts. It has 3 words and 30 letters at most.
- There are 30 seconds for each word. 10 seconds before the end that is told. When nobody says one, AppleCat finds one, and when that happens twice in a row, the game ends. You can change both times.
- When others play too, nobody goes twice in a row. When half the time is over, anyone can go. When only one person plays, they can go on alone.
- Longer messages, links, commands, actions with `/me`, what bots say, and a few usual words such as "lol" and "yes" are left alone, so people can talk during a game. Other short messages are taken as words, though. What comes in the first 2 seconds after a question isn't taken, as it was meant for the one before.
- `/blanks alone` is for you alone. It asks for all the words in a window, and shows the story only to you.

In the channel where you start it, it says the questions, the words that people gave, the story, and who gave how many words. It says nothing in any other. As it repeats what people say, `/blanks undo` takes out a word that you don't want in the story. After the last word there are 5 seconds to do so. While a game is on, anyone in the channel can say "blanks help", and the channel is told how to play, at most twice in a minute. A setting turns that off.

It asks no site. Only the names of the last stories are kept, on this computer, so that they don't come again soon.

## Stories of your own

It comes with 24 stories, written for this script. To add your own, put a file `mystories.txt` in the script's own folder, `data/blanks` in the folder that `/script folder` opens. `/script load blanks` reads it.

```text
The Picnic
We had a picnic in {a place} with a {an animal} and {a number} {things, more than one}.
The {=2} ate everything, even my {something to wear}.

The Next Story
It rained {a food} all day.
```

- The first line of a story is its name, and an empty line ends it. Each other line is a message of its own.
- What is in braces is asked for, in these words. `{=2}` is the second word once more. A story has 1 to 15 blanks.
- Write "a" before a blank where it belongs, as in `a {an animal}`. It becomes "an" by itself, as in "an elephant".

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install blanks`.

## Commands

- `/blanks [time SECONDS]`: Starts a story here. time is how long there is for each word in this game, from 10 to 300 seconds.
- `/blanks alone`: Asks only you for the words, and shows the story only to you. It works anywhere.
- `/blanks stop`: Ends the game without the story.
- `/blanks again`: Tells only you which word is wanted, and how much time is left.
- `/blanks undo`: Takes the last word out, and asks for another.
- `/blanks skip`: Lets AppleCat find this word.
- `/blanks help`: Tells only you how to play, in a window with headings.
- `/blanks help channel`: Tells everyone in the channel how to play, in one message.

## Examples

- `/blanks`: the channel sees, for example, "Word 1 of 7: a describing word, such as sticky". When someone says "grumpy", it sees "grumpy! Word 2 of 7: an animal"
- `/blanks time 45`: gives 45 seconds for each word

## Settings

They are on a page of their own in the settings, and `/set blanks.seconds 60` changes one from the message box.

- **Seconds to find each word** (`blanks.seconds`): 30 unless you change it, from 10 to 300
- **Tell how much time is left this many seconds before the end, or 0 not to** (`blanks.warning`): 10 unless you change it, up to 60
- **Tell the channel how to play when someone there says blanks help during a game** (`blanks.helps`): on unless you change it
- **Show the words that people gave in color in the story, to those who see the channel** (`blanks.colors`): off unless you change it. The words that people gave are white on purple when the story is told. The words stay the same, so nobody who listens misses anything. Some channels don't let colored messages through, so leave it off there.

## License

By Apple, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

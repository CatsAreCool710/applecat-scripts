# wordchain

Play Word Chain in a channel with `/wordchain`. Each word begins with the last letter of the one before, such as cat, tiger, rabbit.

AppleCat says the first word. Then everyone in the channel, you too, can add one by just saying it. Each word gives a point, and counts only once in a chain. The next letter is told after each word, so nobody has to look it up.

- There are 30 seconds for each word. 10 seconds before the end that is told, and when nobody finds one, the chain ends. You can change both.
- When others play too, nobody goes twice in a row. When half the time is over, anyone can go. When only one person plays, they can go on alone.
- Messages with more than one word, and words with another first letter, are left alone, so people can talk during a game. One word that happens to fit is taken, though.
- Only real English words with the right spelling count. For one that isn't, the channel is told, and which word was probably meant: "rabit isn't in the dictionary. Did you mean rabbit?" No dictionary has everything, so `/wordchain allow wifi` lets a word count in that game, and `/wordchain undo` takes the last word away, with its point.
- Words with letters that English doesn't have, such as é or я, count without being checked. For a game in another language, turn the check off.

It says the words, the letters and the points in the channel where you start it, and nothing in any other. Words that come quickly are told together, at most every 2 seconds, and why one didn't count at most every 5 seconds. While a game is on, anyone in the channel can say "wordchain help", and the channel is told how to play, at most twice in a minute. A setting turns that off.

## What goes to a site

During a game, a word that could be the next one is sent to api.datamuse.com, a free site that knows words. Only the word is sent, not who said it or where, and nothing else that people say. The channel is told so when the game starts. When the site can't be reached, only you are told, and all words count for a minute. `/set wordchain.checks off` turns the check off, and then no site is asked.

The points and the longest chain are kept for each channel of each network, on this computer only.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install wordchain`.

## Commands

- `/wordchain [time SECONDS]`: Starts a chain here. time is how long there is for each word in this game, from 10 to 300 seconds.
- `/wordchain stop`: Ends the game.
- `/wordchain again`: Tells only you the last word, the next letter, and how much time is left.
- `/wordchain undo`: Takes the last word away, and its point.
- `/wordchain allow WORD`: Lets a word count in this game that isn't in the dictionary. Someone has to say it once more.
- `/wordchain scores`: Tells the channel its longest chain, and who has the most points there.
- `/wordchain help`: Tells only you how to play, in a window with headings.
- `/wordchain help channel`: Tells everyone in the channel how to play, in one message.

## Examples

- `/wordchain`: the channel sees, for example, "The first word is kitten. Next letter: N". When someone says "night", it sees "night. Next letter: T"
- `/wordchain time 45`: gives 45 seconds for each word

## Settings

They are on a page of their own in the settings, and `/set wordchain.seconds 60` changes one from the message box.

- **Seconds to find the next word** (`wordchain.seconds`): 30 unless you change it, from 10 to 300
- **Tell how much time is left this many seconds before the end, or 0 not to** (`wordchain.warning`): 10 unless you change it, up to 60
- **How many letters a word needs at least** (`wordchain.letters`): 3 unless you change it, from 2 to 8
- **Send each word to datamuse.com, to find out whether it is a real one and how it is spelled** (`wordchain.checks`): on unless you change it
- **Tell the channel how to play when someone there says wordchain help during a game** (`wordchain.helps`): on unless you change it

## License

By Apple, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

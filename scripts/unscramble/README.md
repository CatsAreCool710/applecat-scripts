# unscramble

Play Unscramble in a channel with `/unscramble`. The first to find the word gets the point.

The letters of a word are mixed up, and everyone in the channel can say which word it is. The letters are said one by one with a comma after each, so that a screen reader pauses, and with what kind of word it is and how many letters it has, so nobody has to see them.

There are 30 seconds for each word, and that is told with the letters. When half the time is over, the first letter is told, and how much time is left. 10 seconds before the end that is told once more. You can change all of these.

While a game is on, anyone in the channel can say "unscramble help", and the channel is told how to play, at most twice in a minute. A setting turns that off.

It says the words, the hints, the points and that help in the channel where you start it, and nothing in any other. Points are kept for each channel of each network, on this computer only.

## Where the words come from

- `/unscramble` alone takes the 165 words that it has, and your own. No site is asked.
- `/unscramble about space` takes common words about that subject. No site is asked for those either. There are animals, art, birds, cars, clothes, computers, cooking, farming, food, gardening, history, holidays, medicine, money, music, nature, school, science, space, sports, the ocean, theater, trains, travel, weather and work, and other names for most of them, such as movies or jobs. `/unscramble about anything` chooses one for you.
- `/unscramble from https://example.org` takes the words of that page, and only that page is asked. They can be in any language with small letters.

What people say in the channel is never sent anywhere. Words of a page weren't chosen by anyone, so now and then there can be an odd or rude one.

When another word has the same letters, that is right too, such as silent for listen. A word is left out when every order of its letters is a word, as nobody could mix it up. It knows them from 3of6game, 3esl and 2of5core of [12dicts](http://wordlist.aspell.net/12dicts) by Alan Beale, who released these lists to the public domain. Thank you!

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install unscramble`.

## Commands

- `/unscramble [NUMBER] [time SECONDS] [about SUBJECT, or from ADDRESS]`: Starts a game of 5 mixed-up words here, or as many as you say, up to 50. time is how long there is for each word in this game, from 10 to 300 seconds. about takes words about a subject, and from takes those of a web page.
- `/unscramble stop`: Ends the game.
- `/unscramble again`: Tells only you the letters once more, and how much time is left.
- `/unscramble scores`: Tells the channel who has the most points there.
- `/unscramble help`: Tells only you how to play, in a window with headings.
- `/unscramble help channel`: Tells everyone in the channel how to play, in one message.
- `/unscramble add WORDS`: Keeps words of your own for the game.
- `/unscramble remove WORDS`: Takes words of your own out again. Without any, it tells you which there are.

## Examples

- `/unscramble`: the channel sees, for example, "Word 1 of 5, an animal, 6 letters: T, I, K, E, N, T. You have 30 seconds"
- `/unscramble 10`: plays with 10 words
- `/unscramble time 45`: gives 45 seconds for each word
- `/unscramble 10 time 60 about cooking`
- `/unscramble about anything`
- `/unscramble from https://en.wikipedia.org/wiki/Cat`
- `/unscramble add lollipop rocket`

## Settings

They are on a page of their own in the settings, and `/set unscramble.seconds 60` changes one from the message box.

- **Seconds to find a word** (`unscramble.seconds`): 30 unless you change it, from 10 to 300
- **Tell how much time is left this many seconds before the end, or 0 not to** (`unscramble.warning`): 10 unless you change it, up to 60
- **Tell the first letter when half the time is over** (`unscramble.hints`): on unless you change it
- **Tell the channel how to play when someone there says unscramble help during a game** (`unscramble.helps`): on unless you change it
- **What is between the letters** (`unscramble.separator`): commas unless you change it. It can also be dashes, dots or spaces
- **Where words come from when you don't say, such as about music, or from and the address of a page. Empty for the game's own words** (`unscramble.source`): empty unless you change it
- **Show the letters as colored tiles to those who see the channel, with the same words** (`unscramble.colors`): off unless you change it. Each letter is black on yellow, and the word is white on green once it was found or the time is up. The words stay the same, so nobody who listens misses anything. Some channels don't let colored messages through, so leave it off there.

## License

By Apple, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

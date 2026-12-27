# Scripts for AppleCat

Scripts for [AppleCat](https://github.com/CatsAreCool710/applecat.windows), an IRC client. Each comes as one file that ends in `.applecat`. Press Enter on it in File Explorer: AppleCat shows what it does, who made it and its license, and asks before installing it. `/script install FILE` does the same without asking.

What a script can be told is on a page of its own in AppleCat's settings. `/help COMMAND` tells how each command is used.

## Useful

- **calc**: Work out sums with /calc 2 + 3 * 4.
- **convert**: Convert distances, weights and temperatures with /convert 5 miles km.
- **choose**: Let AppleCat choose for you with /choose pizza, curry or noodles.
- **define**: Look up what an English word means with /define.
- **weather**: The weather somewhere, in one line, with /weather.
- **remind**: Get a reminder with /remind 20 take the pizza out.
- **seen**: Ask when someone was last seen, and doing what, with /seen.
- **later**: Leave someone a message for when they are back, with /later.
- **waiting**: See who still waits for an answer from you, with /waiting.
- **translate**: Translate what you can't read, through a LibreTranslate server that you choose.
- **thread**: Read a reply with everything it answers, with /thread.
- **notes**: Keep notes on people with /note, and see them in /whois.
- **autowhois**: Look someone up when they write to you for the first time.
- **common**: See which channels you share with someone, with /common.
- **sayas**: Say names and words your way, with /sayas xX_d4rk_Xx dark.
- **replace**: Type short words and send long ones, such as brb for be right back, with /replace.
- **follow**: Hear only the people you choose in a busy channel, with /follow.
- **imgpaste**: Upload a picture and share its link, with /img and /imgme.
- **slashguard**: Ask before a command without its slash goes to everyone.
- **whoisfilter**: Leave out the parts of a WHOIS that you don't want to hear.
- **textart**: Say text art instead of reading out lines of signs.

## For channels

- **greet**: Welcome everyone who joins a channel of yours, with /greet.
- **karma**: Count nick++ and nick-- in your channels, and tell with /karma.
- **poll**: Hold a vote in a channel with /poll. People vote with !vote.
- **quote**: Keep the best lines of a channel, and bring them back with /quotes.
- **hangman**: Hangman for a whole channel, with /hangman.
- **roulette**: Six chambers and one bullet, with /roulette. Nobody is kicked.

## Games

- **8ball**: Ask the magic 8-ball a question with /8ball.
- **coin**: Flip a coin with /coin.
- **dice**: Roll dice with /roll 2d6.
- **fortune**: Open a fortune cookie with /fortune.
- **rps**: Play rock, paper, scissors against AppleCat with /rps.
- **slots**: A fruit machine with pretend coins, with /slots.
- **trivia**: Hold a quiz in a channel with /trivia. The first right answer gets the point.

## Words and faces

- **emotes**: Faces made of signs: /shrug, /tableflip, /unflip, /lenny and /disapprove.
- **mock**: sAy ThInGs LiKe ThIs with /mock.
- **rainbow**: Say something in all colors of the rainbow with /rainbow.
- **reverse**: Say something backwards with /reverse.
- **rot13**: Hide a spoiler with /rot13, and read one the same way.
- **smallcaps**: Say something in ꜱᴍᴀʟʟ ᴄᴀᴘꜱ with /smallcaps.
- **upsidedown**: Say something upside down with /upsidedown.
- **wide**: Say something in ｗｉｄｅ letters with /wide.

## For fun

- **banhammer**: Show someone the ban hammer with /banhammer. Nobody is banned.
- **brag**: Tell how many channels you are in and what you are there with /brag.
- **hug**: Hug someone with /hug.
- **lart**: Readjust someone's attitude with /lart.
- **slap**: Slap someone around a bit with another fish each time, with /slap.
- **trout**: Slap someone around a bit with a large trout, with /trout.

## What goes to others

- **define** sends the word to dictionaryapi.dev, and **weather** sends the place to wttr.in.
- **imgpaste** uploads the picture that you choose to the site in its settings.
- **translate** sends nothing until you choose a LibreTranslate server. Then it sends messages in letters that your language doesn't use. Whoever runs the server can read them, so choose one you trust. What is encrypted is never sent.
- **slap** goes before AppleCat's own `/slap`, which always takes a large trout.

Everything else stays on your computer, apart from what you say with it.

## Adding yours

[CONTRIBUTING.md](CONTRIBUTING.md) tells how to send a script, with one in each pull request. To begin one of your own, use the [script template](https://github.com/CatsAreCool710/applecat-script-template): it has an example that works and makes packages by itself.

## Building

```sh
tools/setup-dev.sh
tools/pack.sh
```

The packages are then in `artifacts/packages`. `tools/check.sh` runs every check and test. How scripts are written is in [AppleCat's guide](applecat.core/docs/scripting.md).

## How these scripts are made

Much of the code and text of these scripts is written with AI coding tools, mainly Claude, directed by their maintainer, a programmer who uses a screen reader every day and decides what goes in and how they work. Changes are built and tested automatically before they are committed.

Even so, AI can get things wrong in ways that aren't obvious. If something is off, please [report it](https://github.com/CatsAreCool710/applecat-scripts/issues). If software made with AI isn't for you, that's completely fine, and no hard feelings: there are plenty of other good IRC clients.

## License

Copyright (C) 2026 Jeremiah Ticket. Free software under the [GNU General Public License](LICENSE), version 3 or, at your option, any later version. It comes without any warranty.

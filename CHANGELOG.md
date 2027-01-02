# Changes

What is new in the collection. Each script has a changelog of its own, in its folder.

## Unreleased

### Added

- Scripts that change how a message looks, such as upsidedown, reverse and braille, leave all that is in { } as it is, such as the name of someone.
- braille, which says a message in braille, as cells, dots or braille ASCII, and reads braille that others write, by itself too if you turn that on.
- Most games in a channel can show cards, letters or words in color, with the same words. It is a setting called colors, and off at first.
- roomtemps, which tells how warm your rooms are. It was the plugin RoomTemps before. Music and computer is a category now.
- fuu, shorten, lookup, onthisday, smileys, wiki and rules.
- game_functions and common_functions, two libraries that other scripts use. All games here use them now.
- Categories that say what is in them, such as Channel games, Look things up, and Notes and reminders. `/script find -category` lists them.
- The tests put every script through `/script test`. CONTRIBUTING tells about games, votes and libraries.
- lastcard, the card game Last Card, for a channel or against AppleCat, with every rule as a setting.
- tribes, a game in which you lead a people from the Stone Age to the stars, alone or with a channel.
- blackjack, the card game, for a channel or by yourself.
- eights, the card game Crazy Eights, for a channel or against AppleCat.
- rather, a game where a channel chooses between two things and hears who chose what.
- hash, which works out hashes and makes random ids.
- finduser lists the nicks that share a host or an account, with /clones.
- blanks, a game where a channel fills in the missing words of a silly story.
- unscramble has words of its own for 26 subjects, and asks no site for them.
- wordchain, a word game where each word begins with the last letter of the one before.
- The tests load every script as in a terminal too.
- unscramble, a word game for a channel.
- The tests run `/script check` on every script. Run it on yours before you send it.
- corrections, finduser, chanserv and mytime.
- emotes has two more faces.
- convert knows volumes and speeds.
- translate and imgpaste ask for a key with `/tr signin` and `/img signin`.
- CONTRIBUTING tells about keys, names of variables, shared phrases and private replies.
- Eight scripts by Apple: convert, follow, sayas, slashguard, textart, thread, trivia and waiting.
- autowhois, common, notes and replace.
- Every script has a folder of its own, with a README and a changelog.
- CONTRIBUTING tells how to send a script, one in each pull request.
- The first 36 scripts.

### Fixed

- Scripts named local, bin, obj or artifacts can be added to Git
- translate and imgpaste ask you whether the address that is saved gets your key, and slashguard's second Enter only counts in the same conversation and soon.
- replace never makes a command of a message, and imgpaste only says links.
- A message, greeting or quote that the first versions kept by the name of a network is never sent by itself, since another network can have that name. later, greet and quote show it to you, and one command takes it over when it is the same network.
- An alias stops when a script's message couldn't be sent, in every script that says something.
- calc tells when something is divided by zero, thread when a message is too far back, and chanserv when you name too many people. finduser counts everyone once, notes puts the account first, waiting deletes texts of closed chats too, and unscramble always comes to an end.
- later keeps a message for the account of whoever it is for, translate and imgpaste send your key only to the site that it is for, the games count points for every nick, calc keeps the end of large numbers, and corrections looks only at the last message with the word.
- The checks before a push look at exactly what is pushed.
- What an outside audit found: seen, trivia, hangman, poll and karma leave private replies out, slashguard asks about every password for NickServ, later, remind and waiting neither lose nor keep things they shouldn't, notes aren't shown for a stranger with the same nick, and calc never gives a wrong whole number. Each script's changelog has its part.
- Networks are told apart by themselves, so another one with the same name gets nothing that was for the first.
- The list in the README is sorted by the groups of the scripts, and a test keeps it so.

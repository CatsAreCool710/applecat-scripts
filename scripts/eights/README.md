# eights

Play the card game Crazy Eights in a channel with `/eights`, or against AppleCat with `/eights alone`. Be the first to get rid of all your cards.

- With two players everyone gets 7 cards, and with more 5. Only you know your own.
- One card lies on the table. On your turn, put one of yours on it that has the same suit or the same number. On the 7 of hearts goes any heart, and any 7.
- An 8 fits on everything. Whoever plays it chooses the suit that comes next.
- When you can't play, or don't want to, take a card. If it fits you can play it at once, or pass.
- Whoever has no cards left wins.

## Extra rules

These are only used when you ask for them, by their words. `/eights all` starts a game with every one, and `/eights queens aces` with those two. `/eights alone all` does so against AppleCat. The settings have each of them, for all games. The channel is told of them when the game starts.

- **together**: Cards with the same number can be played at once, such as the 7 of hearts and the 7 of clubs. One that fits comes first, and the suit of the last one counts. People say "7h 7c", or "all 7" for all they have, and "all 7 clubs" to play the clubs last.
- **twos**: After a 2, the next one takes 2 cards and misses a turn. With a 2 of their own they can pass it on, and then the one after takes 4, or 6, or 8. Nothing else fits then, not even an 8. Who has no 2 takes the cards at once.
- **chain**: Both of those.
- **queens**: After a queen, the next one misses a turn.
- **aces**: After an ace, the game goes the other way around. With two players, it is the same one's turn again.
- **nasty**: After the queen of spades, the next one takes 5 cards and misses a turn.
- **drawing**: Who draws takes cards until one fits.
- **calling**: Who has one card left says "last card" before playing it. Who forgets keeps the card, takes 2 more, and misses the turn. It can be said at any time, also with the card before, such as "7h, last card".
- **points**: The winner of a round gets 50 points for each 8 that the others still have, 10 for a jack, queen or king, 1 for an ace, and the number of the others. The first with 100 wins. There are 10 seconds between rounds unless you change it, when people can join and leave.

In the window, cards that can go together are there as one row that begins with Together, and Say last card is a button.

## Against AppleCat

`/eights alone` opens a window with a list of your cards. The ones that fit come first, and Enter plays the one you are at. An 8 is there four times, once for each suit you can choose. The buttons are Play, Draw or pass, Say last card, What is going on, and New game. What happens is spoken, and is in the last two rows of the list too, with the card on top. Nobody else sees it, and it works anywhere, also when you aren't connected.

## In a channel

`/eights` starts a game, and you are in it. The others have 20 seconds to join before the cards come. When nobody does, AppleCat plays too. These are ordinary messages with nothing else in them, and you can say them too:

- in: join, before the cards come. There is room for 6 people.
- 7 of hearts, 7 hearts or 7h: play that card. 7 is enough when only one of yours fits. For an ace it is "ace hearts", since "ah" is also a word.
- 8 spades: play an 8, and choose spades. With only 8, AppleCat chooses the suit you have most of.
- draw: take a card. If it fits, play it, or say pass to keep it.
- out: leave the game

`/eights cards` opens the window with your cards for this game too, so that you can play with Enter.

Who doesn't answer in time takes a card, and the second time leaves the game. A turn normally lasts 45 seconds. With a shorter limit, each turn still has at least 10 seconds plus 5 for each player, so the notices have time to arrive. After drawing, a separate limit gives at least 10 seconds to play or pass.

## Times

These go after `/eights`, one or more, to start a game with them, such as `/eights time 60 join 40`. While a game is on, the same changes them for it, and the channel is told. The settings have them for all games. When you play alone there is no limit.

- **time 60**: Seconds for each turn. `time 0` is no limit, and then `/eights next` goes on without someone.
- **pass 20**: Seconds to play or pass after drawing a card that fits. `pass 0` is as long as a turn.
- **join 40**: Seconds to join before the cards come.
- **pause 20**: Seconds between rounds, in a game for points.
- **warning 10**: How many seconds before the end people are told. `warning 0` is no warning.

`time` and `pass` can be from 5 to 600, and the others up to 300.

## What it sends

In the channel where you start it, it says what is played, whose turn it is, how much time is left, and who won. It says nothing in any other. Each player gets their own cards in a private notice from you, once at the start and then on each of their turns. AppleCat doesn't show you these notices, since you play too. They are still in what the server and your bouncer see, and in AppleCat's list of raw lines if you look there.

Only people who are in the channel themselves can play. A place belongs to the person who took it: when someone leaves and another one takes their nick, that one doesn't get their cards. What a bridge repeats from somewhere else is no move. While a game is on, anyone in the channel can say "eights help", and the channel is told how to play, at most twice in a minute. A setting turns that off. What bots say is left alone. It asks no site, and all cards are forgotten when the game ends.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install eights`.

## Commands

- `/eights [RULES] [TIMES]`: Starts a game here. RULES and TIMES are the words above, such as `/eights all` or `/eights chain queens time 60`.
- `/eights TIMES`: Changes the times of the game here, such as `/eights time 90` or `/eights pass 20 warning 5`.
- `/eights alone [RULES]`: Plays against AppleCat, in a window. New game there keeps the rules of the last one.
- `/eights cards`: Opens the window with your cards for the game here.
- `/eights play CARD`: Plays a card on your turn, the same as saying it, such as `/eights play 7 of hearts` or `/eights play 8 spades`. With the rule for it also `/eights play all 7`.
- `/eights draw`: Takes a card on your turn, or passes after you took one.
- `/eights last`: Says last card for you, in a game with that rule.
- `/eights next`: Deals the cards now, or goes on when someone doesn't answer.
- `/eights again`: Tells only you the last card, how many cards everyone has, your own cards, and whose turn it is.
- `/eights stop`: Ends the game.
- `/eights help`: Tells only you how to play, in a window with headings.
- `/eights help channel`: Tells everyone in the channel how to play, in one message.

`/eights play` and `/eights draw` are for the game here, and for the one against AppleCat when you aren't in one here.

## Examples

- `/eights`: after people joined, the channel sees, for example, "ann, bob and carol each have 5 cards. The first card is 7 of hearts. ann, your turn on 7 of hearts." Only ann sees "You can play 7 of clubs and king of hearts. The others don't fit. Clubs: 3 and 9. Spades: queen." After "king of hearts" the channel sees "ann plays king of hearts, with 4 cards left. bob, your turn on king of hearts."
- `/eights time 60`: gives 60 seconds for each turn
- `/eights chain`: after "ann plays 2 of hearts and 2 of clubs, with 3 cards left", bob has no 2, and the channel sees "bob takes 4 cards and misses a turn."

## Settings

They are on a page of their own in the settings, and `/set eights.seconds 60` changes one from the message box.

- **Seconds to join before the cards are dealt** (`eights.joining`): 20 unless you change it, from 5 to 300
- **Seconds for each turn, or 0 for no limit** (`eights.seconds`): 45 unless you change it, up to 600. 1 to 4 are the same as 5
- **Seconds to play or pass after drawing a card that fits, or 0 for as long as a turn** (`eights.passing`): 0 unless you change it, up to 600
- **Seconds between the rounds of a game for points** (`eights.pause`): 10 unless you change it, from 5 to 300
- **Tell how much time is left this many seconds before the end, or 0 not to** (`eights.warning`): 15 unless you change it, up to 300
- **Let people play all their cards with the same number at once** (`eights.several`): off unless you change it
- **After a 2, the next one takes 2 cards or plays a 2 too, and then the one after takes 4** (`eights.twos`): off unless you change it
- **After a queen, the next one misses a turn** (`eights.queens`): off unless you change it
- **After an ace, the game goes the other way around** (`eights.aces`): off unless you change it
- **After the queen of spades, the next one takes 5 cards** (`eights.nasty`): off unless you change it
- **Who draws takes cards until one fits** (`eights.drawing`): off unless you change it
- **Who has one card left has to say last card before playing it, or takes 2 cards** (`eights.calling`): off unless you change it
- **Play rounds until someone has this many points, or 0 for one round** (`eights.points`): 0 unless you change it, up to 1000
- **Tell the channel how to play when someone there says eights help during a game** (`eights.helps`): on unless you change it
- **Show cards in red or black to those who see the channel, with the same words** (`eights.colors`): off unless you change it. The names of cards and suits are red or black on white, like the cards themselves, in the channel and in the private notices. The words stay the same, so nobody who listens misses anything. Some channels don't let colored messages through, so leave it off there.

## License

By Apple, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

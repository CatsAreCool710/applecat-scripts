# eights

Play the card game Crazy Eights in a channel with `/eights`, or against AppleCat with `/eights alone`. Be the first to get rid of all your cards.

- With two players everyone gets 7 cards, and with more 5. Only you know your own.
- One card lies on the table. On your turn, put one of yours on it that has the same suit or the same number. On the 7 of hearts goes any heart, and any 7.
- An 8 fits on everything. Whoever plays it chooses the suit that comes next.
- When you can't play, or don't want to, take a card. If it fits you can play it at once, or pass.
- Whoever has no cards left wins.

## Against AppleCat

`/eights alone` opens a window with a list of your cards. The ones that fit come first, and Enter plays the one you are at. An 8 is there four times, once for each suit you can choose. The buttons are Play, Draw or pass, What is going on, and New game. What happens is spoken. Nobody else sees it, and it works anywhere, also when you aren't connected.

## In a channel

`/eights` starts a game, and you are in it. The others have 20 seconds to join before the cards come. When nobody does, AppleCat plays too. These are ordinary messages with nothing else in them, and you can say them too:

- in: join, before the cards come. There is room for 6 people.
- 7 of hearts, 7 hearts or 7h: play that card. 7 is enough when only one of yours fits.
- 8 spades: play an 8, and choose spades. With only 8, AppleCat chooses the suit you have most of.
- draw: take a card. If it fits, play it, or say pass to keep it.
- out: leave the game

`/eights cards` opens the window with your cards for this game too, so that you can play with Enter.

Who doesn't answer in 45 seconds takes a card, and the second time leaves the game.

## What it sends

In the channel where you start it, it says what is played, whose turn it is, how much time is left, and who won. It says nothing in any other. Each player gets their own cards in a private notice from you, once at the start and then on each of their turns. AppleCat doesn't show you these notices, since you play too. They are still in what the server and your bouncer see, and in AppleCat's list of raw lines if you look there.

While a game is on, anyone in the channel can say "eights help", and the channel is told how to play, at most twice in a minute. A setting turns that off. What bots say is left alone. It asks no site, and all cards are forgotten when the game ends.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install eights`.

## Commands

- `/eights [time SECONDS]`: Starts a game here, with 15 to 300 seconds for each turn.
- `/eights alone`: Plays against AppleCat, in a window.
- `/eights cards`: Opens the window with your cards for the game here.
- `/eights play CARD`: Plays a card on your turn, the same as saying it, such as `/eights play 7 of hearts` or `/eights play 8 spades`.
- `/eights draw`: Takes a card on your turn, or passes after you took one.
- `/eights next`: Deals the cards now, or goes on when someone doesn't answer.
- `/eights again`: Tells only you the last card, how many cards everyone has, your own cards, and whose turn it is.
- `/eights stop`: Ends the game.
- `/eights help`: Tells only you how to play, in a window with headings.
- `/eights help channel`: Tells everyone in the channel how to play, in one message.

`/eights play` and `/eights draw` are for the game here, and for the one against AppleCat when you aren't in one here.

## Examples

- `/eights`: after people joined, the channel sees, for example, "ann, bob and carol each have 5 cards. The first card is 7 of hearts. ann, your turn on 7 of hearts." Only ann sees "You can play 7 of clubs and king of hearts. The others don't fit. Clubs: 3 and 9. Spades: queen." After "king of hearts" the channel sees "ann plays king of hearts, with 4 cards left. bob, your turn on king of hearts."
- `/eights time 60`: gives 60 seconds for each turn

## Settings

They are on a page of their own in the settings, and `/set eights.seconds 60` changes one from the message box.

- **Seconds to join before the cards are dealt** (`eights.joining`): 20 unless you change it, from 5 to 120
- **Seconds for each turn** (`eights.seconds`): 45 unless you change it, from 15 to 300
- **Tell how much time is left this many seconds before the end, or 0 not to** (`eights.warning`): 15 unless you change it, up to 60
- **Tell the channel how to play when someone there says eights help during a game** (`eights.helps`): on unless you change it

## License

By Apple, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

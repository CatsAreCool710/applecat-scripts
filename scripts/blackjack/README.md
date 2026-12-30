# blackjack

Play the card game Blackjack in a channel with `/blackjack`, or by yourself in a window with `/blackjack alone`. Get closer to 21 than the dealer, but not over it. AppleCat is the dealer. There is no money in it, only points.

- Everyone gets two cards that all can hear. The dealer has two too, and shows only one of them.
- On your turn, hit gives you another card, and stay keeps what you have. Over 21 you have lost.
- Cards from 2 to 10 count what they say. A jack, queen or king is 10. An ace is 11, or 1 when 11 would be too much. "7 or 17" means that you have such an ace.
- When everyone is done, the dealer takes cards until it has 17 or more.
- A win is 1 point. An ace with a 10, jack, queen or king as your first two cards is blackjack, for 2 points. The same number as the dealer is a tie.

## By yourself

`/blackjack alone` opens a window with the buttons Hit, Stay and New cards. What happens is spoken there, and the window counts your points. Nobody else sees it, and it works anywhere, also when you aren't connected.

## In a channel

`/blackjack` starts a game of 3 rounds, and you are in it. The others have 20 seconds to join before the cards come. These are ordinary messages with nothing else in them, and you can say them too:

- in: join the table, before the cards or during a round for the next one. There is room for 6 people.
- hit: take another card, on your turn
- stay: keep what you have, on your turn. stand is the same.
- out: leave the table

Who doesn't answer in 30 seconds stays, and leaves the table after the round. They can say in again. Nobody has to say in again for the next round.

In the channel where you start it, it says the cards, whose turn it is, how much time is left, and who won. It says nothing in any other. While a game is on, anyone in the channel can say "blackjack help", and the channel is told how to play, at most twice in a minute. A setting turns that off. What bots say is left alone. A place belongs to the person who took it, and not to whoever has that nick later. Only people who are in the channel themselves can play, so what a bridge repeats from somewhere else is no move.

It asks no site. The cards and points are forgotten when the game ends.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install blackjack`.

## Commands

- `/blackjack [ROUNDS] [time SECONDS]`: Starts a game here, with 1 to 20 rounds, and from 10 to 300 seconds for each choice.
- `/blackjack alone`: Plays with only you, in a window.
- `/blackjack hit`: Takes another card on your turn, the same as saying hit.
- `/blackjack stay`: Keeps what you have on your turn, the same as saying stay.
- `/blackjack next`: Deals the cards now, or goes on when someone doesn't answer. They stay with what they have.
- `/blackjack again`: Tells only you the cards, whose turn it is, and the points.
- `/blackjack stop`: Ends the game.
- `/blackjack help`: Tells only you how to play, in a window with headings.
- `/blackjack help channel`: Tells everyone in the channel how to play, in one message.

## Examples

- `/blackjack`: after people joined, the channel sees, for example, "Round 1 of 3. The dealer shows 9 of clubs. ann has 8 of hearts and 5 of clubs, 13. ann, you have 13. Hit or stay?" After "hit" it sees "ann gets 4 of spades and has 17. Hit or stay?"
- `/blackjack 5 time 45`: plays 5 rounds, with 45 seconds for each choice

## Settings

They are on a page of their own in the settings, and `/set blackjack.seconds 60` changes one from the message box.

- **Rounds in a game** (`blackjack.rounds`): 3 unless you change it, from 1 to 20
- **Seconds to join before the first cards** (`blackjack.joining`): 20 unless you change it, from 5 to 120
- **Seconds to choose between hit and stay** (`blackjack.seconds`): 30 unless you change it, from 10 to 300
- **Tell how much time is left this many seconds before the end, or 0 not to** (`blackjack.warning`): 10 unless you change it, up to 60
- **Seconds between two rounds** (`blackjack.pause`): 10 unless you change it, from 3 to 120
- **Say the suit of each card, such as 8 of hearts and not only 8** (`blackjack.suits`): on unless you change it. The suit makes no difference in this game.
- **Tell the channel how to play when someone there says blackjack help during a game** (`blackjack.helps`): on unless you change it
- **Show cards in red or black to those who see the channel, with the same words** (`blackjack.colors`): off unless you change it. The name of each card is red or black on white, like the cards themselves. The words stay the same, so nobody who listens misses anything. Without the suits of cards there are no colors either. Some channels don't let colored messages through, so leave it off there.

## License

By Apple, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

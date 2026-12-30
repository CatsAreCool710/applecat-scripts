# lastcard

Play the card game Last Card in a channel with `/lastcard`, or against AppleCat with `/lastcard alone`. Be the first to get rid of all your cards.

- Everyone gets 7 cards, and only you know your own. One card lies on the table.
- On your turn, play a card with the same color as the last one, or the same number or sign. On red 5 goes any red card, and any 5.
- When you can't play, or don't want to, draw a card. If it fits you can play it at once, or pass.
- After a skip, the next one misses a turn. After a reverse, the game goes the other way around, and with two players it is your turn again. After a draw two, the next one takes 2 cards and misses a turn.
- A wild fits always, and you choose the color. After a wild draw four, the next one also takes 4 cards. It is only meant for when you have no card of the right color, so the next one can challenge it. If you had one, you take the 4 cards, and if not, they take 6.
- With your second to last card, say last card. Who forgets can be caught until the next one has played, and takes 2 cards.
- Whoever has no cards left wins. When nobody can go on, or there are no cards left to take again and again, it is whoever has the fewest.

Nearly every other way to play is there too, such as stacking draw cards, swapping hands with a 7, or jumping in. They are off until you choose them.

## Against AppleCat

`/lastcard alone` opens a window with a list of your cards. Nobody else sees it, and it works anywhere, also when you aren't connected. The ones that fit come first, or they are in the order of colors or numbers if you choose that. Enter plays the one you are at. A wild is there once for each color, or a window asks for the color if you change that in the settings. When a card swaps hands with someone, a window asks with whom.

`/lastcard new` first asks how many play against you, how well, and with which rules. `/lastcard alone others 4 hard` does the same from the message box.

What happens is spoken, and is in the last row of the list to read again. The buttons can be pressed with Alt and a letter, and each has a command as well:

- **Play**, Alt+P: Plays the card you are at. Enter does too, and so does `/lastcard play red 5`.
- **Draw or pass**, Alt+D or `/lastcard draw`: Takes a card. After you took one that fits, it passes.
- **Say last card**, Alt+L or `/lastcard call`: Press it before you play your second to last card.
- **Catch who forgot to say it**, Alt+T or `/lastcard catch`: Someone has one card left and didn't say it.
- **Challenge**, Alt+H or `/lastcard challenge`: Whoever played a wild draw four had another card that fits.
- **Give a hint**, Alt+I or `/lastcard hint`: Tells what AppleCat would play with your cards, and why. It is for games against AppleCat only.
- **What is going on**, Alt+W or `/lastcard again`: The last card, who has how many, whose turn it is, and your cards.
- **New game**, Alt+N or `/lastcard alone`: Starts one with the same rules as the last.
- **New game with other rules**, Alt+O or `/lastcard new`: Asks which.
- **Rules**, Alt+R or `/lastcard help`: How to play, and every rule.
- **Settings**, Alt+S or `/lastcard settings`: Opens the settings of Last Card.

AppleCat's players only know what a player at a table knows. None looks at your cards, and neither does the hint look at theirs.

With **Keep the game, so that it goes on after AppleCat was closed**, `/lastcard alone` opens it where you left it. That is off at first.

## Watching AppleCat play

`/lastcard watch` lets AppleCat's players play against each other, so that you can hear how a game goes before you play one. Rules can be typed after it, such as `/lastcard watch party others 3`. The window shows the cards of all of them, and what happens is spoken.

They wait 6 seconds between moves, which you can change. Enter on **Next move**, or `/lastcard next`, goes on at once. A setting tells why each card is played. When you close the window they stop, and `/lastcard watch` goes on.

## Sounds

They are off at first. With **Sounds** in the settings, there is one for last card, for draw cards and skips against you, and at the end, and also for your turn if you like. Everything is told in words too.

## In a channel

`/lastcard` starts a game, and you are in it. The others have 20 seconds to join before the cards come. When nobody does, AppleCat plays too. These are ordinary messages with nothing else in them, and you can say them too:

- in: join, before the cards come. There is room for 10 people.
- red 5 or r5: play that card. 5 is enough when only one of yours fits. The signs are skip, reverse, and draw two or +2.
- wild blue, or +4 blue: play a wild or a wild draw four, and choose blue. Without a color, AppleCat chooses what you have most of.
- draw: take a card. If it fits, play it, or say pass to keep it.
- last card: when you have one card left, or with the card before, such as "red 5 last card", or shorter "red 5 last".
- catch: someone has one card left and didn't say last card. "catch ann" is for ann.
- challenge: whoever played a wild draw four had the right color.
- out: leave the game.

Some rules have more to say: "red 5 blue 5" or "all 5" plays several at once, and "red 7 ann" swaps hands with ann.

`/lastcard cards` opens the window with your cards for this game too, so that you can play with Enter.

Who doesn't answer in 45 seconds takes a card, and the second time leaves the game. With 8 players or more a turn is a little longer, so that everyone's notices arrive.

Chance decides who goes first in a channel.

## Two-sided cards

`/lastcard flip`, or `/lastcard alone flip`, plays with cards that have two sides. A flip card turns over every card at once: in all hands, in the deck and on the table. Your cards are told again then.

The second side has orange, teal, pink and purple. There, a draw two is a draw five, a skip is a skip everyone, and a wild draw four is a wild roulette, after which the next one takes cards until the chosen color comes. In short, say o5, t5, pink 5 and purple 5. **What is going on** also tells what is on the other side of your own cards.

With other rules, choose how many flip cards there are, such as `/lastcard party flips 1`.

## Cards with a task

Wild task cards ask something of everyone, such as to say something nice about someone. You choose how many there are and what they ask, or write your own words for them in the settings. AppleCat only reads it out. Whether people do it is up to them.

## Who has won most

With **Remember who has won how many games**, each win in a channel counts, and `/lastcard scores` tells the channel who has most. `/lastcard scores alone` tells only you how many games against AppleCat you have won. It is off at first, and then nobody's wins are written down.

## Letting others start a game

Only you can start one, until you change **Who can start a game, by saying last card start** in the settings. Then someone else can say "last card start", in channels where you started one since AppleCat was opened, or in all of them. Or only operators can. They get the rules and times of your settings, and you aren't in that game unless you say in. It works once in half a minute, and not while a game is on.

## Cards in color

**Show cards in their colors to those who see the channel, with the same words** is off at first. With it, names of cards in the channel and in the private notices have their own color as a background, and wild cards a black one. The words are the same, so nobody who listens misses anything. Some channels take colors out, and a few refuse messages that have them. Leave it off there. The window with your own cards shows them only as text.

## Rules for one game

Every rule in the settings can be typed after `/lastcard` or `/lastcard alone`, by its name without `lastcard.` in front. A check box needs only its name, or its name and off, and the others need one of their choices. What isn't typed is as in the settings.

- `/lastcard stacking any sevens jump`: draw cards can be stacked, a 7 swaps hands, and people can jump in
- `/lastcard alone points 500 teams others 3`: rounds until someone has 500 points, in two teams

These are whole sets of rules. How long a game goes on stays as in your settings.

- **classic**: No extra rules, also when the settings have some.
- **party**: Stacking any draw card, drawing until one fits, several cards at once, jumping in, 7 swaps hands and 0 passes them on.
- **harsh**: Stacking stronger draw cards, drawing until one fits, swapping hands, draw sixes and tens, roulettes, and who has 25 cards is out.
- **flip**: Two-sided cards, with two flip cards of each color.
- **all**: Nearly everything at once, but with one side.

Points are the number of a card, 20 for one with a sign, and 50 for a wild. Who is out for having too many cards comes back in the next round, and that many is always at least 5 more than at the start.

## Times

These go after `/lastcard`, one or more, to start a game with them, such as `/lastcard time 60 join 40`. While a game is on, the same changes them for it, and the channel is told. When you play alone there is no limit.

- **time 60**: Seconds for each turn. It is never less than 10 and 5 more for each player, so that the notices arrive. `time 0` is no limit, and then `/lastcard next` goes on without someone.
- **pass 20**: Seconds to play or pass after drawing. `pass 0` is as long as a turn.
- **join 40**: Seconds to join before the cards come.
- **pause 20**: Seconds between rounds, in a game for points.
- **warning 10**: How many seconds before the end people are told. `warning 0` is no warning.

`time` and `pass` can be from 5 to 600, and the others up to 300.

## What it sends

In the channel where you start it, it says what is played, whose turn it is, how much time is left, and who won. It says nothing in any other. Each player gets their own cards in a private notice from you, at the start, on each of their turns, and when they get other cards. AppleCat doesn't show you these notices, since you play too.

Only people who are in the channel themselves can play. What a bridge repeats from somewhere else is no move. While a game is on, anyone in the channel can say "last card help", and the channel is told how to play, at most once in half a minute. A setting turns that off. It asks no site.

Cards are forgotten when the game ends. Only if you turn it on, a game against AppleCat is kept on your computer until it is over, and so are the nicks of who has won in each channel.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install lastcard`.

## Commands

- `/lastcard`, or `/lastcard` and rules or times: Starts a game in this channel.
- `/lastcard alone`, or `/lastcard alone` and rules: Plays against AppleCat.
- `/lastcard new`: Asks how you want to play against AppleCat.
- `/lastcard cards`: Opens the window with your cards.
- `/lastcard play CARD`: Plays a card on your turn, such as `/lastcard play wild blue`.
- `/lastcard draw` or `/lastcard pass`: Takes a card, or keeps the one you took.
- `/lastcard call`: Says last card.
- `/lastcard catch`, or `/lastcard catch NICK`: Catches who forgot to say it.
- `/lastcard challenge`: Challenges a wild draw four.
- `/lastcard hint`: Tells what AppleCat would play with your cards.
- `/lastcard watch`, or `/lastcard watch` and rules: Lets AppleCat's players play each other.
- `/lastcard scores`: Tells the channel who has won most games there. `/lastcard scores alone` tells you your own.
- `/lastcard next`: Deals the cards now, or goes on when someone doesn't answer. When you watch, it is the next move.
- `/lastcard again`: Tells only you how it stands.
- `/lastcard stop`: Ends the game.
- `/lastcard settings`: Opens the settings.
- `/lastcard help`: Tells you how to play, with every rule.
- `/lastcard help channel`: Tells everyone in the channel how to play. Anyone there can also say "last card help" during a game.

The commands for your turn are for the game here, and for the one against AppleCat when you aren't in one here.

## Settings

They are on a page of their own in the settings, sorted on tabs, and `/set lastcard.points 500` changes one from the message box. Each is a check box or a list to choose from, and only your own words for a card are typed. **Rules of a new game** has to be on "As in the settings" for the ones about drawing, playing and the deck to count.

### New game

- **Rules of a new game** (`lastcard.mode`): own unless you change it. own is as in the settings; classic is classic; party is party, with stacking, swapping hands, several cards at once and jumping in; harsh is harsh, with strong cards, and who has 25 cards is out; flip is two-sided cards, with flip cards that turn them all over; all is everything at once, but with one side
- **Cards for everyone at the start** (`lastcard.deal`): 7 unless you change it. 3 is 3 cards; 4 is 4 cards; 5 is 5 cards; 6 is 6 cards; 7 is 7 cards; 8 is 8 cards; 9 is 9 cards; 10 is 10 cards; 12 is 12 cards; 15 is 15 cards
- **How long a game goes on** (`lastcard.points`): 0 unless you change it. 0 is one round; 100 is rounds until someone has 100 points; 200 is rounds until someone has 200 points; 300 is rounds until someone has 300 points; 500 is rounds until someone has 500 points; 1000 is rounds until someone has 1000 points
- **Who gets points after a round** (`lastcard.scoring`): winner unless you change it. winner is the winner, for the cards of the others; each is everyone, for their own cards, and the fewest points win
- **Who begins the next round** (`lastcard.starts`): next unless you change it. next is each player in turn; winner is whoever won the last one; random is anyone, by chance
- **Play in two teams, when 4, 6, 8 or 10 play** (`lastcard.teams`): off unless you change it
- **In a game of one round, go on until only one player has cards** (`lastcard.places`): off unless you change it
- **Remember who has won how many games, in each channel and against AppleCat** (`lastcard.scores`): off unless you change it

### Drawing cards

- **Who can't play draws** (`lastcard.draws`): one unless you change it. one is one card; until is cards until one fits
- **After drawing a card that fits** (`lastcard.drawn`): drawn unless you change it. drawn is that card can be played, or kept; any is any card that fits can be played; must is it is played at once; keep is it is kept, and the turn is over
- **Who has a card that fits has to play it** (`lastcard.must`): off unless you change it
- **Answering a draw card with a draw card, so that the next one takes them all** (`lastcard.stacking`): off unless you change it. off is not allowed; same is with the same kind; up is with the same kind or a stronger one; any is with any draw card
- **A reverse of the right color sends draw cards back** (`lastcard.bounce`): off unless you change it
- **A skip of the right color passes draw cards on** (`lastcard.dodge`): off unless you change it
- **Who takes cards for a draw card can still play** (`lastcard.after`): off unless you change it
- **Who has too many cards is out** (`lastcard.limit`): 0 unless you change it. 0 is never; 15 is with 15 cards; 20 is with 20 cards; 25 is with 25 cards; 30 is with 30 cards; 40 is with 40 cards

### Playing cards

- **Saying last card with one card left** (`lastcard.calling`): catch unless you change it. off is nobody has to; catch is who forgets can be caught; always is who forgets always takes cards
- **Who forgot to say last card takes** (`lastcard.forgot`): 2 unless you change it. 1 is 1 card; 2 is 2 cards; 3 is 3 cards; 4 is 4 cards; 5 is 5 cards; 6 is 6 cards
- **A wild draw four while having the right color** (`lastcard.four`): challenge unless you change it. challenge is allowed, but the next one can challenge it; strict is not allowed; free is allowed
- **Playing several cards at once** (`lastcard.together`): off unless you change it. off is not allowed; same is cards that are the same; number is cards with the same number or sign, in any color
- **Who has the same card as the last one can jump in, also when it isn't their turn** (`lastcard.jump`): off unless you change it
- **Who plays a 7 swaps hands with someone** (`lastcard.sevens`): off unless you change it
- **After a 0, everyone passes their hand on** (`lastcard.zeros`): off unless you change it
- **The last card can be** (`lastcard.finish`): any unless you change it. any is any card; number is only a number
- **The first card on the table** (`lastcard.first`): usual unless you change it. usual is can be a skip, reverse, draw two or wild, which counts; number is is always a number

### Cards in the deck

- **Skips of each color** (`lastcard.skips`): 2 unless you change it. 0 is none; 1; 2; 3; 4
- **Reverses of each color** (`lastcard.reverses`): 2 unless you change it. 0 is none; 1; 2; 3; 4
- **Draw twos of each color** (`lastcard.twos`): 2 unless you change it. 0 is none; 1; 2; 3; 4
- **Wilds** (`lastcard.wilds`): 4 unless you change it. 0 is none; 1; 2; 3; 4; 6; 8
- **Wild draw fours** (`lastcard.fours`): 4 unless you change it. 0 is none; 1; 2; 3; 4; 6; 8
- **Skip everyone cards of each color, to play once more** (`lastcard.everyones`): 0 unless you change it. 0 is none; 1; 2; 3; 4
- **Discard all cards of each color, to get rid of that color** (`lastcard.discards`): 0 unless you change it. 0 is none; 1; 2; 3; 4
- **Wild swap hands cards, to swap with someone** (`lastcard.swaps`): 0 unless you change it. 0 is none; 1; 2; 3; 4
- **Wild shuffle hands cards, to mix the cards of all and deal them again** (`lastcard.shuffles`): 0 unless you change it. 0 is none; 1; 2; 3; 4
- **Wild draw sixes** (`lastcard.sixes`): 0 unless you change it. 0 is none; 1; 2; 3; 4
- **Wild draw tens** (`lastcard.tens`): 0 unless you change it. 0 is none; 1; 2; 3; 4
- **Wild roulettes, after which the next one draws until the chosen color comes** (`lastcard.roulettes`): 0 unless you change it. 0 is none; 1; 2; 3; 4
- **Wild task cards, which ask something of everyone** (`lastcard.tasks`): 0 unless you change it. 0 is none; 1; 2; 3; 4
- **Flip cards of each color, which turn all cards over to a second side** (`lastcard.flips`): 0 unless you change it. 0 is none; 1; 2; 3; 4
- **How many decks** (`lastcard.decks`): 0 unless you change it. 0 is as many as the players need; 1 is 1 deck; 2 is 2 decks; 3 is 3 decks; 4 is 4 decks
- **What a wild task card asks** (`lastcard.task`): nice unless you change it. nice is everyone says something nice about someone here.; joke is whoever played this tells a joke.; ate is everyone says what they ate last.; song is everyone names a song they like.; story is everyone adds a sentence to a story.; question is whoever played this asks a question, and everyone answers.; own is your own words, from the next box
- **Your own words for a wild task card** (`lastcard.words`): what the card says, up to 200 letters, when `lastcard.task` is own

### Against AppleCat

- **How many play against you** (`lastcard.others`): 2 unless you change it. 1; 2; 3; 4; 5; 6; 7; 8; 9
- **How well AppleCat plays, also with a channel** (`lastcard.level`): normal unless you change it. easy is easy; normal is normal; hard is hard
- **Choosing the color of a wild card in the window** (`lastcard.choosing`): rows unless you change it. rows is each color is a row in the list; ask is a window asks after you chose the card
- **Order of your cards in the window, also with a channel** (`lastcard.order`): fits unless you change it. fits is those that fit first; color is by color; kind is by number or sign
- **Keep the game, so that it goes on after AppleCat was closed** (`lastcard.keeps`): off unless you change it
- **Time between moves when you watch AppleCat play** (`lastcard.watching`): 6 unless you change it. 0 is until you choose Next move; 2 is 2 seconds; 3 is 3 seconds; 4 is 4 seconds; 5 is 5 seconds; 6 is 6 seconds; 8 is 8 seconds; 10 is 10 seconds; 15 is 15 seconds; 20 is 20 seconds; 30 is 30 seconds
- **When you watch, tell why each card is played** (`lastcard.explains`): off unless you change it

### What you hear

- **Sounds** (`lastcard.sounds`): off unless you change it. off is none; some is for last card, for draw cards and skips against you, and at the end; all is the same, and for your turn
- **On your turn against AppleCat** (`lastcard.tells`): count unless you change it. count is how many of your cards fit; names is which of your cards fit; all is all your cards
- **Remind you to say last card, against AppleCat** (`lastcard.reminds`): on unless you change it
- **How many cards someone has left, also with a channel** (`lastcard.left`): always unless you change it. always is after each card; few is only when there are 3 or fewer

### With a channel

- **Time to join before the cards are dealt** (`lastcard.joining`): 20 unless you change it. 5 is 5 seconds; 10 is 10 seconds; 15 is 15 seconds; 20 is 20 seconds; 30 is 30 seconds; 45 is 45 seconds; 60 is 60 seconds; 90 is 90 seconds; 120 is 120 seconds; 180 is 180 seconds; 300 is 300 seconds
- **Time for each turn** (`lastcard.seconds`): 45 unless you change it. 0 is no limit; 10 is 10 seconds; 15 is 15 seconds; 20 is 20 seconds; 30 is 30 seconds; 45 is 45 seconds; 60 is 60 seconds; 90 is 90 seconds; 120 is 120 seconds; 180 is 180 seconds; 300 is 300 seconds; 600 is 600 seconds
- **Time to play or pass after drawing** (`lastcard.passing`): 0 unless you change it. 0 is as long as a turn; 5 is 5 seconds; 10 is 10 seconds; 15 is 15 seconds; 20 is 20 seconds; 30 is 30 seconds; 45 is 45 seconds; 60 is 60 seconds; 90 is 90 seconds; 120 is 120 seconds
- **Time between two rounds** (`lastcard.pause`): 10 unless you change it. 5 is 5 seconds; 10 is 10 seconds; 15 is 15 seconds; 20 is 20 seconds; 30 is 30 seconds; 45 is 45 seconds; 60 is 60 seconds; 90 is 90 seconds; 120 is 120 seconds; 180 is 180 seconds; 300 is 300 seconds
- **Warning before the time is over** (`lastcard.warning`): 15 unless you change it. 0 is none; 5 is 5 seconds; 10 is 10 seconds; 15 is 15 seconds; 20 is 20 seconds; 30 is 30 seconds; 45 is 45 seconds; 60 is 60 seconds
- **Who doesn't answer leaves the game** (`lastcard.misses`): 2 unless you change it. 0 is never; 1 is the first time; 2 is the second time in a row; 3 is the third time in a row; 5 is the fifth time in a row
- **AppleCat plays too** (`lastcard.fill`): 0 unless you change it. 0 is only when nobody else joins; 3 is until there are 3 players; 4 is until there are 4 players; 5 is until there are 5 players; 6 is until there are 6 players; 8 is until there are 8 players; 10 is until there are 10 players
- **Tell the channel how to play when someone there says last card help during a game** (`lastcard.helps`): on unless you change it
- **Who can start a game, by saying last card start** (`lastcard.starters`): me unless you change it. me is only you; known is everyone, in channels where you started one since AppleCat was opened; ops is you and the operators, in all your channels; all is everyone, in all your channels
- **Show cards in their colors to those who see the channel, with the same words** (`lastcard.colors`): off unless you change it. Some channels don't let colored messages through, so leave it off there

## License

By Apple, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

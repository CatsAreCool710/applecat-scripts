# rather

Play Would You Rather in a channel with `/rather`. AppleCat asks which of two things people would rather do or have, such as fly or breathe under water. Everyone says 1 or 2, and then hears what the others chose.

- Everyone in the channel can answer, you too, by just saying 1 or 2. Until the time is up you can change your mind, and your last answer counts.
- There are 30 seconds for each question. 10 seconds before the end that is told. Then there are 10 seconds to talk about the answers before the next question. You can change all three.
- A game has 5 questions unless you change that. When nobody answers twice in a row, it ends.
- After a game with three people or more, it tells which two chose the same most often, unless you turned the names off. It compares up to 50 people, starting with those who answered most often.
- Only messages with nothing but a 1 or a 2 are counted, so people can talk during a game. What bots say is left alone.

In the channel where you start it, it says the questions, how much time is left, and who chose what. It says nothing in any other. While a game is on, anyone in the channel can say "rather help", and the channel is told how to play, at most twice in a minute. Settings turn the help and the names off.

It asks no site. Your own questions, and which ones were asked last, are kept on this computer. Who chose what is forgotten when the game ends.

## Gross questions

`/rather gross` asks only disgusting ones, such as "Would you rather 1, sneeze custard, or 2, cry gravy?" There are 40, about food, smells, slime and the like. Other games have none of them, unless you turn on `rather.gross`.

## Questions of your own

It comes with 76 other questions. All are written for this script. `/rather add be a cat or be a dog` adds one, and games choose from yours too. When a choice has an "or" in it, write `|` between the two, as in `/rather add drink tea or coffee | drink water`. `/rather list` shows yours in a window, where you can add, change and remove them.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install rather`.

## Commands

- `/rather [gross] [QUESTIONS] [time SECONDS]`: Starts a game here, with 1 to 20 questions, and from 10 to 300 seconds for each. With `gross`, all of them are disgusting.
- `/rather ask ONE or OTHER`: Asks only this question, your own. It isn't kept.
- `/rather next`: Tells the answers now, or goes on to the next question at once.
- `/rather again`: Tells only you the question, how many people answered, and how much time is left.
- `/rather stop`: Ends the game.
- `/rather add ONE or OTHER`: Adds a question of your own for later games.
- `/rather list`: Shows the questions you added, where you can add, change and remove them.
- `/rather remove TEXT`: Removes the one of yours that has this text.
- `/rather help`: Tells only you how to play, in a window with headings.
- `/rather help channel`: Tells everyone in the channel how to play, in one message.

## Examples

- `/rather`: the channel sees, for example, "Question 1 of 5. Would you rather 1, be able to fly, or 2, be able to breathe under water? Say 1 or 2. You have 30 seconds". Then it sees "Time's up. 1, be able to fly: ann and bob. 2, be able to breathe under water: carol. Most chose 1, 2 of 3."
- `/rather 10 time 45`: asks 10 questions, with 45 seconds for each
- `/rather gross 10`: asks 10 disgusting questions
- `/rather ask have pizza or have curry`

## Settings

They are on a page of their own in the settings, and `/set rather.seconds 60` changes one from the message box.

- **Questions in a game** (`rather.questions`): 5 unless you change it, from 1 to 20
- **Seconds to answer each question** (`rather.seconds`): 30 unless you change it, from 10 to 300
- **Tell how much time is left this many seconds before the end, or 0 not to** (`rather.warning`): 10 unless you change it, up to 60
- **Seconds to talk about the answers before the next question** (`rather.pause`): 10 unless you change it, from 3 to 120
- **Tell who chose what, and not only how many** (`rather.names`): on unless you change it
- **Have gross questions in every game, and not only in those of /rather gross** (`rather.gross`): off unless you change it
- **Tell the channel how to play when someone there says rather help during a game** (`rather.helps`): on unless you change it
- **Show the two choices in two colors to those who see the channel, with the same words** (`rather.colors`): off unless you change it. The first choice is white on blue and the second black on orange, in the question and in the answers. The words stay the same, so nobody who listens misses anything. Some channels don't let colored messages through, so leave it off there.

## License

By Apple, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

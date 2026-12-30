# trivia

Hold a quiz in a channel with `/trivia`. The first right answer gets the point.

Anyone in the channel can answer, by just saying it. Points are kept for each channel of each network, on this computer only. `/trivia add` puts in questions of your own.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install trivia`.

## Commands

- `/trivia [NUMBER]`: Starts a quiz of 10 questions here, or as many as you say.
- `/trivia stop`: Ends it.
- `/trivia scores`: Tells who has the most points here.
- `/trivia add QUESTION = ANSWER | ANOTHER ANSWER`: Keeps a question of your own.
- `/trivia list`: Shows the questions that you added, where you can find, change and remove them.
- `/trivia remove WORDS`: Takes out the question of yours that has these words.

## Examples

- `/trivia`
- `/trivia 5`: asks 5 questions
- `/trivia scores`
- `/trivia stop`
- `/trivia add What is the capital of Peru? = Lima`

## Settings

It is on a page of its own in the settings, and `/set trivia.seconds` changes it from the message box.

- **Seconds to answer a question** (`trivia.seconds`): 30 unless you change it
- **Show questions and answers in color to those who see the channel, with the same words** (`trivia.colors`): off unless you change it. Questions are white on blue, and right answers white on green. The words stay the same, so nobody who listens misses anything. Some channels don't let colored messages through, so leave it off there.

## License

By Apple, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

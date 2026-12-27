# trivia

Hold a quiz in a channel with `/trivia`. The first right answer gets the point.

Anyone in the channel can answer, by just saying it. Points are kept for each channel of each network, on this computer only. `/trivia add` puts in questions of your own.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install trivia`.

## Commands

- `/trivia [NUMBER, stop, scores, or add QUESTION = ANSWER | ANOTHER ANSWER]`: Starts a quiz of 10 questions here, or as many as you say. stop ends it, scores tells who has the most points here, and add keeps a question of your own.

## Examples

- `/trivia`
- `/trivia 5`: asks 5 questions
- `/trivia scores`
- `/trivia stop`
- `/trivia add What is the capital of Peru? = Lima`

## Settings

It is on a page of its own in the settings, and `/set trivia.seconds` changes it from the message box.

- **Seconds to answer a question** (`trivia.seconds`): 30 unless you change it

## License

By Apple, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

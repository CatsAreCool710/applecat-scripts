# common_functions

Functions that many scripts need: comparing what people type, days and times, lists of the user's own, and links.

This is a library. It does nothing by itself, and has no commands. It comes along with the scripts that need it.

## Using it

Name it at the top of your script, and take what you need:

```js
// @needs 0.1.0, API 11
// @uses common_functions 1.0.0

const { when, closest } = applecat.use("common_functions");
```

## Words and answers

- `simple(text, { articles })`: the text in small letters, without accents and signs, for comparing. With `articles: false`, a "the" or "a" at the start goes too.
- `isSame(one, other)`: whether two texts are the same when they are written that way.
- `mistakes(one, other)`: how many letters are wrong, missing or too many. Two that changed places count as one.
- `closest(word, list, most)`: those of a list that were probably meant, for "Did you mean weather?" It is an empty list when nothing is near.
- `article(word)`: "a" or "an", by how the word is said. `withArticle(word)` puts it before the word.

## Messages

- `changeMessage(text, change)`: the message with its text changed by your function, such as one that writes it backwards. What is in `{ }` stays as it is, and goes out without the braces. Your function gets each part between these, without the spaces around it. Needs version 1.2.0.

## Chance

- `pick(list)`: one of them.
- `shuffled(list)`: all of them in another order. The list itself stays as it is. To use a chance of your own, give it as `shuffled(list, random)`. The function gives a number from 0 up to, but not including, 1.
- `fresh(key, list, { by, many })`: one that didn't come lately, or several. It keeps what came in your script's `store` under this key. `by` gives the name of one, when they aren't texts.

## Days and times

- `when(text, { usual })`: reads a time at the start of a text, such as `tomorrow 9am call Ann`. It gives `{ at, rest }`: a `Date`, and what comes after it. It knows `1h30m`, `in 20 minutes`, `9am`, `16:45`, `noon`, `friday`, `july 20`, `february 29`, and `2026-12-24 18:00`. February 29 means the next one, even when it is years away. With `onlyDay: true` it reads just a day. `usual` is the time for a day without one, such as `"9:00"`. It is `null` when the text doesn't begin with a time.

## Links

- `linkOf(text, sites)`: the address as a `URL`, when it is a whole one with `http` or `https`. With `sites`, it has to be of one of these, or a part of one. Otherwise it is `null`. Use it for all addresses that come from a website or from someone else.

## Keeping things

- `keptByPlace(key, both, ready)`: something for each channel or network, by its `key`. It gives `get(place)`, `set(place, value)`, `change(place, start, run)` and `places`. When AppleCat finds out that two places are one, `both(a, b)` makes one of what they had. `ready(value)` looks over what was saved.
- `ownList(key, { title, what, plural, usage, hint, read, text, most, problem })`: a list that the user adds to, such as questions for a quiz. It gives `add(text, where)` and `remove(text, where)` for your command, `show()` for the window, `replace(one, text)`, `all`, `length` and `howMany()`. `read` makes an entry of what was typed, or `null`, and `text` writes it again.

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

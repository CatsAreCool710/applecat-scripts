# corrections

Hear what someone meant when they correct a message. When ann writes "I like teh cat" and then `s/teh/the/` or `*the`, you hear "ann meant: I like the cat".

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install corrections`.

## What it knows

- `s/old/new/`: the first "old" in one of their last 10 messages becomes "new". `s/old/new/g` changes every one, and `s/old/new/i` takes capitals and small letters as the same.
- `*word` or `word*`: the word in their last messages that is most like it was meant.

Only you see and hear it. Your own corrections are left alone, and so are those in old messages from the history.

## Settings

- `corrections.star`: Also corrections of one word, such as `*there`. It is on at first.

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

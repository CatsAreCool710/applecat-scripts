# convert

Convert between units with `/convert 5 miles km`.

It knows distances, weights, temperatures, volumes and speeds. Without a second unit it chooses the usual other one.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install convert`.

## Commands

- `/convert [-s] NUMBER UNIT [UNIT]`: Converts distances, weights, temperatures, volumes and speeds, and shows you the answer. With -s it says it here.

Use a point or a comma for decimals, as in 1.5 or 1,5. A comma before each group of three digits marks thousands, as in 1,000 or 1,000,000. Write 1,000.5 for a thousand and a half. A leading zero keeps 0,500 at one half.

## Examples

- `/convert 5 miles`: in kilometers, as nothing else is said
- `/convert 72 f c`
- `/convert 3 cups ml`
- `/convert 60 mph`
- `/convert -s 180 cm ft`: says it here

## License

By Apple, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

# roomtemps

Tells others how warm your rooms are, from the Sensibo controllers of your air conditioners.

## Installing

In AppleCat, choose **Get more** in **Scripts and plugins**, or type `/script install roomtemps`.

If you had the plugin RoomTemps, type `/roomtemp signout` while you still have it, so that its key is deleted. Then remove it with `/plugin remove RoomTemps`, install this script and sign in again. Nothing comes along from the plugin: before you announce anything, hide the rooms again that nobody should hear about.

## Before the first time

It needs an API key of your Sensibo account, which is free:

1. Type `/roomtemp signin`, or choose **Sign in to Sensibo** in the Extras menu. It opens [the page of Sensibo](https://home.sensibo.com/me/api) in your browser.
2. Sign in there, add an API key and copy it.
3. Go back to AppleCat, paste the key in the window that waits there, and choose Save. AppleCat tries it, and tells you whether it works.

Keep the key to yourself: whoever has it can control your air conditioners. AppleCat keeps it as it keeps your passwords. `/roomtemp signout` deletes it from this computer, and on the same page of Sensibo you can end it everywhere.

## Commands

- `/roomtemp` tells this channel or chat how warm your rooms are, such as 23.4°C in Lounge room and 21°C in Bedroom. `/roomtemp -me` tells only you.
- `/roomtemp bedroom` is about that room. A part of its name is enough. Rooms with the same name get numbers, such as Bedroom 1 and Bedroom 2.
- `/roomtemp list` shows all that is known about every room: temperature, humidity, what it feels like, what the air conditioner is set to and how fast it blows, whether Climate React is on and at what limits, and whether the filter needs cleaning. For a controller that isn't connected it says when its last reading was. Only you see it.
- `/roomtemp auto on` announces it in this channel or private chat, once an hour, and the first time within half a minute. `/roomtemp auto off` ends it, and `/roomtemp auto list` shows where it is on. **Announce your room temperatures here**, in Buffer settings, does the same.
- `/roomtemp signin` opens the page of Sensibo, to get a first key or another one. `/roomtemp signout` deletes the key from this computer.
- `/roomtemp settings` opens its settings. The key can be changed there too.

**Hear your room temperatures** and **Tell your room temperatures** are in the Extras menu, and can have keys. **Sign in to Sensibo** is there until you have.

## Settings

They are on a page of their own in the settings, and `/set roomtemps.unit F` changes one from the message box.

- **What /roomtemp says** (`roomtemps.format`): choose one of the presets, or write your own with the variables below. Put a part in brackets to leave it out when there is nothing to fill in: `/me has $temps[, and the air conditioning is $acs]`. An empty one says the temperatures
- **How $rooms tells each room** (`roomtemps.room_format`): your own words for one room, such as `$room: $temp[, $humidity humidity]`. It counts where you have `$rooms` in what /roomtemp says
- **Between the rooms in $rooms** (`roomtemps.between`): such as `|`. Without anything it is commas, and "and" before the last
- **Temperatures in** (`roomtemps.unit`): what the Sensibo app uses, Celsius, Fahrenheit or both
- **Rooms never to tell about, with commas between them** (`roomtemps.hidden`): their names. Only `/roomtemp list` shows them, and it tells you when one of these names is no room of yours. A name with a comma in it is written as it is. Of two rooms with one name, the name alone hides both, and with its number only that one
- **Keep today's lowest and highest for your own aliases and messages too** (`roomtemps.today_always`): off at first. What this script says has them without it
- **When announcing is turned on, minutes between announcements** (`roomtemps.announce_every`): 60 at first, and 10 at least. It announces nothing until you turn that on in a conversation. After AppleCat starts, the first one comes when that time is over
- **Sensibo API key** (`roomtemps.api_key`): the key itself, which `/set` doesn't show
- **Room temperatures in the status bar** (`roomtemps.statusbar`), on the tab Status bar: off at first. **What the status bar shows** (`roomtemps.statusbar_format`) is its format, and Say status reads it. Sensibo is asked every 15 minutes for it

For one buffer, in Buffer settings or with `/chanset`:

- **Announce your room temperatures here** (`roomtemps.announce`): what `/roomtemp auto on` turns on

What your air conditioner is set to can show others whether you are at home. It is only told when you choose a format with it.

## Variables

In its own formats, `$temps` is enough. In aliases, messages and scripts it is `$roomtemp.temps`. They are about 15 minutes old at most while Sensibo can be reached, and empty without a reading from the last half hour.

All your rooms:

- `$roomtemp.temps`: how warm they are, such as 23.4°C in Bedroom and 21°C in Kitchen. Rooms with the same are named together, here and with humidities, climates, feels and acs, such as 21°C in Bedroom and Kitchen
- `$roomtemp.today`: how warm they are, with the lowest and highest of today, such as Bedroom is 21°C, between 18°C and 24°C today. In aliases and messages of your own, turn on `roomtemps.today_always` for this, `$roomtemp.low` and `$roomtemp.high`
- `$roomtemp.humidities`: how humid they are
- `$roomtemp.climates`: both
- `$roomtemp.feels`: how warm they feel
- `$roomtemp.acs`: what the air conditioners are set to
- `$roomtemp.rooms`: each in your own words. With several networks, it is empty in a message when those words have something about the network in them, such as `$network` or `$N`
- `$roomtemp.names` and `$roomtemp.count`: their names, and how many there are
- `$roomtemp.average`, `$roomtemp.coldest` and `$roomtemp.warmest`: the average, and the coldest and warmest when there are several

One room, which is the one that you asked for, the one that `$rooms` is at, or else the first:

- `$roomtemp.room`: its name
- `$roomtemp.temp`, `$roomtemp.humidity` and `$roomtemp.climate`: how warm it is, how humid, and both
- `$roomtemp.feel`: how warm it feels
- `$roomtemp.ac`: what its air conditioner is set to, such as cooling to 25°C. `$roomtemp.mode` is only the cooling, and `$roomtemp.target` only the 25°C
- `$roomtemp.fan`: how fast that blows, such as medium low
- `$roomtemp.low` and `$roomtemp.high`: the lowest and highest of today
- `$roomtemp.measured`: when that was measured, such as 2 minutes ago

## What it asks

It asks `home.sensibo.com`, with your key, for the names of your rooms, what was measured there, what the air conditioners and Climate React are set to, and whether a filter needs cleaning. It does when you use a command, when it announces, and every 15 minutes for the variables. For the lowest and highest of today it also asks for the readings of each room in the last day, but only where they are told, at most every 15 minutes, and never for a room that you keep to yourself. It doesn't ask for your address, changes nothing in your account, and asks nothing before there is a key. You sign in in your browser, so AppleCat never sees your Sensibo password. When you use a proxy for a network, it goes through that proxy.

It isn't made by Sensibo. It works on Windows, Linux and Mac.

## License

By Apple and Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).

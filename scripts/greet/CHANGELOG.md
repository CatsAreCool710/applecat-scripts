# What is new in greet

## 1.2.0

- /greet drop deletes what was kept for a network that you don't have any more
- Says when nobody was being greeted

## 1.1.0

- /help script greet tells how to use it, with examples.

## 1.0.4

- A greeting from the first versions, kept by the name of its network, is never used by itself any more, since another network can have that name. /greet lists it as not used, and /greet take uses it on this network.
- /greet #CHANNEL off deletes only the greeting of this network, and what is listed as not used only when there is no other for that channel.
- Forgets whom it greeted after 10 minutes, instead of keeping everyone until AppleCat is closed.

## 1.0.3

- A greeting from an old version, kept by the name of its network, is never used on another network that gets that name later. /greet lists it as not used, and /greet #CHANNEL off deletes it.
- Tells that a channel gets one greeting in 3 seconds at most, and each person one in 10 minutes.

## 1.0.2

- Keeps networks apart by themselves and not by their names, and knows a channel however its name is written.

## 1.0.1

- Greets nobody who only comes back after a netsplit, and one channel no longer holds back another.

## 1.0.0

- The first version.

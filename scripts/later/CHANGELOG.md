# What is new in later

## 1.2.1

- A message of several lines is kept as one
- A comma or colon after the nick isn't part of it

## 1.2.0

- /help script later tells how to use it, with examples.

## 1.1.2

- A message from the first version, kept by the name of its network, is never sent by itself any more, since another network can have that name. /later lists it as not sent, and /later -take sends it on this network.
- /later NICK -delete deletes only what is for this network, and what is listed as not sent only when there is nothing else for that nick.

## 1.1.1

- A message from an old version, kept by the name of its network, never goes to another network that gets that name later. /later lists it as not sent, and /later NICK -delete deletes it.

## 1.1.0

- A message is kept for the account of whoever it is for, when the server tells it, so nobody else who takes the nick gets it.
- Says so when the account isn't known, and whoever has the nick then gets the message.
- Someone gets theirs with the first private message that they write to you.

## 1.0.1

- A message stays until it was really sent, and /later NICK -delete takes it back.
- Someone who writes to you in private gets theirs too.
- Keeps networks apart by themselves and not by their names.

## 1.0.0

- The first version.

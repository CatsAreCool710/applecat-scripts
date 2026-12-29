// Ask before a command without its slash goes to everyone. It works by itself
// @version 1.1.0
// @change 1.1.0 /help script slashguard tells how to use it, with examples of its settings
// @change 1.0.2 When you said that it is no command, Enter only sends it in the same conversation and within two minutes. Before, the same text with a password could go out later and somewhere else without a question
// @change 1.0.2 Asks about ns identify with a nick and a password too, whatever the nick is
// @change 1.0.1 Asks about a password in msg NickServ identify too, when it only asks about passwords
// @change 1.0.1 Asks when the password or the nick before it is an everyday word
// @author Apple, Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Writing and sending
// @apps gui cli
//
// In channels and private chats it looks at what you type, such as "msg ann hello" or "identify" with a
// password, and asks whether to run it as a command. If not, it is back in the message box, and Enter
// sends it as it is, there and within two minutes. It doesn't ask about that text again in that
// conversation, unless there may be a password in it. A space in front sends it without being asked. It
// can't see what you type in encrypted conversations.

applecat.help(`
Type msg ann hello in a channel, and it asks whether to run that as a command. If you say no, nobody has seen it yet. It is back in the message box, and Enter sends it as it is, when you press it there within two minutes.
It doesn't ask about the same text there again, unless there may be a password in it. A space in front sends a text without a question.
It can't see what you type in encrypted conversations.
- \`/set slashguard.only_passwords on\`: only asks about texts such as identify and a password
- \`/set slashguard.only_passwords off\`: asks about other commands too, as it came
`);

const onlyPasswords = applecat.setting("only_passwords", { about: "Ask only when there may be a password in it", default: false });

// Words that go on with a sentence, as in "msg me later", "msg ann about that" and "join #cats if you like".
const plain = new Set(`a about again all already always an and any anyone are as asap at back because before but by can channel did
  directly do does down either else every everyone first for from had has have he her here him his how i if in instead into is it its itself just
  later like looks me more my myself never next no not now of off on once one only or ours out over people please privately right says seems she so some someone soon still sure than thanks
  that the their them themselves then there these they this those through thx to today tomorrow tonight too u unless until up us was we were what when
  where which while who why will with without would yes yet you your yours yourself yourselves`.split(/\s+/));
const nick = String.raw`[\p{L}\[\]\\\x60_^{|}][\p{L}\p{N}\[\]\\\x60_^{|}\-]*`;
const channel = String.raw`[#&][^\s,]+(?:,[#&][^\s,]+)*`;
const shape = text => new RegExp(`^(?:${text})$`, "iu");

// Whatever comes after these can be a password, even one that is an everyday word.
const services = String.raw`(?:nickserv|ns|authserv|as|userserv|q|x)(?:@\S+)?`;
const verbs = "(?:identify|id|auth|login|register|ghost|release|recover|regain|group|drop)";
const surely = [
  shape(String.raw`(?:msg|m|notice|query|quote|raw)\s+${services}\s+(?:${verbs}|set\s+pass(?:word|wd)?)\s+\S[^]*`),
  shape(String.raw`(?:nickserv|ns|authserv)\s+${verbs}\s+\S+(?:\s+\S+)?`),
];

// "identify the problem" is a sentence, and "identify me Example1" is not.
const isLikePassword = word => /\d|\p{Lu}|[^\p{L}\p{N}'][^]/u.test(word);
const hasPassword = text => surely.some(p => p.test(text)) || fits(passwords, text)
  || isLikePassword(/^(?:identify|login|oper|as\s+(?:identify|auth|login|register))\s+\S+\s+(\S+)$/i.exec(text)?.[1] ?? "");

// Each is the shape of the whole line. Neither (?<who>) nor (?<word>) can be one of the plain words.
const passwords = [
  shape(String.raw`(?:nickserv|ns|authserv)\s+(?:identify|id|auth|login|register|ghost|release|recover|regain|group|drop|set)\s+(?<word>\S+)(?:\s+\S+){0,3}`),
  shape(String.raw`(?:chanserv|cs)\s+(?:identify|register)\s+[#&]\S+(?:\s+\S+){0,2}`),
  shape(String.raw`identify\s+(?<word>\S+)`),
  shape(String.raw`identify\s+(?<who>${nick})\s+(?<word>\S+)`),
  shape(String.raw`oper\s+(?<who>\S+)\s+(?<word>\S+)`),
];
const commands = [
  shape(String.raw`(?:msg|notice)\s+(?<who>${nick}|${channel})\s+(?<word>\S+)[^]*`),
  shape(String.raw`(?:query|whois|whowas|wii)\s+(?<word>${nick})`),
  shape(String.raw`ctcp\s+${nick}\s+(?:version|ping|time|clientinfo|finger|source|userinfo)`),
  shape(String.raw`(?:chanserv|cs)\s+(?:op|deop|voice|devoice|halfop|dehalfop|kick|ban|unban|invite|topic|access|flags|info)\s+[#&]\S+[^]*`),
  shape(String.raw`(?:memoserv|ms)\s+send\s+(?<who>${nick})\s+(?<word>\S+)[^]*`),
  shape(String.raw`(?:join|part|cycle|names)\s+${channel}(?:\s+(?<word>\S+))?`),
  shape(String.raw`mode\s+(?:[#&]\S+|${nick})\s+[+-][a-z]+(?:\s+\S+)*`),
  shape(String.raw`topic\s+[#&]\S+(?:\s+(?<word>\S+)[^]*)?`),
  shape(String.raw`(?:kick|ban|kickban)\s+[#&]\S+\s+(?<word>\S+)[^]*`),
  shape(String.raw`invite\s+(?<word>${nick})\s+[#&]\S+`),
  // The other slash. "\o/" and the like aren't commands.
  shape(String.raw`\\[a-z][a-z_]+(?:\s[^]*)?`),
];
const fits = (patterns, text) => patterns.some(p => {
  const found = p.exec(text);
  return found !== null && ![found.groups?.who, found.groups?.word].some(w => w && plain.has(w.toLowerCase().replace(/[^\p{L}\p{N}']+$/u, "")));
});

// What was put back last. Only Enter in the same conversation sends it, once, and only soon after.
let back = null;
const soon = 120_000;
// What the user then sent as it is, by the conversation. That about passwords is asked each time.
const allowed = new Set();
const most = 100;
const keyOf = (where, text) => `${where.key}\n${text}`;

const ask = async (where, text) => {
  const command = `/${text.replace(/^\\/, "")}`;
  if (await applecat.confirm("Is this a command?", `This looks like a command without its slash: ${text}\nNobody has seen it. Do you want to run it as a command?`, "Run it")) {
    where.run(command);
    return;
  }

  back = { key: keyOf(where, text), where: where.key, at: Date.now() };
  if (where.draft === "") {
    where.draft = text;
    applecat.speak("Not sent. It is back in the message box, and Enter sends it as it is");
  } else {
    applecat.speak("Not sent. The Up key brings it back, and Enter sends it as it is");
  }
};

applecat.on("switched", ({ where }) => {
  if (back?.where !== where.key) {
    back = null;
  }
});

// After other scripts, so that it asks about what would really be sent.
applecat.on("typed", e => {
  const { where, text } = e;
  const said = text.trim();
  // Whatever is typed in between ends it.
  const before = back;
  back = null;
  if (!["channel", "chat", "direct"].includes(where.kind) || said.includes("\n")) {
    return true;
  }

  const isPassword = hasPassword(said.replace(/^[\\.]/, ""));
  if (!isPassword && (onlyPasswords.value || !fits(commands, said))) {
    return true;
  }

  // A space in front says that it is meant as it is. Others don't see it.
  if (/^\s/.test(text)) {
    e.text = said;
    return true;
  }

  const key = keyOf(where, said);
  if (before?.key === key && Date.now() - before.at < soon) {
    if (!isPassword) {
      allowed.add(key);
      if (allowed.size > most) {
        allowed.delete(allowed.values().next().value);
      }
    }

    return true;
  }

  if (!isPassword && allowed.has(key)) {
    return true;
  }

  ask(where, said);
  return false;
}, -10);

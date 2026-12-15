# Chapter 4 · Silence

> English script. Same sections, fenced blocks, choices and 【可交互：…】 keys as `../ch4-zuihoudetijiao.md`. Terminal screens are in-world English and copied as they are.
> 2046-07-24 late night to 08-02 small hours. Yao is gender-neutral.

---

## 4-0a Pacing

(See the Chinese file.)

## 4-0 Terminal

(See the Chinese file.)

---

## 4-1 Night one: login

```
$ ssh dimitri@10.0.3.1

Logoog Workstation · gw-credits-01
Ubuntu 34.04 LTS
hint: what kind of tree is in the fountain?

dimitri@10.0.3.1's password: _
```

```
<yaox> it wants a password
<yaox> the hint is what kind of tree is in the fountain
<yaox> do you know?
* dimitri is away
```

---

## 4-2 Day two: an hour in the smoke

```
<ranger-bot> Air quality today: Very Unhealthy (AQI 274).
<ranger-bot> Winds are shifting. Conditions are expected to improve gradually over the next 48 hours.
<ranger-bot> If you must go outside, wear a mask and keep each trip under 60 minutes.
<ranger-bot> Have a pleasant day.
```

```
CAMPUS TREE WALK · STOP 1

Crape Myrtle   Lagerstroemia indica
Blooms all summer, up to a hundred days.
Smooth bark. Scratch the trunk gently and the leaves seem to shiver.

The only crape myrtle on campus.
Planted in 1999. The fountain was built around it.
```

> Yao scratches the trunk. The leaves really do seem to move. Or it's the wind.

```
$ ssh dimitri@10.0.3.1
dimitri@10.0.3.1's password: ******

Last login: Tue Aug 28 23:44:12 2035 from 10.0.3.1

dimitri@gw-credits-01:~$ _
```

---

## 4-3 `ls`

```
$ ls
credits/  ircd/  .xscreensaver

$ cd credits
$ ls
README.md  humans.txt  scroll.js  .git/
```

```
$ cat README.md
```

```
# credits

Everyone who ever worked here.
Ten years or three days.

In order of start date.
Scroll speed: slow enough to read every name.
Font: not the company font. Something that looks handwritten.
Background: black.
Music: none. Once everyone's gone, there's no sound here anyway.

Put it on the big screen in Geek Square.
After the last person leaves and the lights go off, it keeps playing.
Not for anyone. Just playing.

No agents. We write this one ourselves.

— Asha
```

```
$ cat ../.xscreensaver
# screensaver for gw-credits-01
# if anyone ever walks into this room, at least let them know it's not dead. —Asha
text: still here.
```

---

## 4-4 `humans.txt`

```
$ cat humans.txt
```

```
# humans.txt
# Logoog Bayside Campus · 1999 – 2035
# everyone who ever worked here
# in order of start date
# name / username / year. no username = nobody could find it

Gordon Hartley           gordon     1999
Aiko Nakamura            aiko       1999
...
Lan Shen                 lans       2011
...
Olu Adeyemi              olu        2014
...
Kenji Watanabe           kwatanabe  2016
Asha Raman               asha       2016
...
(about 2,000 lines)
...
# TODO: everyone else. directory gets wiped tomorrow at midnight. write down whoever we can find
#       badge wall, signatures, mugs, lockers. people leave their names behind
#       -- Asha, 08/28 22:10

# TODO: me  —Asha
```

【可交互：笔记本自动比对】
> You've found N names around the campus. M of them aren't on this list.

---

## 4-5 `git log`

```
$ git log --oneline
```

```
3f9a1c2 wip: finish tomorrow
a77e01b add Yiming. three days counts
91cc4d0 scroll: slower. even slower
5b20e8a import badge wall, B22 1F (copied by hand, sorry for typos)
c0ffee1 fix: coffee machine broke again. unrelated, just want it on record
e4d1f9a import directory export (script still running)
2a6b3c7 init: credits (by hand. no agents. on purpose)
```

```
$ git show 3f9a1c2
```

```
commit 3f9a1c2e8b...
Author: Dimitri Volkov <dimitri@logoog.com>
Date:   Tue Aug 28 23:41:07 2035 -0700

    wip: finish tomorrow

diff --git a/humans.txt b/humans.txt
@@ -847,7 +847,6 @@
 Sven Lindqvist           sven       2004
 Chidi Okafor             chidi      2004
-Dimitri Volkov           dimitri    2004
 Ruth Abernathy           ruth       2004
 Camille Moreau           cmoreau    2005
```

```
$ git show a77e01b
```

```
commit a77e01b...
Author: Asha Raman <asha@logoog.com>
Date:   Tue Aug 28 23:12:55 2035 -0700

    add Yiming. three days counts

+Yiming Chen              yimingc    2035
```

---

## 4-6 `scroll.js`

```
$ cat scroll.js
```

```js
// scroll.js — end credits
// written for a screen nobody will watch. so, no need to care about performance.
// (first time in my life writing code that doesn't have to be fast. feels great.) —Asha

const SPEED = 0.2  // px per frame. I know it's slow. it's supposed to be.

function loadNames(text) {
  return text
    .split('\n')
    .filter(line => !line.startsWith('#'))
    .filter(line => line.trim() !== '')
}

function scroll(names) {
  let i = 0
  // TODO: what happens after the last name?
  //       loop back to the first? or stay on black?
  //       ask D. he'll say "loop back, so it never crashes". he always thinks about not crashing.
  while (i < names.length) {
    show(names[i])
    i++
  }
  // for now: scrolls once, exits, screen goes black.
  // figure it out tomorrow.
}
```

---

## 4-7 After reading: chat

```
<yaox> I'm logged in
<yaox> the password was crape myrtle
<yaox> I read humans.txt
<yaox> and your last commit
* dimitri is away
<yaox> dimitri
<yaox> you deleted yourself
<yaox> "finish tomorrow"
<yaox> which tomorrow
```

---

## 4-8 Time skip (7/26 – 8/1): silence

```
[07-26 21:00] <ranger-bot> Air quality today: AQI 210. Today's patrol complete. Good night.
[07-26 21:03] <yaox> see you tomorrow
[07-27 21:00] <ranger-bot> Air quality today: AQI 150. Today's patrol complete. Good night.
[07-27 21:01] <yaox> see you tomorrow
[07-28 21:00] <ranger-bot> Air quality today: AQI 90. Today's patrol complete. Good night.
[07-28 21:10] <yaox> smoke's gone. I could see Old Dan's head today
[07-29 21:00] <ranger-bot> Air quality today: AQI 60. Today's patrol complete. Good night.
[07-29 21:02] <yaox> the AP by B22 went green on its own. like you said. wait a while and it's fine
[07-30 21:00] <ranger-bot> Air quality today: AQI 40. Today's patrol complete. Good night.
[07-31 21:00] <ranger-bot> Air quality today: AQI 35. Today's patrol complete. Good night.
[08-01 21:00] <ranger-bot> Air quality today: AQI 30. Today's patrol complete. Good night.
```

---

## 4-9 August 2, small hours: `hce.log`

```
$ cd ~/ircd
$ ls
ircd.conf  hce.log  campus-watch.log
$ cat hce.log
```

```
[2035-08-03 09:00] <review-agent> 312 PRs merged yesterday. 0 required human review.
[2035-08-03 09:00] <oncall-agent> INC-48211 resolved automatically. No human action needed.
[2035-08-03 11:40] <kwatanabe> my entire job this week is clicking approve on the agent
[2035-08-03 11:41] <kwatanabe> last week too
[2035-08-03 11:41] <olu> at least you still get an approve button
[2035-08-03 12:02] <kwatanabe> what's for lunch
[2035-08-03 12:02] <lans> chicken
[2035-08-03 12:03] <kwatanabe> it was chicken yesterday
[2035-08-03 12:03] <lans> the cafeteria agent ran the numbers. chicken is optimal
[2035-08-03 12:03] <olu> can we please stop asking about lunch in this channel
[2035-08-03 12:04] * olu changed the topic to: hce · human compatibility engineering | stop asking what's for lunch in here
[2035-08-03 14:12] <asha> today's meeting is cancelled
[2035-08-03 14:12] <asha> all future meetings are also cancelled
[2035-08-03 14:12] <asha> forever
[2035-08-03 14:13] <kwatanabe> I've waited ten years to read that
[2035-08-03 14:13] <lans> fifteen
[2035-08-03 14:14] <dimitri> so what do we do this afternoon
[2035-08-03 14:14] <asha> D are you serious
[2035-08-03 14:14] <asha> you are a dinosaur
```

```
[2035-08-24 11:20] * yimingc has joined #hce
[2035-08-24 11:20] <yimingc> hi everyone! I'm the new intern
[2035-08-24 11:21] <asha> welcome! you know this place closes next week, right?
[2035-08-24 11:21] <yimingc> yes
[2035-08-24 11:21] <asha> so why did you come
[2035-08-24 11:22] <yimingc> I wanted to see what going to work was like
[2035-08-24 11:22] <asha> ...
[2035-08-24 11:22] <asha> ok. this afternoon we're taking you to sign the dinosaur
```

```
[2035-08-26 01:15] <asha> D you awake?
[2035-08-26 01:15] <dimitri> on-call habit
[2035-08-26 01:16] <asha> I have an idea
[2035-08-26 01:16] <asha> it's dumb
[2035-08-26 01:16] <dimitri> go
[2035-08-26 01:18] <asha> let's make credits for everyone
[2035-08-26 01:18] <asha> like at the end of a movie
[2035-08-26 01:18] <asha> agents have written all the code for years. let's write one last thing by hand
[2035-08-26 01:18] <asha> for us
[2035-08-26 01:19] <commit-agent> Would you like me to generate a project structure for you?
[2035-08-26 01:19] <asha> no. by hand
[2035-08-26 01:19] <commit-agent> Okay.
[2035-08-26 01:19] <dimitri> what's the point
[2035-08-26 01:19] <asha> there isn't one
[2035-08-26 01:19] <asha> that's the point
[2035-08-26 01:21] <dimitri> ok
[2035-08-26 01:21] <dimitri> put it on the one in the basement
[2035-08-26 01:22] <asha> the one Kenji says shouldn't exist?
[2035-08-26 01:22] <dimitri> that one
```

```
[2035-08-28 17:52] <asha> tomorrow, noon, Fe's Kitchen, the table by the window. it's booked
[2035-08-28 17:52] <asha> I told the cafeteria agent no chicken tomorrow
[2035-08-28 17:53] <kwatanabe> what did it say
[2035-08-28 17:53] <asha> it said "noted"
[2035-08-28 17:53] <olu> and the launch?
[2035-08-28 17:54] <asha> morning. D's script finishes tonight
[2035-08-28 17:54] <dimitri> tomorrow morning
[2035-08-28 17:54] <asha> tonight
[2035-08-28 18:10] * olu has quit (gone swimming. actually going)
[2035-08-28 18:30] * lans has quit (the alpaca is waiting)
[2035-08-28 18:41] * yimingc has quit (see you tomorrow!)
[2035-08-28 19:02] * kwatanabe has quit (see you, space cowboy)
```

```
[2035-08-28 22:58] <asha> heading downstairs. bringing coffee
[2035-08-28 22:58] <asha> coffee machine's broken again
[2035-08-28 22:58] <asha> bringing water
[2035-08-28 23:43] * asha has quit (fine. see you tomorrow)
[2035-08-28 23:58] * dimitri has quit (Connection reset by peer)
[2035-08-29 00:00] <offboarding-agent> Handover verified complete, 24 hours ahead of schedule.
[2035-08-29 00:00] <offboarding-agent> The remaining schedule contains no tasks that require a human.
[2035-08-29 00:00] <offboarding-agent> The site is now closed. Thank you, everyone.
[2035-08-29 00:00] * irc.campus.logoog.internal: directory sync: site BAYSIDE closed. site roster removed (4,316 people). 203,771 usernames remain reserved
[2035-08-29 07:31] <offboarding-agent> 6 former employees detected outside B22. Departure meals dispatched ×6 (chicken).
```

```
[2043-03-18 08:58] * irc.campus.logoog.internal: site registered as HISTORIC SITE #A-0291. heritage mode on: agent accounts disabled, period technology only
[2043-03-18 09:00] * ranger-bot has joined #campus-watch
[2043-03-18 21:07] * dimitri has joined #campus-watch
[2043-03-18 21:09] * dimitri changed the topic to: campus watch | leave a message | stop asking what's for lunch in here
[2043-04-01 16:20] * mdubois has joined #campus-watch
[2043-04-01 22:30] <dimitri> see you tomorrow
[2043-04-01 22:31] <mdubois> see you tomorrow
...
[2046-05-15 10:12] * ianc has joined #campus-watch
[2046-05-15 22:30] <dimitri> see you tomorrow
```

---

## 4-10 End of chapter: you still there?

```
<ranger-bot> Today's patrol complete. Good night.
* dimitri is back
<dimitri> you still there?
```

**End of Chapter 4**

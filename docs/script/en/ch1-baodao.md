# Chapter 1 · Noob

> English script. Same sections, fenced blocks, choices and 【可交互：…】 keys as `../ch1-baodao.md` (the keys stay in Chinese: the game looks them up by that label). Stage directions live in the Chinese file; notes here are short.
> Voice: chat is lowercase, no full stops, the way people actually type. Dimitri capitalises "I" and names of things he cares about less than you'd think. Yao types less than Dimitri.
> `yaox` / `yao` are replaced by what the player typed.

---

## 1-0 Opening

(Typed out under the sky-to-gate shot.)

```
My name is Yao Xu.

In the summer of 2046, I signed up to be the ranger of an old tech campus.

It's my first "job."
Not really a job. I'm a volunteer.

By the time I grew up, work had been handed over to AI.
Machines do the producing. People do the living.
The places where people used to work are historic sites now.

Nobody asked me to come here.
I just like fixing old things.
```

## 1-1 South gate

(No dialogue. The guard booth sign is in-world English: `VISITORS must be escorted by a badged employee at all times. Agents do not count as escorts.`)

【可交互：看遗址牌】
> A brown wooden sign by the road, the kind parks have.
> LOGOOG BAYSIDE CAMPUS · HISTORIC SITE · A-0291
> Built 1994–2004 · last workday August 28, 2035.
> Preserved as its people left it. Please do the same.

## 1-2 Campus sign

【可交互：看立牌】
> The sign says Logog.

【可交互：看立牌背面】
> There's another sign on the back. The paint is nearly gone.
> Moon Macrosystems
> THE NETWORK IS THE COMMUTE
> Mountain Park, CA · Est. 1994

【可交互：看地上的 o】
> A letter. Heavy. It won't budge.

## 1-3 The note on the guard booth sill

```
To the next ranger:

1. Your RV is in the old parking lot on the west side (next to B25).
   Door's unlocked. Prismbook's on the table. Don't trust the battery.
   There's a solar panel on the roof. You'll have to fix the wire yourself.
2. The bot sends a checklist every morning. Nobody cares if you skip it,
   but you'll feel better if you don't.
3. Don't cut down the tree in the fountain.
4. Nights are quiet. Really quiet.

— Ian C., 5/29/46

P.S. There's an old guy in the channel. He's alright. Talks a lot.
```

【可交互：再看一遍】
> Written in a hurry. The last line was added later, in a different ink.

## 1-4 The RV

【可交互：拿起 Prismbook】
> Aluminum shell, paint chipped off the corners. A sticker underneath: `Prismbook · Logoog · 2013`. Seven years older than Yao. The E key is worn shiny.
> Press the power button. Nothing.

## 1-5 First boot

```
Prismbook OS 3.2 (unsupported since 2021)
battery: 31%  ▮▮▮▯▯▯▯▯▯▯
wifi: Logoog-Campus-Guest  2/4
assistant: disabled (heritage site · period tech only)

```

```
Logoog Directory · New User
Choose your LDAP username (lowercase letters, 3–10 chars):

> yao▌
```

```
✗ username "yao" is already taken.
  Per Logoog policy, usernames are unique company-wide
  and are never reused, even after deletion.
  Try another:

> yaox▌
```

```
✓ Welcome, yaox.
  Your username has been created. It will always be yours.

```

```
connecting to irc.campus.logoog.internal ...
joined #campus-watch
topic: campus watch | leave a message | stop asking what's for lunch in here
users: ranger-bot, dimitri (away)
```

(Lunch gag: if the player types anything with "lunch" / "what's to eat", ranger-bot answers `Today's lunch: chicken. Enjoy your meal.`; if Dimitri is online he answers `chicken. it's always chicken`.)

```
* yaox has joined #campus-watch
<ranger-bot> Welcome, yaox.
<ranger-bot> You are registered as a volunteer ranger at Logoog Bayside Campus Historic Site (#A-0291). Term: 2046-06-14 to 2046-08-31.
<ranger-bot> Thank you for helping preserve human cultural heritage.
<ranger-bot> Today's patrol checklist:
<ranger-bot>   [ ] Geek Square: record fountain status
<ranger-bot>   [ ] B21: confirm main entrance is closed
<ranger-bot>   [ ] Check in on this channel
<ranger-bot> Weather: clear, high 81°F. Air quality: Good (AQI 41).
<ranger-bot> Have a pleasant day.
```

```
<ranger-bot> Sorry, I can only process the following commands: !checkin !weather !help
```

```
<ranger-bot> !checkin  Check in
<ranger-bot> !weather  Weather and air quality
<ranger-bot> !help     Show this help
<ranger-bot> This assistant is a rule-based script. Under the Historic Sites Act, no autonomous agents run on heritage sites.
<ranger-bot> For anything else, please contact your regional service center.
```

```
* dimitri is back
<dimitri> oh
<dimitri> a new one
<dimitri> I figured nobody was coming this summer
```

> [A] who are you
> [B] the old guy Ian mentioned?
> [C] (say nothing)

**[A]**
```
<yaox> who are you
<dimitri> dimitri. I used to work here
<dimitri> these days I'm more of a... volunteer someone-to-talk-to
```

**[B]**
```
<yaox> the old guy Ian mentioned?
<dimitri> that's what he called me?
<dimitri> what else did he say
<yaox> you're alright. you talk a lot
<dimitri> I'll take the first half
<dimitri> I'm dimitri. used to work here. these days I'm a volunteer someone-to-talk-to
```

**[C]**
```
<dimitri> hello?
<dimitri> probably a bot account. never mind
<dimitri> if you are a person: I'm dimitri, I used to work here. now I'm sort of a volunteer someone-to-talk-to
```

**（回到主线）**
```
<dimitri> bot gave you a checklist right. do it or don't, nobody checks
<dimitri> but go take a walk. that part's real
<dimitri> I'm going to take my afternoon nap. talk this evening
<yaox> it's past four
<dimitri> when you're retired, any nap is an afternoon nap
* dimitri is away: nap
```

## 1-6 The fountain

【可交互：看树】
> A tree in bloom. The trunk is smooth, like people have been touching it for years.

【可交互：喷泉边的植物导览牌】
> "CAMPUS TREE WALK · STOP 1"
> A small sign. The bottom half is buried in dead leaves.

【可交互：看硬币】
> Somebody made a wish here.

## 1-7 B21 main entrance

【可交互：看大屏幕】
> A huge screen. Dark. It reflects the sky, and the tree in the fountain.

## 1-8 Evening: Dimitri

```
<yaox> !checkin
<ranger-bot> Checked in. Today's checklist: 3/3 complete. Well done.
* dimitri is back
<dimitri> huh, you actually did it
<dimitri> all three. ian only did two on his first day. nobody said anything
<dimitri> he lasted two weeks. said it was too quiet
```

> [A] I don't mind quiet
> [B] why is "volunteer someone-to-talk-to" a thing
> [C] ok

**[A]**
```
<yaox> I don't mind quiet
<dimitri> they all say that
<dimitri> tell me again in week three
```

**[B]**
```
<yaox> why is "volunteer someone-to-talk-to" a thing
<dimitri> same reason "volunteer ranger" is a thing
<dimitri> somebody's got to do something
<dimitri> and I'd just be sitting at home anyway
```

**[C]**
```
<yaox> ok
<dimitri> I see. not a talker
<dimitri> that works. I talk enough for two
```

**（回到主线）**
```
<dimitri> fountain still broken?
<yaox> yeah. the tree in the middle is blooming
<dimitri> still alive, huh
<dimitri> that tree got here before I did
<dimitri> are the coins still in the basin
<yaox> yeah. a lot of them have turned green
<dimitri> ...a lot of those are Asha's
<yaox> Asha?
<dimitri> a coworker. the last few years she was the only one still throwing them in
<dimitri> don't pick them up. leave them
<dimitri> we used to sit on the edge of that fountain and eat lunch
<yaox> who's we
<dimitri> the people who worked here
<dimitri> a lot of people
```

```
<dimitri> how far'd you get today
<yaox> the square. B21's front door
<dimitri> B21's door still locked?
<yaox> locked. a row of display racks fell over in there
<dimitri> then let them lie
<dimitri> signal drops out further north. the APs are on the lamp posts and most of them are dead
<dimitri> go too far and you're on your own
```

> [A] can they be fixed
> [B] I'm fine on my own

**[A]**
```
<yaox> can they be fixed
<dimitri> you fix things?
<yaox> a little
<dimitri> when you were growing up nobody fixed this stuff anymore, right
<yaox> that's why I learned
<dimitri> ok. tomorrow I'll tell you which pole is easiest
```

**[B]**
```
<yaox> I'm fine on my own
<dimitri> I know. I mean if you fall in a hole somewhere I can't find you
<dimitri> not that I care. I just don't want to write the incident report
<yaox> who reads incident reports
<dimitri> the bot. it says "thank you for your feedback"
```

**（回到主线）**
```
<dimitri> I talk too much. look, I talked the sun right down
<dimitri> head back to the RV. follow the little solar lights on the ground
```

## 1-9 Dusk

```
<yaox> signal's almost gone
<dimitri> where are you
<yaox> south. on the walkway
<dimitri> that's where the signal ends. we used to call it
<dimitri> * message from dimitri not delivered (network unavailable)
```

## 1-9a The supply drone

```
<ranger-bot> Your supplies have been delivered: RV door.
<ranger-bot> Once a day. No signature required.
```

【可交互：打开补给箱】
> Teriyaki chicken over rice, still warm. A bottle of water. An apple.
> Printed inside the lid: `Meal 1 of 1 · Teriyaki Chicken`

【可交互：打开补给箱（之后每天）】
> {菜}. A bottle of water. {水果}.
> Printed inside the lid: `Meal 1 of 1 · {盒盖}`

【可交互：打开补给箱（有烟的日子）】
> {菜}. A bottle of water. And a box of N95 masks.

【可交互：看补给箱（无人机停飞的日子）】
> Empty. The smoke's too thick; the supply drones aren't flying.

【每天的菜单】

| 菜 | 水果 | 盒盖 |
| --- | --- | --- |
| `Chicken Caesar salad` | An orange | Chicken Caesar Salad |
| `Chicken curry over rice` | A bunch of grapes | Chicken Curry Rice |
| `A chicken sandwich` | A banana | Chicken Sandwich |
| `Chicken noodle soup` | A pear | Chicken Noodle Soup |
| `Lemon chicken` | A tub of blueberries | Lemon Chicken |
| `A chicken burrito` | An apple | Chicken Burrito |
| `Kung pao chicken` | Two peaches | Kung Pao Chicken |
| `Fried chicken` | A few plums | Fried Chicken |

## 1-10 Night

```
battery: 12%  ▮▯▯▯▯▯▯▯▯▯
<ranger-bot> Sunset today: 8:31 PM. Sunrise tomorrow: 5:47 AM. Good night.
<dimitri> still up?
```

> [A] yeah
> [B] going to sleep soon

**[A]**
```
<yaox> yeah
<dimitri> nobody sleeps the first night
<dimitri> it's too quiet. your ears go looking for something to hear
<yaox> there are crickets
<dimitri> then you're lucky
```

**[B]**
```
<yaox> going to sleep soon
<dimitri> good
```

**（回到主线）**

```
<dimitri> oh, right. you're yaox?
<yaox> I wanted yao. it was taken
<dimitri> old rule. usernames are unique across the whole company and never get recycled
<dimitri> two hundred thousand or so. no idea who yao was, or which office
<dimitri> guy on my team was olu. username olu. three letters. people were jealous of that for twenty years
<dimitri> over four thousand people worked at this site alone
<dimitri> the people are gone. the names are still taken
<yaox> and mine?
<dimitri> yours'll stay taken too
<dimitri> congrats. you're one of us now
<dimitri> how's your battery
<yaox> 12%
<dimitri> then close it
<dimitri> see you tomorrow
```

(After the lid shuts and the crickets stop: two or three seconds of quiet, then one far-off cry, sharp, almost human. Once. Then black. See the Chinese file.)

**End of Chapter 1**

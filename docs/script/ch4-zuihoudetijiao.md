# 第四章 · 签名

> 完整对白草稿 v0.3（12-06：章名从「最后的提交」改为「签名」，英文 Signature；「最后的提交」现在是第五章的名字。文件名不变）。约 **15 分钟**。时间：2046 年 7 月 24 日深夜 – 8 月 2 日凌晨。
> 格式同前。林遥性别中立。终端画面用代码块，`$` 后面是玩家输入的命令。

**本章目标：** 登录那台机器；读到 humans.txt、普丽娅的 README、十一年前的最后一条 commit；老季沉默；在沉默的几天里，林遥第一次"听见"普丽娅；章末老季回来。

---

## 4-0a 节奏

| 可玩段 | 日期 | 内容 | 约 |
| --- | --- | --- | --- |
| 第 1 夜 | 7/24 | 登录失败（4-1） | 2 分钟 |
| 第 2 天 | 7/25 | 烟里出门找紫薇的名字（喷泉边的导览牌）；登录，读完文件；读完就地开盖（4-2 到 4-7） | 9 分钟 |
| 跳跃 | 7/26 – 8/1 | 老季沉默；烟散，林遥搬回 RV；AP 一根根自己变绿；最后一个镜头：8/1 傍晚，林遥又走去 B23（4-8） | 半分钟 |
| 8/2 凌晨 | | 读 campus-watch.log；"你还在吗"（4-9、4-10） | 4 分钟 |

- 沉默的日子全部放进时间跳跃，没有可玩的"空白日"。跳跃是**一段连续的画面**，不是一天一张日期卡（见 4-8）。
- 本章不补名字、不用 `vim`。补名字整合到第五章。
- 时间线（12-06 改）：沉默多一天，到 8/1；章末是 8/2 凌晨。这样第五章从凌晨到入夜整章是同一天，中间不再丢掉一个白天。

## 4-0 终端系统（本章解锁）

- 终端是 Prismbook 上的一个 app（开盖（B）后和 IRC 并排，Alt+1/2 切换；终端里 Tab 补全），通过 ssh 连到那台机器。
- 终端是"假的"：只支持少量命令，输错会得到真实风格的报错。

| 命令 | 作用 |
| --- | --- |
| `ls` / `cd` / `cat` | 看文件 |
| `git log` / `git show` / `git diff` | 看历史 |
| `vim humans.txt` | 简化编辑器：只能在 TODO 下方插入笔记本里的名字（**第五章才开放**） |
| `git add` / `git status` | 准备提交 |
| `git commit` | **本章不可用**。输入后提示：`[林遥的手停在键盘上。还不是时候。]` |
| `help` | 列出以上命令 |
| 其他 | `command not found` |

（`git commit` 被"锁住"是叙事锁，不是技术锁。第五章才放开。）

---

## 4-1 第一夜：登录

【场景】接第三章末尾。林遥坐在折叠床上，Prismbook 插上墙上的插座：`charging · 34%`。（全剧第一次在室内稳定充电。）

【可交互：机器】桌上的键盘缺了一半键帽，按下去没反应（老季那把坏掉的机械键盘在 B23 二楼，第三章见过）。晃一下鼠标，屏保 `still here.` 消失，露出登录界面。

【可交互：Prismbook】林遥开盖，在 Prismbook 的终端里连过去（**之后所有终端操作都在 Prismbook 上进行**，所以终端同样受电量和 Wi-Fi 限制）：

```
$ ssh dimitri@10.0.3.1

Logoog Workstation · gw-credits-01
Ubuntu 34.04 LTS
hint: what kind of tree is in the fountain?

dimitri@10.0.3.1's password: _
```

【玩家可尝试输入】
- 输入错误：`Permission denied, please try again.`（无次数限制）
- 输入 `合欢`、`松树`、`加那利松`、`树` 等：同上。
- 输入 `紫薇` / `crape myrtle` / `crapemyrtle` / `lagerstroemia`（不分大小写）：登录成功。

（大多数玩家此时不知道答案：第一章只描写了树的样子。这一夜他们进不去。）

【打开盖子】
```
<liny> 登录要密码
<liny> 提示是喷泉里那棵树是什么树
<liny> 你知道吗
* dimitri is away
```

【场景】林遥躺下。风扇声。机器的绿灯一闪一闪，映在天花板上。淡出。

---

## 4-2 第二天：烟里的一小时

【场景】早上。

```
<ranger-bot> 今日空气质量：重度污染（AQI 274）。
<ranger-bot> 风向转变，预计未来 48 小时内逐步好转。
<ranger-bot> 如需短暂外出，请佩戴口罩，单次不超过 60 分钟。
<ranger-bot> 祝您度过愉快的一天。
```

【玩法】出门的计时器（60 分钟游戏时间，约现实 3 分钟，足够走到广场喷泉再回来）。烟里能见度低，Prismbook 开盖照明。玩家需要自己想到：**哪里会写树的名字**。

- 提示层级（卡住时逐级出现在笔记本里）：
  1. `那棵树开着粉紫色的花。`
  2. `园区里有没有介绍植物的东西？`
  3. `喷泉那棵树旁边好像有一块小牌子，被落叶盖住了。`

【场景：喷泉边的植物导览牌】拨开落叶（按住 E）：

```
CAMPUS TREE WALK · STOP 1

Crape Myrtle   Lagerstroemia indica
Blooms all summer, up to a hundred days.
Smooth bark. Scratch the trunk gently and the leaves seem to shiver.

The only crape myrtle on campus.
Planted in the central plaza by the new hires of 2012.
```

（"由员工集体种植"：喷泉里那棵是这棵树的种子掉进去长的。老季第一章说"那是我们种的。不对，是种子自己长的。差不多。"现在对上了。）

【可选：回广场摸一下喷泉里的紫薇】
> 林遥挠了挠树干。叶子好像真的动了一下。也可能是风。

【场景】回到地下室，登录：

```
$ ssh dimitri@10.0.3.1
dimitri@10.0.3.1's password: ******

Last login: Tue Aug 28 23:44:12 2035 from 10.0.3.1

dimitri@gw-credits-01:~$ _
```

（上一次登录是十一年前。他三年来一直连着 ircd，但从没登录过这台机器的 shell。）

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

（例外：README 按游戏语言显示。下面是中文版，英文版写在注释里。）

```
# credits

每一个在这里工作过的人。
不管待了十年，还是三天。

按入职顺序。
滚动速度：慢到可以读完每一个名字。
字体：不要用公司字体。用一个像手写的。
背景：黑。
音乐：没有。人走了以后，园区里本来就没有声音。

放在广场上那块大屏上。
等最后一个人离开，灯关了，它还在放。
不为谁。就是放着。

No agents. 这个我们自己写。

—— Priya
```

<!-- EN:
# credits

Everyone who ever worked here.
Ten years or three days.

In order of start date.
Scroll speed: slow enough to read every name.
Font: not the company font. Something that looks handwritten.
Background: black.
Music: none. Once everyone's gone, there's no sound here anyway.

Put it on the big screen in the plaza.
After the last person leaves and the lights go off, it keeps playing.
Not for anyone. Just playing.

No agents. We write this one ourselves.

— Priya
-->

```
$ cat ../.xscreensaver
# screensaver for gw-credits-01
# if anyone ever walks into this room, at least let them know it's not dead. —P
text: still here.
```

---

## 4-4 `humans.txt`

```
$ cat humans.txt
```

（终端开始慢慢滚动。和 README 说的一样慢。玩家可以按任意键加速、按 q 退出。）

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
Priya Raman              priya      2016
...
（约 2,000 行）
...
# TODO: everyone else. directory gets wiped at midnight. write down whoever we can find
#       badge wall, signatures, mugs, lockers. people leave their names behind
#       -- P, 08/28 22:10

# TODO: me  —P
```

【可交互：笔记本自动比对】
> 你在园区里捡到的名字，有 N 个不在这份名单里。

（格式：名字、用户名、入职年份。目录里导出的人都有用户名，样子很杂：早年几乎都是名（`gordon`、`sven`），也有人用缩写（`jxu`、`lsw`）；后来人多了，越来越多的人带上姓（`lans`、`kwatanabe`、`yimingc`），偶尔有外号（`moose`、`pixel`）。全小写字母，没有数字。规则见 GDD §6.2。手抄来的名字找不到用户名，就只有名字和年份。）

（N = 玩家第二、三章捡到但不在 humans.txt 里的名字数。设计上，第二、三章所有收集点的名字**都**不在名单里——它们正是"剩下的人"。Yiming是唯一例外：他已经在名单最后一个日期 2035 里，普丽娅亲手加的。）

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
e4d1f9a switch to handwritten font
2a6b3c7 init: credits (by hand. no agents. on purpose)
```

（一共七条 commit，全是人手写的。项目只活了三天。这台机器上 `git config` 里有一行 `agent.autocommit = false`，是普丽娅特意关掉的。）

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

（他在最后一次 commit 里，只做了一件事：**删掉了自己的名字**。）

```
$ git show a77e01b
```

```
commit a77e01b...
Author: Priya Raman <priya@logoog.com>
Date:   Tue Aug 28 21:03:55 2035 -0700

    add Yiming. three days counts

+Yiming Chen              yimingc    2035
```

---

## 4-6 `scroll.js`

（可选阅读，但第五章修 bug 要用。玩家现在读，能提前看到 bug 所在。）

```
$ cat scroll.js
```

```js
// scroll.js — end credits
// written for a screen nobody will watch. so, no need to care about performance.
// (first time in my life writing code that doesn't have to be fast. feels great.) —P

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

（"bug"：没有循环。滚完一遍就结束。第五章修法：把 `while` 改成循环，或者照普丽娅的注释"回到第一个"。玩家二选一：**回到第一个**（`i = (i + 1) % names.length`）或**停在黑屏**（保持原样）。两种都能"完成"。不影响结局，但会显示在最终的 diff 里。）

（注意：这里普丽娅也写了 "figure it out tomorrow"。明天不只是老季一个人说的。老季不知道这一行。第五章玩家可以把这件事告诉他，有一段额外对话。）

---

## 4-7 读完之后：对话

【场景】看完 `git show` 之后，就在原地、当时就开盖。不淡出，不跳到"那天晚上"：地下室里看不到天，林遥也不会等到晚上才问。

```
<liny> 我进来了
<liny> 密码是紫薇
<liny> 我看到 humans.txt 了
<liny> 还有你最后的那条 commit
* dimitri is away
<liny> 老季
<liny> 你删了你自己
<liny> "finish tomorrow"
<liny> 那是哪个明天
```

（没有回复。输入框里浮出一行灰字：`给老季留一句话（可以不留）`。玩家可以打一句，任何内容都不会有回复；也可以直接合盖。**只问一次，不要让玩家对着空输入框干等。** 打的内容会被记住，第五章老季会说"你那几天说的话我都看了"。）

【场景】老季的状态一直是 away。他没有退出频道。

---

## 4-8 时间跳跃（7/26 – 8/1）：沉默

【场景】4-7 之后合盖，进入时间跳跃。**一段连续的画面，约 30 秒，不出逐日的日期卡，不用按键**（按任意键加速）。

画面下方三分之一是 Prismbook 的 IRC 窗口，自己往上滚，一天两行，带日期戳：

```
[07-26 21:00] <ranger-bot> 今日空气质量 AQI 210。今日巡查完成。晚安。
[07-27 21:00] <ranger-bot> 今日空气质量 AQI 150。今日巡查完成。晚安。
[07-28 21:00] <ranger-bot> 今日空气质量 AQI 90。今日巡查完成。晚安。
[07-29 21:00] <ranger-bot> 今日空气质量 AQI 60。今日巡查完成。晚安。
[07-30 21:00] <ranger-bot> 今日空气质量 AQI 40。今日巡查完成。晚安。
[07-31 21:00] <ranger-bot> 今日空气质量 AQI 35。今日巡查完成。晚安。
[08-01 21:00] <ranger-bot> 今日空气质量 AQI 30。今日巡查完成。晚安。
```

（成员列表里 `dimitri` 一直是灰的：away。七天，七行，没有别人说话。这就是"沉默"的样子。）

上方三分之二是四个无对话的镜头，随 AQI 一起变清：

1. 烟薄了。B22 路口那根 AP 的灯自己从黄变绿。屏幕角落浮出一句笔记：`他说，大部分时候，等一等就好了。`
2. RV 门口：毯子叠好放在台阶上（林遥搬回来了）。天是蓝的。
3. 老丹。派对帽重新是彩色的。
4. 8 月 1 日傍晚，北步道，镜头朝着 B23 慢慢往前（林遥又走过去了。不可操作）。

【可选】见 4-7：给老季留的那一句话，在跳跃开始之前留。

---

## 4-9 8 月 2 日凌晨：`campus-watch.log`

【场景】接跳跃的最后一个镜头。标题卡 `8 月 2 日 · 凌晨`。淡入地下室，机器的绿灯在闪，01:40。笔记本提示：`睡不着。看看 ~/ircd？`（只要玩家开盖，终端就会停在 `~/ircd`。）

```
$ cd ~/ircd
$ ls
ircd.conf  campus-watch.log
$ cat campus-watch.log
```

（日志从 2009 年开始，非常长。默认跳到最后一个月：2035 年 8 月。以下是玩家能读到的片段。这是**玩家第一次"听见"普丽娅**。）

```
[2035-08-03 09:00] <review-agent> 昨日已合并 312 个 PR，0 个需要人工 review
[2035-08-03 09:00] <oncall-agent> INC-48211 已自动处理，无需人工介入
[2035-08-03 11:40] <kenji> 我这周唯一的工作是给 agent 点 approve
[2035-08-03 11:41] <kenji> 上周也是
[2035-08-03 11:41] <olu> 你还有 approve 可以点
[2035-08-03 12:02] <kenji> 午饭吃什么
[2035-08-03 12:02] <lan> 鸡肉
[2035-08-03 12:03] <kenji> 昨天也是鸡肉
[2035-08-03 12:03] <lan> 食堂 agent 算过了，鸡肉是最优解
[2035-08-03 12:03] <olu> 能不能别在频道里问午饭了
[2035-08-03 12:04] * olu changed the topic to: campus watch | leave a message | stop asking what's for lunch in here
[2035-08-03 14:12] <priya> 今天的会取消了
[2035-08-03 14:12] <priya> 以后的会也取消了
[2035-08-03 14:12] <priya> 永久取消
[2035-08-03 14:13] <kenji> 我等这句话等了十年
[2035-08-03 14:13] <lan> 我等了十五年
[2035-08-03 14:14] <dimitri> 那下午做什么
[2035-08-03 14:14] <priya> D 你是认真的吗
[2035-08-03 14:14] <priya> 你是一只恐龙
```

```
[2035-08-19 10:47] * olu has quit (去游泳了。真的去了)
[2035-08-21 18:30] * lan has quit (山羊在等我)
[2035-08-24 09:02] * kenji has quit (see you, space cowboy)
```

```
[2035-08-25 11:20] * yiming has joined #campus-watch
[2035-08-25 11:20] <yiming> 大家好！我是新来的实习生
[2035-08-25 11:21] <priya> 欢迎！你知道公司下周关门吗
[2035-08-25 11:21] <yiming> 知道
[2035-08-25 11:21] <priya> 那你为什么来
[2035-08-25 11:22] <yiming> 想看看上班是什么样子
[2035-08-25 11:22] <priya> ……
[2035-08-25 11:22] <priya> 好。下午带你去恐龙那里签名
```

```
[2035-08-26 01:15] <priya> D 你还醒着吗
[2035-08-26 01:15] <dimitri> on-call 习惯
[2035-08-26 01:16] <priya> 我有个想法
[2035-08-26 01:16] <priya> 很蠢
[2035-08-26 01:16] <dimitri> 说
[2035-08-26 01:18] <priya> 我们给所有人做一个 credits
[2035-08-26 01:18] <priya> 像电影那样
[2035-08-26 01:18] <priya> 这几年代码都是 agent 写的。我们最后手写一点东西吧
[2035-08-26 01:18] <priya> 给我们自己
[2035-08-26 01:19] <commit-agent> 需要我帮你生成项目结构吗？
[2035-08-26 01:19] <priya> 不用。手写
[2035-08-26 01:19] <commit-agent> 好的。
[2035-08-26 01:19] <dimitri> 有什么用
[2035-08-26 01:19] <priya> 没有用
[2035-08-26 01:19] <priya> 这就是重点
[2035-08-26 01:21] <dimitri> 好
[2035-08-26 01:21] <dimitri> 我帮你搭机器
```

```
[2035-08-28 22:58] <priya> 下楼了。带咖啡
[2035-08-28 22:58] <priya> 咖啡机又坏了
[2035-08-28 22:58] <priya> 带的是水
[2035-08-28 23:43] * priya has quit (好吧。明天见)
[2035-08-28 23:58] * dimitri has quit (Connection reset by peer)
[2035-08-29 00:00] * irc.campus.logoog.internal: directory sync: site BAYSIDE closed. 4,316 of 203,771 accounts removed
[2043-03-18 09:00] * ranger-bot has joined #campus-watch
[2043-03-18 21:07] * dimitri has joined #campus-watch
[2046-05-15 10:12] * alex has joined #campus-watch
```

（注意几件事，剧本不让林遥说出来：
1. `明天见` 是普丽娅十一年前最后一句话。老季每晚对林遥说的"明天见"，是她的。
2. 两人在地下室的最后一个小时（22:58–23:43）没有在 IRC 上说话：他们就坐在一起。那一小时发生了什么，只有第五章老季能讲。
3. 零点那一行，是 AI 按规定删除目录的记录。一行，礼貌，准时。
4. 中间空了八年。）

---

## 4-10 章末：你还在吗

【触发】读完日志后，切回 IRC。

【场景】频道里，在 ranger-bot 的晚安后面：

```
<ranger-bot> 今日巡查完成。晚安。
* dimitri is back
<dimitri> 你还在吗
```

（只有这一句。玩家此时**不能回复**：输入框被一行字挡住 `[林遥看着这句话，没有马上回。]`。按任意键，画面淡出。）

**—— 第四章 完 ——**

---

## 本章回收 / 埋下

| 内容 | 回收了什么 | 之后 |
| --- | --- | --- |
| 植物导览牌 → 紫薇 | 第一章喷泉、导览牌 | — |
| README "三天也算" | 第三章Yiming | 第五章林遥引用 |
| `—P` | 第三章生日卡 | 第五章大屏立柱脚下的插头 |
| `-Dimitri Volkov` | 第二章"我的名字在最底下" | 第五章是否加回；名单蒙太奇镜头 03 |
| `# TODO: me —P` | — | 第五章那一行怎么办；名单蒙太奇镜头 06 |
| scroll.js 的"明天再想" | — | 第五章：明天不是老季一个人说的 |
| 日志里的"明天见"和 `* priya has quit (好吧。明天见)` | 第一章起老季的口头禅 | 第五章"待会儿见"；告别时的 `* dimitri has quit (明天见)`；`today` |
| 沉默时 AP 自己恢复 | 第三章"等一等就好了" | 第五章老季"那件事等了十一年，没有好" |

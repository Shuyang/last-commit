# 第四章 · 沉默

> 英文标题：Silence。约 **15 分钟**。时间：2046 年 7 月 24 日深夜 – 8 月 2 日凌晨。
> 格式同前。许遥性别中立。终端画面用代码块，`$` 后面是玩家输入的命令。

**本章目标：** 登录那台机器；读到 humans.txt、Asha 的 README、十一年前的最后一条 commit；老季沉默；在沉默的几天里，许遥第一次"听见" Asha；章末老季回来。

---

## 4-0a 节奏

| 可玩段 | 日期 | 内容 | 约 |
| --- | --- | --- | --- |
| 第 1 夜 | 7/24 | 登录失败（4-1） | 2 分钟 |
| 第 2 天 | 7/25 | 烟里出门找紫薇的名字（喷泉边的导览牌）；登录，读完文件；读完就地开盖（4-2 到 4-7） | 9 分钟 |
| 跳跃 | 7/26 – 8/1 | 老季沉默；烟散，许遥搬回 RV；AP 一根根自己变绿；最后一个镜头：8/1 傍晚，许遥又走去 B23（4-8） | 半分钟 |
| 8/2 凌晨 | | 读 hce.log；"你还在吗"（4-9、4-10） | 4 分钟 |

- 沉默的日子全部放进时间跳跃，没有可玩的"空白日"。跳跃是**一段连续的画面**，不是一天一张日期卡（见 4-8）。
- 本章不补名字、不用 `vim`。补名字整合到第五章。
- 时间线：沉默到 8/1；章末是 8/2 凌晨。第五章从凌晨到入夜整章是同一天。

## 4-0 终端系统（本章解锁）

- 终端是 Prismbook 上的一个 app（开盖（B）后和 IRC 并排，Alt+1/2 切换；终端里 Tab 补全），通过 ssh 连到那台机器。
- 终端是"假的"：只支持少量命令，输错会得到真实风格的报错。

| 命令 | 作用 |
| --- | --- |
| `ls` / `cd` / `cat` | 看文件 |
| `git log` / `git show` / `git diff` | 看历史 |
| `vim humans.txt` | 简化编辑器：只能在 TODO 下方插入笔记本里的名字（**第五章才开放**） |
| `git status` | 看改了哪些文件（`git add` 也能用，但不需要：第五章 `git commit` 会自己带上改过的文件） |
| `git commit` | **本章不可用**。输入后提示：`[许遥的手停在键盘上。还不是时候。]` |
| `help` | 列出以上命令 |
| 其他 | `command not found` |

（`git commit` 被"锁住"是叙事锁，不是技术锁。第五章才放开。）

---

## 4-1 第一夜：登录

【场景】接第三章末尾。许遥坐在折叠床上，Prismbook 插上墙上的插座：`charging · 34%`。（全剧第一次在室内稳定充电。）

【可交互：机器】桌上键盘的线被剪断了，按下去没反应（老季那把掉了键帽的机械键盘在 B23 二楼，第三章见过，不是这一把）。晃一下鼠标（按 E）：**镜头转过去正对显示器**，屏保 `still here.` 消失，露出登录界面：`gw-credits-01 login: dimitri`，下面一行 `Password:`。显示器边框上贴着一张便签，老季的大写字：`ssh dimitri@10.0.3.1`。（地址要让玩家在画面上亲眼看到，不能只出现在提示里。看过以后这行字记进笔记本。）

【可交互：Prismbook】许遥开盖，在 Prismbook 的终端里连过去（**之后所有终端操作都在 Prismbook 上进行**，所以终端同样受电量和 Wi-Fi 限制）：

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

（**第一夜就输对了**（留意过导览牌，或者认得紫薇）：直接登录，不惩罚认真看的玩家。下面这段开盖和 4-2 出门找牌子整段跳过；许遥读到天亮，从 4-3 接着走，其余不变。）

【打开盖子】
```
<yaox> 登录要密码
<yaox> 提示是喷泉里那棵树是什么树
<yaox> 你知道吗
* dimitri is away
```

【场景】老季没有回。屏幕下方一行字：`很晚了。明天再出去找找，先睡吧。` 笔记本提示：`躺下睡吧。` 许遥躺下（按 E，镜头放低成躺着的视角）。风扇声。机器的绿灯一闪一闪，映在天花板上。淡出。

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
Planted in 1999. The fountain was built around it.
```

（全园只有这一棵，就是喷泉正中的那棵。老季第一章说"那棵树比我来得早"。牌子最下面一行小字和树下的小铜牌是找名字的彩蛋，见 `names.md`。）

【可选：回广场摸一下喷泉里的紫薇】
> 许遥挠了挠树干。叶子好像真的动了一下。也可能是风。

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

放在 Geek Square 那块大屏上。
等最后一个人离开，灯关了，它还在放。
不为谁。就是放着。

No agents. 这个我们自己写。

—— Asha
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

Put it on the big screen in Geek Square.
After the last person leaves and the lights go off, it keeps playing.
Not for anyone. Just playing.

No agents. We write this one ourselves.

— Asha
-->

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
Asha Raman               asha       2016
...
（约 2,000 行）
...
# TODO: everyone else. directory gets wiped tomorrow at midnight. write down whoever we can find
#       badge wall, signatures, mugs, lockers. people leave their names behind
#       -- Asha, 08/28 22:10

# TODO: me  —Asha
```

【可交互：笔记本自动比对】
> 你在园区里捡到 N 个名字，其中 M 个不在这份名单里。

（格式：名字、用户名、入职年份。目录里导出的人都有用户名，样子很杂：早年几乎都是名（`gordon`、`sven`），也有人用缩写（`jxu`、`lsw`）；后来人多了，越来越多的人带上姓（`lans`、`kwatanabe`、`yimingc`），偶尔有外号（`moose`、`pixel`）。全小写字母，没有数字。规则见 GDD §6.2。手抄来的名字找不到用户名，就只有名字和年份。）

（N = 玩家到这时抄到、但不在 humans.txt 里的名字数。老季组里的人（Lan、Kenji、Olu、Asha）和 Yiming 已经在目录导出的那两千行里，不算；不在名单里的是组外手抄的名字和所有外包的人，清单见 `names.md`。值班表上的 `Dimitri V.` 也不在名单里：玩家要到 4-5 才知道为什么。）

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

（一共七条 commit，全是人手写的。项目只活了三天。这台机器上 `git config` 里有一行 `agent.autocommit = false`，是 Asha 特意关掉的。）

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
Author: Asha Raman <asha@logoog.com>
Date:   Tue Aug 28 23:12:55 2035 -0700

    add Yiming. three days counts

+Yiming Chen              yimingc    2035
```

---

## 4-6 `scroll.js`

（可选阅读。第五章要回来改这个文件，现在读能提前看到那个没写完的地方。）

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

（这不是 bug，是一个 Asha 没来得及做的决定：名单放完以后怎么办。第五章玩家替她定，二选一：**回到第一个**（`i = (i + 1) % names.length`）或**停在黑屏**（代码不动，只把那两行"明天再想"的注释换成定下来的话）。两种都算做完，都会出现在最终的 diff 里，也决定结尾名单放完之后屏上的样子。）

（注意：这里 Asha 也写了 "figure it out tomorrow"。明天不只是老季一个人说的。老季不知道这一行。第五章玩家可以把这件事告诉他，有一段额外对话。）

---

## 4-7 读完之后：对话

【场景】看完 `git show` 之后，就在原地、当时就开盖。不淡出，不跳到"那天晚上"：地下室里看不到天，许遥也不会等到晚上才问。

```
<yaox> 我登进去了
<yaox> 密码是紫薇
<yaox> 我看到 humans.txt 了
<yaox> 还有你最后的那条 commit
* dimitri is away
<yaox> 老季
<yaox> 你删了你自己
<yaox> "finish tomorrow"
<yaox> 那是哪个明天
```

（没有回复。**紧接着这几行、还在同一次聊天里**，输入框里浮出一行灰字：`老季没有回。给他留一句话？（可以不留）`。这句提示只在这里出现，不能拖到时间跳跃之后。玩家可以打一句，任何内容都不会有回复；也可以直接合盖。**只问一次，不要让玩家对着空输入框干等。** 打的内容会被记住，第五章老季会说"你那几天说的话我都看了"。）

【场景】老季的状态一直是 away。他没有退出频道。

---

## 4-8 时间跳跃（7/26 – 8/1）：沉默

【场景】4-7 之后合盖，进入时间跳跃。**一段连续的画面，约 30 秒，不出逐日的日期卡，不用按键**（按任意键加速）。

画面下方三分之一是 Prismbook 的 IRC 窗口，自己往上滚，一天两行，带日期戳：

```
[07-26 21:00] <ranger-bot> 今日空气质量 AQI 210。今日巡查完成。晚安。
[07-26 21:03] <yaox> 明天见
[07-27 21:00] <ranger-bot> 今日空气质量 AQI 150。今日巡查完成。晚安。
[07-27 21:01] <yaox> 明天见
[07-28 21:00] <ranger-bot> 今日空气质量 AQI 90。今日巡查完成。晚安。
[07-28 21:10] <yaox> 烟散了。我搬回 RV 了
[07-29 21:00] <ranger-bot> 今日空气质量 AQI 60。今日巡查完成。晚安。
[07-29 21:02] <yaox> B22 那根 AP 自己绿了。你说过，等一等就好
[07-30 21:00] <ranger-bot> 今日空气质量 AQI 40。今日巡查完成。晚安。
[07-31 21:00] <ranger-bot> 今日空气质量 AQI 35。今日巡查完成。晚安。
[08-01 21:00] <ranger-bot> 今日空气质量 AQI 30。今日巡查完成。晚安。
```

（成员列表里 `dimitri` 一直是灰的：away。许遥头两天照旧说“明天见”，没人回；第三、四天各说了一句别的；最后三天不说了，只剩 bot。两边都安静下来，这就是"沉默"的样子。第五章开头老季会说他数着。）

上方三分之二是四个无对话的镜头，随 AQI 一起变清：

1. 烟薄了。B22 路口那根 AP 的灯自己从黄变绿。（不出字。）
2. RV 门口：毯子叠好放在台阶上（许遥搬回来了）。天是蓝的。
3. 老丹。派对帽重新是彩色的。
4. 8 月 1 日傍晚，广场北段，镜头朝着 B23 慢慢往前（许遥从 RV 又走过去了，这一晚没回 RV。不可操作）。

【可选】见 4-7：给老季留的那一句话，在跳跃开始之前留。

---

## 4-9 8 月 2 日凌晨：`hce.log`

【场景】接跳跃的最后一个镜头。标题卡 `8 月 2 日 · 凌晨`。淡入地下室，机器的绿灯在闪，01:40。（许遥 7/28 起住回了 RV；8/1 傍晚又走回 B23，下到地下室，在这台机器前面一直坐到了后半夜。不是睡在这儿。）笔记本提示：`又坐回这台机器前面了。看看 ~/ircd？`（只要玩家开盖，终端就会停在 `~/ircd`。）

```
$ cd ~/ircd
$ ls
ircd.conf  hce.log  campus-watch.log
$ cat hce.log
```

（`hce.log` 是老季组里的频道 `#hce`（Human Compatibility Engineering）的日志，从 2009 年开始，非常长。`#campus-watch` 是 2043 年遗址登记那天，老季在同一台 ircd 上开的新频道：巡护员计划要一个聊天 channel，他报名说用这台（第五章他自己说）。默认跳到最后一个月：2035 年 8 月。以下是玩家能读到的片段。这是**玩家第一次"听见" Asha**。）

```
[2035-08-03 09:00] <review-agent> 昨日已合并 312 个 PR，0 个需要人工 review
[2035-08-03 09:00] <oncall-agent> INC-48211 已自动处理，无需人工介入
[2035-08-03 11:40] <kwatanabe> 我这周唯一的工作是给 agent 点 approve
[2035-08-03 11:41] <kwatanabe> 上周也是
[2035-08-03 11:41] <olu> 你还有 approve 可以点
[2035-08-03 12:02] <kwatanabe> 午饭吃什么
[2035-08-03 12:02] <lans> 鸡肉
[2035-08-03 12:03] <kwatanabe> 昨天也是鸡肉
[2035-08-03 12:03] <lans> 食堂 agent 算过了，鸡肉是最优解
[2035-08-03 12:03] <olu> 能不能别在频道里问午饭了
[2035-08-03 12:04] * olu changed the topic to: hce · human compatibility engineering | stop asking what's for lunch in here
[2035-08-03 14:12] <asha> 今天的会取消了
[2035-08-03 14:12] <asha> 以后的会也取消了
[2035-08-03 14:12] <asha> 永久取消
[2035-08-03 14:13] <kwatanabe> 我等这句话等了十年
[2035-08-03 14:13] <lans> 我等了十五年
[2035-08-03 14:14] <dimitri> 那下午做什么
[2035-08-03 14:14] <asha> D 你是认真的吗
[2035-08-03 14:14] <asha> 你是一只恐龙
```

```
[2035-08-24 11:20] * yimingc has joined #hce
[2035-08-24 11:20] <yimingc> 大家好！我是新来的实习生
[2035-08-24 11:21] <asha> 欢迎！你知道我们这儿下周关门吗
[2035-08-24 11:21] <yimingc> 知道
[2035-08-24 11:21] <asha> 那你为什么来
[2035-08-24 11:22] <yimingc> 想看看上班是什么样子
[2035-08-24 11:22] <asha> ……
[2035-08-24 11:22] <asha> 好。下午带你去恐龙那里签名
```

```
[2035-08-26 01:15] <asha> D 你还醒着吗
[2035-08-26 01:15] <dimitri> on-call 习惯
[2035-08-26 01:16] <asha> 我有个想法
[2035-08-26 01:16] <asha> 很蠢
[2035-08-26 01:16] <dimitri> 说
[2035-08-26 01:18] <asha> 我们给所有人做一个 credits
[2035-08-26 01:18] <asha> 像电影那样
[2035-08-26 01:18] <asha> 这几年代码都是 agent 写的。我们最后手写一点东西吧
[2035-08-26 01:18] <asha> 给我们自己
[2035-08-26 01:19] <commit-agent> 需要我帮你生成项目结构吗？
[2035-08-26 01:19] <asha> 不用。手写
[2035-08-26 01:19] <commit-agent> 好的。
[2035-08-26 01:19] <dimitri> 有什么用
[2035-08-26 01:19] <asha> 没有用
[2035-08-26 01:19] <asha> 这就是重点
[2035-08-26 01:21] <dimitri> 好
[2035-08-26 01:21] <dimitri> 放地下室那台上
[2035-08-26 01:22] <asha> Kenji 说不该存在的那台？
[2035-08-26 01:22] <dimitri> 就那台
```

```
[2035-08-28 17:52] <asha> 明天十二点，Fe's Kitchen，靠窗那张。我订了
[2035-08-28 17:52] <asha> 我跟食堂 agent 说了，明天不要鸡肉
[2035-08-28 17:53] <kwatanabe> 它怎么说
[2035-08-28 17:53] <asha> 它说 noted
[2035-08-28 17:53] <olu> 那上线呢
[2035-08-28 17:54] <asha> 上午。D 的脚本今晚跑完
[2035-08-28 17:54] <dimitri> 明早
[2035-08-28 17:54] <asha> 今晚
[2035-08-28 18:10] * olu has quit (去游泳了。真的去了)
[2035-08-28 18:30] * lans has quit (羊驼在等我)
[2035-08-28 18:41] * yimingc has quit (明天见！)
[2035-08-28 19:02] * kwatanabe has quit (see you, space cowboy)
```

```
[2035-08-28 22:58] <asha> 下楼了。带咖啡
[2035-08-28 22:58] <asha> 咖啡机又坏了
[2035-08-28 22:58] <asha> 带的是水
[2035-08-28 23:43] * asha has quit (好吧。明天见)
[2035-08-28 23:58] * dimitri has quit (Connection reset by peer)
[2035-08-29 00:00] <offboarding-agent> 交接已验证完成，比计划提前 24 小时
[2035-08-29 00:00] <offboarding-agent> 剩余日程中没有需要人完成的事项
[2035-08-29 00:00] <offboarding-agent> 园区即刻关闭。感谢各位
[2035-08-29 00:00] * irc.campus.logoog.internal: directory sync: site BAYSIDE closed. site roster removed (4,316 people). 203,771 usernames remain reserved
[2035-08-29 07:31] <offboarding-agent> 检测到 6 名前员工在 B22 门外。已派送离园餐 ×6（鸡肉）
```

（节奏：`* asha has quit (好吧。明天见)` 这一行出来以后停两三秒，光标闪着，后面零点和 07:31 那几行再一行一行出。hce.log 到这里就完了。同一个目录里的 campus-watch.log 是 2043 年才有的频道，**不自动打开**：笔记本提示 `还有一个日志。`，玩家自己输入 `cat campus-watch.log`（输入框里浮出灰字，Tab 采用）。她的最后一句话和“他把这句话说了三年”分两次看到。）

```
[2043-03-18 08:58] * irc.campus.logoog.internal: site registered as HISTORIC SITE #A-0291. heritage mode on: agent accounts disabled, period technology only
[2043-03-18 09:00] * ranger-bot has joined #campus-watch
[2043-03-18 21:07] * dimitri has joined #campus-watch
[2043-03-18 21:09] * dimitri changed the topic to: campus watch | leave a message | stop asking what's for lunch in here
[2043-04-01 16:20] * mdubois has joined #campus-watch
[2043-04-01 22:30] <dimitri> 明天见
[2043-04-01 22:31] <mdubois> 明天见
...
[2046-05-15 10:12] * ianc has joined #campus-watch
[2046-05-15 22:30] <dimitri> 明天见
```

（注意几件事，剧本不让许遥说出来：
1. `明天见` 是 Asha 十一年前在组里的频道里的最后一句话。老季每晚对许遥说的"明天见"，是她的。
2. 两人在地下室的最后一个小时（22:58–23:43）没有在 IRC 上说话：他们就坐在一起。那一小时发生了什么，只有第五章老季能讲。
3. 零点那几行：所有人都以为关园是 29 号的零点，午饭和上线都排在 29 号白天。agent 把交接提前做完了，就提前一天关了园，没有通知任何人。频道里一个人都没有，它还是说了谢谢。07:31 那一行对上第二章食堂门口的六个餐盒。
4. 28 号傍晚大家是照常下班的，都以为明天还来。Yiming 的下线留言也是"明天见"。
5. `#hce` 停在 2035-08-29，`#campus-watch` 从 2043 年开始，中间空了八年。老季开新频道时，把 Olu 那半句 topic 原样抄了过去。）

---

## 4-10 章末：你还在吗

【触发】读完日志后，切回 IRC。

【场景】频道里，在 ranger-bot 的晚安后面：

```
<ranger-bot> 今日巡查完成。晚安。
* dimitri is back
<dimitri> 你还在吗
```

（只有这一句。玩家此时**不能回复**：输入框被一行字挡住 `[许遥看着这句话，没有马上回。]`。按任意键，画面淡出。）

**第四章 完**

---

## 本章回收 / 埋下

| 内容 | 回收了什么 | 之后 |
| --- | --- | --- |
| 植物导览牌 → 紫薇 | 第一章喷泉、导览牌 | — |
| Asha 的 commit `add yiming. three days counts` | 第三章 Yiming | 第五章许遥引用："她 commit 里写了，三天也算" |
| `—Asha` | 第三章生日卡 | 第四章 scroll.js 的注释、第五章 `# TODO: me —Asha` |
| `-Dimitri Volkov` | 第二章"我的名字在最底下" | 第五章是否加回；名单里 `Dimitri Volkov` 那一行 |
| `# TODO: me —Asha` | — | 第五章那一行怎么办 |
| scroll.js 的"明天再想" | — | 第五章：明天不是老季一个人说的 |
| 日志里的"明天见"和 `* asha has quit (好吧。明天见)` | 第一章起老季的口头禅 | 第五章"待会儿见"；告别时两个人互道"明天见"；`today` |
| 沉默时 AP 自己变绿（只有画面，不出字） | 第三章"等一等就好了" | 第五章老季"那件事等了十一年，没有好" |

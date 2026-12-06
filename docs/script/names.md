# 找名字 · 彩蛋和计数

> 12-06 Shuyang：加强找名字这条线。园区里多放一些可以抄到名字的地方（彩蛋，不要求找全），加一个"找了多少名字"的成就。
> 这份文件是给美术线程（实物上的字）和游戏线程（收集、存档、计数）的清单。**不被 parse.js 读取**；要进游戏的对白在 `ch5-last-commit.md` 的 `5-14n` 和【名单间隙】里。
> 所有实物上的字都是英文。手抄来的名字没有用户名。

## 规则

- **怎么抄：** 和现在一样。走近，按 E，弹出那样东西上的字，最后一行 `（抄下来了。）`，名字进 Prismbook 笔记本的「名字」页。
- **彩蛋不提示：** 罗盘不标，任务清单不提，老季不催。从那个地方第一次能走到的章节起就可以抄，一直到第五章把名字敲进 humans.txt 之前。之后再抄到的仍然计数，但不上屏。
- **上屏：** 第五章「插入笔记本里的名字」时，抄到的名字全部进 humans.txt，用户名一栏空着。有年份的按年份插进去，没有年份的排在 Yiming 后面。已经在目录导出里的人（Lan、Kenji、Olu、Priya、Camille、Sven）不重复加行，只计数。
- **计数：** 一共 **24 个名字**（主线 13 + 彩蛋 11）。
  - 笔记本「名字」页的标题：`名字 · 已抄下 N 个`。**游戏中不显示总数**（不知道还有多少，才会想再找找）。
  - 第五章敲名字时，老季按数量说一句（`5-14n`）。
  - 结尾 `still here.` 之后、回标题画面之前，黑底上多一行小字：`names found: N / 24`。
- **成就 = 标题画面的「名字」页**（12-06 Shuyang）：标题画面（封面）加一个选项 `名字 / Names`。打开是一页和 humans.txt 一样的黑底手写体名单，列出**所有周目里抄到过的名字**（跨存档累计，存在浏览器本地，重新开始游戏不清空）。
  - 页眉：`names found: N / 24`。找全时：`names found: 24 / 24 · everyone you could find`。
  - 每个抄到的名字一行：名字，和抄到它的地方（小字，如 `Bea Lindholm · the crape myrtle`）。
  - 没抄到的显示成一行空的下划线 `__________`，不透露名字，也不透露地方。
  - 一个都没抄到时，这一页只有 `names found: 0 / 24` 和一行 `nobody yet.`

## 主线上的 13 个

| 在哪 | 名字 |
| --- | --- |
| 门卫亭窗台上的交接便签（第一章，必看） | Ian C.（上一任巡护员，落款 `— Ian C., 2046.5.29`；年份 2046，没有用户名，排在林遥前面） |
| 老丹台座背面（第二章） | 沈岚（= Lan Shen）、Kenji Watanabe、Olu Adeyemi、Yiming Chen、Fatima Al-Sayed、Tom "Tommy" Brandt |
| 楼梯间 on-call 值班表（第二章） | Priya R.、Dimitri V.（另外三个和上面重复） |
| 保洁排班表（第五章） | Julian Morales |
| 老丹台座最底下（第五章） | Marisol Vega、T. Hughes |
| 加那利松（第五章） | Tomas Rivera |

## 彩蛋 11 个（新）

| # | 在哪 | 实物上的字（英文原样） | 名字 | 年份 | 备注 |
| --- | --- | --- | --- | --- | --- |
| 1 | 南门外班车站牌（第一章起） | `SHUTTLE DRIVER OF THE YEAR 2031` / `Mehmet Yilmaz` / `he waits for you. don't make him.` | Mehmet Yilmaz | 无 | 班车司机。老季他们四个人"同一辆班车来的" |
| 2 | 南门门卫亭里的值班板（第一章起） | `ON DUTY: Desmond Clarke` / `last round 08/28/2035 23:40 — all quiet` | Desmond Clarke | 无 | 保安。最后一晚还在巡逻 |
| 3 | 喷泉边紫薇树下的小铜牌（第一章起） | `Planted by Bea Lindholm, grounds crew, 1999.` / `Water it or she'll know.` | Bea Lindholm | 1999 | 种那棵紫薇的园丁。紫薇是第四章的密码 |
| 4 | B21 大厅前台的桌牌（第一章起） | `FRONT DESK` / `You were greeted by: Rosa Delgado` | Rosa Delgado | 无 | 前台 |
| 5 | 园区单车的车铃贴纸（任意一辆，第二章起） | `this one is Hana Kobayashi's.` / `yes, I can tell them apart.` | Hana Kobayashi | 无 | 认得出自己那辆公共单车的人 |
| 6 | 天桥玻璃栏杆上的刻痕（第二章起） | `Ravi + Noor were here 2027` | Ravi；Noor | 2027 | 两个名字，只有名 |
| 7 | B24 废墟里露出来的奠基石（第二章起） | `B24 · 1996` / `site foreman: Walt Kowalski` | Walt Kowalski | 无 | 盖这栋楼的工头，比公司来得还早 |
| 8 | 大屏钢架检修梯上的贴纸（第二章起） | `THE COMMONS AV` / `if it's too loud, tell Bao Tran. he won't fix it.` | Bao Tran | 无 | 音响师。The 502s 就是在这块屏底下演的 |
| 9 | B23 二楼茶水间的马克杯（第三章起） | `#coffee-incident SURVIVOR` / `(it was me) —Camille Moreau` | Camille Moreau | 目录里已有 | 咖啡机是她弄坏的。结尾老季会说 |
| 10 | B23 地下室机柜上的标签（第三章起） | `rack 7 · if lost, return to Sven Lindqvist` | Sven Lindqvist | 目录里已有 | 和老季同一辆班车来的 |

（10 处，11 个名字。位置以现有模型能放得下为准，放不下的可以挪到相近的地方，字不变。）

## 结尾

抄到的彩蛋名字和别的名字一样在大屏上慢慢走过去。其中三个老季会说话（见 `ch5-last-commit.md`【名单间隙】，只在那一行存在时出现）：Bea Lindholm、Mehmet Yilmaz、Walt Kowalski。

## 「名字」页上每个名字后面的小字（英文）

| 名字 | 小字 |
| --- | --- |
| Lan Shen（沈岚） | `the back of the dinosaur` |
| Kenji Watanabe、Olu Adeyemi、Yiming Chen、Fatima Al-Sayed、Tom "Tommy" Brandt | `the back of the dinosaur` |
| Priya R.、Dimitri V. | `the on-call sheet` |
| Ian C. | `a note at the south gate` |
| Julian Morales | `the custodial sheet` |
| Marisol Vega、T. Hughes | `under the dinosaur` |
| Tomas Rivera | `a pine on the south walk` |
| Mehmet Yilmaz | `the shuttle stop` |
| Desmond Clarke | `the guard booth` |
| Bea Lindholm | `the crape myrtle` |
| Rosa Delgado | `the front desk` |
| Hana Kobayashi | `a bicycle bell` |
| Ravi、Noor | `the sky bridge` |
| Walt Kowalski | `the cornerstone of B24` |
| Bao Tran | `the ladder under the big screen` |
| Camille Moreau | `a mug` |
| Sven Lindqvist | `rack 7` |

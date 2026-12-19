# Last Commit · 彩蛋和梗的记录

> 放进游戏里的彩蛋、梗和前后呼应都记在这里，方便以后查"这个东西是什么意思、在哪、谁写的字"。
> 实物上的字一律英文原样。可以抄到的名字的完整清单在 `docs/script/names.md`，这里只记其中有梗的。

**怎么查：**

| 想找 | 看哪一节 |
| --- | --- |
| 一句反复出现的话、一个贯穿的梗 | 1. 贯穿全剧的梗 |
| 某个人留下了什么 | 2. 人 |
| 某个地方有什么可看的 | 3. 地方（按玩家走到的顺序） |
| 终端、git、日志、IRC 命令里的东西 | 4. 机器里的 |
| 结尾名单上的行 | 5. 名单里的 |

**加新彩蛋时：** 实物放进"3. 地方"里它所在的那个地方；如果它属于某个人，在"2. 人"里那个人的一行补一句；如果它会在别的章节被再提起，在"1. 贯穿全剧的梗"里加一行或补一处出处。一样东西只在一个地方写全，别处只提一句、指过去。

---

## 1. 贯穿全剧的梗

| 梗 | 内容 | 出现在哪 |
| --- | --- | --- |
| 午饭永远是鸡肉 | 任何地方问午饭吃什么，答案都是鸡肉。2035-08-03 食堂 agent 算出鸡肉是最优解，Olu 被问烦了把组里频道 `#hce` 的 topic 改成 `stop asking what's for lunch in here`；2043 年老季开 `#campus-watch` 时把这半句原样抄了过去，此后没人改 | 第一章 topic；玩家在 IRC 里打"午饭 / lunch"会被回鸡肉；补给箱（见下一行）；第四章日志；第五章中午和告别（"明天午饭吃什么"）；B23 二楼的食堂菜单 `*it's chicken` / `vegetarian option: ask the chicken` |
| 菜天天换，鸡不换 | 补给箱每天换一道菜、一种水果，菜永远是鸡。第一天是照烧鸡肉饭（盒盖内侧 `Meal 1 of 1 · Teriyaki Chicken`），之后八道菜轮换（第一章 1-9a 的菜单）。炸鸡那一行的水果是李子，不配西瓜 | 第一章 1-9a；第二章 2-5a；第三章 3-3a 晚上 4；第五章中午 |
| 那边没有鸡 | 订位卡上 Asha 写 `no chicken. please.`，食堂 agent 回了 noted，结果六个人的最后一顿还是鸡肉。第五章老季查过火星上吃什么："没有鸡。她总算吃上一顿不是鸡肉的" | 第二章 2-2b；第三章 3-3a 晚上 4；第四章日志；第五章 5-12 |
| 明天见 | 原本是 Asha 在 `#hce` 里的最后一句（`* asha has quit (好吧。明天见)`）。老季三年来每晚对巡护员说。第五章许遥说"别说明天了"，他改口"待会儿见"；结尾两个人平常地说了"明天见" | 第一章末；第二章 2-8；第四章两份日志；第五章 |
| tomorrow / today | 老季最后一条 commit 是 `wip: finish tomorrow`；Asha 在 scroll.js 里也写了 `figure it out tomorrow`；玩家 commit 时 5 秒不动，输入框浮出灰色的 `today` | 第四章；第五章 5-14b、5-15 |
| 下次 | 老季总说下次：组里聚餐"十次有九次说下次"，二楼的滑梯"一次都没坐过，总想着下次"，Olu 要教他游泳"我说明年" | 第二章 2-2b；`ambient.md` 的 `a-slide`；结尾 Olu 那一行 |
| 签了名要请冰淇淋 | 在老丹台座上签名的新人要请全组吃冰淇淋。Yiming 那次是全组请他（第一天，工资还没发）。老季欠 Kenji 一个；许遥上了名单，"四千多份，不急" | 第二章老丹；第三章生日卡、Yiming 的工牌；第五章名单 |
| 恐龙 | 老丹的铭牌：`DON'T FEED THE DINOSAUR` / `the world changes faster than you think`。程序员用它提醒自己别变成恐龙。Asha 叫老季恐龙：宠物评选板第一名 `"D." · dinosaur (infra)`，生日卡 `Happy birthday, you dinosaur. —Asha`；大厅海报 `DON'T BE EXTINCT.` | 第二、三、四、五章 |
| D | 只有 Asha 叫老季 "D"："现在没人这么叫了"。出现在评选板、座位牌 `D sits here. no excuses. —Asha`、`The Martian` 的扉页、scroll.js 的注释（`ask D.`）、日志 | 第二章起 |
| `still here.` | Asha 给那台机器设的屏保："要是有人走进这间屋子，至少让他知道它没死"。也是全剧最后一行 | 第三章末；第四章 `.xscreensaver`；结尾黑底 |
| 咖啡机 | `#coffee-incident`：咖啡机是 Camille Moreau 弄坏的（杯子上写着 `(it was me)`）；commit `c0ffee1 fix: coffee machine broke again. unrelated, just want it on record`；最后一晚 Asha"带的是水"；机房告示 `coffee is not a drink, it's infrastructure` | 第三章马克杯；第四章 git log 和日志；结尾 Camille 那一行 |
| Asha 的条子 | 她到处贴条子、写注释，落款都是全名 `—Asha`：订位卡、座位牌、生日卡、书的扉页、屏保配置、README、`# TODO: me —Asha`、scroll.js 的注释；桌上那张 `// TODO: learn to cook` | 第二、三、四、五章 |
| up there | 第五章给 Asha 的 TODO 写一句话的选项：`# Asha's already up there. she always was`。字面是"她早就在名单上面了"；她人在火星 | 第五章 5-14b |
| 扶梯子的 | 每次上线 Asha 爬到老丹头上戴派对帽，老季在下面扶梯子。他说做 infra 的是"扶梯子的"，不上 credits | 第二章派对帽；第五章 5-11、5-12 |
| 喷泉里的硬币 | 老季第一次提到 Asha，"这里头估计有不少是 Asha 的。她每次上线前都往里扔一枚"。第五章上午路过喷泉，"Asha 最后一次往里扔硬币。那次没上成。今天补上" | 第一章 1-6、1-8；`ambient.md` 的 `a-coin` |
| 咖喱 | Asha 嫌食堂的咖喱不算咖喱（第二章老季只说到这句就改口“以前说”）；第五章："那边的算不算，她没法告诉我" | `ambient.md` 的 `a-cafe`、`a-curry`；第五章 5-11 |
| 冬天 | 她说这里的冬天不算冬天；关园后搬去北边"一个有真正冬天的地方"；火星："那边的应该算" | 第五章 5-11、5-12 |
| 浇花 | 老季说他住七楼，窗户朝西，每天浇花。知道 Asha 上船那天"把花浇死了"；告别时"我得去浇花了……这回不会浇死" | 第二章 2-4；第五章 5-12、5-18 |
| 狐狸 | 园区里的灰狐狸比公司来得早（原型是真实科技园区里住过的狐狸）。黄色菱形牌 `FOX CROSSING`，有人加了一行 `Please don't feed them. They were here first.`；第一章末夜里那一声叫就是它（2-1 老季：“听着像人。习惯就好”）；`#foxwatch` 是 Olu 建的，四百多人，狐狸都起了数据库的名字，缺耳朵的那只叫 Redis | 第二章广场北段（2-6f）和 `a-fox`；第五章凌晨楼梯口（"夜班"）；结尾蹲在 `GEEK` 那行字上看名单（"#foxwatch 还有人值班"） |
| 等一等就好了 | 第三章修不好的那盏灯："大部分时候，等一等就好了"。第四章沉默的那几天 AP 自己变绿。第五章："这件事我等了十一年，没有好" | 第三章 3-3a 晚上 5；第四章 4-8；第五章 5-12 |
| 他看得到什么 | 老季看不到人，只看得到 Prismbook 连的是哪根 AP、那台机器上的 log。"我看到了"、"同一片天"、结尾"我这边看不到屏，放一行，出一行"。他是不是一个还活着的人，游戏不回答：`/whois` 的内网地址、"它会比我活得久"、"她说我反正吃不下"留给起疑心的玩家 | 第二章 2-2、2-2b、2-5a、2-9；`ambient.md`；第五章 5-18 |

---

## 2. 人

### 老季的组：Human Compatibility Engineering（HCE）

组名的意思："负责让东西对人保持兼容。后来要兼容的只剩我们自己"。出现在食堂订位卡、on-call 值班表的抬头、火烈鸟（`PROPERTY OF HCE`）；老季在第二章 2-2b 说一次全称。最后一年五个人，最后三个工作日加上 Yiming 是六个（白板 `humans 40 → 22 → 11 → 5 → 6 ☺`）。

| 人 | 留下的东西 |
| --- | --- |
| 老季 Dimitri Volkov（infra） | 签名在老丹台座最底下一层（要扒开土）；掉了键帽的机械键盘（2033 年最后一次被 on-call 叫醒时摔的）；57 岁生日卡；Asha 送的 `The Martian`；评选板上的第一名 `"D."` 和最后一名（他的乌龟也叫 Dimitri，"我不会起名字"）；地下室的折叠床；另一个 Dmitry（打印机贴纸 `call Dmitry. no, the other one.`），两个人互相收了十年对方的邮件；打错字用 `*字` 更正（"修我的旧电闹 / *电脑"，"她条了一个晚上的字体 / *挑"） |
| Asha Raman（前端、设计、文案） | 见上面"Asha 的条子""D""喷泉里的硬币""咖喱""冬天"。收得干干净净的桌子（"留东西的人是还打算回来的"）；README；名单的手写体是她挑了一个晚上的；`agent.autocommit = false`；地下室那把调得很低的椅子；订了没取消的那张桌子；`/whois asha` 的 `last seen: Tue Aug 28 2035 23:43` |
| Lan Shen 沈岚（组长） | 老丹台座上唯一的汉字签名（"英文名是给 HR 的，汉字是给自己的"）；草帽；退出消息 `羊驼在等我`（2035 年她在 Half Moon Bay 养着一只叫 Panic 的羊驼；山羊是后来回云南的事）；每年春节寄一张山羊贺卡，今年那只叫 Kubernetes；每天下午四点在广场北段"散步"（其实是躲会） |
| Kenji Watanabe（SRE、on-call、安全） | 鼓槌；蜗牛 Latency（评选板第三名；2-2 保险丝盒里那只壳上有一道白的干蜗牛就是它）；The 502s 的鼓手；在 B25 楼顶练鼓（投诉的是老季）；退出消息 `see you, space cowboy`；零食轮值表 `Fri  Kenji (sorry)`；每季度复盘写一句"这台机器不该存在" |
| Olu Adeyemi（后端和数据） | 游泳教材（扉页 `To Olu — lane 3 misses you. Coach Tatiana Petrova`）；`#foxwatch`；改了频道 topic；三个字母的用户名 `olu`；在喷泉池沿上晾游泳裤（被投诉过两次）；退出消息 `去游泳了。真的去了`；"Olu 说要教我游泳。我说明年" |
| Yiming Chen（实习生） | 关园前最后三个工作日来的（2035-08-24 周五入职），"想看看上班是什么样子"。没撕塑封的工牌；台座上最新、最清楚的签名；值班表上铅笔写的 `+ shadow: Yiming ☺`；commit `a77e01b add Yiming. three days counts`；退出消息也是 `明天见！` |

### 组外的人

| 人 | 留下的东西 |
| --- | --- |
| Rustam Karimov（园区电工） | B23 一楼大厅配电箱门内侧 `tested 03/2034 — Rustam Karimov, electrical`；第二章路灯杆上的 AP 是他装的（"保险丝盒从来不锁"），盒盖里的条子 `if this is blinking, call Rustam. if Rustam is blinking, call Facilities`（Facilities 那时已经是 agent）；第五章大屏插头上的便利贴 `DON'T UNPLUG — Rustam, electrical`（屏的电是他接的；拔它的是 agent，"agent 不看条子"） |
| Felicidad "Fe" Santos（Mama Fe） | B22 食堂的第一任主厨，2008 年来掌勺，之前食堂只叫 Café B22；2031 年离开，之后厨房归食堂 agent。外包员工不在目录里：名字在楼牌上，名单里却没有用户名。B22 门口的指示牌 `Fe's Kitchen` / `for Felicidad "Fe" Santos, head chef since 2008`（可以抄到的名字）；她的猫 Adobo；结尾老季："她来以前食堂只有个编号""盒盖上写：eat first" |
| Julian Morales（保洁） | 记得所有人的名字；老季三十一年只知道他叫 Julian。评选板上他的狗 Mop（`knows everyone's name.`）。姓在 B23 楼梯间保洁间门背面的排班表上：那扇门第二章起就锁着，钥匙一直在门框上面，"他说没人会偷拖把"，第五章老季说了才打得开 |
| The 502s | Kenji（鼓）和 Julian（唱）的乐队，502 是 Bad Gateway，每周五在大屏底下演，"难听。但是很响"。钢架东腿上的传单 `LIVE AT TGIF · every Friday · bad gateway, good times` |
| Mehmet Yilmaz（班车司机） | 站牌 `SHUTTLE DRIVER OF THE YEAR 2031` / `he waits for you. don't make him.`；鹦鹉 Echo（"它会报站。报的都是错的"）；老季、Sven、Chidi、Ruth 是同一辆班车来的 |
| 历任巡护员 | Marguerite Dubois（第一任，RV 海报上的签名，"她第一天就问我是不是 bot"）；RV 登记本上的 Kwame Mensah、Leilani Kahale、Astrid Nilsen；上一任 Ian（便签；`RANGER'S DAILY LOOP` 上的 `nobody checks this list. do it anyway. —Ian`；Prismbook 里的隐藏文件 `.ian_was_here`）。登记本最后一行 `2046 ____________` 是留给许遥的，不能填 |
| 其余有梗的名字 | 最后一晚还在巡逻的保安 Desmond Clarke（`last round 08/28/2035 23:40 — all quiet`）、认得出自己那辆公共单车的 Hana Kobayashi、来和桌子告别的 Odalys Perez、终于来还订书机的 Thabo Nkosi、`MOST LGTMs 2031` 的 Haoran Sun、欠全组一顿火锅的 Quang Huynh、星期五麻将的 Jiayi Tang、不修音响的 Bao Tran……全部 51 个见 `names.md` |

---

## 3. 地方

按玩家走到的顺序。墙上的标语和海报记的是 AI 接管以后的公司。

### 南门和路上

| 东西 | 字 / 内容 |
| --- | --- |
| Logoog | 公司名。倒过来念看看 |
| 立牌 `Logog` | 南门立牌掉了一个 o，那个 o 半埋在土里 |
| 立牌背面 | 上一个租户的招牌，从来没拆，只是转过去对着停车场：`Moon Macrosystems` / `THE NETWORK IS THE COMMUTE` / `Mountain Park, CA · Est. 1994`。B24 的奠基石（1996）也是他们的，"比公司来得还早" |
| 遗址牌 | `LOGOOG BAYSIDE CAMPUS HISTORIC SITE · A-0291`，`Preserved as its people left it. Please do the same.`；写着 last workday August 28（比食堂订位卡早一天，见 B22） |
| 访客告示 | `VISITORS must be escorted by a badged employee at all times. Agents do not count as escorts.` |
| 树木导览牌 | `CAMPUS TREE WALK`，七块小牌。Stop 1 紫薇（落叶盖着，第四章拨开，是登录密码）；Coast Live Oak `Please do not park under it.`；Coast Redwood `Planted in 1999 at knee height. Still growing. It is in no hurry.`；London Plane `A sycamore, more or less. Sheds its bark in plates. This is normal.`；Chinese Pistache `Turns red every November, whether or not anyone is looking.`；Olive `Facilities has stopped fighting it.`；Canary Island Pine `Drops its cones without warning.` |
| Clavija 广告牌 | 园外西边路尽头的大广告牌（`Personalization` / `Built by humans. Trusted by 40 billion agents.`）。屏幕角落有两处喷漆：`KP was here. thanks PA!` 和 `Personalization is the most important OKR - GY`。从路的西半段看它（按 E）得到 KP、GY 两个名字。他们不是 Logoog 的人：只记在标题页的 Names 页，不进 humans.txt，也不上 credits。许遥的念头：`四百亿个 agent 盯着这块牌子，只有这两个人在上面乱涂。这才叫 personalized。` / `Forty billion agents watching this board, and two humans scribbled on it. Now that's personalized.` |
| 名字物件的位置 | 班车站牌、B24 奠基石等在 `src/world/layout.js` 的 `EGG_SPOTS`；`Ravi + Noor` 刻在东边天桥楼梯的南侧扶手上，靠近楼梯脚 |

### RV

| 东西 | 字 / 内容 |
| --- | --- |
| Prismbook | 2013 年的 Chromebook 式笔记本，底部贴纸 `Prismbook · Logoog · 2013`，开机画面 `Prismbook OS 3.2 (unsupported since 2021)` 和 `assistant: disabled (heritage site · period tech only)`，开机 logo 是一个棱镜 |
| 旅游海报 | `VISIT LOGOOG BAYSIDE CAMPUS` / `HUMAN RESERVE · HISTORIC SITE A-0291` / `See where people used to work.`，右下角有第一任巡护员 Marguerite Dubois 的签名 |
| 日程表 | `RANGER'S DAILY LOOP` / `nobody checks this list. do it anyway. —Ian` |
| 床头的书 | 六本，书名在 `src/world/OfficePropsFable.jsx` 的 `RV_TITLES`：`Ranger Handbook`、`Fixing Things with Tape`、`Stars Without Wi-Fi` 等 |

### 喷泉和 Geek Square

| 东西 | 字 / 内容 |
| --- | --- |
| Geek Square | 广场的名字，从喷泉到大屏整片都是。大屏前的浅色混凝土地面上，用深灰色混凝土板铺出两行和广场一样宽的大字 `GEEK` / `SQUARE`（参考 Meta 园区 Hacker Square 地上的 HACK）。`SQUARE` 那一行是结局的观看点，也是老季以前 TGIF 站的"最后一排" |
| 紫薇和铜牌 | 全园唯一一棵，喷泉是围着它修的。铜牌 `Planted by Bea Lindholm, grounds crew, 1999.` / `Water it or she'll know.` |
| 大屏的横幅和贴纸 | 横幅 `GEEK SQUARE · TGIF · FRIDAYS 4:30 PM · BRING A HUMAN`；检修梯上的贴纸 `GEEK SQUARE AV` / `if it's too loud, tell Bao Tran. he won't fix it.`；The 502s 的传单（见"人"）；插头上 Rustam 的便利贴（见"人"） |

### B22 · Fe's Kitchen 门口（第二章 2-2b）

| 东西 | 字 / 内容 |
| --- | --- |
| 订了没吃成的午饭 | 靠窗那张桌子上 Asha 手写的订位卡：`RESERVED / for Human Compatibility Engineering Team / Wed Aug 29 · 12:00 / Launch Celebration Lunch · table for 6 / no chicken. please. —Asha`。日期比南门牌子上的 last workday 晚一天：所有人都以为 29 号才关园，agent 提前一天做完交接，零点就关了，没有通知谁。许遥进不去，隔着玻璃看。第四章日志和第五章 5-11 才解开 |
| 座位牌 | 订位卡旁边立着一张照片，只看得到背面：`D sits here. no excuses. —Asha`。就是评选板上不见了的那张第一名的照片。老季长什么样仍然没人知道 |
| 离园餐 | 露台桌上摞着六个晒褪了色的硬壳餐盒，`DEPARTURE MEAL · 1 of 1 · Chicken`，和许遥的补给箱同一种（回收餐盒，本来第二天会被无人机收走；园区关了就再没有无人机来收，所以十一年没烂）。日志 2035-08-29 07:31：`检测到 6 名前员工在 B22 门外。已派送离园餐 ×6（鸡肉）` |
| 宠物评选板 | 门边公告栏 `FE'S KITCHEN · PET OF THE YEAR 2031`（Mama Fe 办的最后一届）。第一名 `"D."` · dinosaur (infra) · entered by Asha，214 票，照片不见了；Fe 的猫 Adobo 61（`official taster. unpaid.`）；Kenji 的蜗牛 Latency 58（`still arriving.`）；Lan 的羊驼 Panic 47（`lives in Half Moon Bay. does not commute.`）；Mehmet 的鹦鹉 Echo 38（`repeats everything. loudly.`）；Julian 的狗 Mop 22（`knows everyone's name.`）；老季的乌龟 Dimitri 11 票，照片无聊，没有一句话。板上主人只写名，不算可以抄的名字。两个小游戏：把掉在柜底的六张照片按卡片上那句话钉回去；用剩下的贴纸补投一票，投给谁老季各有一句 |

### 老丹的院子

| 东西 | 字 / 内容 |
| --- | --- |
| 铭牌 | `DON'T FEED THE DINOSAUR.` / `He's here to remind us: the world changes faster than you think.` |
| 派对帽 | `HAPPY LAUNCH DAY`。最后一次上线（Human Voices）时戴上去的，"后来就没有上线这回事了，所以它一直戴着" |
| 火烈鸟 | 一只脖子上写着 `PROPERTY OF HCE`，一只肚子底下写着 `adopted by Paloma Ferreira. his name is Kevin.` |
| 台座背面 | 三十多年的新人签名。最上面是 `Yiming Chen 2035.8.24 ☺`，唯一的汉字是"沈岚"，最底下一层（要扒开土）有 `Dimitri V. 2004` |

### B23 一楼大厅（第三章起）

| 东西 | 字 / 内容 |
| --- | --- |
| 正门读卡器 | `READER OFFLINE · 03:12` / `FAIL-SAFE MODE · DOOR RELEASED`。7/4 凌晨 3:12 读卡器掉线，老季在网上看到；没风没雨，原因永远不交代（伪悬疑） |
| 海报 | `OUR MISSION: MAKE THE WORLD'S WORK OPTIONAL.` / `est. 1998 · mission accomplished 2031`；`ALL-HANDS · FRIDAYS 4:30` / `Hands optional since 2031.`；`THIS CAMPUS HAS GONE ___ DAYS WITHOUT PAGING A HUMAN` / `Previous record: 11. Be the reason this number goes up.`；`DON'T BE EXTINCT.` / `Reskilling workshops · Thursdays · B22` |
| Wi-Fi 告示 | `GUEST WI-FI` · password `ask-an-agent-nicely` / `Humans: 2 devices. Agents: please stop joining.` |
| 访客簿 | 最后几页是关园前来道别的人（`came to say bye to my desk`、`returning a stapler. finally.`）；第一次进大厅时老季会问起它（`a-lobby`） |
| 滑梯 | 二楼开口边的牌子 `EXPRESS · 2F → LOBBY` / `Feet first. Close your laptop.`。老季一次都没坐过（`a-slide`，见"下次"） |

### B23 二楼办公室（第三章起）

| 东西 | 字 / 内容 |
| --- | --- |
| 标语海报 | `Connecting the human and AIs` · `OUR MISSION, REVISED 2031`；`Organizing the world's tokens` / `and making them universally accessible and useful to agents`；`MOVE FAST WITH STABLE HARNESS` / `Clip in before you ship.`；`DON'T SLOP.`；`80% TIME` / `Four days a week on whatever you find interesting. The fifth day is optional too.` |
| 办公室里的告示 | `YOUR AGENT IS IN A MEETING so you don't have to be.` / `Go outside. This is not optional. (It is optional.)`；`Q3 2035 OKRs` · `final quarter` · `stretch goal!`；`DAILY STAND-UP` / `Updates are generated. Please look interested.`；`TAKE A BREAK` / `Your agent hasn't taken one since 2031. Don't be like your agent.`；绩效季 `You: MEETS EXPECTATIONS` / `Your agent: GREATLY EXCEEDS` / `Calibration is final. Calibration was done by agents.` |
| 会议室 | `Works On My Machine` / `Seats 6 humans or ∞ agents` / `BOOKED · sync-agent-41 · recurring · forever` |
| 走廊上的会议室门牌 | 办公室后墙外的走廊上三间会议室：`LAVA TREE`（B23-2-01，`Next: never (probably)`）、`FISHERMAN'S WHARF`（B23-2-02，seats 8，`Booked by 412 people`）、`404 · ROOM NOT FOUND`（B23-2-03，`You are here anyway`）；每块都写着 `AVAILABLE since 08/28/2035` / `Tap to book. Humans welcome.` |
| 会议室白板上没擦掉的字 | 三间会议室侧墙的白板。Lava Tree：`RETRO`，went well `+ the agents shipped it` / `+ nobody got paged` / `+ snacks`，went badly `- nobody knows what shipped` / `- the agents wrote this retro (it was very positive)`，`ACTION ITEMS 1. find an owner. must be human. 2. see 1`，框起来的 `DO NOT ERASE (since 2031)`。Fisherman's Wharf：`AGENDA 1. could this meeting have been a prompt? 2. yes 3. adjourn`，旁注 `ran 55 min over.`；`attendance` 画正字，humans 两道，agents 二十多道还没画完；角落 `who ordered the crab?` / `not us. we are in Mountain Park.`。404：`Q4 ROADMAP`，`idea → ??? → launch`，`ask the agents what ??? is` / `they said "it depends"`；`PARKING LOT - why do we still have a parking lot` / `- who booked this room. it is not on the map`；角落 `this meeting was not found.` |
| 茶水间 | `MICROKITCHEN HOUSE RULES` · `— Facilities (an agent)`；食堂菜单 `FE'S KITCHEN` / `B22 · this week`（一周五天都是鸡肉）；Camille 的马克杯 |
| 白板 | 架构图中间一个方块写着 `credits`，旁边画了一只恐龙；`1 DAY TO SHUTDOWN`（下面看得出改过的 12、7、5、3、2；停在 1，没人来得及改成 0）；`humans 40 → 22 → 11 → 5 → 6 ☺`（最后的 6 是 Yiming 来那天加的），`agents 4,000+`；三种笔迹：`tabs.` / `spaces.` / `the agents don't care. — the agents` |
| 六张桌子 | 草帽、鼓槌、游泳教材、坏键盘和生日卡、没撕塑封的工牌、一张收干净的桌子（见"人"）。隔板上的合影：六个人站在戴着派对帽的老丹前面，脸晒得看不清，只看得出谁高谁矮 |
| The Martian | 老季桌上坏键盘旁边的一本平装小说，Asha 送的，书脊没有折痕，书签在第 12 页，扉页 `D — he fixes everything himself. you'll like him. —Asha`。只能看，老季整个第三章不提。第五章说出火星以后他自己提起："结局是后来查的。他回来了。她买的是单程" |
| 打印机 | 卡着半张 `Credits — draft v3 · page 17`，Asha 和 Kenji 挨着；贴纸 `PAPER JAM? call Dmitry. no, the other one.` |
| Human Voices | 老季的组最后上线的产品：`Human Voices — Search for perspective from humans.`，搜索结果里专门找"真人说过的话"，2035 年 6 月 12 日上线，两个半月后园区关门；老季叫它"一个没人用的东西"。上线海报 `NEW IN LOGOOG SEARCH`，示例搜索 `is it worth learning to cook`，结果 `Mei T. · forum post · 2029 · 14 humans found this useful`，`built by 5 humans and 4,000 agents (the agents had notes)`，右下角 `poster by Kalani Akana`。白板上的 roadmap：`who asks: agents 99.7%`；`who answers: us, mostly`；`need more humans first`；`DO NOT ERASE`。老季打印的 dashboard `new human posts per day`，旁边手写 `they're asking about us. nobody's answering. —D`。T 恤和贴纸 `LAUNCH CREW '35 · I asked a human`；`ASK A HUMAN` |
| 蛋糕盒 | Olu 桌上系着棉线的蛋糕店纸盒 `CONGRATS ON LAUNCH! Human Voices 1.0`，有自己的 E：盒子是空的，纸盘上剩一点碎屑 |
| 书脊上的书名 | 两个书架共 72 个，全是英文，清单在 `src/world/OfficePropsFable.jsx` 的 `OFFICE_TITLES`。例：`The Mythical Agent-Month`、`Designing Data-Intensive Apologies`、`Working Effectively with Legacy Humans`、`SRE for the Last Six Humans`、`Compilers: The Dragon Was Laid Off`、`YAML: A Tragedy in Two Spaces`、`Moon OS 9 Administrator's Guide`、`How Logoog Worked`。和人对得上的几本：`Goat Husbandry, Vol. 1` / `Kubernetes Is a Goat`（Lan）、`Jazz Drumming After Hours`（Kenji）、`Cooking for Engineers`（Asha 的 TODO）、`Crape Myrtles of California`（密码） |
| 搬家纸箱 | 没人来取的白纸箱印着 `carryovan · moving humans out since 2031`，标签 `MOVE TO: TBD`，橙色贴纸 `0829`（搬家公司按原计划的最后一天贴的） |
| 备用工牌 | 门边挂钩上 Minseo Kwon 的 SPARE BADGE 和 Yiming 的工牌同款，照片的位置是老丹 |

### B23 楼梯间和地下室

| 东西 | 字 / 内容 |
| --- | --- |
| on-call 值班表 | 抬头 `HUMAN COMPATIBILITY ENGINEERING` / `HUMAN ESCALATION · 2035` / `primary: oncall-agent · humans paged only if it gives up`。最后一周 `Dimitri V. / Asha R.`，她的名字是划掉别人重写的（"最后一班不能让我一个人值"）；铅笔的 `+ shadow: Yiming ☺` |
| 保洁间 | 门牌 `CUSTODIAL`，钥匙在门框上面；门背面的排班表有四个名字（见"人"里的 Julian） |
| 机房告示 | `IN CASE OF FIRE`（`in that order`）；`← COLD AISLE` / `HOT AISLE →` / `HUMAN AISLE: there isn't one`；`UPTIME: 11 years` / `do NOT say it out loud (knock on rack)`；`coffee is not a drink, it's infrastructure` |
| 那台机器 | 屏保 `still here.`；显示器边框上老季的大写便签 `ssh dimitri@10.0.3.1`；对着它的那把调得很低的椅子 |

---

## 4. 机器里的

| 彩蛋 | 内容 |
| --- | --- |
| 机器名和密码 | `gw-credits-01`；密码提示 `what kind of tree is in the fountain?`（紫薇 / crape myrtle） |
| 七条 commit | `2a6b3c7 init: credits (by hand. no agents. on purpose)` … `c0ffee1` … `91cc4d0 scroll: slower. even slower` … `a77e01b add Yiming. three days counts` … `3f9a1c2 wip: finish tomorrow`；玩家的那条是 `a7c04d6` |
| scroll.js 的注释 | `written for a screen nobody will watch`；`ask D. he'll say "loop back, so it never crashes"`；`figure it out tomorrow.` |
| 日志里的 agent | `review-agent`、`oncall-agent`、`commit-agent`（"需要我帮你生成项目结构吗？""不用。手写"）、`offboarding-agent` |
| 零点那几行 | `交接已验证完成，比计划提前 24 小时` / `园区即刻关闭。感谢各位`，然后 `site BAYSIDE closed. site roster removed (4,316 people). 203,771 usernames remain reserved`：礼貌，准时，频道里一个人都没有 |
| 两份日志 | `hce.log`（2009–2035，老季组里的频道）和 `campus-watch.log`（2043 年起）。后一份里老季对第一任巡护员和 Ian 都说了 `明天见` |
| `/whois dimitri` | 他的地址在园区内网（`10.0.3.1`，和便签上 ssh 的地址是同一个），上线时间是 2043 年 3 月 18 日 |
| `/whois asha` | 随时可以试，没有提示：`No such nick`，`last seen: Tue Aug 28 2035 23:43 · #hce`。只是 IRC 的记录 |
| ranger-bot | 规则脚本，`!help` 里写明"遗址内不运行自主 agent"；在烟里也祝你度过愉快的一天（"我们写过它的祖宗"） |
| username 永不回收 | `yao` 永远已被占用；`Your username has been created. It will always be yours.` |
| Prismbook 里的隐藏文件 | `.ian_was_here`：上一任巡护员留的一句话 |

---

## 5. 名单里的

| 彩蛋 | 内容 |
| --- | --- |
| `Shuyang Lin  shuyang  2013` | 作者的名字在名单里。老季："这个我没印象。用户名倒是抢得早" |
| `Claude  claude  2026` | 名单最后一行，代替游戏的制作名单。老季："这行不是你加的吧""……算了。干活的都算" |
| `Sven，Chidi，Ruth` | 和老季同一辆班车来的，2004 年那一段四个人挨着；老季的名字加回去时就插在他们中间（"Ruth 要说我插队了"） |
| 手抄的名字没有用户名 | 外包的人和捡来的名字中间那一栏空着（`no username = nobody could find it`） |
| 右下角的 commit | 名单放完后屏幕右下角出现玩家自己写的那条 commit message |
| 名字页 | 标题画面的「名字 / Names」页就是成就：跨周目累计，没抄到的是空行；一个都没有时写着 `nobody yet.`；找全是 `68 / 68 · everyone you could find`（Shuyang Lin 和 Claude 在名单滚完时记上） |

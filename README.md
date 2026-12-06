# Last Commit · 可玩版 0.3

20 年后，所有生产工作都由 AI 完成，地球成了人类保护区。以前的工作场所被保留为遗址。
2046 年夏天，志愿看护人林遥在 Logoog Bayside Campus Historic Site（遗址 #A-0291，Mountain Park, CA）度过一个夏天，
在一台旧 Prismbook 上通过 IRC 和前员工老季聊天。五章，约 75 分钟。

## 运行

需要 Node.js 20 或更新版本。

```bash
npm install
npm run dev
```

打开终端里显示的地址（通常是 http://localhost:5173），在标题页选「新游戏」或「选择章节」。

- 电脑跑得卡：在网址后加 `?lite`（关掉后期效果）。
- 存档：每段剧情开头自动存，站的位置和拿到的东西每 3 秒存一次，标题页「继续」。
- `?test`：极简画面，给自动试玩脚本用。

## 操作

| 键 | 作用 |
| --- | --- |
| W A S D / 方向键 | 移动 |
| Shift | 跑 |
| 鼠标 | 环顾 |
| E | 查看 / 使用（提示里写「按住」的要按住） |
| E / Enter / 空格 / Esc / 点击 | 关闭弹出的文字 |
| B | 打开 Prismbook（只能开，不能合：打字时要用到 b） |
| Esc | Prismbook 开着时：合上 Prismbook。Prismbook 合着时：暂停菜单（浏览器会先放开鼠标） |
| Alt+1 / 2 / 3（Mac：⌥1 / 2 / 3；Ctrl+数字也可以） | Prismbook 里切换 IRC / 终端 / 笔记（也可以点上面的标签） |
| 数字键 1 2 3 | IRC 或终端里选回复 / 选项；屏幕上的二选一（Enter 不会替你选） |
| Enter | 发送（剧本台词会预先填好）；输入框为空时跳过等待；标题卡、蒙太奇里加快 |
| Tab | IRC 里补全昵称和 /命令；终端里补全命令和文件名；最后的提交里采用灰色的 `today` |
| M | 声音开 / 关 |

Prismbook 合着的时候你是离线的。Wi-Fi 只在修好的 AP 附近有，电量在 RV（修好太阳能板之后）和 B23 地下室充。

## 剧本

对白直接从 `docs/script/ch*.md` 读取（`src/story/parse.js` 解析代码块、选项和【可交互】）。
改剧本里的台词，游戏里就跟着变。格式要保持：代码块里一行一条 `<nick> 文本`，选项用 `> [A] ...`，分支用 `**[A]**` 加代码块，`**（回到主线）**` 回主线。

## 结构

- `src/palette.js` 整体色调（天空、雾、阳光、草、树的颜色）和太阳方向，调氛围先改这里
- `src/Effects.jsx` 后期效果：柔光、饱和度、对比度、色调映射、暗角
- `src/App.jsx` 画布和场景
- `src/game/` 游戏逻辑：`store.js` 状态、`director.js` 剧情工具（交互、弹窗、淡入淡出、时间跳跃）、`irc.js` 播放对白、`shell.js` 地下室那台机器的假终端和 git、`things.js` 所有可交互物件、`chapters/ch1-6.js` 每章流程（ch6.js 是第五章的后半段）
- `src/ui/` 标题页、HUD、Prismbook（IRC / 终端 / 笔记 / LDAP 开机）
- `src/world/Rooms.jsx` 室内：RV、B21 大厅、B23 二楼、B23 地下室（放在园区外很远的地方，用传送进出）
- `src/world/StoryProps.jsx` 南门和小巴、AP 盒子、倒掉的路灯、RV 车顶的线、植物导览牌、B23 通风口和地下室的门
- `src/Player.jsx` 第一人称移动、简单碰撞、便签交互检测
- `src/Atmosphere.jsx` 渐变天空、远山和金色草坡、远处天幕屋顶的建筑和露天剧场帐篷、雾、阳光、漂浮的尘埃
- `src/world/layout.js` 建筑、道路、道具的位置和碰撞体（改布局就改这里）
- `src/world/Buildings.jsx` B21–B25 办公楼（弧形金属屋顶、玻璃中庭、遮阳板、彩色楼梯塔、玻璃天桥）、藤蔓、坍塌的 B24
- `src/world/RV.jsx` 林遥住的 RV trailer 和旧停车场
- `src/world/Dino.jsx` 恐龙骨架老丹、底座、火烈鸟
- `src/world/Nature.jsx` 地面、道路、树（海岸活栎、红杉、悬铃木、黄连木、橄榄、少量加那利松、喷泉里的紫薇）、随风摆动的草、野花、落叶、石头
- `src/world/Props.jsx` 园区标牌、喷泉、长椅、路灯、遗留物、便签
- `src/world/textures.js` 程序生成的贴图（草地、混凝土、墙面、藤蔓、标牌）

所有模型都直接用 Three.js / React Three Fiber 代码建，不用 Blender。

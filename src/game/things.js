// Everything on campus the player can look at. Text comes from the script where it
// has it; chapters add onUse handlers or wait on ids with waitUse().
import { G } from './store.js'
import { thing, things, teleport, popup, fade, closeUp, isActive, use } from './director.js'
import { on, player, waitFor, sleep } from './events.js'
import { PET_KEYS } from '../world/feTextures.js'
import { block, examine, examineAfter, examineNarr, miniGame } from '../story/script.js'
import { B23_F1, deskShift, FE_KITCHEN as CAFE, DINO, DOORS, GATE, NOTE, ROOMS, RV } from '../world/layout.js'
import { SLIDE_LAND, slidePath } from './b23.js'
import { rp } from '../world/Rooms.jsx'
import { sfx } from './audio.js'
import { SSH_NOTE } from './shell.js'
import { B23_STAIRS, FALLEN_LAMP, PLANT_SIGN } from '../world/StoryProps.jsx'
import { HISTORIC_SIGN } from '../world/HistoricSignFable.jsx'
import { MARTIAN } from '../world/OfficeHallFable.jsx'
import { EGG_SPOTS } from '../world/layout.js'
const BILLBOARD = { x: -110, z: 55, w: 56, h: 30.8, foot: 14 } // = BillboardFable.jsx BILLBOARD (not imported: that file pulls in the renderer)
import { EGGS, EGG_PROMPTS, gain, gotLine } from './names.js'
import { PLAZA_SCREEN } from '../world/PlazaScreenFable.jsx'
import { SUPPLY_BOX } from '../world/SupplyDrone.jsx'
import { boxHere, boxLabel, boxOpen, deliveryKey, openedLabel } from './supply.js'
import { heightAt } from '../world/terrain.js'

// which kind of door sits between outside and each interior
const DOOR_KIND = { rv: 'rv', b23f1: 'glass', office: 'glass', basement: 'metal' }

// 3-5 / 4-1 the shelter night: the basement door stays shut (user 12-14)
const SHELTER_STAY = '烟太大，外面又黑。明天白天再说吧。'

// the slide ride (3-lobby): Prismbook shut, ~4 s down the open spiral on a keyed camera path, then
// standing on the lobby mat. flags.slid = when (Dimitri's a-slide line waits for it)
export async function slideDown() {
  const s = G()
  if (s.lid) s.set({ lid: false })
  sfx('pickup')
  const path = slidePath()
  G().set({ frozen: true, shot: { pos: null, look: null, path } })
  await sleep(path[path.length - 1][0] * 1000 + 150)
  G().set({ where: 'b23f1', floorY: ROOMS.b23f1.y, shot: null, frozen: false, teleport: { pos: [SLIDE_LAND.x, SLIDE_LAND.z], yaw: SLIDE_LAND.yaw } })
  G().set({ flags: { ...G().flags, slid: Date.now() } })
}

export async function enterRoom(where, pos, yaw) {
  sfx('door', DOOR_KIND[where === 'outside' ? G().where : where])
  await fade(1, 350)
  G().set({ floorY: ROOMS[where]?.y || 0, sitting: false, lying: false })
  teleport(where, pos, yaw)
  await new Promise((r) => setTimeout(r, 80))
  // first time in the RV: look at the Prismbook on the table
  if (where === 'rv' && !G().hasPrism) G().set({ face: { at: things.get('rvprism').pos, stand: null, n: Math.random() } })
  await fade(0, 450)
}

export function exitRoom(where) {
  const [x, z, yaw] = ROOMS[where].exit
  return enterRoom('outside', [x, z], yaw)
}

// 5-14a: the key on the frame, the closet door, the schedule on its back (Julian Morales)
export async function openCloset() {
  const first = !G().flags.closetOpen
  G().flag('closetOpen')
  const got = gain(['Julian Morales', 'Esperanza Ruiz', 'Min-jun Oh', 'Deshawn Carter'], '保洁间门背面的排班表')
  const lead = first ? examineNarr('5-14a', '保洁间的门（第五章）') : []
  await closeUp('custodial', { title: '保洁排班表', lead, after: got ? [gotLine(got)] : [] })
}

export function registerThings() {
  // ---- chapter 1 route ----
  // the brown historic-site sign inside the south gate (script 13f572c 1-1, optional, no name): its art up close
  thing({ id: 'historicsign', pos: [HISTORIC_SIGN.x + Math.sin(HISTORIC_SIGN.yaw) * 0.05, 1.35, HISTORIC_SIGN.z + Math.cos(HISTORIC_SIGN.yaw) * 0.05],
    normal: [Math.sin(HISTORIC_SIGN.yaw), Math.cos(HISTORIC_SIGN.yaw)], yaw: HISTORIC_SIGN.yaw, size: [2.5, 1.5, 0.15], range: 3, prompt: '看遗址牌',
    art: 'historicSign', lead: () => examineNarr('1-1', '看遗址牌') })
  thing({ id: 'booth', pos: [GATE.x + 3.28, 1.75, GATE.z + 1.05], range: 2.5, stand: [GATE.x + 2.05, GATE.z + 1.05], prompt: '看门卫亭', art: 'boothNotice', lead: '窗玻璃上贴着一张褪色的 A4 纸：' })
  thing({ id: 'graffiti', pos: [GATE.x + 4.4, 1.25, GATE.z + 1.7], range: 4, prompt: '看涂鸦', text: ['门卫亭侧面喷着橙色的漆：RV，一个往西的箭头。', '漆还挺新。大概是上一任看护人喷的。'] })
  // each face is its own thing (user 12-09: E at the back read the front): the front faces the gate (+z),
  // the back still carries the previous tenant's sign (Props.jsx Sign, art 'moonMacro')
  thing({ id: 'sign', pos: [0, 1.1, 14.5], normal: [0, 1], size: [3.2, 1.4, 0.2], range: 3.2, prompt: '看立牌', text: () => examine('1-2', '看立牌') })
  thing({
    id: 'signback', pos: [0, 1.1, 13.5], normal: [0, -1], size: [3.2, 1.4, 0.2], range: 3.2, prompt: '看立牌背面',
    art: 'moonMacro', lead: () => examineNarr('1-2', '看立牌背面'),
  })
  thing({ id: 'o', pos: [2.4, 0.2, 16.2], range: 2.2, prompt: '看地上的 o', text: () => examine('1-2', '看地上的 o') })
  thing({
    id: 'note', pos: NOTE.position, range: 2.2, prompt: '阅读便签',
    onUse: async () => {
      // script exception: Ian's note is read in the game's language (the art's lines are squiggles)
      await popup(block('1-3').split('\n'), null, 'note')
      if (G().flags.noteRead) await popup(examine('1-3', '再看一遍'))
      G().flag('noteRead')
      // Ian C. signs the note; it's recorded at first boot, once there's a Prismbook (ch1 1-5)
    },
  })
  thing({ id: 'tree', pos: [0, 2.2, 0], range: 4.5, prompt: '看树', text: () => examine('1-6', '看树') })
  thing({ id: 'coins', pos: [0.8, 0.3, 1.6], range: 3.5, prompt: '看硬币', text: () => examine('1-6', '看硬币') })
  // B21 stays shut all game (user 12-14): its lobby moved into B23's ground floor
  thing({
    id: 'b21door', pos: DOORS.b21, range: 3, door: true, face: false, prompt: '推门',
    onUse: () => {
      // user 12-15 (card): a plain locked door, not one that opens a crack onto a shelf
      sfx('locked')
      return popup(['门锁着，推不动。', '透过玻璃能看到大厅：前台，一排倒下的展示架。'])
    },
  })
  // The Geek Square screen on its gantry at the plaza's north entrance (PlazaScreenFable.jsx), faces south
  const SC = PLAZA_SCREEN
  thing({ id: 'b21screen', pos: [SC.x, 7.2, SC.z + 0.1], range: 12, prompt: '看大屏幕', when: (s) => s.chapter < 6 && player.z > SC.z + 4, text: () => examine('1-7', '看大屏幕') }) // not from under it at B23's door (r26)
  // the whole screen, any side (Shuyang 12-10: the objective says the big screen, the back alone was hard to hit):
  // the box is the casing (cheeks to the columns, chin to lid, picture to the catwalk), reach 10 m;
  // door: the columns sit inside the box and must not hide it from the side
  thing({ id: 'screenback', pos: [SC.x, 7.0, SC.z - 0.58], size: [9.1, 5.5, 1.4], door: true, range: 10, sky: true, /* sky: right under it, looking up is enough (EN run 12-14: 160 actions under the screen) */ lookAt: [SC.x + 3.0, 5.7, SC.z - 0.3], prompt: '看大屏', when: (s) => s.chapter === 6 && !s.flags.screenPanel, text: () => examine('5-16', '大屏背面 / 那格空位') })
  thing({ id: 'screenpanel', pos: [SC.x + 3.45, 0.6, SC.z - 0.9], range: 2.6, prompt: '看那块灯板', when: (s) => s.chapter === 6 && !!s.flags.screenBack && !s.flags.screenPanel, text: ['一块拆下来的 LED 灯板，面朝下靠在立柱上，落满了灰。'] })
  thing({ id: 'screenplug', pos: [SC.x + 5.1, 0.4, SC.z + 1.35], range: 2.4, size: [0.8, 0.8, 0.8], door: true, easy: true, /* zh blind run 12-15: hard to find */ /* EN run: the service box hid it unless looking very low */ prompt: '看插头', when: (s) => s.chapter === 6 && !!s.flags.screenPanel && !s.flags.screenPlugged, text: () => ['插头上贴着一张便利贴，字迹被晒得发白：', block('5-17', 0)] })
  thing({ id: 'screenbreaker', pos: [SC.x + 4.85, 1.4, SC.z - 0.1], range: 2.4, prompt: '看 SCREEN SERVICE 柜', when: (s) => s.chapter === 6 && !!(s.flags.screenPlugged || s.flags.screenBreaker || s.flags.screenOn), /* not before the plug (EN run: read as the next step) */ text: (s) => (s.flags.screenOn || s.flags.screenBreaker ? ['配电板上 PLAZA SCREEN 那一路的灯是绿的。'] : ['柜门没锁。配电板上，PLAZA SCREEN 那一路的闸是拉下来的。']) })
  thing({ id: 'fountainrim', pos: [0, 0.5, -2.75], range: 3.2, stand: [0, -3.2], lookAt: [SC.x, 7.2, SC.z], prompt: '坐下', when: (s) => s.chapter === 6 && s.flags.screenOn, text: [] })
  // 2-6f: the FOX CROSSING sign on the north walk (FoxFable.jsx FOX_SIGN)
  thing({ id: 'foxsign', pos: [3.0, 1.2, -19.5], range: 2.6, prompt: '看小牌子', art: 'foxCrossing', after: () => examineNarr('2-6f', '小牌子') })
  // 5-12: the first night sky since the smoke, from the top of the B23 east stairs
  thing({ id: 'lookup', pos: [19.8, 1.7, -41.5], range: 3.5, sky: true, face: false, prompt: '抬头', when: (s) => s.chapter === 5 && !!s.flags.skyCue, text: [] }) // only while 5-12 waits for it (user 12-11: it came back on the way up to the screen)
  // the custodial closet (script 42ad699): a narrow key-locked door next to the on-call sheet. Locked from
  // ch2 on; on 8/2 Dimitri says the key is on the frame (flags.closetKey), and the schedule is inside the door
  // the door is in the stairwell's end wall beside the basement door (visuals b576d77, StairwellFable CLOSET)
  thing({ id: 'custodial', pos: [20.1, -0.75, -47.2], size: [0.9, 1.7, 0.6], range: 1.8, normal: [0, 1], door: true,
    prompt: (s) => (s.flags.closetOpen ? '看保洁排班表' : s.flags.closetKey ? '打开保洁间' : '看那扇小门'), when: (s) => s.chapter >= 2,
    onUse: () => (G().flags.closetKey || G().flags.closetOpen ? openCloset() : (sfx('locked'), popup(['锁着。是钥匙锁，不刷卡。']))) })
  thing({
    id: 'plantsign', pos: [PLANT_SIGN.x, PLANT_SIGN.y ?? 0.32, PLANT_SIGN.z], range: 2.4, prompt: '看植物导览牌',
    text: (s) => (s.flags.vinesCleared ? block('4-2', 0).split('\n') : examine('1-6', '喷泉边的植物导览牌')),
  })

  // ---- the RV ----
  thing({ id: 'rvdoor', pos: DOORS.rv, range: 3, size: [0.6, 2.2, 1.3], door: true, face: false, /* the whole door (EN blind run: needed ~1 m and an angle) */ prompt: '进 RV', onUse: () => enterRoom('rv', [ROOMS.rv.x + 0.5, ROOMS.rv.z + 0.6], 90) })
  // ch1 1-9a: the day's supply box the drone left by the RV door. After day one the dish rotates
  // through the md 【每天的菜单】 table: row = days since 6/15 mod 8 (6/21 kung pao, 8/2 Caesar)
  const menuFill = (lines, s) => {
    const rows = miniGame('1-9a', '【每天的菜单】').rows
    if (!rows.length || !lines.some((l) => l.includes('{'))) return lines
    const d = deliveryKey(s) || s.date || '2046-06-15'
    const n = Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse('2046-06-15T12:00:00Z')) / 864e5)
    const r = rows[((n % rows.length) + rows.length) % rows.length]
    const v = { 菜: r.key, 水果: r.cells[0]?.[0] ?? '', 盒盖: r.cells[1]?.[0] ?? '' }
    return lines.map((l) => l.replace(/\{(菜|水果|盒盖)\}/g, (_, k) => v[k]))
  }
  {
    const p = [SUPPLY_BOX[0], heightAt(SUPPLY_BOX[0], SUPPLY_BOX[1]) + 0.25, SUPPLY_BOX[1]]
    const box = { pos: p, range: 2.2, size: [0.7, 0.5, 0.7] }
    thing({ id: 'supplybox', ...box, prompt: '打开补给箱', when: (s) => boxHere(s) && !boxOpen(s), onUse: async () => { sfx('pickup'); G().set({ flags: { ...G().flags, supplyOpen: true, supplyOpenKey: deliveryKey(G()) } }); await popup(menuFill(examine('1-9a', boxLabel(G())), G())) } })
    thing({ id: 'supplyboxopen', ...box, prompt: '看补给箱', when: (s) => boxHere(s) && boxOpen(s), text: (s) => menuFill(examine('1-9a', openedLabel(s)), s) })
  }
  thing({ id: 'rvexit', where: 'rv', pos: rp('rv', 1.05, 1.0, 0), range: 1.8, size: [0.4, 2.0, 1.0], /* door height: no looking down to leave */ prompt: '出去', onUse: () => exitRoom('rv') })
  thing({ id: 'rvbed', where: 'rv', pos: rp('rv', -0.65, 0.6, -2.3), range: 3, prompt: '坐下', text: ['一张单人床，叠着一条条纹毯子。'] })
  // drawers slide open (RVDrawers in RoomsFable.jsx reads the flags); a second use shuts them
  // `open` = where the pulled-out drawer's front panel is, so 关上 is aimed at the front and what lies
  // inside (the ranger log) stays reachable (user 12-07: the log hid the open table drawer)
  const drawer = (id, flag, x, y, z, lines, open) => {
    thing({ id, where: 'rv', pos: rp('rv', x, y, z), range: 1.6, prompt: '拉开抽屉', when: (s) => !s.flags[flag], onUse: async () => { sfx('pickup'); G().flag(flag); await popup(lines) } })
    thing({ id: id + '_shut', where: 'rv', pos: rp('rv', ...(open || [x, y, z])), ...(open ? { size: [0.1, 0.18, 0.52] } : {}), range: 1.6, prompt: '关上抽屉', when: (s) => !!s.flags[flag], onUse: () => { sfx('pickup'); G().flag(flag, false) } })
  }
  drawer('rvdrawer', 'rvDrawer', -0.05, 0.6, 0.1, ['几卷电工胶带，一把螺丝刀，一包没开封的电池（型号不对）。'], [0.23, 0.6, 0.1])
  // the tape can be taken whenever the drawer is opened (testers saw it first and couldn't take it)
  things.get('rvdrawer').onUse = async () => {
    sfx('pickup')
    G().flag('rvDrawer')
    if (G().flags.tapeTaken) return popup(['一把螺丝刀，一包没开封的电池（型号不对），还剩几卷电工胶带。'])
    G().flag('tapeTaken')
    await popup(['几卷电工胶带，一把螺丝刀，一包没开封的电池（型号不对）。', '拿了一卷电工胶带。'])
  }
  drawer('rvbench1', 'rvBenchA', -0.1, 0.3, -3.15, ['一条叠好的条纹毯子，一个备用枕套。有樟脑丸的味道。'])
  drawer('rvbench2', 'rvBenchB', -0.1, 0.3, -2.3, ['几个罐头，两桶泡面，一口露营锅。罐头的保质期还有很多年。'])
  drawer('rvbench3', 'rvBenchC', -0.1, 0.3, -1.45, ['一支手电筒，一副扑克牌，一本翻旧了的平装书，一卷橙色的绳子。', '上一任看护人留下的。'])
  thing({ id: 'rvvest', where: 'rv', pos: rp('rv', 1.0, 1.45, 1.0), range: 1.6, prompt: '看背心', art: 'vest', lead: '一件卡其色的巡护员背心。胸口的布章上绣着：' })
  thing({ id: 'rvprism', where: 'rv', pos: rp('rv', -0.6, 0.8, 0.1), range: 1.6, prompt: '拿起 Prismbook', when: (s) => !s.hasPrism })
  thing({
    id: 'ladder', pos: DOORS.rvLadder, range: 2.4, prompt: '爬上车顶',
    onUse: async () => {
      sfx('ladder')
      await fade(1, 300)
      G().set({ floorY: 3.45, where: 'roof', teleport: { pos: [-44.9, 22.9], yaw: 180 } })
      await fade(0, 400)
    },
  })
  thing({
    id: 'ladderdown', where: 'roof', pos: [-44.8, 4.55, 22.2], range: 2.8, size: [1.6, 1.6, 1.2], face: false, easy: true, prompt: '下去',
    onUse: async () => {
      sfx('ladder')
      await fade(1, 300)
      G().set({ floorY: 0, where: 'outside', teleport: { pos: [-44.8, 19.7], yaw: 0 } })
      await fade(0, 400)
    },
  })
  // ch1 roof repair, in any order (ch1.js solarRepair only tracks the flags)
  const fixing = (s) => s.chapter === 1 && !s.flags.cableFixed
  thing({ id: 'panel', where: 'roof', pos: [RV.x - 0.06, 3.75, RV.z - 0.8], range: 2.8,
    prompt: (s) => (s.chapter === 1 && !s.flags.panelClean ? '擦掉灰' : '看太阳能板'),
    onUse: async () => {
      const s = G()
      if (s.chapter === 1 && !s.flags.panelClean) {
        sfx('pickup')
        G().flag('panelClean')
        if (s.flags.cableFixed) { G().set({ charging: true }); return popup(['用袖子把灰和叶子擦掉了。', '车里，Prismbook 侧面的小灯亮起橙色。']) }
        return popup(['用袖子把灰和叶子擦掉了。', '太阳能板擦干净了，能照见天上的云。'])
      }
      return popup(s.flags.panelClean || s.chapter > 1 ? ['太阳能板擦干净了，能照见天上的云。'] : ['太阳能板上积了一层灰和几片叶子。'])
    } })
  thing({ id: 'wire', where: 'roof', pos: [RV.x + 0.75, 3.7, RV.z + 2.1], range: 2.5, size: [0.9, 1.3, 0.9], // EN blind run: needed looking straight down
    prompt: (s) => (fixing(s) && s.flags.tapeTaken ? '用胶带把线接上' : '看线头'),
    onUse: async () => {
      const s = G()
      if (!fixing(s)) return popup(['接头缠着一圈电工胶带。'])
      if (s.flags.tapeTaken) {
        sfx('pickup')
        G().flag('wireSeen')
        G().flag('cableFixed')
        if (!s.flags.panelClean) return popup(['线接上了。', '板子上还盖着灰，没什么电。'])
        G().set({ charging: true })
        return popup(['线接上了。', '车里，Prismbook 侧面的小灯亮起橙色。'])
      }
      G().flag('wireSeen')
      return popup(['线头断了，铜丝露在外面。', '得找点东西把它缠上。'])
    } })

  // ---- chapter 2: the AP on the B22 path ----
  // ---- ch2 2-2b: Fe's Kitchen, the B22 front door (script 12-12). Yao never gets in: all through glass.
  const cafe = (s) => s.chapter >= 2
  // the last line ("the photo isn't here") only while the board has left the photo question open
  const photoOpen = (s) => !!s.flags.talkBoard && !s.flags.photoFound
  thing({ id: 'cafetable', pos: CAFE.table, size: [1.1, 0.9, 1.1], range: 2.4, prompt: '看露台桌', when: cafe,
    onUse: async () => {
      const lines = examine('2-2b', '露台桌')
      await popup(photoOpen(G()) ? lines : lines.slice(0, -1))
      G().flag('tableSeen')
    } })
  // the card stands on a table behind the glass: once the door has been looked at, the door itself
  // offers it (aiming at a low card through a big door was fiddly); the card can also be aimed at
  const doorSeen = (s) => Object.keys(s.flags).some((k) => /^used_\d+_cafe(door|card)$/.test(k))
  const readCard = async () => {
    const after = examineAfter('2-2b', '凑近玻璃看卡片')
    // the card itself, then the photo's back beside it (user 12-13: the real card, not re-typed)
    await closeUp('feReserved', { after: after.slice(0, 1) })
    if (after.length > 1) await closeUp('fePhotoBack', { after: after.slice(1) })
    G().flag('cardRead')
  }
  thing({
    id: 'cafedoor', pos: [CAFE.door[0], CAFE.door[1], CAFE.door[2] - 0.5], normal: [-1, 0], size: [3.2, 2.2, 0.2] /* zh run 12-15: the glass runs on south to z -15.6 */, door: true, range: 2.6, when: cafe,
    prompt: (s) => (doorSeen(s) ? '凑近玻璃看卡片' : '看玻璃门'),
    onUse: async () => (doorSeen(G()) ? readCard() : popup(examine('2-2b', '玻璃门'))),
  })
  thing({ id: 'cafecard', pos: CAFE.card, normal: [-1, 0], size: [0.6, 0.6, 0.2], door: true, range: 2.6, prompt: '凑近玻璃看卡片', when: (s) => cafe(s) && doorSeen(s), onUse: readCard })
  // the pet board (script 59c090b): two small games. 对号入座: the six photos have dropped to the bottom
  // of the case; pin each back on its card by the tagline (wrong ones slide back, no limit). Then one
  // leftover sticker to vote with; Dimitri answers it in the board talk.
  // The world reads flags.petPin_<key> (adobo latency panic echo mop dimitri: the print hangs on its card)
  // and flags.petVote ('d' or a key: the sticker dot); petVoted = the vote was cast or skipped.
  const choose = (question, options) => new Promise((resolve) => G().set({ pick: { question, options, resolve: (k) => { G().set({ pick: null }); resolve(k) } } }))
  const boardCards = () => {
    // from the board block: '1  "D." · dinosaur (infra) · …  214' then the tagline on the next line
    const rows = block('2-2b', 1).split('\n')
    const out = []
    rows.forEach((l, i) => {
      const m = l.match(/^\d+\s+"?([^"·]+?)"?\s+·/)
      if (!m) return
      const next = rows[i + 1] || ''
      const tag = /^\s{2,}\S/.test(next) && !/^\d/.test(next.trim()) ? next.trim() : ''
      out.push({ key: m[1].trim(), label: tag ? `${m[1].trim()} · ${tag}` : m[1].trim() })
    })
    // zh game: the options in Chinese, from the script's 【卡片的中文选项】 table (the cards stay English)
    if (G().lang !== 'en') {
      const zhRows = miniGame('2-2b', '【卡片的中文选项】', { zh: true }).rows
      for (const c of out) {
        const r = zhRows.find((x) => x.key === c.key)
        if (r?.cells[0]?.[0]) c.label = r.cells[0][0]
      }
    }
    return out
  }
  // photo labels from the zh table (the en file has no table; en.js translates the labels)
  const petPhotos = () => miniGame('2-2b', '【小游戏 · 对号入座】', { zh: true }).table
    .map(([label, clue]) => ({ label, key: (clue.match(/`([^`]+)`/) || [])[1] }))
    .filter((p) => p.key)
  const petKey = (k) => k.replace(/\W/g, '').toLowerCase() // 'D.' → 'd'
  const pinKey = (k) => 'petPin_' + k.toLowerCase()
  const showPhoto = async (key, named = true) => {
    // while pinning, no caption: the name is the answer
    G().set({ popup: { lines: [], style: 'photo', cg: 'pet-' + key.toLowerCase(), title: named ? key : null } })
    await waitFor('popupClosed')
  }
  async function pinGame() {
    // user 12-13: each photo comes up with its text, then "which one?" with the cards; a wrong card
    // says so and asks again for the same photo
    const mg = miniGame('2-2b', '【小游戏 · 对号入座】')
    const wrong = (mg.text.match(/一行字：`([^`]+)`/) || [])[1] || (mg.quotes.length > 1 ? mg.quotes[0] : '不是这张喔')
    const cards = boardCards()
    const queue = petPhotos().filter((p) => !G().flags[pinKey(p.key)])
    let note = null
    while (queue.length) {
      const ph = queue[0]
      const open = cards.filter((c) => !G().flags[pinKey(c.key)])
      const ask = (extra) => new Promise((resolve) => G().set({ pick: { board: true, note, question: '是哪个呢？', cg: 'pet-' + ph.key.toLowerCase(), caption: ph.label, options: [...open.map((c) => c.label), '先不弄了'], resolve: (k) => resolve(k), ...extra } }))
      const j = await ask()
      if (j >= open.length) { G().set({ pick: null }); return false }
      queue.shift()
      if (open[j].key === ph.key) {
        // user 12-13: the whole board stays up; the print drops onto its card before the next one
        G().flag(pinKey(ph.key))
        G().set({ petPinned: ph.key.toLowerCase(), pick: { ...G().pick, cg: null, caption: null, note: null, question: '', options: [], resolve: () => {} } })
        await sleep(queue.length ? 1300 : 1700)
        G().set({ petPinned: null })
        note = null
      } else {
        // user 12-13: the photo is pressed onto the wrong card, the pin doesn't take, it drops off;
        // then "不是这张喔" and the same photo again
        const slot = PET_KEYS.indexOf(petKey(open[j].key))
        G().set({ petFail: { key: ph.key.toLowerCase(), slot, msg: wrong }, pick: { ...G().pick, cg: null, caption: null, note: null, question: '', options: [], resolve: () => {} } })
        await sleep(1500)
        G().set({ petFail: null })
        queue.unshift(ph)
        note = wrong
      }
    }
    G().set({ pick: null })
    const done = mg.quotes[mg.quotes.length - 1]
    if (done) await popup([done])
    return true
  }
  async function voteGame() {
    const mg = miniGame('2-2b', '【小游戏 · 补投一票】')
    const hint = (mg.text.match(/提示：`([^`]+)`/) || [])[1] || mg.quotes[0] || '还剩一张贴纸。'
    const keys = mg.rows.map((r) => r.key)
    // the board stays behind the vote too; the sticker flies onto the chosen card (user 12-13)
    const i = await new Promise((resolve) => G().set({ pick: { board: true, question: hint, options: [...keys, '不投'], resolve } }))
    if (i < keys.length) {
      G().flag('petVote', petKey(keys[i]))
      G().set({ petVoteFresh: true, pick: { board: true, question: '', options: [], resolve: () => {} } })
      await sleep(1600)
      G().set({ petVoteFresh: false })
    }
    G().set({ pick: null })
    G().flag('petVoted')
  }
  thing({
    id: 'petboard', pos: CAFE.board, normal: [-1, 0], size: [1.3, 1.0, 0.2], range: 2.6, prompt: '看公告栏', when: cafe,
    onUse: async () => {
      if (!G().flags.boardRead) {
        await closeUp('petBoard', { after: examineAfter('2-2b', '门边的公告栏') })
        // zh blind run 12-15: "食堂门口的板子" stayed up over the board's own menus
        const obj = G().objective
        G().set({ objective: '' })
        const back = () => { if (!G().objective) G().set({ objective: obj }) }
        if (!(await pinGame())) return back()
        if (!G().flags.petVoted) await voteGame()
        G().flag('boardRead')
        return back()
      }
      // read before: the photos are back up, look at any of them
      const photos = petPhotos()
      while (true) {
        const i = await choose('看看照片？', [...photos.map((p) => p.key), '不看了'])
        if (i >= photos.length) break
        await showPhoto(photos[i].key)
      }
    },
  })
  thing({ id: 'ap22', pos: [17.1, 1.2, -3.6], range: 2.2, prompt: '看保险丝盒', text: (s) => (s.aps.b22 === 'on' ? ['小盒子的灯是绿的。'] : ['杆子中段有一个灰色的小盒子，指示灯是灭的。']) })
  // the fuse can be taken before the broken box was opened (Shuyang 12-06: no fixed order)
  // the whole fallen pole is the target (user 12-07: hard to hit): a 5 m box along it (StoryProps FALLEN_LAMP)
  thing({ id: 'fallenfuse', pos: [FALLEN_LAMP.x + Math.sin(FALLEN_LAMP.rot) * 2.2, 0.3, FALLEN_LAMP.z + Math.cos(FALLEN_LAMP.rot) * 2.2], yaw: FALLEN_LAMP.rot, size: [0.5, 0.55, 5.2], range: 3, prompt: (s) => (s.chapter === 2 && !s.flags.fuseTaken && s.aps.b22 !== 'on' ? '拆下保险丝' : '看倒掉的路灯'),
    onUse: async () => {
      const s = G()
      if (s.chapter !== 2 || s.flags.fuseTaken || s.aps.b22 === 'on') return popup(['一根倒掉的路灯。杆子底部有个检修口。'])
      G().flag('fuseTaken')
      await popup(['倒掉的路灯，杆子底部的检修口里，保险丝是好的。拆下来了。'])
    } })

  // ---- the dinosaur ----
  thing({ id: 'dino', pos: [DINO.x, 3.5, DINO.z], range: 7, prompt: '看骨架', text: () => examine('2-3', '看骨架') })
  thing({ id: 'hat', pos: [DINO.x - 3.5, 5.8, DINO.z], range: 7, prompt: '看派对帽', text: () => examine('2-3', '看派对帽') })
  thing({ id: 'flamingo', pos: [DINO.x + 1.5, 0.5, DINO.z + 2.8], range: 2.6, prompt: '看火烈鸟', text: () => examine('2-3', '看火烈鸟') })
  thing({
    id: 'flamingoUp', pos: [DINO.x - 1.5, 0.15, DINO.z + 2.6], range: 2.2, prompt: '扶起倒下的火烈鸟', when: (s) => !s.flags.flamingoUp,
    onUse: async () => {
      await popup(examine('2-3', '扶起倒下的火烈鸟'))
      G().flag('flamingoUp')
    },
  })
  thing({ id: 'plaque', pos: [DINO.x - 3.6, 0.9, DINO.z], range: 2.4, stand: [DINO.x - 5.0, DINO.z], prompt: '看台座正面的铭牌', onUse: () => closeUp('plaque') }) // no title: the name 老丹 comes from Dimitri later (EN run 12-14)
  thing({
    id: 'signatures', pos: [DINO.x + 3.3, 0.8, DINO.z], range: 2.6, stand: [DINO.x + 5.1, DINO.z], prompt: '看台座背面',
    onUse: async () => {
      const names = block('2-3', 1).split('\n').filter(Boolean)
      // the text ends on "能读清的只有几个：", so the names follow right there
      await popup([...examine('2-3', '台座背面'), '', ...names.map((n) => '  ' + n)])
      if (!G().flags.dinoNames) {
        const got = gain(names, '恐龙的台座')
        G().flag('dinoNames')
        if (got) await popup([gotLine(got)])
      }
    },
  })

  // ---- B23 ----
  thing({ id: 'crack', pos: [11.6, 2.2, -49.1], range: 5.5, normal: [0, -1], size: [2.6, 3.8, 0.8], /* EN run 12-14: only hit from 2 m back looking up; the box now runs from the ground up the crack */ lookAt: [11.6, 2.6, -49], stand: [11.6, -53], prompt: '看裂缝', when: (s) => s.chapter === 2, text: ['墙上一道裂缝，从二楼窗台斜着往下走。'] })
  thing({ id: 'vent', pos: [12.3, 0.5, -49.2], range: 2.8, lookAt: [12.3, 0.5, -49], stand: [12.3, -51], prompt: '看通风窗', text: ['一个通风口。里面有风在往外吹，暖的。', '旁边一盏小绿灯，一闪一闪。'] })
  thing({ id: 'northbench', pos: [9.5, 0.6, -52], range: 2.2, prompt: '坐下', text: ['一张长椅，正对着 B23 的北墙。'] })
  thing({
    id: 'b23stairs', pos: [B23_STAIRS.x + 0.35, -0.4, B23_STAIRS.z], range: 2.4, door: true, face: false, prompt: (st) => (st.flags.badged ? '进去' : st.flags.basementOpen ? '开门' : '看门'), // user 12-14: unlocked = go in
    // 3-5 (Shuyang 12-07): the door only opens after the Prismbook is held to the reader, every time
    onUse: () => {
      const f = G().flags
      if (!f.basementOpen) return (sfx('locked'), popup(examine('2-7', '门')))
      if (!f.badged) return (sfx('locked'), popup(['门锁着。旁边读卡器的屏幕亮着，黄色：', 'HOLD DEVICE TO READER']))
      G().flag('badged', false)
      return enterRoom('basement', [ROOMS.basement.x + 5.4, ROOMS.basement.z + 2.6], 90)
    },
  })
  thing({
    id: 'reader', pos: [B23_STAIRS.x + 0.4, -0.3, B23_STAIRS.z - 0.9], range: 1.8, aim: 0.85, normal: [1, 0],
    prompt: (st) => (st.flags.basementOpen ? (st.flags.badged ? '看读卡器' : '把 Prismbook 贴上去') : '看读卡器'),
    onUse: async () => {
      const s = G()
      if (!s.flags.basementOpen) return popup(examine('2-7', '读卡器'))
      if (s.flags.badged) return popup(['读卡器亮着绿灯。屏幕上一行字：', `TEMP ACCESS · ${s.nick} · UNTIL 08/31`])
      // a flat Prismbook can't badge (EN retest 12-14c: the door opened at 0%)
      if (s.flat || !s.prismOn) return (sfx('locked'), popup(['把 Prismbook 贴上去。读卡器没反应。', 'Prismbook 没电了。']))
      sfx('door')
      G().flag('badged')
      // the full beat the first time, one line after that
      if (!s.flags.badgedOnce) {
        G().flag('badgedOnce')
        await popup(['许遥没有卡。把 Prismbook 贴上去。', '读卡器的屏幕从黄变绿：', `TEMP ACCESS · ${s.nick} · UNTIL 08/31`, '', '咔哒一声。'])
      } else {
        const t = '咔哒一声。门开了。'
        G().set({ toast: t })
        setTimeout(() => G().toast === t && G().set({ toast: null }), 1800)
      }
    },
  })
  thing({
    id: 'oncall', pos: [B23_STAIRS.x + 0.4, -0.05, B23_STAIRS.z + 0.98], range: 1.6, aim: 0.85, normal: [1, 0], prompt: '看墙上的值班表', // on the stairwell's west wall, facing east (12-07),
    onUse: async () => {
      await closeUp('oncall', { title: '楼梯间墙上的值班表', after: ['（最后一周印的是 (solo)，被划掉了，旁边手写着 Asha R.。最下面那行是铅笔写的，字很小。）'] })
      if (!G().flags.oncallNames) {
        const got = gain(['Kenji W.', 'Lan S.', 'Olu A.', 'Dimitri V.', 'Asha R.'], '值班表')
        G().flag('oncallNames')
        if (got) await popup([gotLine(got)])
      }
    },
  })
  // the shelter night (7/24, ch3 3-5 into ch4 4-1): no going back out into the smoke (user 12-14)
  thing({ id: 'basementexit', where: 'basement', pos: rp('basement', 6.4, 1.2, 3.8), range: 3.2, prompt: '上楼出去',
    onUse: () => (G().date === '2046-07-24' ? popup(examine('3-5', '地下室的门（当晚）').length ? examine('3-5', '地下室的门（当晚）') : [SHELTER_STAY]) : enterRoom('outside', [B23_STAIRS.x + 1.15, B23_STAIRS.z], 180)) })
  // walking up to the foot of the stair is going out (EN run 12-14: the steps looked walkable but wanted E);
  // once per approach, so the 7/24 "stay put" line doesn't repeat while standing there
  if (!globalThis.__lcStairOut) {
    globalThis.__lcStairOut = true
    let armed = true
    on((type) => {
      if (type !== 'tick') return
      const s = G()
      const r = ROOMS.basement
      const at = s.where === 'basement' && player.x - r.x > 5.7 && player.z - r.z > 2.55
      if (!at) { armed = true; return }
      const t = things.get('basementexit')
      if (!armed || s.popup || s.lid || s.frozen || s.card || s.sitting || s.lying || !t || !isActive(t)) return
      armed = false
      use('basementexit')
    })
  }
  // B23's front door: locked in ch1-2; from ch3 its reader is offline and fails open (3-1, 3-lobby).
  // Inside is the ground-floor lobby; the office is up the stair (user 12-14)
  thing({ id: 'b23door', pos: DOORS.b23, range: 3.2, door: true, face: false, prompt: (st) => (st.flags.b23Released ? '进去' : '推门'),
    onUse: async () => {
      const s = G()
      if (!s.flags.b23Open) return sfx('locked'), popup(['门锁着。门边的读卡器是黑的。'])
      if (!s.flags.b23Released) {
        // plain lines, no close-up (user 12-14: the reader's words as ordinary text)
        await popup(examine('3-lobby', 'B23 正门'))
        G().flag('b23Released')
      }
      return enterRoom('b23f1', rp('b23f1', B23_F1.door[0], 0, B23_F1.door[1]).filter((_, i) => i !== 1), 180) // lobby-local door, drawn turned half round: facing north is 180 here
    } })
  const f1 = (x, y, z) => rp('b23f1', x, y + ROOMS.b23f1.y, z) // lobby-local, y from the lobby floor (rp turns it; normals below are turned by hand)
  thing({ id: 'b23exit', where: 'b23f1', pos: f1(0, 1.2, 3.55), range: 2.2, normal: [0, 1], size: [2.4, 2.4, 0.2], door: true, prompt: '出去', /* the whole glass doors (EN run: no prompt right in front of them) */ onUse: () => enterRoom('outside', [0, -29.6], 180) })
  thing({ id: 'guestbook', where: 'b23f1', pos: f1(-0.6, 1.19, -3.3), range: 2.2, prompt: '看前台', art: 'guestbook', lead: () => { const md = examineNarr('5-3c', '前台'); return md.length ? md : ['前台上摊着一本访客登记簿，落了一层灰。'] } })
  thing({ id: 'breaker', where: 'b23f1', pos: f1(8.0, 1.5, -5.93), range: 2.2, normal: [0, -1], prompt: '看配电箱', text: ['配电箱。门内侧贴着一张保洁排班表。'] })
  thing({ id: 'screen', where: 'b23f1', pos: f1(-8.88, 2.0, 1.9), range: 6, normal: [-1, 0], prompt: '看大屏', text: ['墙上一块很大的屏幕，黑的。', '玻璃上一层灰，映出大厅门口的光。'] })
  // the slide (3-lobby): one way, 2F → lobby. First E reads the sign, later E just goes
  // user 12-14: always 滑下去, and a big target round the gate (the sign alone was hard to hit)
  thing({ id: 'slide', where: 'office', pos: rp('office', -8.3, 0.8, -2.8), size: [1.8, 1.8, 1.4], stand: [ROOMS.office.x - 8.55, ROOMS.office.z - 2.2], lookAt: [ROOMS.office.x - 8.55, 0.4, ROOMS.office.z - 3.6], range: 2.8, prompt: '滑下去',
    // user 12-14: no close-up of the sign (it is readable on the wall): E just goes down
    onUse: () => slideDown() })

  // ---- B23 2F: Dimitri's old team (chapter 3) ----
  // office-local spots as laid out before the desks were butted together (visuals 2fcf285): deskShift moves them with their desk
  const o = (x, y, z) => rp('office', x + deskShift(x, z), y, z)
  thing({ id: 'whiteboard', where: 'office', pos: o(-8.9, 1.6, 0), range: 3.5, normal: [1, 0], size: [1.6, 1, 0.1], prompt: '看白板', art: 'whiteboard', after: ['一张架构图，方块和箭头。中间一个方块写着 credits，旁边画了一只恐龙。', '白板角落：1 DAY TO SHUTDOWN', '1 是改过的，下面能看出原来写的是 12、7、5、3、2。', '另一角，一行字被反复擦掉重写，最后是 6 ☺。'] })
  thing({ id: 'photo', where: 'office', pos: o(-5, 1.35, 1.83), range: 2, normal: [0, 1], size: [0.45, 0.34, 0.1], door: true, prompt: '看合影', art: 'photo', after: ['六个人站在恐龙老丹前面，老丹戴着派对帽。', '照片被阳光漂白，脸都看不清了，只看得出谁高谁矮。最右边那个人比了个 V。'] })
  thing({ id: 'bdaycard', where: 'office', pos: o(-0.12, 0.82, 1.99), range: 2.3, size: [0.18, 0.16, 0.14], prompt: '看压在显示器底下的卡片',
    onUse: async () => {
      // script exception (3-1): the card is read in the game's language; the art's body is squiggles
      await popup(block('3-1', 0).split('\n'), '生日卡', 'note')
      if (!G().flags.cardNames) {
        G().flag('cardNames')
        const got = gain(['Lan Shen', 'Kenji Watanabe', 'Olu Adeyemi', 'Yiming Chen'], '生日卡')
        await popup([got ? gotLine(got) : '这几个名字已经记过了。'])
      }
    } })
  // art: the close-up shows the thing itself (user 12-13), lines are the narration under it
  // EN run 12-14: small boxes of their own (the 0.6 m default ones overlapped, so E picked a neighbour)
  const desk = (id, pos, prompt, lines, art, size = [0.42, 0.25, 0.36]) => thing({ id, where: 'office', pos: o(...pos), range: 2.3, size, prompt, onUse: async () => {
    const l = typeof lines === 'function' ? lines() : lines
    await (art ? closeUp(art, { after: l }) : popup(l)); G().flag('desk_' + id) } })
  desk('strawhat', [-4.5, 0.85, -1.9], '看草帽', ['一顶草帽。帽檐压得有点变形。'])
  desk('drumsticks', [0.5, 0.8, -1.9], '看鼓槌', ['一副鼓槌，头上的漆都磨掉了。'])
  desk('swimbook', [5.4, 0.8, 2.3], '看书', ['一本游泳教材，摊开着。'], 'swimBookOpen') // open on the desk (visuals 126c506)
  // the launch cake box on Olu's desk: its own E (12-09: aiming at it offered the swimming book)
  thing({ id: 'cakebox', where: 'office', pos: o(4.45, 0.9, 2.55), range: 2.0, size: [0.36, 0.26, 0.36], prompt: '看蛋糕盒', art: 'hvCake', lead: '一只蛋糕店的纸盒，棉线还系着。盒盖上印着：', after: ['盒子很轻，里面是空的。旁边的纸盘上剩了一点碎屑。'] })
  desk('badge', [-4.6, 0.78, 2.3], '看工牌', ['一张还没撕掉塑封的工牌。'], 'badge')
  // two boxes (EN run 12-14: the keyboard and the book shared one); keycaps match Yao's "好几个".
  // The paperback beside it (MartianBook) has its own E with only the book.
  const keyboardUse = async () => {
    await popup(['一只坏掉的机械键盘。少了好几个键帽。'])
    await popup(examine('3-1', '键盘旁边那本书'))
    G().flag('desk_keyboard') }
  thing({ id: 'keyboard', where: 'office', pos: o(0.2, 0.81, 2.35), range: 2.3, size: [0.5, 0.15, 0.22], prompt: '看键盘', onUse: keyboardUse })
  thing({ id: 'martianbook', where: 'office', pos: rp('office', MARTIAN.desk[0], 0.78, MARTIAN.desk[2]), range: 2.3, size: [0.2, 0.12, 0.24], prompt: '看那本书', onUse: async () => { await popup(examine('3-1', '键盘旁边那本书')); G().flag('desk_keyboard') } }) /* just the book (EN retest 12-14c: it opened on the keyboard line) */
  desk('desk6', [5.3, 0.9, -1.9], '看第六张桌子', /* zh run 12-15: the bare top didn't count, only the monitor */ () => examine('3-1', '第六张桌子'), 'stickyTodo', [1.1, 0.6, 0.7])
  thing({ id: 'printer', where: 'office', pos: o(6.95, 1.0, -5.3), range: 2, prompt: '看打印机',
    onUse: async () => {
      await popup(block('3-1', 2).split('\n'), '出纸口卡着一张纸', 'print') // printed, no art for the page: typed paper
      await popup(['"Credits"。电影最后滚的那种？'])
      G().flag('printer')
    } })

  // ---- B23 basement (chapters 3-5) ----
  const bm = (x, y, z) => rp('basement', x, y, z)
  thing({ id: 'tower', where: 'basement', pos: bm(2.85, 1.12, -4.6), range: 2.2, prompt: '看显示器', text: (st) => st.flags.loggedIn
    ? ['显示器上是一个登录着的终端。', '光标在闪。']
    : st.flags.used_4_tower || st.chapter > 4
      ? ['显示器上是登录界面。', 'gw-credits-01 login: _', '键盘按不动。要从 Prismbook 连过去。']
      // 3-5: the one look at the desktop (the entry narration stops at the green blink; script 0a4953e)
      : [...examine('3-5', '床边的台式机'), ...(block('3-5', 0) || 'still here.').split('\n')] })
  // a sticky note on the monitor bezel with the address (user 12-06: so a reload never strands the player)
  thing({ id: 'sshnote', where: 'basement', pos: bm(3.17, 0.95, -4.85), range: 1.8, prompt: '看便利贴',
    onUse: async () => { await closeUp('sshNote', { lead: '显示器边上贴着一张便利贴：' }); G().note(SSH_NOTE) } })
  thing({ id: 'cot', where: 'basement', pos: bm(4.6, 0.5, -3.4), range: 2, prompt: '坐在折叠床上', text: ['一张折叠床，床上叠着一条毯子。'] })
  thing({ id: 'chair', where: 'basement', pos: bm(2.5, 0.7, -3.67), range: 1.8, prompt: '看那把椅子', text: () => examine('5-11/第二节', '那把椅子') })
  thing({ id: 'mug', where: 'basement', pos: bm(3.2, 0.79, -4.42), range: 1.6, prompt: '看马克杯', text: ['一只白色的马克杯。杯底一圈干掉的咖啡渍。'] }) // script 13f572c: plain, no print (the #coffee-incident mug is upstairs)

  thing({ id: 'dinodig', pos: [DINO.x + 3.3, 0.2, DINO.z + 0.6], stand: [DINO.x + 4.9, DINO.z + 0.6], range: 3, prompt: '看台座最底下', when: (s) => s.chapter === 5 && !s.flags.dinoDig, text: ['台座最底下被土埋住了一截。'] })

  // ---- the name hunt: small things with a name on them (NameSpotsFable.jsx, names.md) ----
  // no hints, no compass; the first E copies the names (director.use → names.js EGGS)
  // runs last: a spot that is an existing thing (rvvest, northbench, swimbook, printer) keeps it
  // the Clavija billboard (user 12-19): far off the map over the west road, so it is aimed at from a
  // distance, from the west half of the road (map edge x -70, the screen 40 m past it). KP and GY sprayed on it
  thing({ id: 'billboard', pos: [BILLBOARD.x, BILLBOARD.foot + BILLBOARD.h / 2, BILLBOARD.z], normal: [1, 0], size: [BILLBOARD.w, BILLBOARD.h, 1], range: 72, door: true, prompt: EGG_PROMPTS.billboard,
    text: (s) => (s.flags.egg_billboard ? EGGS.billboard.lines : null) })
  for (const [id, [x, y, z, where]] of Object.entries(EGG_SPOTS)) {
    const eid = id === 'mug' ? 'officemug' : id // things.js already has the basement mug
    if (things.has(eid)) continue
    // stencils on the ground (the parking space): easier to hit, no need to stare straight down (r26)
    const low = where === 'outside' && y < 0.6
    thing({ id: eid, where, pos: where === 'outside' ? [x, y, z] : rp(where, x, y, z), range: low ? 3 : 2, easy: low, prompt: EGG_PROMPTS[id] || '看看',
      text: (s) => (s.flags['egg_' + eid] ? EGGS[eid]?.lines : null) })
  }
  // the HR binder is a spine on the bookcase front (faces -z): only from in front of the shelf
  if (things.has('hrbinder')) Object.assign(things.get('hrbinder'), { normal: [0, -1], size: [0.3, 0.3, 0.05] })
  // the ranger log lies in the open table drawer: aim at the tray, not the drawer front
  // (RoomsFable tray: front panel at local x ≈ 0.22 when open, the tray runs back to x ≈ -0.16); once read,
  // the log stops being a target so the whole drawer is just the drawer (user 12-07: still couldn't close it)
  if (things.has('rangerlog')) Object.assign(things.get('rangerlog'), { pos: rp('rv', 0.0, 0.56, 0.1), size: [0.26, 0.04, 0.38], when: (s) => !!s.flags.rvDrawer && !s.flags.egg_rangerlog && !(s.names || []).some((n) => n.name === 'Kwame Mensah') })
  // on a texture only (the Human Voices launch poster in the office)
  thing({ id: 'launchposter', where: 'office', pos: rp('office', 0.35, 1.62, 8.33), normal: [0, -1], size: [0.9, 1.2, 0.1], range: 2.2, // on meeting-room glass (visuals 8160363) prompt: EGG_PROMPTS.launchposter,
    art: 'hvPoster', after: (s) => (s.flags.egg_launchposter ? [EGGS.launchposter.lines[0]] : ['Human Voices 上线的海报。']) })
}

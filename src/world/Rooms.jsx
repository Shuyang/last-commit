import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { ROOMS } from './layout.js'
import { textTexture } from './textures.js'
import { useGame } from '../game/store.js'
import { Decal, useArt } from './PosterArt.jsx'
import { BasementDecor, DESKTOP, LobbyDecor, OfficeDecor, OFFICE_STAIR, OLD_ROOMS as OLD, onMonitor, RVDecor } from './RoomsFable.jsx'
import { OfficeLight } from './OfficeLightFable.jsx'
import { BirthdayCard, BookcaseTitles, CakeBox, OfficeAging, ShelfTitles } from './OfficePropsFable.jsx'
import { bookcaseSpines, OFFICE_BOOKCASES } from './RoomsFable.jsx'
import { RVWindows } from './RVWindowsFable.jsx'
import { B23_CHAIRS, B23_DESK, B23_TABLES, B23LobbyDecor, B23Slide } from './B23LobbyFable.jsx'
import { B23_F1, B23_F1L, f1Office, OFFICE_DESKS, OFFICE_EMPTY, OFFICE_HALL } from './layout.js'
import { MartianBook, MEETING, OfficeHall } from './OfficeHallFable.jsx'
import { BreakerBox, PrismbookClosed, RVHooks } from './RoomPropsFable.jsx'
import { BasementNames, BasementRackLabel, LobbyNameplate, LobbyNames, OfficeCoffee, OfficeNames, RVNames } from './NameSpotsFable.jsx'

// Interiors: small rooms far outside the campus. Coordinates inside are relative to
// the room centre; rp() converts them to world space for interactables.
// (the B23 lobby's own numbers are lobby-local, drawn turned half round under the office: layout.js f1Office)
export function rp(where, x, y, z) {
  const r = ROOMS[where]
  if (where === 'b23f1') [x, z] = f1Office(x, z)
  return [r.x + x, y, r.z + z]
}

const boxAt = (where, x, z, w, d) => {
  const r = ROOMS[where]
  return { minX: r.x + x - w / 2, maxX: r.x + x + w / 2, minZ: r.z + z - d / 2, maxZ: r.z + z + d / 2 }
}
// lobby boxes are lobby-local (half a turn changes no sizes); boxAt for the office-local stair and slide
const box = (where, x, z, w, d) => (where === 'b23f1' ? boxAt(where, ...f1Office(x, z), w, d) : boxAt(where, x, z, w, d))

export const ROOM_COLLIDERS = {
  rv: [box('rv', -0.65, -2.3, 0.9, 2.6), box('rv', -0.55, 0.1, 0.9, 0.7), box('rv', 0.8, -2.35, 0.6, 2.1), box('rv', 0, 3.35, 2.2, 0.7)],
  basement: [box('basement', -3, -2, 6, 1.2), box('basement', -3, 1.6, 6, 1.2), box('basement', 4.6, -3.4, 2, 0.9), box('basement', 2.75, -4.62, 1.2, 0.62),
    box('basement', 6.4, 4.05, 1.2, 1.9)], // the stair flight (EN run 12-14: the camera walked into the steps); walking up to it goes out (things.js)
  office: [
    ...[...OFFICE_DESKS, ...OFFICE_EMPTY].map(([x, z]) => ({ ...box('office', x, z, 2.3, 1.2), low: true })), // low: desk height, the eye sees over them (zh run 12-15: the birthday card was 'behind' its own desk)
    box('office', 7.5, -1.5, 0.2, 9), // stairwell partition
    box('office', 6.95, -5.3, 0.9, 0.7), // printer
    // the stair opening (OFFICE_STAIR): its rail on the west side and across the north end; the flight
    // itself is walked as a ramp (game/b23.js), entered from the south at the top
    // (the west rail stops short of the top step: with the player's radius it used to block stepping off
    // the flight onto the landing when walking up its west side; user 12-14 "楼梯口卡住了")
    box('office', 8.0, 1.7, 0.1, 2.8), box('office', 8.5, 0.25, 0.95, 0.1),
    box('office', -8.7, 4.95, 0.6, 1.14), // coffee counter (NameSpotsFable.jsx)
    box('office', -8.76, 3.55, 0.42, 1.04), // snack rack (RoomsFable.jsx)
    box('office', -0.7, 7.97, 2.3, 0.5), // the movers' cartons against the meeting rooms' glass (OfficePropsFable.jsx)
    box('office', -4.6, 8.05, 4.7, 0.5), // the two bookcases against the glass
    // the meeting rooms beyond the corridor (OfficeHallFable MEETING): glass fronts with door gaps, walls, tables
    box('office', -8.8, 8.4, 0.4, 0.2), box('office', -5.2, 8.4, 4.4, 0.2), box('office', -0.95, 8.4, 4.1, 0.2), box('office', 3.85, 8.4, 3.3, 0.2), box('office', 7.75, 8.4, 2.5, 0.2),
    box('office', -3, 12.2, 0.2, 7.6), box('office', 3, 12.2, 0.2, 7.6),
    box('office', -6, 12.4, 3.0, 1.3), box('office', 0, 12.4, 3.0, 1.3), box('office', 6, 12.4, 3.0, 1.3),
    box('office', -7.5, -4.2, 3.0, 3.0), // the slide well and its rail (B23LobbyFable.jsx, layout.js B23_F1.well)
  ],
  // the lobby under it (B23LobbyFable.jsx). The stair itself (x 8.05–8.95, z -1.72–3.5) is left open.
  // box() = lobby-local, boxAt() = office-local (the slide and the flight)
  b23f1: [
    boxAt('b23f1', 0, (B23_F1.flip + 6 + 6) / 2, 18, 6 - (B23_F1.flip + 6)), // past the lobby's back wall (the room rect is the office's)
    box('b23f1', B23_DESK.x, B23_DESK.z, 4.2, 1.4), // front desk
    box('b23f1', 0.6, -5.7, 9.6, 0.6), // planter along the brick wall
    boxAt('b23f1', -7.5, -4.2, 2.9, 2.9), // the slide's spiral
    boxAt('b23f1', -6.3, -5.3, 1.6, 1.0), // its run-out (the mat beyond it is walkable)
    boxAt('b23f1', 8.0, 1.25, 0.1, 4.5), // the flight's west side (walked from its foot, game/b23.js); stops short of the foot
    boxAt('b23f1', 8.5, 3.55, 0.95, 0.1), // under the top of the flight
    ...B23_CHAIRS.map(([x, z]) => box('b23f1', x, z, 0.8, 0.8)), ...B23_TABLES.map(([x, z]) => box('b23f1', x, z, 0.6, 0.6)),
    box('b23f1', 8.3, -5.85, 0.7, 0.3), // breaker box
  ],
}

function B({ p, s, c = '#888', e, ei = 1, rot, cast = true }) {
  return (
    <mesh position={p} rotation={rot} castShadow={cast} receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} emissive={e || '#000'} emissiveIntensity={e ? ei : 0} roughness={0.85} />
    </mesh>
  )
}

function Panel({ p, s, lines, opts, rot = [0, 0, 0], glow = 1, art }) {
  // `art` names a poster-style drawing (posterTextures.js) that replaces the plain text
  const drawn = useArt(art)
  const plain = useMemo(() => (drawn ? null : textTexture(lines, opts)), [drawn, JSON.stringify(lines), JSON.stringify(opts)])
  const tex = drawn || plain
  return (
    <mesh position={p} rotation={rot}>
      <planeGeometry args={s} />
      {/* pulled towards the camera in depth: a sheet stuck on a monitor or desk flickered (user 12-13) */}
      <meshStandardMaterial map={tex} emissive="#fff" emissiveMap={tex} emissiveIntensity={glow} roughness={0.9} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} />
    </mesh>
  )
}

const QS = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams()
const PAINTED_WIN = OLD || QS.has('paintedwin') || QS.has('test')

// A flat slab in the x/z plane between (xa, za) and (xb, zb) with rectangular openings ({ x0, x1, z0, z1 }).
function holedGeo(xa, xb, za, zb, holes) {
  const sh = new THREE.Shape()
  sh.moveTo(xa, -za); sh.lineTo(xb, -za); sh.lineTo(xb, -zb); sh.lineTo(xa, -zb); sh.closePath()
  for (const h of holes) {
    const p = new THREE.Path()
    p.moveTo(h.x0, -h.z0); p.lineTo(h.x0, -h.z1); p.lineTo(h.x1, -h.z1); p.lineTo(h.x1, -h.z0); p.closePath()
    sh.holes.push(p)
  }
  return new THREE.ShapeGeometry(sh)
}

// Four walls, a floor and a ceiling. Walls cast shadows so the sun can't get in.
// holes: openings in the floor (room-local { x0, x1, z0, z1 }); ceilHoles: the same in the ceiling, which
// is then a thin sheet (the room above is the lid); y: the floor's height (ROOMS[room].y).
function Shell({ room, wall = '#cfc6b4', floor = '#6e665c', ceil = '#d8d2c6', light = '#ffd9a8', li = 6, hole = null, holes = hole ? [hole] : [], ceilHoles = null, lightRef, lightAt, children }) {
  const { x, z, w, d, h, y = 0, south = 0 } = room
  const zs = d / 2 + south // the south wall; with `south` the caller builds whatever stands on the d / 2 line
  const key = JSON.stringify([holes, ceilHoles])
  const floorGeo = useMemo(() => holedGeo(-w / 2, w / 2, -d / 2, zs, holes), [w, d, zs, key])
  const ceilGeo = useMemo(() => ceilHoles && holedGeo(-w / 2, w / 2, -d / 2, d / 2, ceilHoles), [w, d, key])
  return (
    <group position={[x, y, z]}>
      <mesh geometry={floorGeo} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <meshStandardMaterial color={floor} roughness={0.95} />
      </mesh>
      {ceilGeo ? (
        <mesh geometry={ceilGeo} rotation={[-Math.PI / 2, 0, 0]} position={[0, h, 0]}>
          <meshBasicMaterial color={ceil} side={THREE.BackSide} />
        </mesh>
      ) : (
        <B p={[0, h + 0.05, south / 2]} s={[w + 0.4, 0.1, d + south + 0.4]} c={ceil} />
      )}
      <B p={[w / 2 + 0.05, h / 2, south / 2]} s={[0.1, h, d + south + 0.2]} c={wall} />
      <B p={[-w / 2 - 0.05, h / 2, south / 2]} s={[0.1, h, d + south + 0.2]} c={wall} />
      <B p={[0, h / 2, zs + 0.05]} s={[w + 0.2, h, 0.1]} c={wall} />
      <B p={[0, h / 2, -d / 2 - 0.05]} s={[w + 0.2, h, 0.1]} c={wall} />
      <pointLight ref={lightRef} position={lightAt || [0, h - 0.3, 0]} intensity={li} distance={Math.max(w, d) * 1.6} decay={1.4} color={light} />
      {children}
    </group>
  )
}

function Window({ p, s, rot }) {
  const time = useGame((st) => st.time)
  const smoke = useGame((st) => st.smoke)
  const col = time === 'night' ? '#1c2438' : smoke > 2 ? '#c08a5a' : time === 'dusk' ? '#ffb070' : '#cfe2ea'
  return (
    <mesh position={p} rotation={rot}>
      <planeGeometry args={s} />
      <meshBasicMaterial color={col} toneMapped={false} />
    </mesh>
  )
}

function RVInterior() {
  const room = ROOMS.rv
  const has = useGame((s) => s.hasPrism)
  const charging = useGame((s) => s.charging)
  const time = useGame((s) => s.time)
  const calArt = useGame((s) => 'rvCalendar' + Math.min(9, Math.max(6, Number(String(s.date || '').slice(5, 7)) || 6)))
  return (
    <Shell room={room} wall="#ddc9a7" floor="#877052" ceil="#eadbc0" light="#ffcf91" li={time === 'night' ? 2.3 : 4.4}>
      {/* windows with check curtains */}
      {/* the panes show the real campus outside, with leaf shadows on the glass (RVWindowsFable);
          ?oldmodels and ?paintedwin keep the flat painted panes */}
      {PAINTED_WIN ? (
        <>
          <Window p={[-1.04, 1.5, -1.6]} s={[1.2, 0.6]} rot={[0, Math.PI / 2, 0]} />
          <Window p={[1.04, 1.5, 1.6]} s={[1.0, 0.6]} rot={[0, -Math.PI / 2, 0]} />
          <Window p={[0, 1.4, -3.64]} s={[1.0, 0.5]} />
        </>
      ) : <RVWindows />}
      {!OLD && <RVDecor />}
      {OLD && (
        <>
          <B p={[-1.0, 1.55, -2.3]} s={[0.04, 0.8, 0.4]} c="#b5533c" />
          <B p={[-1.0, 1.45, -0.95]} s={[0.04, 0.6, 0.35]} c="#b5533c" rot={[0.25, 0, 0]} />
          {/* fold-down bench / bed */}
          <B p={[-0.8, 0.22, -2.3]} s={[0.6, 0.44, 2.6]} c="#6d6a5c" />
          <B p={[-0.8, 0.5, -2.3]} s={[0.55, 0.12, 2.5]} c="#7c8a8c" />
          <B p={[-1.0, 0.85, -2.3]} s={[0.12, 0.6, 2.5]} c="#7c8a8c" />
          {/* table, drawer */}
          <B p={[-0.55, 0.72, 0.1]} s={[0.9, 0.05, 0.7]} c="#a88d68" />
          <B p={[-0.55, 0.36, 0.1]} s={[0.08, 0.7, 0.08]} c="#555" />
          <B p={[-0.15, 0.6, 0.1]} s={[0.06, 0.14, 0.5]} c="#94785a" />
        </>
      )}
      {/* the Prismbook on the table */}
      {!has && (
        <group position={[-0.6, 0.76, 0.1]}>
          {OLD ? <B p={[0, 0.012, 0]} s={[0.34, 0.025, 0.24]} c="#9c9c98" /> : <PrismbookClosed />}
          <B p={[0.172, 0.014, 0.08]} s={[0.006, 0.006, 0.012]} c={charging ? '#ff9a2a' : '#333'} e={charging ? '#ff8a10' : null} ei={3} />
        </group>
      )}
      {/* stove counter, kettle */}
      {OLD && (
        <>
          <B p={[0.8, 0.45, -2.6]} s={[0.6, 0.9, 1.4]} c="#d6d0c2" />
          <B p={[0.8, 0.91, -2.4]} s={[0.3, 0.02, 0.3]} c="#222" />
          <mesh position={[0.8, 1.0, -2.4]} castShadow>
            <cylinderGeometry args={[0.08, 0.1, 0.18, 12]} />
            <meshStandardMaterial color="#c9c3b5" metalness={0.5} roughness={0.4} />
          </mesh>
        </>
      )}
      {/* the ranger vest on its hook */}
      {OLD ? <B p={[1.02, 1.45, 1.0]} s={[0.06, 0.6, 0.45]} c="#d8f03a" e="#556010" ei={0.3} /> : <RVHooks />}
      {/* things taped up by the rangers (new look only) */}
      {!OLD && <RVNames />}
      {!OLD && <ShelfTitles p={[-0.889, 2.1, -3.145]} w={0.412} h={0.3} spines={RV_SPINES} />}
      <Decal art="gagLoop" p={[1.062, 1.42, -0.02]} s={[0.27, 0.378]} rot={[0, -Math.PI / 2, 0.02]} glow={0.12} />
      {/* the park poster (with Marguerite's tape) sits further down the west wall, off the line of sight
          from the door: straight ahead it caught E on the way in (user 12-11) */}
      <Decal art="gagPark" p={[-1.092, 1.52, 2.12]} s={[0.4, 0.56]} rot={[0, Math.PI / 2, -0.015]} glow={0.12} />
      {/* corkboard drawing, calendar, star chart, bird list, postcards, pennant, house rules (12-07: bare walls) */}
      {!OLD && (
        <>
          <Decal art="rvBoard" p={[0, 1.5, room.d / 2 - 0.04]} s={[1.46, 0.75]} rot={[0, Math.PI, 0]} glow={0.14} />
          <Decal art="rvRules" p={[-1.086, 1.5, -0.47]} s={[0.33, 0.458]} rot={[0, Math.PI / 2, 0.02]} glow={0.12} />
          <Decal art={calArt} p={[-1.086, 1.56, 0.75]} s={[0.3, 0.42]} rot={[0, Math.PI / 2, -0.02]} glow={0.12} />
          <Decal art="rvStars" p={[-1.086, 1.52, 1.38]} s={[0.5, 0.7]} rot={[0, Math.PI / 2, 0.012]} glow={0.12} />
          <Decal art="rvBirds" p={[-1.086, 1.5, 2.86]} s={[0.34, 0.49]} rot={[0, Math.PI / 2, -0.025]} glow={0.12} />
          <Decal art="rvPostcards" p={[1.086, 1.5, 2.72]} s={[0.56, 0.43]} rot={[0, -Math.PI / 2, 0]} glow={0.12} transparent />
          <Decal art="rvPennant" p={[0.1, 1.98, -room.d / 2 + 0.03]} s={[0.66, 0.242]} rot={[0, 0, 0.04]} glow={0.12} transparent />
        </>
      )}
      {/* door */}
      {OLD && <B p={[1.08, 0.95, 0]} s={[0.04, 1.9, 0.75]} c="#cfc7b6" />}
      {OLD && <B p={[1.04, 0.95, -0.28]} s={[0.04, 0.05, 0.12]} c="#555" />}
    </Shell>
  )
}

function BigScreen({ p, w = 7, h = 3.9, dead = false }) {
  const ref = useRef()
  const on = useGame((s) => s.flags.screenOn) && !dead
  const scroll = useGame((s) => s.credits)
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 1024
    c.height = 560
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.userData.canvas = c
    return t
  }, [])
  const st = useRef({ y: 0, last: 0 })
  useFrame((_, dt) => {
    if (!on || !scroll) return
    const c = tex.userData.canvas
    const g = c.getContext('2d')
    st.current.y += dt * 38
    g.fillStyle = '#05070a'
    g.fillRect(0, 0, c.width, c.height)
    g.fillStyle = '#e8e2d2'
    g.textAlign = 'center'
    g.font = '30px Helvetica Neue, PingFang SC, sans-serif'
    const lh = 44
    const total = scroll.length * lh + c.height
    const off = st.current.y % total
    const first = Math.max(0, Math.floor((off - c.height) / lh))
    for (let i = first; i < Math.min(scroll.length, first + 16); i++) {
      const y = c.height - off + i * lh
      g.globalAlpha = Math.min(1, Math.min(y, c.height - y) / 80)
      g.fillText(scroll[i], c.width / 2, y)
    }
    g.globalAlpha = 1
    tex.needsUpdate = true
  })
  return (
    <group position={p}>
      <B p={[0, 0, -0.06]} s={[w + 0.3, h + 0.3, 0.1]} c="#141414" />
      <mesh ref={ref}>
        <planeGeometry args={[w, h]} />
        {on ? <meshBasicMaterial map={tex} toneMapped={false} /> : <meshStandardMaterial color="#0b0c0d" roughness={0.15} metalness={0.4} />}
      </mesh>
    </group>
  )
}

function Lobby() {
  const room = ROOMS.lobby
  const open = useGame((s) => !!s.flags.lobbyOpen)
  return (
    <Shell room={room} wall="#d9d4c8" floor="#a49a8a" li={8}>
      {/* the pale scrape the racks left when Yao Xu shoved the door open (from chapter 3, user 12-07) */}
      {open && [0, 0.09].map((d) => (
        <mesh key={d} rotation={[-Math.PI / 2, 0, 0.42 + d]} position={[5.4 - d * 4, 0.012 + d * 0.01, -1.6 - d * 3]}>
          <planeGeometry args={[4.4, 0.07]} />
          <meshBasicMaterial color="#efe9dc" transparent opacity={0.6} depthWrite={false} />
        </mesh>
      ))}
      {/* glass front with the plaza light coming in */}
      <Window p={[room.w / 2 - 0.02, 2.5, 0]} s={[room.d - 1, 4.6]} rot={[0, -Math.PI / 2, 0]} />
      <group rotation={[0, Math.PI / 2, 0]} position={[-room.w / 2 + 0.12, 3.4, 0]}>
        {/* dead: the names roll on the outdoor screen now (the ending moved outside) */}
        <BigScreen p={[0, 0, 0]} dead />
      </group>
      {/* reception desk */}
      {!OLD && <LobbyDecor />}
      {!OLD && <LobbyNameplate />}
      {!OLD && <LobbyNames />}
      {OLD && <B p={[-1, 0.55, 0]} s={[1.2, 1.1, 4]} c="#e6e0d4" />}
      {OLD && <B p={[-1, 1.12, 0]} s={[1.4, 0.05, 4.2]} c="#7b6a55" />}
      {/* guestbook */}
      <B p={[-0.8, 1.17, 1.2]} s={[0.4, 0.04, 0.3]} c="#7a2e2a" />
      {/* fallen display racks */}
      {OLD && [0, 1, 2].map((i) => (
        <B key={i} p={[2 + i * 0.6, 0.25, -3.5 + i * 0.2]} s={[2.2, 0.4, 0.5]} c="#c9c4ba" rot={[0, 0.2 * i, 0.3]} />
      ))}
      {/* breaker box on the north wall */}
      {OLD ? <B p={[3, 1.5, -room.d / 2 + 0.12]} s={[0.6, 0.8, 0.15]} c="#8c8f88" /> : <BreakerBox z={-room.d / 2} />}
      <Panel p={[3, 1.5, -room.d / 2 + (OLD ? 0.21 : 0.072)]} s={[0.5, 0.65]} art="roster" lines={['CLEANING', 'Julian Morales  M W F', '…']} opts={{ w: 256, h: 320, bg: '#e8e2d0', fg: '#333', size: 24 }} glow={0.15} />
      <Decal art="guestbook" p={[-0.8, 1.193, 1.2]} s={[0.4, 0.3]} rot={[-Math.PI / 2, 0, -Math.PI / 2]} />
      {/* two faded posters on the south wall (new look only) */}
      <Decal art="posterCampus" p={[-3.2, 2.3, room.d / 2 - 0.02]} s={[1.3, 1.85]} rot={[0, Math.PI, 0]} glow={0.25} />
      <Decal art="posterBike" p={[-1.2, 2.25, room.d / 2 - 0.02]} s={[1.3, 1.85]} rot={[0, Math.PI, 0.03]} glow={0.25} />
      {/* what the walls still say (new look only) */}
      <Decal art="gagMission" p={[1.6, 2.3, room.d / 2 - 0.02]} s={[1.3, 1.85]} rot={[0, Math.PI, -0.01]} glow={0.25} />
      <Decal art="gagAllHands" p={[3.6, 2.25, room.d / 2 - 0.02]} s={[1.3, 1.85]} rot={[0, Math.PI, 0.02]} glow={0.25} />
      <Decal art="gagPaged" p={[-0.6, 2.35, -room.d / 2 + 0.02]} s={[2.34, 1.3]} glow={0.25} />
      <Decal art="gagExtinct" p={[-3.6, 2.3, -room.d / 2 + 0.02]} s={[1.3, 1.85]} rot={[0, 0, 0.015]} glow={0.25} />
      <Decal art="gagWifi" p={[-0.78, 1.28, -1.7]} s={[0.36, 0.27]} rot={[-0.25, Math.PI / 2, 0, 'YXZ']} glow={0.2} />
      {/* mottos: banners high on the long walls above the gallery, one more poster by the windows */}
      <Decal art="sloganConnect" p={[0.5, 4.75, -room.d / 2 + 0.02]} s={[5.6, 1.19]} glow={0.25} />
      <Decal art="sloganTokens" p={[0.5, 4.75, room.d / 2 - 0.02]} s={[5.6, 1.19]} rot={[0, Math.PI, 0]} glow={0.25} />
      <Decal art="slogan80" p={[5.7, 2.25, room.d / 2 - 0.02]} s={[1.3, 1.85]} rot={[0, Math.PI, 0.015]} glow={0.25} />
      <Decal art="tailgate" p={[room.w / 2 - 0.08, 1.55, 1.1]} s={[0.36, 0.36]} rot={[0, -Math.PI / 2, 0]} glow={0.2} />
      {/* vines creeping in */}
      {OLD && <B p={[room.w / 2 - 0.3, 0.2, 4]} s={[0.4, 0.4, 2]} c="#4d6b3a" />}
    </Shell>
  )
}

// B23's ground floor, under the office: what was the B21 lobby's dressing (front desk, guest book,
// breaker box, Wi-Fi card, the dead wall screen, the posters) stands here now. Coordinates are the
// office's own x/z (floor at ROOMS.b23f1.y); the room is only the part north of the glass front
// (B23_F1.front), so the shell is that deep and its children sit in a group shifted back to match.
function B23Lobby() {
  const full = ROOMS.b23f1
  const cut = full.d / 2 - B23_F1.front
  const room = useMemo(() => ({ ...full, d: full.d - cut, z: full.z - cut / 2 }), [])
  // the stair's opening and the slide's well are office-local: lobby-local here (the lobby is drawn turned)
  const holes = useMemo(() => [OFFICE_STAIR, B23_F1.well].map(B23_F1L.flipBox).map((o) => ({ ...o, z0: o.z0 + cut / 2, z1: o.z1 + cut / 2 })), [])
  const N = -full.d / 2
  const F = B23_F1.front
  const W = full.w / 2
  const night = useGame((s) => s.time === 'night')
  if (OLD) return null
  // drawn half a turn round under the office (layout.js f1Office): lobby (x, z) → office (-x, flip - z)
  return (
    <group position={[full.x, 0, full.z + B23_F1.flip]} rotation={[0, Math.PI, 0]}>
    <group position={[-full.x, 0, -full.z]}>
    <Shell room={room} wall="#e4ddcd" floor="#94643f" ceil="#3a2e25" light="#ffe2b4" li={night ? 2.5 : 7} lightAt={[0.5, room.h - 0.9, 1.4]} ceilHoles={holes}>
      <group position={[0, 0, cut / 2]}>
        {/* the glass front, Geek Square's light behind it */}
        <Window p={[0, room.h / 2, F - 0.02]} s={[14.1, room.h]} rot={[0, Math.PI, 0]} />
        <B23LobbyDecor />
        <Decal art="brickLogo" p={[1.6, room.h / 2, N + 0.065]} s={[11.2, room.h]} glow={0.1} />
        {/* everything that sits on the desk keeps its place on it */}
        <group position={[B23_DESK.x, 0, B23_DESK.z]} rotation={[0, -Math.PI / 2, 0]}>
          <group position={[1, 0, 0]}>
            <LobbyNameplate />
            <LobbyNames />
            <B p={[-0.8, 1.17, 1.2]} s={[0.4, 0.04, 0.3]} c="#7a2e2a" />
            <Decal art="guestbook" p={[-0.8, 1.193, 1.2]} s={[0.4, 0.3]} rot={[-Math.PI / 2, 0, -Math.PI / 2]} />
            <Decal art="gagWifi" p={[-0.78, 1.28, -1.7]} s={[0.36, 0.27]} rot={[-0.25, Math.PI / 2, 0, 'YXZ']} glow={0.2} />
          </group>
        </group>
        {/* the wall screen over the lounge chairs: dead since the names moved to the screen outside */}
        <group rotation={[0, Math.PI / 2, 0]} position={[-W + 0.12, 2.0, 1.9]}>
          <BigScreen p={[0, 0, 0]} w={2.7} h={1.52} dead />
        </group>
        {/* breaker box and the cleaning roster in the corner beyond the stair's foot */}
        <group position={[5, 0, 0]}>
          <BreakerBox z={N} />
          <Panel p={[3, 1.5, N + 0.072]} s={[0.5, 0.65]} art="roster" lines={['CLEANING', 'Julian Morales  M W F', '…']} opts={{ w: 256, h: 320, bg: '#e8e2d0', fg: '#333', size: 24 }} glow={0.15} />
        </group>
        {/* what the walls still say */}
        <Decal art="gagPaged" p={[-5.0, 1.95, N + 0.02]} s={[1.75, 0.97]} glow={0.25} />
        <Decal art="gagExtinct" p={[-W + 0.02, 1.55, -1.35]} s={[0.9, 1.28]} rot={[0, Math.PI / 2, 0.015]} glow={0.25} />
        <Decal art="sloganTokens" p={[-W + 0.02, 2.62, -1.2]} s={[2.6, 0.55]} rot={[0, Math.PI / 2, 0]} glow={0.25} />
        <Decal art="sloganConnect" p={[W - 0.02, 2.62, -3.9]} s={[3.6, 0.765]} rot={[0, -Math.PI / 2, 0]} glow={0.25} />
        <Decal art="gagMission" p={[W - 0.02, 1.42, -4.75]} s={[1.0, 1.43]} rot={[0, -Math.PI / 2, -0.01]} glow={0.25} />
        <Decal art="gagAllHands" p={[W - 0.02, 1.4, -3.35]} s={[1.0, 1.43]} rot={[0, -Math.PI / 2, 0.02]} glow={0.25} />
        <Decal art="slogan80" p={[W - 0.02, 1.75, -2.3]} s={[0.8, 1.14]} rot={[0, -Math.PI / 2, 0.015]} glow={0.25} />
        <Decal art="posterCampus" p={[-8.03, 1.55, F - 0.145]} s={[1.0, 1.43]} rot={[0, Math.PI, 0]} glow={0.25} />
        <Decal art="posterBike" p={[8.03, 1.55, F - 0.145]} s={[1.0, 1.43]} rot={[0, Math.PI, 0.03]} glow={0.25} />
        <Decal art="tailgate" p={[0.48, 1.5, F - 0.05]} s={[0.3, 0.3]} rot={[0, Math.PI, 0]} glow={0.2} />
      </group>
    </Shell>
    </group>
    </group>
  )
}

const LED_COLS = ['#3f8', '#3f8', '#fb3', '#3f8', '#4af']
function Rack({ p, blink, seed = 0 }) {
  const ref = useRef()
  const leds = useRef([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (ref.current) ref.current.material.emissiveIntensity = blink && Math.sin(t * 7) > 0 ? 3 : 0.3
    leds.current.forEach((m, i) => {
      if (m) m.material.emissiveIntensity = Math.sin(t * (1.3 + ((i * 7 + seed) % 5)) + i * 2.1 + seed) > 0.2 ? 2.4 : 0.5
    })
  })
  return (
    <group position={p}>
      {OLD && <B p={[0, 1, 0]} s={[0.8, 2, 1]} c="#2a2c2e" />}
      {OLD && [0.3, 0.7, 1.1, 1.5].map((y) => (
        <B key={y} p={[0, y, 0.51]} s={[0.7, 0.25, 0.02]} c="#3b3e42" />
      ))}
      {/* status LEDs on every shelf, so the room reads in the dark */}
      {[0.3, 0.7, 1.1, 1.5].flatMap((y, r) => [-0.22, -0.14, 0.1].map((x, c) => {
        const i = r * 3 + c
        const col = LED_COLS[(i + seed) % LED_COLS.length]
        return (
          <mesh key={i} ref={(m) => (leds.current[i] = m)} position={[x, y + 0.06, 0.525]}>
            <boxGeometry args={[0.025, 0.025, 0.01]} />
            <meshStandardMaterial color={col} emissive={col} emissiveIntensity={1.5} toneMapped={false} />
          </mesh>
        )
      }))}
      <mesh ref={ref} position={[0.25, 1.6, 0.53]}>
        <boxGeometry args={[0.03, 0.03, 0.01]} />
        <meshStandardMaterial color="#2f8" emissive="#2f8" emissiveIntensity={0.3} />
      </mesh>
    </group>
  )
}

// Light sources you can see: emergency lamp over the stairs, the monitor's green glow,
// the LED spill in the rack aisle, and ceiling tubes once the power is back.
function BasementLights({ room, lit }) {
  const em = useRef()
  useFrame(({ clock }) => {
    if (em.current) em.current.intensity = lit ? 1.2 : 2.6 + Math.sin(clock.elapsedTime * 1.7) * 0.25
  })
  return (
    <>
      <B p={[room.w / 2 - 0.6, 2.75, 2.95]} s={[0.5, 0.16, 0.12]} c="#5a5f60" />
      <mesh position={[room.w / 2 - 0.6, 2.75, 2.88]}>
        <boxGeometry args={[0.42, 0.1, 0.02]} />
        <meshStandardMaterial color="#ff6a3a" emissive="#ff6a3a" emissiveIntensity={2.5} toneMapped={false} />
      </mesh>
      <pointLight ref={em} position={[room.w / 2 - 0.8, 2.5, 2.4]} color="#ff8a5a" intensity={2.6} distance={9} decay={1.2} />
      <pointLight position={[3.3, 1.2, -4.0]} color="#8affa8" intensity={2.2} distance={5.5} decay={1.3} />
      <pointLight position={[-3, 1.2, -0.2]} color="#6fb4ff" intensity={lit ? 1.2 : 2.4} distance={7} decay={1.3} />
      {[-4.5, 0, 4.5].map((x) => (
        <group key={x}>
          <B p={[x, room.h - 0.04, -0.2]} s={[1.3, 0.06, 0.2]} c="#8a8e8e" />
          <mesh position={[x, room.h - 0.08, -0.2]}>
            <boxGeometry args={[1.2, 0.03, 0.12]} />
            <meshStandardMaterial color={lit ? '#eef4ff' : '#555a60'} emissive={lit ? '#eef4ff' : '#000'} emissiveIntensity={lit ? 2 : 0} toneMapped={!lit} />
          </mesh>
        </group>
      ))}
    </>
  )
}

// the desktop's screen, mug and power LED follow DESKTOP (RoomsFable.jsx); ?oldmodels keeps the rack-top monitor
const SCREEN_P = OLD ? [2.6, 1.3, -3.25] : onMonitor(0, DESKTOP.mon[1], 0.002)
const SCREEN_R = OLD ? [0, 0, 0] : [0, DESKTOP.yaw, 0]
const MUG_P = OLD ? [3.3, 1.07, -3.5] : [3.2, DESKTOP.top + 0.05, -4.42]

function DesktopLed() {
  const ref = useRef()
  useFrame(({ clock }) => {
    if (ref.current) ref.current.material.emissiveIntensity = Math.sin(clock.elapsedTime * 7) > 0 ? 3 : 0.3
  })
  return (
    <mesh ref={ref} position={[DESKTOP.pc[0] - 0.05, DESKTOP.top + 0.2, DESKTOP.pc[2] + 0.228]}>
      <boxGeometry args={[0.02, 0.02, 0.008]} />
      <meshStandardMaterial color="#59e07a" emissive="#59e07a" emissiveIntensity={3} toneMapped={false} />
    </mesh>
  )
}

function Basement() {
  const room = ROOMS.basement
  const lit = useGame((s) => s.flags.basementWired)
  const woke = useGame((s) => !!s.flags.screenWoke && s.chapter === 4)
  const mug = useArt('mug')
  return (
    <Shell room={room} wall="#9fa3a2" floor="#5d6164" ceil="#7d8180" light={lit ? '#e4eeff' : '#9ab0e8'} li={lit ? 10 : 4}>
      <BasementLights room={room} lit={lit} />
      {[-5, -4, -3, -2, -1].map((x) => <Rack key={x} p={[x, 0, -2]} seed={-x} />)}
      {[-5, -4, -3, -2, -1].map((x) => <Rack key={'b' + x} p={[x, 0, 1.6]} seed={3 - x} />)}
      {/* the one machine that never went off */}
      {OLD ? <Rack p={[2.6, 0, -3.8]} blink /> : <DesktopLed />}
      {/* screensaver until the mouse is wiggled (ch4 4-1), then the login prompt the ssh note points at */}
      {woke
        ? <Panel key="login" p={SCREEN_P} rot={SCREEN_R} s={[0.6, 0.4]} lines={['gw-credits-01', '10.0.3.1', '', 'login: dimitri', 'Password: _']} opts={{ w: 320, h: 212, bg: '#000', fg: '#8f8', size: 20, mono: true, align: 'left', pad: 22 }} glow={1.2} />
        : <Panel key="saver" p={SCREEN_P} rot={SCREEN_R} s={[0.6, 0.4]} lines={['still here.']} opts={{ w: 256, h: 160, bg: '#000', fg: '#8f8', size: 34, mono: true, align: 'center', pad: 60 }} glow={1.2} />}
      {/* the address, on a sticky note stuck to the monitor's corner (thing 'sshnote') */}
      <Decal art="sshNote" p={OLD ? [2.17, 1.13, -3.243] : onMonitor(0.4, DESKTOP.mon[1] - 0.17, 0.012)} s={[0.3, 0.3]} rot={[0.06, OLD ? 0 : DESKTOP.yaw, 0.05]} glow={0.45} />
      {/* signs on the walls (new look only) */}
      <Decal art="gagFire" p={[0.6, 1.75, -room.d / 2 + 0.02]} s={[0.6, 0.8]} glow={0.3} />
      <Decal art="gagNoFood" p={[5.6, 1.7, -room.d / 2 + 0.02]} s={[0.78, 0.6]} rot={[0, 0, -0.02]} glow={0.3} />
      <Decal art="gagUptime" p={[3.72, 1.62, -room.d / 2 + 0.02]} s={[0.42, 0.3]} rot={[0, 0, 0.04]} glow={0.3} />
      <Decal art="gagAisle" p={[-room.w / 2 + 0.07, 2.2, -0.2]} s={[1.9, 0.71]} rot={[0, Math.PI / 2, 0]} glow={0.3} />
      {/* folding bed, mug */}
      {!OLD && <BasementDecor />}
      {!OLD && <BasementRackLabel />}
      {!OLD && <BasementNames />}
      {OLD && <B p={[4.6, 0.3, -3.4]} s={[2, 0.12, 0.9]} c="#556b5a" />}
      {OLD && <B p={[3.3, 0.5, -3.5]} s={[0.7, 1.0, 0.5]} c="#8a8478" />}
      <mesh position={MUG_P}>
        <cylinderGeometry args={[0.05, 0.045, 0.1, 10]} />
        <meshStandardMaterial color={mug ? '#fff' : '#e8e4da'} map={mug} />
      </mesh>
      {!OLD && (
        <mesh position={[MUG_P[0], MUG_P[1], MUG_P[2] + 0.055]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.03, 0.008, 5, 10, Math.PI]} />
          <meshStandardMaterial color="#e8e4da" roughness={0.6} />
        </mesh>
      )}
      {/* stairs up */}
      {OLD && <B p={[room.w / 2 - 0.6, 1.2, 3.8]} s={[1.2, 2.4, 1.6]} c="#6c7072" />}
    </Shell>
  )
}

function Desk({ p, item }) {
  return (
    <group position={p}>
      {OLD && (
        <>
          <B p={[0, 0.74, 0]} s={[2.2, 0.05, 1]} c="#d4cbb8" />
          <B p={[-1, 0.37, 0]} s={[0.05, 0.74, 0.9]} c="#888" />
          <B p={[1, 0.37, 0]} s={[0.05, 0.74, 0.9]} c="#888" />
          <B p={[0, 1.0, -0.35]} s={[0.6, 0.4, 0.04]} c="#222" />
        </>
      )}
      {item}
    </group>
  )
}

function OfficeBookTitles() {
  const cases = useMemo(() => OFFICE_BOOKCASES.map((b) => ({ ...b, z: ROOMS.office.d / 2 + 2.05, spines: bookcaseSpines(b.x, ROOMS.office.d / 2 + 2.05, b.seed) })), [])
  return cases.map((b, i) => <BookcaseTitles key={b.x} x={b.x} z={b.z} spines={b.spines} offset={i * 36} />)
}

// the six upright books on the shelf over the RV bed (RoomsFable buildRV): spines face the aisle
const RV_SPINES = [0, 1, 2, 3, 4, 5].map((i) => ({ u: 0.336 - i * 0.062, v: 0.02, w: 0.05, h: 0.2 + (i % 3) * 0.03, color: ['#b5533c', '#3f6f73', '#d2a03c', '#efe6d0', '#3d6f9e', '#b5533c'][i] }))

function Office() {
  const room = ROOMS.office
  const GLASS = MEETING.front - 0.07 // posters hang on the work-area side of the meeting rooms' glass
  const light = useRef()
  return (
    <Shell room={room} wall="#e6dccb" floor="#7c7668" li={6} holes={OLD ? [] : [OFFICE_STAIR, B23_F1.well]} lightRef={light}>
      {!OLD && <B23Slide />}
      {!OLD && <OfficeHall />}
      {!OLD && <MartianBook />}
      {OLD ? <Window p={[0, 1.8, -room.d / 2 + 0.02]} s={[room.w - 2, 1.6]} /> : <OfficeLight pointLight={light} />}
      {!OLD && <OfficeDecor />}
      {!OLD && <OfficeCoffee />}
      {!OLD && <OfficeNames />}
      <Desk p={[-5.6, 0, -2]} item={OLD && <B p={[0.5, 0.85, 0.1]} s={[0.5, 0.12, 0.5]} c="#d6b86a" />} />
      <Desk p={[-3.4, 0, -2]} item={OLD && <B p={[0.5, 0.8, 0.1]} s={[0.4, 0.03, 0.03]} c="#5a3b22" rot={[0, 0.4, 0]} />} />
      <Desk p={[-1.2, 0, -2]} item={<><Panel p={[0.25, 1.05, -0.32]} s={[0.12, 0.08]} art="stickyTodo" lines={['// TODO:', 'learn to cook']} opts={{ w: 128, h: 90, bg: '#f3e27a', fg: '#333', size: 22, pad: 8 }} glow={0.2} /></>} />
      <Desk p={[-5.6, 0, 2.2]} item={OLD && <B p={[0.4, 0.78, 0.1]} s={[0.08, 0.005, 0.12]} c="#eee" />} />
      <Desk p={[-3.4, 0, 2.2]} item={OLD && <B p={[0, 0.79, 0.15]} s={[0.45, 0.03, 0.15]} c="#333" />} />
      <Desk p={[-1.2, 0, 2.2]} item={OLD && <B p={[0.4, 0.8, 0.1]} s={[0.25, 0.05, 0.32]} c="#3672a8" />} />
      {/* photo pinned on the partition, birthday card under a monitor */}
      <Panel p={[-5.6, 1.35, 1.83]} s={[0.4, 0.28]} art="photo" lines={['']} opts={{ w: 128, h: 90, bg: '#d8cfc0' }} glow={0.15} />
      {OLD && <B p={[-6.45, 0.775, 2.0]} s={[0.2, 0.01, 0.14]} c="#e9b4c8" />}
      {!OLD && <BirthdayCard />}
      {!OLD && <CakeBox />}
      {!OLD && <OfficeBookTitles />}
      {!OLD && <OfficeAging room={room} />}
      {/* poster-style details on the things people left (new look only) */}
      <Decal art="badge" p={[-5.2, 0.785, 2.3]} s={[0.09, 0.135]} rot={[-Math.PI / 2, 0, 0.3]} />
      <Decal art="keyboard" p={[-3.4, 0.807, 2.35]} s={[0.45, 0.15]} rot={[-Math.PI / 2, 0, 0]} />
      <Decal art="swimBookOpen" p={[-0.8, 0.8135, 2.3]} s={[0.5, 0.31]} rot={[-Math.PI / 2, 0, 0]} />
      {/* posters, notices and stickers (new look only) */}
      <Decal art="gagMeeting" p={[7.39, 1.75, -4.4]} s={[1.0, 1.42]} rot={[0, -Math.PI / 2, 0.01]} glow={0.22} />
      <Decal art="gagPerf" p={[7.39, 1.75, -3.1]} s={[1.0, 1.42]} rot={[0, -Math.PI / 2, -0.015]} glow={0.22} />
      <Decal art="gagOkr" p={[7.39, 1.8, 0.55]} s={[1.5, 1.08]} rot={[0, -Math.PI / 2, 0]} glow={0.22} />
      <Decal art="gagStandup" p={[-room.w / 2 + 0.07, 1.7, -2.6]} s={[1.1, 0.71]} rot={[0, Math.PI / 2, 0.01]} glow={0.22} />
      <Decal art="gagBreak" p={[-room.w / 2 + 0.07, 1.75, 2.5]} s={[0.8, 0.8]} rot={[0, Math.PI / 2, -0.02]} glow={0.22} />
      <Decal art="gagKitchen" p={[-room.w / 2 + 0.07, 2.2, 3.55]} s={[0.66, 0.9]} rot={[0, Math.PI / 2, 0.015]} glow={0.22} />
      <Decal art="gagMenu" p={[-room.w / 2 + 0.07, 1.7, 4.7]} s={[0.66, 0.9]} rot={[0, Math.PI / 2, 0]} glow={0.22} />
      <Decal art="gagConfRoom" p={[7.39, 1.6, 2.25]} s={[0.56, 0.26]} rot={[0, -Math.PI / 2, 0]} glow={0.22} />
      <Decal art="stickAgent" p={[-5.6, 1.02, -2.375]} s={[0.2, 0.083]} rot={[0, 0, 0.06]} glow={0.2} />
      <Decal art="stickReorg" p={[-3.08, 1.0, -2.375]} s={[0.2, 0.083]} rot={[0, 0, -0.08]} glow={0.2} />
      <Decal art="stickDebt" p={[-1.2, 1.02, 1.825]} s={[0.2, 0.083]} rot={[0, 0, 0.04]} glow={0.2} />
      <Decal art="stickHuman" p={[-5.95, 1.0, 1.825]} s={[0.2, 0.083]} rot={[0, 0, -0.05]} glow={0.2} />
      {/* Human Voices, the last thing this team shipped: launch poster, roadmap, dashboard printout taped to the meeting rooms' glass (the wall that stood here is gone, Shuyang 12-14); cake box, crew tee and sticker on the desks */}
      <Decal art="hvPoster" p={[0.35, 1.62, GLASS]} s={[1.0, 1.43]} rot={[0, Math.PI, 0.01]} glow={0.22} />
      <Decal art="hvRoadmap" p={[-1.35, 1.75, GLASS]} s={[1.65, 1.1]} rot={[0, Math.PI, 0]} glow={0.22} />
      <Decal art="hvDash" p={[-4.6, 1.6, GLASS]} s={[0.62, 0.85]} rot={[0, Math.PI, -0.03]} glow={0.22} />
      {!OLD && (
        <>
          <mesh position={[-2.68, 0.795, 1.98]} rotation={[0, -0.2, 0]}>
            <boxGeometry args={[0.3, 0.03, 0.36]} />
            <meshStandardMaterial color="#27405e" roughness={1} />
          </mesh>
        </>
      )}
      <Decal art="hvTee" p={[-2.68, 0.812, 1.98]} s={[0.3, 0.36]} rot={[-Math.PI / 2, 0, -0.2]} />
      <Decal art="hvSticker" p={[-1.7, 1.0, 1.825]} s={[0.2, 0.083]} rot={[0, 0, 0.07]} glow={0.2} />
      {/* stairwell partition */}
      <B p={[7.5, room.h / 2, -1.5]} s={[0.2, room.h, 9]} c="#d4cfc4" />
      {/* whiteboard */}
      <Panel p={[-room.w / 2 + 0.12, 1.6, 0]} rot={[0, Math.PI / 2, 0]} s={[3, 1.4]} art="whiteboard" lines={['[directory] → [ credits ] → [big screen]', '                  🦖', '', '1 DAY TO SHUTDOWN', '  (12) (7) (5) (3) (2)']} opts={{ w: 640, h: 300, bg: '#f2f2ee', fg: '#2a4a8a', size: 34 }} glow={0.2} />
      {/* printer */}
      {OLD && <B p={[6.95, 0.5, -5.3]} s={[0.9, 1, 0.7]} c="#cfcfc9" />}
    </Shell>
  )
}

export function Rooms() {
  return (
    <>
      <RVInterior />
      <B23Lobby />
      <Basement />
      <Office />
    </>
  )
}

import { ROOMS, RV } from './layout.js'
import { OutsideView } from './OutsideViewFable.jsx'
import { RV_CUTAWAY } from './RVFable.jsx'

// The RV's three windows, looking out of the real trailer on the old parking lot (OutsideViewFable
// does the work). Leaf shadows from the tree by the trailer lie on the glass.
const FLOOR_Y = 0.97 // the RV floor above the ground outside (RVFable: FLOOR + the body's floor)
const X = ROOMS.rv.w / 2
const Z = ROOMS.rv.d / 2

// room-local pane centre, size and facing (rotation about y). The panes sit almost on the wall,
// set back inside the frames that RoomsFable builds round them.
// (the door's own little window stays covered by the daily-loop sheet taped over it)
const PANES = [
  { id: 'west', p: [-X + 0.008, 1.5, -1.6], s: [1.2, 0.6], ry: Math.PI / 2 },
  { id: 'east', p: [X - 0.008, 1.5, 1.6], s: [1.0, 0.6], ry: -Math.PI / 2 },
  { id: 'rear', p: [0, 1.4, -Z + 0.008], s: [1.0, 0.5], ry: 0 },
]

export const RVWindows = () => <OutsideView where="rv" at={[RV.x, FLOOR_Y, RV.z]} rotY={RV.rot} panes={PANES} cut={RV_CUTAWAY} />

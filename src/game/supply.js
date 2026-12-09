// The daily supply box at the RV door (user 12-09). One courier a day comes in late morning
// (DELIVERY); before that the box at the door is still yesterday's. Each new box sits closed until
// E opens it (flags.supplyOpenKey = the delivery day it was opened). Only day one's (ch1 1-9a, an
// evening drop) is a task. While the smoke has the flights suspended (ch3 3-4, 7/24, until the air
// clears on 7/28) no box comes and the sky lanes outside thin out (OutsideWorldFable Drones).
export const DELIVERY = '10:30'
export const SUSPENDED = ['2046-07-24', '2046-07-27'] // first and last day without flights

export const flightsSuspended = (s) => !!s.date && s.date >= SUSPENDED[0] && s.date <= SUSPENDED[1]

const prevDay = (d) => {
  const t = new Date(d + 'T12:00:00Z')
  t.setUTCDate(t.getUTCDate() - 1)
  return t.toISOString().slice(0, 10)
}

// the day the box now at the door was delivered
export const deliveryKey = (s) => {
  let d = (s.clock || '00:00') >= DELIVERY ? s.date : prevDay(s.date)
  if (d >= SUSPENDED[0] && d <= SUSPENDED[1]) d = prevDay(SUSPENDED[0])
  // day one: the first box came that evening, there is none from before it
  if (s.chapter === 1) d = s.date
  return d
}

export const boxHere = (s) => s.phase === 'play' && (s.chapter > 1 || !!s.flags.supplyDrop)
export const boxOpen = (s) => s.flags.supplyOpenKey === deliveryKey(s)
export const boxLabel = (s) => (s.chapter === 1 ? '打开补给箱' : (s.smoke || 0) >= 2 ? '打开补给箱（有烟的日子）' : '打开补给箱（之后每天）')
export const openedLabel = (s) => (flightsSuspended(s) ? '看补给箱（无人机停飞的日子）' : boxLabel(s))

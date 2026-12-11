// Phones and tablets (user 12-07: "能把他变成手机上也能玩吗"). A touch device without a fine
// pointer gets on-screen controls (src/ui/Touch.jsx); desktops are unchanged. ?touch forces it on.
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams()
const mm = (q) => typeof matchMedia !== 'undefined' && matchMedia(q).matches
export const IS_TOUCH = Q.has('touch') || (mm('(pointer: coarse)') && !mm('(any-pointer: fine)'))
if (IS_TOUCH && typeof document !== 'undefined') document.documentElement.classList.add('touch')

// shared with Player.jsx: stick (mx right, my forward, -1..1) and look deltas in px since last frame
export const touch = (globalThis.__lcTouch ||= { mx: 0, my: 0, dx: 0, dy: 0, run: false, jump: false })

const KEY = { Enter: 'Enter', Escape: 'Escape', Tab: 'Tab', KeyE: 'e', KeyB: 'b', ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown' }
// The game's keyboard handlers listen on window; inputs (terminal Tab, history) on the element.
export function key(code, type = 'keydown', target = window) {
  target.dispatchEvent(new KeyboardEvent(type, { code, key: KEY[code] || code, bubbles: true, cancelable: true }))
}

// Contact sheet of every poster-style texture: open /posters.html while `npm run dev` is running.
// Not part of the game; safe to delete together with posters.html.
import { POSTER_NAMES, posterTexture } from './world/posterTextures.js'

const grid = document.getElementById('grid')
for (const name of POSTER_NAMES) {
  const fig = document.createElement('figure')
  fig.appendChild(posterTexture(name).image)
  const cap = document.createElement('figcaption')
  cap.textContent = name
  fig.appendChild(cap)
  grid.appendChild(fig)
}

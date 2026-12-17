# Last Commit · Playable Version 0.4

Twenty years from now, AI does all productive work, and Earth has become a human reserve. Former workplaces are preserved as historic sites.
In the summer of 2046, volunteer ranger Yao Xu arrives at the Logoog Bayside Campus Historic Site (site #A-0291, Mountain Park, CA),
and spends the summer chatting over IRC, on a 2013 Prismbook laptop, with Dimitri Volkov, a former Logoog engineer who was the last person to leave.
By the end of the summer Yao finishes the small thing Dimitri left unfinished eleven years ago. Five chapters, approximately 80 minutes.

**Play in your browser:** [English](https://shuyangl.com/last-commit/en/) · [中文](https://shuyangl.com/last-commit/zh/)  
Desktop keyboard and mouse recommended. Each link opens the game in that language; you can switch on the title screen.

[Why I Made This Game](https://shuyangl.com/link/2026/12/13/why-i-made-last-commit.html)

## Chapters

| | English | 中文 | In-game dates |
| --- | --- | --- | --- |
| 1 | Noob | 新人 | June 14 |
| 2 | Signal | 信号 | June 15 – 29 |
| 3 | Smoke | 山火 | July 4 – 24 |
| 4 | Silence | 沉默 | July 24 – August 2 |
| 5 | Last Commit | Last Commit | August 2 |

The game is a first-person walk around an abandoned tech campus (buildings B21–B25, the central Geek Square, a dinosaur skeleton called Old Dan). There is no combat and no fail state: you explore, repair a few things, read what people left behind, and talk to Dimitri. Names you find around the campus are collected in the Prismbook (66 in total, most of them optional); the **Names** page on the title screen keeps the ones you have found across playthroughs.

## Screenshots

![The Last Commit title screen at the campus entrance gates](docs/screenshots/title-screen.png)
*A summer at the human reserve begins.*

![Geek Square at dusk: the dark screen box over the B23 entrance, the red skybridge and the paving letters](docs/screenshots/geek-square.png)
*Geek Square at dusk, under the screen that hasn't shown anything in years.*

![The ranger's RV in an old parking lot among the redwoods](docs/screenshots/rv.png)
*An old RV becomes home for the summer.*

![The crape myrtle growing out of the dry fountain](docs/screenshots/fountain.png)
*The crape myrtle in the fountain. Nobody cut it down.*

## Getting Started

Requires Node.js 20 or later.

```bash
npm install
npm run dev
```

Open the URL shown in your terminal (usually http://localhost:5173), then select **New game** or **Chapters** on the title screen.

The game is fully playable in English and Chinese. The language comes from the URL (`/en/` or `/zh/`); otherwise the last language you picked is used. Switch with the link on the title screen.

- **Performance:** Add `?lite` to the URL to disable post-processing if the game runs slowly.
- **Saving:** The game saves automatically at the start of each story segment. Your position and collected items are saved every three seconds. Select **Continue** on the title screen to resume.
- **Automated playtesting:** Use `?test` for minimal graphics.
- **Build and deploy:** `npm run build` writes `dist/`. Every push to `main` is built and published by `.github/workflows/deploy.yml`.

## Controls

| Key | Action |
| --- | --- |
| W A S D / Arrow keys | Move |
| Shift | Run |
| Space | Jump (outdoors) |
| Mouse | Look around |
| E | Examine / use (hold the key when prompted) |
| E / Enter / Space / Esc / Click | Dismiss text pop-ups |
| B | Open the Prismbook (does not close it, since you may need to type the letter b) |
| Esc | Close the Prismbook when open. Otherwise, open the pause menu (the browser releases the mouse first). |
| Alt+1 / 2 / 3 (Mac: ⌥1 / 2 / 3; Ctrl+number also works) | Switch between IRC / Terminal / Notes in the Prismbook, or click the tabs at the top |
| Number keys 1 2 3 | Choose replies / options in IRC or the terminal, or select between on-screen choices (Enter does not choose for you) |
| Enter | Send (scripted dialogue is prefilled); skip waiting when the input is empty; speed up title cards and montages |
| Tab | Complete nicknames and /commands in IRC, or commands and filenames in the terminal; accept the gray `today` suggestion in the final commit |
| M | Toggle sound |

On phones and tablets the game shows on-screen controls instead (add `?touch` to force them on).

You are offline whenever the Prismbook is closed. Wi-Fi is only available near repaired access points (APs). Recharge at the RV after repairing its solar panel, or in the B23 basement.

## Story Scripts

Dialogue is read directly from `docs/script/ch*.md` (Chinese) and `docs/script/en/ch*.md` (English, same structure; a section missing there falls back to Chinese). The parser in `src/story/parse.js` handles code blocks, choices, and interaction markers (`【可交互】`).
Editing dialogue in the scripts updates it in the game. Preserve the script format:

- Write one `<nick> text` line per message inside a code block.
- Use `> [A] ...` for choices.
- Use `**[A]**` followed by a code block for a branch.
- Use `**（回到主线）**` to return to the main storyline.

The Chinese markers above are part of the script syntax and stay unchanged in both languages, as do the `【可交互：…】` labels, which the code uses as keys. Chinese text written in the game code (objectives, hints, prompts) gets its English in `src/game/en.js`.

## Design Documents

- `docs/GDD.md`: Setting, characters, timeline, and rules (Chinese). The source of truth for the world.
- `docs/script/ch1-baodao.md` … `ch5-last-commit.md`: The five chapter scripts (Chinese master), with `docs/script/en/` holding the English scripts.
- `docs/script/ambient.md`: Dimitri's short messages while Yao walks around, triggered by the access point the Prismbook is on.
- `docs/script/names.md`: Every name that can be found on campus and where it is.
- `docs/script/beat-sheet.md`: One-page outline of the five chapters.
- `docs/easter-eggs.md`: Record of running gags, in-world text, and callbacks, organized by gag, person, and place.

## Project Structure

- `src/palette.js`: Overall color palette (sky, fog, sunlight, grass, and trees) and sun direction. Start here to adjust the atmosphere.
- `src/Effects.jsx`: Post-processing: bloom, saturation, contrast, tone mapping, and vignette.
- `src/App.jsx`: Canvas and scene.
- `src/game/`: Game logic: `store.js` for state; `director.js` for story utilities (interactions, pop-ups, fades, and time jumps); `irc.js` for dialogue playback; `shell.js` for the basement machine's simulated terminal and Git; `things.js` for all interactable objects; `ambient.js` for Dimitri's walk-around messages; `names.js` for the name hunt; `en.js` for English UI strings; and `chapters/ch1-6.js` for chapter flow (`ch6.js` is the second half of Chapter 5).
- `src/ui/`: Title screen, HUD, and Prismbook (IRC / Terminal / Notes / LDAP login at startup).
- `src/world/Rooms.jsx`: Interiors: the RV, the B23 ground-floor lobby, the B23 second-floor office, and the B23 basement. These are placed far outside the campus and reached by teleporting.
- `src/world/StoryProps.jsx`: South gate, AP boxes, fallen lamppost, RV rooftop wiring, plant information signs, B23 vent, and basement door.
- `src/Player.jsx`: First-person movement, basic collision detection, and crosshair targeting for interactions.
- `src/Atmosphere.jsx`: Gradient sky, distant mountains and golden grassy slopes, distant canopy-roofed buildings and amphitheater tent, fog, sunlight, and floating dust.
- `src/world/layout.js`: Building, road, and prop positions and colliders. Edit this file to change the layout.
- `src/world/Buildings.jsx`: B21–B25 office buildings (curved metal roofs, glass atriums, sunshades, colorful stair towers, and skybridges), vines, and the collapsed B24.
- `src/world/RV.jsx`: Yao Xu's RV trailer and the old parking lot.
- `src/world/Dino.jsx`: The dinosaur skeleton Old Dan, its plinth, and flamingos.
- `src/world/Nature.jsx`: Ground, roads, trees (coast live oaks, redwoods, plane trees, Chinese pistaches, olives, a few Canary Island pines, and the crape myrtle in the fountain), windblown grass, wildflowers, fallen leaves, and rocks.
- `src/world/Props.jsx`: Campus signs, fountain, benches, lampposts, abandoned belongings, and sticky notes.
- `src/world/textures.js`: Procedural textures for grass, concrete, walls, vines, and signs.
- `src/world/*Fable.jsx`: Detailed models and set dressing layered over the base scene (trees, the fountain, the Geek Square screen, Fe's Kitchen, the B23 lobby and office props, the fox, the supply drone, and so on).

All models are built directly in code with Three.js / React Three Fiber, without Blender.

# Last Commit · Playable Version 0.3

Twenty years from now, AI does all productive work, and Earth has become a human reserve. Former workplaces are preserved as historic sites.
In the summer of 2046, volunteer ranger Yao Xu arrives at the Logoog Bayside Campus Historic Site (site #A-0291, Mountain Park, CA),
chatting over IRC with former Logoog engineer Dimitri Volkov on an old Prismbook. Five chapters, approximately 75 minutes.

**Play in your browser:** [English](https://shuyangl.com/last-commit/en/) · [中文](https://shuyangl.com/last-commit/zh/)  
Desktop keyboard and mouse recommended. Each link opens the game in that language; you can switch on the title screen.

## Screenshots

![The Last Commit title screen overlooking the campus plaza](docs/screenshots/title-screen.png)
*A summer at the human reserve begins.*

![The Geek Square video wall and red skybridge beside the B23 entrance](docs/screenshots/commons-screen.png)
*The Geek Square screen and red skybridge above the overgrown square.*

![The ranger's RV among the trees in an old parking lot](docs/screenshots/rv.png)
*An old RV becomes home for the summer.*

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

## Controls

| Key | Action |
| --- | --- |
| W A S D / Arrow keys | Move |
| Shift | Run |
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

You are offline whenever the Prismbook is closed. Wi-Fi is only available near repaired access points (APs). Recharge at the RV after repairing its solar panel, or in the B23 basement.

## Story Scripts

Dialogue is read directly from `docs/script/ch*.md` (Chinese) and `docs/script/en/ch*.md` (English, same structure; a section missing there falls back to Chinese). The parser in `src/story/parse.js` handles code blocks, choices, and interaction markers (`【可交互】`).
Editing dialogue in the scripts updates it in the game. Preserve the script format:

- Write one `<nick> text` line per message inside a code block.
- Use `> [A] ...` for choices.
- Use `**[A]**` followed by a code block for a branch.
- Use `**（回到主线）**` to return to the main storyline.

The Chinese markers above are part of the script syntax and stay unchanged in both languages, as do the `【可交互：…】` labels, which the code uses as keys. Chinese text written in the game code (objectives, hints, prompts) gets its English in `src/game/en.js`.

## Project Structure

- `src/palette.js`: Overall color palette (sky, fog, sunlight, grass, and trees) and sun direction. Start here to adjust the atmosphere.
- `src/Effects.jsx`: Post-processing: bloom, saturation, contrast, tone mapping, and vignette.
- `src/App.jsx`: Canvas and scene.
- `src/game/`: Game logic: `store.js` for state; `director.js` for story utilities (interactions, pop-ups, fades, and time jumps); `irc.js` for dialogue playback; `shell.js` for the basement machine's simulated terminal and Git; `things.js` for all interactable objects; and `chapters/ch1-6.js` for chapter flow (`ch6.js` is the second half of Chapter 5).
- `src/ui/`: Title screen, HUD, and Prismbook (IRC / Terminal / Notes / LDAP login at startup).
- `src/world/Rooms.jsx`: Interiors: the RV, B21 lobby, B23 second floor, and B23 basement. These are placed far outside the campus and reached by teleporting.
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

All models are built directly in code with Three.js / React Three Fiber, without Blender.

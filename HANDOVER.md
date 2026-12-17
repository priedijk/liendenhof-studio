# Handover: home studio

State of 2026-12-17, after round 7 (commit `de42d22`). Written for a new Claude session on the PC with Blender.

| Document | Content |
| --- | --- |
| This file | The state, the choices of the user, how the code works, the traps, the tests |
| [NEXT_ROUND.md](NEXT_ROUND.md) | The wishes for round 8, with sizes, positions and prices. Nothing of it is built yet |
| [README.md](README.md) | The design, the keys, the files, how to publish |
| `HANDOVER.md` in the private repository `liendenhof-renovation` | The Blender model `apartment.py`: how to build, bake and export |

## Start

1. Pull both repositories: this one (`git clone https://github.com/priedijk/liendenhof-studio`) and the private `liendenhof-renovation`, next
   to each other. The last commit of `liendenhof-renovation` that this file knows is of 2026-11-23; a newer one wins.
2. Check the tools: Blender 5.2, Node.js, Chrome, and Python with `numpy` and `pillow`. `python` must be a real Python, not the shortcut to the
   Microsoft Store.
3. Start Claude in this folder and give this prompt:

> Read HANDOVER.md, NEXT_ROUND.md and README.md here, and HANDOVER.md in ../liendenhof-renovation. Ask me the open questions
> first. Build the studio part of the next round (curtains, dining table, study light, lamps). Then change the balcony and
> the kitchen in apartment.py and show me quick preview renders. Run the full bake only after I approve them.

The user wants to do the Blender work and the renders on this PC (2026-12-17). "No baking yet" in NEXT_ROUND.md is of the day before: it
now means no full bake before the user approves the preview.

Work on one PC at a time. Pull before you start and push when you stop.

## What the user wants

- The 3D studio must look, feel and move like https://petal-row-studio.openai.chatgpt.site/ (buttons, views, smoothness, render).
- **Claude is the interior designer.** Decide what goes together and say why. Ask only when the user must choose.
- Style: one calm mix of Japandi and warm natural, "whatever is the most cohesive". Light oak, linen, sage, sand, bamboo; black only
  in thin lines; terracotta and cognac in small things. Decoration: lived-in but calm, much free space.
- **Keep performance in mind in each round.** Measure the old and the new version before you publish.
- Living room: films, series and games on the TV.
- The cats Murphy (cream) and Riley (black, white bib) are real cats. Shelter photos of them must not go in a repository.
- Replies in simple, short English. Say what failed, what you skipped and what you did not test.

### Pieces that the user owns
| Piece | Facts |
| --- | --- |
| Sofa | Two seats, dark blue leather, **matte**, 2 m wide |
| Desk | 80 cm deep, 200 or 220 cm wide (not measured; the model has 220). White ALEX unit right, two legs left |
| PC | Lian Li Lancool 216, black, on the right side. No light on the parts inside |
| Screens | 34-inch ultrawide in the middle, 25-inch on the left, on one dual arm |
| Chair | Secretlab Omega, black and grey |
| Lamps | SINNERLIG bamboo (dining table), NYMÖ / SKAFTET floor lamp, JAKOBSBYN globe (bedroom) |
| Other | Wooden giraffe (90 cm in the model), two Rotterdam prints, terracotta bathroom tiles, sand kitchen, green walls |

The grey round table with black legs will be sold.

### Approved by the user
Round light oak table of 120 cm, PAX wardrobes in grey-beige, a ceiling hook for the bamboo lamp, inside doors in warm white,
olive or brown bedroom curtains (olive is in the model).

### Proposed, not confirmed
Oak sliding door with ribbed glass, sideboard in the hall, ribbed oak washbasins with lit mirrors, the armchair at the window,
the 65-inch TV (a 55-inch version is in the list), the litter cabinet in the hall.

## Open questions for the user

1. Dining table: is the layout with the chairs at the diagonals right? (NEXT_ROUND.md, part 4)
2. Which size is the TV?
3. One litter box is in the design. The usual advice is one more than the number of cats, so three. Add more?
4. How wide is the desk, 200 or 220 cm?
5. Do the front fans of the PC have light?
6. Keep the armchair?

The user will measure each room and make photos. Ask for a photo of the view from each window: it gives the largest visible gain.
Put this material in `input/`. Git ignores that folder, because this repository is public.

## How the code works

- One page, three.js r160 from a CDN, no build step. `index.html` is the engine; the README lists the other files.
- Plan coordinates: x = east, y = north, z = up, in metres. In three.js that is `(x, z, -y)`; use `P3(x, y, z)`.
- A catalogue piece has its front towards -y. `rot` 0 = front south, `E` = front west, `W` = front east, `Math.PI` = front north.
- The rooms are lit by baked light maps: day, `evening/` and `white/` (white balcony bricks). The shader is `bakedShader` in `index.html`.
  Furniture, doors and cats are lit live, by one sun and by a picture of the room (`makeRoomLight` in `light.js`).
- `SURFACE` in `light.js` adds the dark corners, the wall texture and the reflection in the oak floor.
- Pieces that were fixed in the Blender model are cut out of it when the page starts: the list `LOOSE` in `index.html`.
- Wall pieces (the cats' steps) have `wall: true` and a height `lift`. `linkSteps()` finds the route of the cats.
- The styles are in `STYLES` in `catalog.js`. **Our design** is the key `home`.
- A visitor keeps the old layout in the browser. After a change in `home`, the user must click **Our design** one time.
- Open the page with `#debug` to get `window.__wt` with all test functions.

## Additions to NEXT_ROUND.md

Found in the code on 2026-12-17. These points are not in that file.

- **The lamp shader has six places** (`LAMP_N`, and the number 6 in `bakedShader`), and **Our design** uses all six: hall, two
  bedside lamps, desk, floor lamp, pendant. The study plan makes nine. The shader takes the six lamps nearest to you, so a lamp
  in another room goes out while you can see it. Raise the number, or first choose the lamps of the rooms in view. Each place costs
  time for each pixel, and the study is the slowest room (52-56 fps), so measure it.
- The basket is now at (10.03, 6.89) and the food place at (10.145, 5.03).
- Keep the hall free: a litter cabinet at (3.69, 2.53) closed the way to the bedroom. It stands at (5.76, 2.532) now. After each move,
  run the function test; it walks to the bedroom.
- **The kitchen must be the one of the Superkeukens order** (confirmed by the user on 2026-12-17; NEXT_ROUND.md, part 5). It also needs
  changes in `index.html`. The values there are those of the model now, not of the order:
  - `TOPS` and `plant_kitchen` in `LOOSE` (`up`): worktop 0.96 now, 0.972 in the order.
  - `TALL` and `tallBox`: top of the tall cabinets 2.33 now, 2.31 in the order. The order also changes the widths, so check the box.
  - The shop still measures on site, so take the sizes from the model after the change, not from this list.

## A new model from Blender

Follow "A new model from Blender" in the README. Also:

- Run it in `liendenhof-renovation`, with the output in its own folder (the paths are those of that handover):
  - Preview picture: `"C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b -P apartment.py -- out-prev render kitchen_sink,kitchen_hob,kitchen_tall,balcony_prev 128 60`.
    These preview cameras exist already
  - Preview in the studio, without light maps: the same with `-- out-prev glbfast`. Copy it to a copy of this folder, not over this one.
  - Model and bake: the same with `-- out glb`. The studio needs this one. `-- out both all 384 100` also makes all renders.
- `publish.mjs` in `liendenhof-renovation` publishes the **other** website (`priedijk/liendenhof`). It does not update this studio.
- Save the old `apartment.json`, `apartment.glb.json`, `lightmaps/` and `textures/` first, or commit before you copy.
- The studio depends on positions in the model. When a part moves, check `LOOSE`, `TOPS`, `TALL`, `tallBox` and `STEPS` in `index.html`, the room
  boxes in the call of `makeSurfaces`, the boxes in `tools/find-wall-light.mjs` and the rows in `tools/fill-floor-light.py`.
- The fill tools repair black places below the rugs and behind the old steps, books and towel. A cleaner way, not tried yet: hide
  these objects during the bake, as `bake_lightmaps()` does with the doors and the cats. Then the fill tools are not necessary.
- The evening light map of the white walls is coarse: the hall wall shows light stripes when you stand close. More texels for
  `Wall white` in the bake would solve that.

## Tests

The tests start their own server and a hidden Chrome. Install one time in this folder: `npm install --no-save puppeteer-core`.

| Command | Checks |
| --- | --- |
| `node tools/test/functions.mjs` | All functions. Good only when it says `0 failed` |
| `node tools/test/places.mjs` | Each piece stands on its place in each style |
| `node tools/test/wall-pieces.mjs` | Move, add, copy and remove the cats' steps |
| `node tools/test/transitions.mjs` | The longest frame of each transition |
| `node tools/test/speed.mjs` | Frames per second. `STUDIO=<folder>` measures another copy |
| `node tools/test/pictures.mjs before` | A picture of each room; add `eve` for the evening |
| `node tools/test/live.mjs` | The website after a publish |

The pictures go to `home-studio-shots` in the temp folder (`SHOTS` changes that). Always look at the pictures: the tests do not see
an ugly result. Speed of round 7 on an Intel Iris Xe laptop: living room and kitchen 60 fps, study 52-56, walking 49-58. The same
laptop on battery gives about half (25-30), for the old and the new version. So measure both versions one after the other, on mains power.

## Publish

1. Run `functions`, `places` and `speed`, one after the other. When a test says "The browser is already running", run it again.
2. After a change in a cat, the giraffe or a texture: `tools/make-stock.mjs`. After a change in a style: `tools/make-thumbnails.mjs`.
3. Raise `?v=7` in `index.html` and in the README.
4. Ask the user, commit, push, wait a minute, run `live`.

## Known limits

- Not tested: a real phone, a browser other than Chrome, own photos, own 3D files, the backup file.
- The view outside is a model with public map data, not a photo.
- Room sizes come from the floor plan, not from a measurement.

# Handover: home studio

State of 2026-12-17, after round 8. Written for a new Claude session on the PC with Blender.

| Document | Content |
| --- | --- |
| This file | The state, the choices of the user, how the code works, the traps, the tests |
| [NEXT_ROUND.md](NEXT_ROUND.md) | The wishes and findings for round 9. Nothing of it is built yet |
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
| Desk | 200 x 80 cm (user, 2026-12-17). White ALEX unit right, two legs left |
| PC | Lian Li Lancool 216, black, on the right side. No light on the parts inside |
| Screens | 34-inch ultrawide in the middle, 25-inch on the left, on one dual arm |
| Chair | Secretlab Omega, black and grey |
| Lamps | SINNERLIG bamboo (dining table), NYMÖ / SKAFTET floor lamp, JAKOBSBYN globe (bedroom), a dark grey spring-arm clamp lamp (desk, shade turned up) |
| Desk things | Two walnut bookshelf speakers, a white dual monitor arm |
| Wall | Two Displates (metal, 32 x 45): a red sun with a cherry tree, teal mountains with a sunrise |
| Other | Wooden giraffe (90 cm in the model), two Rotterdam prints, terracotta bathroom tiles, sand kitchen, green walls |

Not moving along: the grey round table with black legs and its two grey chairs, the mango TV stand, the old TV. The KALLAX: not decided.

### Approved by the user
Round light oak table of 120 cm with a chair at each diagonal, the 65-inch TV, the L-shaped lounge on the balcony, PAX wardrobes in grey-beige, a ceiling hook for the bamboo lamp, inside doors in warm white,
olive or brown bedroom curtains (olive is in the model).

### Proposed, not confirmed
Oak sliding door with ribbed glass, sideboard in the hall, ribbed oak washbasins with lit mirrors, the armchair at the window,
the litter cabinet in the hall, the Displates next to the study door, the metal rule
(stainless steel in the kitchen and bathroom, brass on the floor lamps, black for the rest; the user prefers brass, black is fine).

## Open questions for the user

1. Do the front fans of the PC have light?
2. Keep the armchair?
3. See NEXT_ROUND.md: the study window, the ceilings, the KALLAX, a place for a second litter box.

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

## Round 8 (2026-12-17, published as `?v=8`)

Studio:
- Living room: the curtains are denser (opacity 0.8, `shade` at least 1.4); `floor_lamp` is the NYMÖ / SKAFTET (`lamp` / `nymo`).
- Dining: table at (9.36, 5.80), a chair at each diagonal. The basket went to the study window (3.47, 8.12), the food to the side
  of the tall kitchen cabinets (9.97, 4.27). One litter box, in the hall: a second one was tried in the bathroom, in the storage cupboard and
  next to the sofa, and the user left it out for now.
- Study: desk `alex200` at (3.61, 6.79), like the model; the left screen is turned more towards the chair. Two lamps only (user):
  the user's clamp lamp (`tablelamp` / `clamp`) at the left end of the desk, shade up, and an uplight (`lamp` / `uplight`, black;
  brass is in the colours) at (5.85, 7.18). Two speakers (`decor` / `speaker`), the left one between the lamp and the monitor arm.
  The Displates (`decor` / `displates`, a wall piece) hang one above the other between the study door and the wardrobe.
- Balcony: `lounge` type: `corner`, `corner_right` (in our design, at (4.165, 9.57)) and `two` (a NÄMMARÖ-like 2-seater). A low
  acacia table `coffee` / `low`. New tone `metal` (black, grey, brass, white) and the wood `Acacia`.
- The lamp shader has eight places (`LAMP_N`) and stops at the first empty one. An uplight (`b.up` in furniture.js, `m.lampUp`) takes
  two places: its bowl lights only what is above it, and a soft source under the ceiling (`CEIL_GLOW`) stands for the bounce.
- Glass with `transmission` makes three.js draw the whole flat a second time each frame. The model's smoked globe has it, so
  `index.html` turns every transmission material into plain transparency, like the rice-paper panes. Check this after each new model.

Model (the bake of 2026-12-17):
- The kitchen of the Superkeukens order: zand and Mahal Mist by default (`KITCHEN_KEY` -v4), top at 97.2 cm, 72 cm wall cabinets to
  2.31, a 60 cm hob and a hood in the wall cabinet, a flush steel sink, a compact black oven, five spots under the wall cabinets; the
  tall cabinets have long doors (one joint at 0.87, no flaps: the shop's drawing) and stop at 2.31 (`lowerTall` in `index.html` now does nothing when the model is already low).
- RUNNEN-like acacia decking on the balcony; the baked lounge and the pavers are gone. The JAKOBSBYN smoked globe in the bedroom.
  No ceiling light in the study. Desk 200 cm (its window end stayed).
- Changed in the studio for this model: `TOPS` 0.972, `plant_kitchen` up 0.972, `TALL` 2.31, `tallBox`, the four living-room cat
  steps 4.5 cm north (`LOOSE`, `STEPS`, `tools/find-wall-light.mjs`), `rug_study`, `study_books`, `shelfBooks` 20 cm north,
  `SPOTS` in `tools/fill-floor-light.py`, and `wall_warm_white.jpg` in `tools/fill-wall-light.py`.
- The first full bake stopped with "Maximum GPU image size or available GPU memory was likely exceeded" while the studio was open in a
  browser. Close every studio tab before a bake.

Speed on the PC with the RX 7800 XT (capped at 100 fps): old and new the same, kitchen 100, study 100, walking 101, living room 62-74.
Not measured on the laptop.

## After round 8 (2026-12-17, `?v=9`)

On the user's remarks: jagged edges and a bad speed on a 3440 x 1440 screen, flicker between day and evening, the worktop in parts, the litter box in the
bathroom, the balcony sofa.

- **Pixels** (`makePixels` in `light.js`): the cost of a picture is measured once behind the loader (`measure`), and the number of pixels follows from it: the
  PC now draws all of 3440 x 1440 (it was 75% and stretched). The time between frames cannot tell: the card lowers its clock when a page is light.
- **Behind a wall** (`sees`, `draw` in `index.html`): furniture and cats that the walls hide are not drawn, in the mirror too. Doors count as open; from and to
  the balcony everything is drawn. Compared with and without it from 600 random places: no difference. Draw with `draw()`, not `renderer.render`.
- **Day <-> evening**: the pictures of the room for the end are taken first, one a frame (`aim`), then each frame mixes the two (`blend`). Before, the light
  of the furniture changed in five steps.
- The whiskers of a cat are one mesh, and the seam of a cushion joins the rest of its piece (57 -> 19 and 14 -> 8 draw commands).
- **Worktop**: one top, no edge strips. **Sink**: its own material `Sink steel`; full metal only mirrored its own dark bowl. The leaves of the model's plant left a
  black mark on the kitchen tiles: `kitchen_backsplash.jpg` is in the fill tools now.
- **Balcony sofa**: 210 x 145 cm, with back cushions round the corner.
- Tests: Edge can start itself again, and then `puppeteer.launch` fails with "Code: 0" and leaves a browser behind. `launch()` in `tools/test/lib.mjs` connects by the
  port in the profile. `tools/test/wide.mjs` measures each room at 3440 x 1440.
- Speed at 3440 x 1440: 60 fps in the living room, study and hall, 100 in the kitchen and bathroom (the screen has 100 Hz). Fine for the user (2026-12-17, in Brave).
- `LM_PARTIAL=1` with `-- out glb` bakes only what changed (the sink: 64 s in place of 25 minutes).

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
Without Chrome, set `CHROME` to `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`. The fill tools need `numpy`
and `pillow`; where pip refuses to install into Python, make a venv for them.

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
3. Raise `?v=9` in `index.html` and in the README.
4. Ask the user, commit, push, wait a minute, run `live`.

## Known limits

- Not tested: a real phone, a browser other than Chrome, own photos, own 3D files, the backup file.
- The view outside is a model with public map data, not a photo.
- Room sizes come from the floor plan, not from a measurement.

## The PVC shortlist (2026-12-22)

Finishes > Wood floor has only the user's four floors: Stile Core beige (default), vtwonen warm natural, Harbor warm and Core donker. The old floors without a name are gone.

- `floor_sizes` in `apartment.json`: the metres of floor in one image (along and across the planks).
- Core beige follows real photos of a laid floor (user, 2026-12-22): less yellow and about 1.5 x the variation of the product photo. The other three have the colour of the product photo and its variation x 1.5 (an assumption), so approximate. The grain is a drawing, not the real print. The user decides with real samples in the flat.
- A style or an old saved version with a floor that is gone gets the default (`setFloor`). `FLOOR_KEY` is v3, so everyone starts at Core beige.
- The light maps hold light only, so a new floor needs no bake. The light that the floor reflects onto the walls is still that of the old, darker floor until the next bake.
- `FLOOR_PLANKS` in the Blender script makes the images again at the next export.

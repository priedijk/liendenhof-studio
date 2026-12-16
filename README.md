# Home studio

Walk through the apartment, switch styles, replace furniture and hang your own artwork.
The model, the light and the finishes come from the `liendenhof` project.

## Start

Double-click `open-studio.cmd`. It needs Python, and an internet connection for three.js and the fonts.
Your design and your pictures stay in the browser of this PC. Use **Versions > Download backup** to move them to another PC.

## Files

| File | Content |
| --- | --- |
| `index.html` | The walk-through: model, light, doors, cats, paint and finishes |
| `studio.js` | Furniture (`CATALOG`), styles (`STYLES`), artwork, undo, comparison and versions |
| `views.js` | 3D overview and floor plan |
| `apartment.json`, `apartment.glb.json` | Room sizes and the 3D model, made by the Blender script |
| `lightmaps/`, `textures/` | Baked light and materials |
| `looks/` | The pictures of the styles |
| `tools/make-thumbnails.mjs` | Makes the pictures in `looks/` again after a change in `STYLES` |

## A new model from Blender

Copy the new `apartment.json`, `apartment.glb.json`, `lightmaps/` and `textures/` over the old ones.
In `apartment.json`, the last number of the Balcony `rect` must be `10.606`. The Blender script writes `0.8299`, which is wrong.

## Keys

`W A S D` walk, `V` change the view, `M` move furniture, `R` turn a piece, `H` hang artwork, `P` paint, `L` day or evening,
`Ctrl+Z` undo, `Delete` remove the selected piece or artwork.

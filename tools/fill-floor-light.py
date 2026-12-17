# The rugs of the bedroom and the study were part of the baked model, so the floor below them has no light (black). In the studio
# you can move these rugs. This fills the two dark places in the floor's light maps from the light around them. Run it once
# after a new bake of the floor:  python tools/fill-floor-light.py
import numpy as np
from PIL import Image

SPOTS = [(62, 188, 246, 252), (267, 352, 249, 254)]   # rows and columns of the light map (704 x 704): bedroom, study (bake of 2026-12-17)
for name in ['lightmaps/oak_floor.jpg', 'lightmaps/evening/oak_floor.jpg', 'lightmaps/white/oak_floor.jpg']:
    a = np.array(Image.open(name).convert('RGB')).astype(float)
    for r0, r1, c0, c1 in SPOTS:
        for row in range(r0, r1):   # a first guess: straight from the left to the right
            for c in range(c0, c1):
                t = (c - c0 + 1) / (c1 - c0 + 1); a[row, c] = a[row, c0 - 1] * (1 - t) + a[row, c1] * t
        for _ in range(1500):   # then as smooth as the edges allow
            a[r0:r1, c0:c1] = (a[r0 - 1:r1 - 1, c0:c1] + a[r0 + 1:r1 + 1, c0:c1] + a[r0:r1, c0 - 1:c1 - 1] + a[r0:r1, c0 + 1:c1 + 1]) / 4
    Image.fromarray(a.clip(0, 255).round().astype('uint8')).save(name, quality=96, subsampling=0)
    print(name)

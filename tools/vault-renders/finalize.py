# Post-process renders into app assets: frame vignette, soft shadows, final sizes.
import os
import numpy as np
from PIL import Image, ImageFilter
from post import shadow

R = 'renders/'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'images', 'vault') + '/'
os.makedirs(OUT, exist_ok=True)
BG = np.array([0x1c, 0x1c, 0x1c], float)

def save(im, name, size):
    im = im.resize(size, Image.LANCZOS)
    im.save(OUT + name, optimize=True)
    print(name, im.size, os.path.getsize(OUT + name) // 1024, 'KB')

# Frame: darken the wall and fade it to the app background at the edges.
f = Image.open(R + 'frame.png').convert('RGBA')
a = np.asarray(f).astype(float)
n = a.shape[0]
y, x = (np.mgrid[0:n, 0:n] + 0.5) / n * 3.0 - 1.5
r = np.hypot(x, y)
t = np.clip((r - 1.31) / (1.5 - 1.31), 0, 1)
t = t * t * (3 - 2 * t)
wall = (r > 1.295).astype(float)
k = (wall * (0.25 + 0.75 * t))[..., None]
a[..., :3] = a[..., :3] * (1 - k) + BG * k
a[..., 3] = np.where(r > 1.4, 255, a[..., 3])
save(Image.fromarray(a.astype(np.uint8)), 'frame.png', (1700, 1700))

save(Image.open(R + 'door.png'), 'door.png', (1300, 1300))
save(Image.open(R + 'bolts.png'), 'bolts.png', (1300, 1300))

shadow(R + 'wheel.png', R + 'wheel-s.png', 0.012, 0.8)
save(Image.open(R + 'wheel-s.png'), 'wheel.png', (640, 640))

for c in ['black', 'navy', 'white', 'green', 'silver']:
    shadow(R + f'watch-{c}.png', R + f'watch-{c}-s.png', 0.015, 0.85, 0, 0.006)
    save(Image.open(R + f'watch-{c}-s.png'), f'watch-{c}.png', (512, 512))
shadow(R + 'case.png', R + 'case-s.png', 0.015, 0.85, 0, 0.006)
save(Image.open(R + 'case-s.png'), 'case.png', (512, 512))

save(Image.open(R + 'winder.png'), 'winder.png', (420, 420))
save(Image.open(R + 'drawer.png'), 'drawer.png', (660, 300))
shadow(R + 'pull.png', R + 'pull-s.png', 0.02, 0.8, 0, 0.06)
save(Image.open(R + 'pull-s.png'), 'pull.png', (252, 84))
save(Image.open(R + 'quilt.png').convert('RGB'), 'quilt.png', (384, 384))

# Soft contact shadows under parts that float over another layer.
import sys
from PIL import Image, ImageFilter, ImageChops
def shadow(src, dst, blur, opacity, dx=0, dy=0):
    im = Image.open(src).convert('RGBA')
    a = im.getchannel('A')
    w, h = im.size
    sh = Image.new('L', (w, h), 0)
    sh.paste(a, (round(dx * w), round(dy * h)))
    sh = sh.filter(ImageFilter.GaussianBlur(blur * w)).point(lambda v: int(v * opacity))
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    out.putalpha(sh)
    out.alpha_composite(im)
    out.save(dst)
if __name__ == '__main__':
    src, dst, blur, op = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
    dx = float(sys.argv[5]) if len(sys.argv) > 5 else 0
    dy = float(sys.argv[6]) if len(sys.argv) > 6 else 0
    shadow(src, dst, blur, op, dx, dy)

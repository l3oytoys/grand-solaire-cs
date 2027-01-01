# Synthetic "phone photo" JPEGs at the app's upload size (long edge 1400, quality 78, as shrink() produces).
import random, sys
from PIL import Image, ImageDraw, ImageFilter
out=sys.argv[1]; n=int(sys.argv[2])
for k in range(n):
    random.seed(k)
    w,h=(1400,1050) if k%3 else (1050,1400)
    im=Image.new("RGB",(w,h),(random.randint(120,220),)*3)
    d=ImageDraw.Draw(im)
    for _ in range(60):
        x,y=random.randint(0,w),random.randint(0,h)
        d.rectangle([x,y,x+random.randint(40,500),y+random.randint(40,500)],fill=tuple(random.randint(60,240) for _ in range(3)))
    im=im.filter(ImageFilter.GaussianBlur(3))
    noise=Image.effect_noise((w,h),28).convert("RGB")
    im=Image.blend(im,noise,0.18)
    im.save(f"{out}/ph{k}.jpg",quality=78)

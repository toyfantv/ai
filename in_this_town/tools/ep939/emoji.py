"""Draw the episode's emoji (Segoe UI Emoji) to web/assets/emoji939/*.png, so every machine shows the same ones."""
import os
from PIL import Image, ImageDraw, ImageFont
os.makedirs('web/assets/emoji939', exist_ok=True)
F = ImageFont.truetype('C:/Windows/Fonts/seguiemj.ttf', 218)
for n, e in dict(shush=0x1F92B, grimace=0x1F62C, brow=0x1F928, cool=0x1F60E, eyes=0x1F440, flushed=0x1F633, ear=0x1F442, joy=0x1F602, star=0x1F929, huff=0x1F624, rage=0x1F621, think=0x1F914, heart=0x1F60D, sick=0x1F922, gag=0x1F92E, sob=0x1F62D, smirk=0x1F60F, wave=0x1F44B, zany=0x1F92A).items():
    im = Image.new('RGBA', (360, 360), (0, 0, 0, 0)); ImageDraw.Draw(im).text((180, 180), chr(e), font=F, embedded_color=True, anchor='mm')
    b = im.getbbox(); s = max(b[2] - b[0], b[3] - b[1]); o = Image.new('RGBA', (s, s)); c = im.crop(b); o.paste(c, ((s - c.width) // 2, (s - c.height) // 2))
    o.resize((256, 256), Image.LANCZOS).save(f'web/assets/emoji939/{n}.png')

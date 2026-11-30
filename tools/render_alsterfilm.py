"""Render the Around poster film. Python 3.10+, Pillow and FFmpeg (libx264).
Supply a Helvetica Neue Bold face via --font/--index when working off macOS.
Outputs the web film and its matching posters to --out.
"""
from argparse import ArgumentParser
from bisect import bisect_left
from math import hypot, pi, sin
from pathlib import Path
import shutil
import subprocess

from PIL import Image, ImageDraw, ImageFont

parser = ArgumentParser(description=__doc__)
parser.add_argument('--font', default='/System/Library/Fonts/HelveticaNeue.ttc')
parser.add_argument('--index', default=1, type=int)
parser.add_argument('--ffmpeg', default=shutil.which('ffmpeg') or 'ffmpeg')
parser.add_argument('--out', type=Path, default=Path(__file__).resolve().parents[1] / 'dist' / 'assets')
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=True)

W, H, RATE, N = 1200, 900, 30, 22 * 30
S = 2
PAPER = (247, 247, 243)
INK = (18, 18, 17)
LANCZOS = Image.Resampling.LANCZOS


def clamp(x):
    return max(0, min(1, x))


def smooth(start, end, time):
    p = clamp((time-start)/(end-start))
    return p*p*(3-2*p)


def cubic(a,b,c,d,t):
    return tuple((1-t)**3*a[i]+3*(1-t)**2*t*b[i]+3*(1-t)*t*t*c[i]+t**3*d[i] for i in (0,1))


def pixels(text, maxwidth):
    """Build the entire word in one shaped run so the final join is exact."""
    f = ImageFont.truetype(args.font, 1000, index=args.index)
    size = int(maxwidth*S*1000/f.getlength(text))
    font = ImageFont.truetype(args.font, size, index=args.index)
    bbox = font.getbbox(text)
    img = Image.new('L',(bbox[2]-bbox[0],bbox[3]-bbox[1]))
    ImageDraw.Draw(img).text((-bbox[0],-bbox[1]),text,font=font,fill=255)
    return img.crop(img.getbbox()), font


def runs(indices):
    parts=[]
    for i in indices:
        if parts and parts[-1][-1]+1==i:
            parts[-1].append(i)
        else:
            parts.append([i])
    return parts


opening, opener_font = pixels('5 km?',1019)
word, word_font = pixels('Zusammen.',1019)
X_OPEN, Y_OPEN = 91, 138
x_end, y_end = 91, 185
# Locate the question mark and isolate its actual punctuation dot from the font.
q_start = int(opener_font.getlength('5 km'))-round(3*S)
q_mark = opening.crop((q_start,0,opening.width,opening.height))
rows = runs(y for y in range(q_mark.height) if q_mark.getbbox() and q_mark.crop((0,y,q_mark.width,y+1)).getbbox())
assert len(rows)==2, 'Choose a face with a clearly detached question dot'
dot_box = q_mark.crop((0,rows[-1][0],q_mark.width,q_mark.height)).getbbox()
l,t,r,b = dot_box
dot_left = q_start+l
dot_top = rows[-1][0]+t
dot_right = q_start+r
dot_bottom = rows[-1][0]+b
dot_w,dot_h = (dot_right-dot_left)/S,(dot_bottom-dot_top)/S
origin = (X_OPEN+(dot_left+dot_right)/(2*S),Y_OPEN+(dot_top+dot_bottom)/(2*S))
ImageDraw.Draw(opening).rectangle((dot_left,dot_top,dot_right,dot_bottom),fill=0)
# Store per-glyph cuts at real white columns. Space between '5' and 'k' stays generous.
x_groups = runs(x for x in range(opening.width) if opening.crop((x,0,x+1,opening.height)).getbbox())
assert len(x_groups)==4, f'Unexpected opener glyphs: {len(x_groups)}'
glyphs = [(g[0]/S,opening.crop((g[0],0,g[-1]+1,opening.height))) for g in x_groups]
approx_break = int(word_font.getlength('Zusam'))
columns = word.getprojection()[0]
cuts = [i for i in range(approx_break-32,approx_break+32) if columns[i]==0]
assert cuts, 'The word needs a clean cut between its adjacent m glyphs'
cut = min(cuts,key=lambda i:abs(i-approx_break))
parts = ((0,word.crop((0,0,cut,word.height))), (cut/S,word.crop((cut,0,word.width,word.height))))

# The path is deliberately an open schematic, with one turn and two quieter bends.
segments = [
    ((origin[0]+1,origin[1]+81),(1073,539),(979,554)),
    ((874,570),(855,711),(724,729)),
    ((570,750),(540,609),(415,639)),
    ((316,661),(259,722),(184,682)),
    ((118,646),(113,585),(167,550)),
    ((198,530),(239,500),(245,459)),
]
path = [origin]
for b,c,d in segments:
    a = path[-1]
    path.extend(cubic(a,b,c,d,i/100) for i in range(1,101))
sizes = [0.0]
for a,b in zip(path,path[1:]):
    sizes.append(sizes[-1]+hypot(b[0]-a[0],b[1]-a[1]))


def sample(f):
    distance = clamp(f)*sizes[-1]
    i = max(1,min(len(path)-1,bisect_left(sizes,distance)))
    q = (distance-sizes[i-1])/(sizes[i]-sizes[i-1])
    a,b=path[i-1],path[i]
    return i,tuple(a[j]+(b[j]-a[j])*q for j in (0,1))


def draw_mask(canvas, sprite, x, y, top, bottom):
    """Reveal moving type through a stationary, tightly defined type area."""
    ox,oy = round(x*S),round(y*S)
    sy=max(0,round(top*S)-oy)
    ey=min(sprite.height,round(bottom*S)-oy)
    if ey>sy:
        piece=sprite.crop((0,sy,sprite.width,ey)) if sy or ey<sprite.height else sprite
        canvas.paste(255,(ox,oy+sy),piece)


def ball(draw, pt, rx, ry, radius, fill=255, outline=None, width=1):
    x,y=pt
    bb = tuple(round(v*S) for v in (x-rx,y-ry,x+rx,y+ry))
    draw.rounded_rectangle(bb,radius=max(0,round(radius*S)),fill=fill,outline=outline,width=round(width*S))


def text_mask(lines, size, step, face):
    font = ImageFont.truetype(args.font, size*S, index=face)
    boxes = [font.getbbox(line, anchor='ls') for line in lines]
    top = min(b[1] for b in boxes)
    width = max(b[2] for b in boxes)
    height = (len(lines)-1)*step*S + max(b[3] for b in boxes)-top
    sprite = Image.new('L', (width+4, height+4))
    for n, line in enumerate(lines):
        ImageDraw.Draw(sprite).text((0, -top + n*step*S), line, font=font, anchor='ls', fill=255)
    return sprite


def place_text(canvas, sprite, x, y, opacity):
    if opacity <= 0:
        return
    assert x + sprite.width/S <= W - 55
    mask = sprite if opacity >= 1 else sprite.point(lambda v: round(v*opacity))
    canvas.paste(255, (round(x*S), round((y+9*(1-opacity))*S)), mask)


# Give the opening, the reply and the outcome their own still reading beats.
opening_copy = text_mask(['Ich würde gern mitlaufen.', 'Ich schaffe nur fünf Kilometer.'], 63, 76, 0)
speaker = text_mask(['Hannah im Gruppenchat'], 49, 60, 0)
reply = text_mask(['Wir drehen', 'früher um.'], 143, 132, args.index)
bridge = text_mask(['Krugkoppelbrücke'], 56, 64, 0)
outcome = text_mask(['Jetzt kann ich mitlaufen.'], 63, 74, 0)


def render(t):
    art = Image.new('L', (W*S, H*S))
    draw = ImageDraw.Draw(art)
    outward = smooth(5.8, 11.4, t)
    homeward = smooth(14.4, 18.6, t)
    i, tip = sample(outward)
    if outward > 0:
        draw.line([(round(x*S), round(y*S)) for x,y in [*path[:i],tip]],
                  fill=255, width=round(5*S), joint='curve')
        rad = max(2, 9*smooth(5.9, 6.45, t))
        ball(draw, origin, rad, rad, rad, fill=0, outline=255, width=min(4,rad))

    # The detached question dot carries the route into Hannah's reply.
    for j, (gx, glyph) in enumerate(glyphs):
        delay = (3-j)*.075
        lift = smooth(5.85+delay, 6.52+delay, t)
        y = Y_OPEN - (opening.height/S+44)*lift
        draw_mask(art, glyph, X_OPEN+gx, y, Y_OPEN-2, Y_OPEN+opening.height/S+13)
    place_text(art, opening_copy, 91, 528, 1-smooth(5.45, 6.05, t))

    answer_opacity = smooth(6.62, 7.38, t)*(1-smooth(13.95, 14.64, t))
    place_text(art, speaker, 91, 52, answer_opacity)
    place_text(art, reply, 91, 143, answer_opacity)
    # Label the exact point where the outbound trace stops and reverses direction.
    place_text(art, bridge, path[-1][0]+33, path[-1][1]-30,
               smooth(10.52, 11.17, t)*(1-smooth(17, 17.7, t)))
    if homeward:
        _, tip = sample(1-homeward)
        ball(draw, path[-1], 9, 9, 9, fill=0, outline=255, width=4)
    shrink = smooth(5.68, 6.25, t)
    squash = sin(pi*smooth(5.38, 5.85, t))
    rx = (dot_w/2*(1-shrink)+10*shrink)*(1+.14*squash)
    ry = (dot_h/2*(1-shrink)+10*shrink)*(1-.27*squash)
    ball(draw, (tip[0], tip[1]+(dot_h/2-ry)*(1-shrink)), rx, ry, min(rx,ry)*shrink)

    # Restore the precise original word shape as its two halves settle into place.
    for j, (offset, part) in enumerate(parts):
        start = 14.68 + j*.28
        entry = smooth(start, start+1.04, t)
        if entry == 0:
            continue
        lock = smooth(start+.32, 16.62, t)
        settle = sin(pi*smooth(16.1, 16.94, t))*(1 if j==0 else -1)
        dx = (7 if j==0 else 15)*(1-lock)+3.2*settle
        dy = (word.height/S+32)*(1 if j==0 else -1)*(1-entry)
        dy += (-9 if j==0 else 9)*(1-lock)+2.7*settle
        draw_mask(art, part, x_end+offset+dx, y_end+dy, y_end-10, y_end+word.height/S+10)
    place_text(art, outcome, 91, 353, smooth(16.22, 17.04, t))

    mask = art.resize((W,H), LANCZOS)
    bg = Image.new('RGB', (W,H), PAPER)
    bg.paste(INK, (0,0,W,H), mask)
    return bg


assert x_end>=90 and x_end+word.width/S<=1110
assert X_OPEN+opening.width/S<=1110
assert min(y for x,y in path)>H*.075 and max(y for x,y in path)<H*.925
out=args.out
clip=out/'alsterrunde-zusammen.mp4'
proc=subprocess.Popen([args.ffmpeg,'-y','-hide_banner','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(RATE),'-i','-','-an','-c:v','libx264','-crf','17','-preset','fast','-profile:v','high','-level','4.0','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',str(clip)],stdin=subprocess.PIPE)
try:
    for n in range(N):
        frame=render(n/RATE)
        proc.stdin.write(frame.tobytes())
finally:
    proc.stdin.close()
    result=proc.wait()
if result:
    raise RuntimeError(f'Encoder status {result}')
assert clip.stat().st_size<1_200_000
# Match the posters to the encoded endpoints rather than a nearby pre-encode frame.
for n,name in [(0,'start'),(N-1,'ziel')]:
    subprocess.run([args.ffmpeg,'-y','-hide_banner','-loglevel','error','-i',str(clip),'-vf',f'select=eq(n\\,{n})','-frames:v','1','-lossless','1',str(out/f'alsterrunde-zusammen-{name}.webp')],check=True)
print(f'{clip.stat().st_size} bytes; {N/RATE:.2f} s; {W}×{H}')

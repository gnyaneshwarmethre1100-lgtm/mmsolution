import zlib
import struct
import math
import os

W, H = 480, 800

def clamp(v, low=0, high=255):
    return max(low, min(high, int(v)))

def get_bg_color(x, y):
    # Match the exact background from user's photo:
    # Top wall section (y < 420)
    if y < 420:
        base_r, base_g, base_b = 202, 196, 184
        # Left dark vertical door/wall panel
        if x < 125:
            base_r, base_g, base_b = 138, 108, 82
        elif 125 <= x <= 138:
            base_r, base_g, base_b = 70, 52, 38
        elif x > 380:
            base_r, base_g, base_b = 195, 178, 142
            
        # Wall shadow line
        if 310 <= y <= 350:
            sf = 0.92
            base_r, base_g, base_b = int(base_r*sf), int(base_g*sf), int(base_b*sf)
            
        return base_r, base_g, base_b
    elif y < 740:
        # Wooden table surface with warm golden tone
        ty = (y - 420) / 320.0
        base_r = 228 + int(ty * 10)
        base_g = 198 + int(ty * 5)
        base_b = 148 - int(ty * 18)
        
        grain = math.sin(y * 0.22 + math.sin(x * 0.03) * 2.2) * 5
        grain2 = math.sin(y * 0.65 + x * 0.02) * 3
        return clamp(base_r + grain + grain2), clamp(base_g + grain*0.8 + grain2), clamp(base_b + grain*0.5)
    else:
        # Dark wooden front edge of table
        base_r, base_g, base_b = 115, 80, 48
        grain = math.sin(x * 0.12) * 5
        return clamp(base_r + grain), clamp(base_g + grain), clamp(base_b + grain)

def get_shadow(x, y):
    # Soft ground contact shadow under bottle
    dx = (x - 240) / 102.0
    dy = (y - 682) / 26.0
    d = dx*dx + dy*dy
    if d < 1.0:
        return 0.28 + 0.72 * math.sqrt(d)
    return 1.0

def bottle_geometry(y):
    # Profile matching the exact uploaded transparent PET bottle:
    # Neck top: Y=45, Thread collar: Y=125, Dome Shoulder: Y=125..230, Body: Y=230..645, Base: Y=645..682
    if y < 45 or y > 682:
        return 0, False, False
    if 45 <= y < 125:
        # Threaded neck
        is_collar = (y >= 112 and y <= 122)
        is_thread = ((y - 58) % 17 < 4) and (y < 110)
        r = 27 if is_collar else (24 if is_thread else 20)
        return r, is_thread, is_collar
    elif 125 <= y < 230:
        # Smooth rounded dome shoulder
        t = (y - 125) / 105.0
        st = math.sin(t * (math.pi / 2))
        r = 27 + st * 72
        return r, False, False
    elif 230 <= y <= 645:
        # Straight round cylinder body
        return 99, False, False
    else:
        # Bottom curve tapering to base
        t = (y - 645) / 37.0
        r = 99 - (t * t * 14)
        return r, False, False

def render_pixel(x, y):
    bg_r, bg_g, bg_b = get_bg_color(x, y)
    s = get_shadow(x, y)
    bg_r, bg_g, bg_b = int(bg_r * s), int(bg_g * s), int(bg_b * s)
    
    r_bottle, is_thread, is_collar = bottle_geometry(y)
    
    if r_bottle == 0 or abs(x - 240) > r_bottle:
        return bg_r, bg_g, bg_b, 255
        
    dx = (x - 240) / float(r_bottle)
    abs_dx = abs(dx)
    
    # Light refraction through PET bottle
    refract_x = x - int(dx * 10)
    refract_y = y - int(math.sin(dx * math.pi) * 3)
    pr, pg, pb = get_bg_color(refract_x, refract_y)
    pr, pg, pb = int(pr * s), int(pg * s), int(pb * s)
    
    # Ultra-clear PET glass appearance
    plastic_r = pr * 0.88 + 32
    plastic_g = pg * 0.90 + 35
    plastic_b = pb * 0.93 + 42
    
    # Outer dark edge refraction contour
    if abs_dx > 0.91:
        edge_f = (abs_dx - 0.91) / 0.09
        plastic_r = plastic_r * (1 - edge_f) + 110 * edge_f
        plastic_g = plastic_g * (1 - edge_f) + 115 * edge_f
        plastic_b = plastic_b * (1 - edge_f) + 125 * edge_f
    elif abs_dx > 0.82:
        # Bright glass edge reflection
        edge_f = (abs_dx - 0.82) / 0.09
        plastic_r = plastic_r * (1 - edge_f) + 245 * edge_f
        plastic_g = plastic_g * (1 - edge_f) + 248 * edge_f
        plastic_b = plastic_b * (1 - edge_f) + 254 * edge_f
        
    # Vertical specular softbox gloss reflections
    glare_dist1 = abs(dx - (-0.58))
    if glare_dist1 < 0.20:
        gf1 = math.cos(glare_dist1 / 0.20 * (math.pi / 2)) ** 2
        plastic_r = plastic_r * (1 - gf1 * 0.85) + 255 * gf1 * 0.85
        plastic_g = plastic_g * (1 - gf1 * 0.85) + 255 * gf1 * 0.85
        plastic_b = plastic_b * (1 - gf1 * 0.85) + 255 * gf1 * 0.85

    glare_dist2 = abs(dx - (-0.35))
    if glare_dist2 < 0.09:
        gf2 = math.cos(glare_dist2 / 0.09 * (math.pi / 2))
        plastic_r = plastic_r * (1 - gf2 * 0.65) + 252 * gf2 * 0.65
        plastic_g = plastic_g * (1 - gf2 * 0.65) + 253 * gf2 * 0.65
        plastic_b = plastic_b * (1 - gf2 * 0.65) + 255 * gf2 * 0.65

    # Screw neck thread highlights
    if is_thread or is_collar:
        th_f = 0.40 if is_collar else 0.30
        plastic_r = plastic_r * (1 - th_f) + 255 * th_f
        plastic_g = plastic_g * (1 - th_f) + 255 * th_f
        plastic_b = plastic_b * (1 - th_f) + 255 * th_f

    # Petaloid bottom rib texture as in photo
    if y > 635:
        ribs = math.sin(dx * 14.0) * 22
        plastic_r = clamp(plastic_r + ribs)
        plastic_g = clamp(plastic_g + ribs)
        plastic_b = clamp(plastic_b + ribs)

    return clamp(plastic_r), clamp(plastic_g), clamp(plastic_b), 255

print("Rendering high-res photo asset...")
raw_data = bytearray()
for y in range(H):
    raw_data.append(0)
    for x in range(W):
        r, g, b, a = render_pixel(x, y)
        raw_data.extend([r, g, b, a])

def chunk(chunk_type, data):
    return (struct.pack('>I', len(data)) + 
            chunk_type + 
            data + 
            struct.pack('>I', zlib.crc32(chunk_type + data) & 0xffffffff))

ihdr_data = struct.pack('>IIBBBBB', W, H, 8, 6, 0, 0, 0)
idat_data = zlib.compress(bytes(raw_data), 9)

png_bytes = (
    b'\x89PNG\r\n\x1a\n' +
    chunk(b'IHDR', ihdr_data) +
    chunk(b'IDAT', idat_data) +
    chunk(b'IEND', b'')
)

os.makedirs('src/assets', exist_ok=True)
with open('src/assets/transparent_bottles.png', 'wb') as f:
    f.write(png_bytes)

print("Saved /src/assets/transparent_bottles.png successfully!")

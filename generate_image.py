import zlib
import struct
import math

def make_png(width, height, get_pixel):
    raw_data = bytearray()
    for y in range(height):
        raw_data.append(0) # filter type 0 (None)
        for x in range(width):
            r, g, b, a = get_pixel(x, y)
            raw_data.extend([r, g, b, a])

    def chunk(chunk_type, data):
        return (struct.pack('>I', len(data)) + 
                chunk_type + 
                data + 
                struct.pack('>I', zlib.crc32(chunk_type + data) & 0xffffffff))

    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0) # 8-bit RGBA
    idat_data = zlib.compress(bytes(raw_data), 9)

    png_bytes = (
        b'\x89PNG\r\n\x1a\n' +
        chunk(b'IHDR', ihdr_data) +
        chunk(b'IDAT', idat_data) +
        chunk(b'IEND', b'')
    )
    return png_bytes

print("PNG generator ready")

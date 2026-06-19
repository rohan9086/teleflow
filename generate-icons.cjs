// scripts/generate-icons.cjs
//
// Generates 8 PNG icon sizes from a single source design.
// Pure Node, no external dependencies — uses zlib for DEFLATE compression.
//
// Usage:  node scripts/generate-icons.cjs

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// --- Pure-JS PNG encoder ------------------------------------------------
function crc32(buf) {
  let c, table = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xFF];
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

// Draws a purple "T" icon at the given size. RGBA pixel buffer returned.
function drawIcon(size) {
  // Account for the "safe zone" of maskable icons: keep content within
  // the center 80% of the canvas. We render the full square background
  // and ensure the T glyph fits within the safe radius.
  const bg   = [168, 85, 247, 255];   // #A855F7
  const fg   = [255, 255, 255, 255];  // white
  const safe = 0.4;                   // content is within 40% radius
  const pixels = Buffer.alloc(size * size * 4);

  // Helper: set pixel
  const setPx = (x, y, c) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 4;
    pixels[i]   = c[0];
    pixels[i+1] = c[1];
    pixels[i+2] = c[2];
    pixels[i+3] = c[3];
  };

  // Fill background
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      setPx(x, y, bg);
    }
  }

  // Draw the "T":
  //   horizontal bar: full width, top portion
  //   vertical bar:   centered, lower portion
  // Rounded corners on the background.
  const radius = Math.round(size * 0.18);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Round corners by clearing pixels in the corner triangles
      const dx = Math.max(0, radius - x, x - (size - 1 - radius));
      const dy = Math.max(0, radius - y, y - (size - 1 - radius));
      if (dx > 0 && dy > 0 && (dx * dx + dy * dy > radius * radius)) {
        setPx(x, y, [0, 0, 0, 0]);
      }
    }
  }

  // T geometry
  const padding = Math.round(size * 0.28);
  const barH    = Math.max(2, Math.round(size * 0.10));   // bar thickness
  const stemW   = Math.max(2, Math.round(size * 0.10));   // stem thickness
  const top     = padding;
  const bottom  = size - padding;
  const left    = padding;
  const right   = size - padding;
  const midX    = Math.floor(size / 2);

  // Horizontal bar
  for (let y = top; y < top + barH; y++) {
    for (let x = left; x < right; x++) {
      setPx(x, y, fg);
    }
  }
  // Vertical stem
  for (let y = top; y < bottom; y++) {
    for (let x = midX - Math.floor(stemW / 2); x < midX - Math.floor(stemW / 2) + stemW; x++) {
      setPx(x, y, fg);
    }
  }

  return pixels;
}

function encodePng(pixels, size) {
  // PNG signature
  const sig = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);

  // IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8]  = 8;   // bit depth
  ihdr[9]  = 6;   // color type: RGBA
  ihdr[10] = 0;   // compression
  ihdr[11] = 0;   // filter
  ihdr[12] = 0;   // interlace

  // IDAT — prepend filter byte 0 to each row
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0;
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const idatData = zlib.deflateSync(raw);

  // IEND
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', idatData),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// --- Main ---------------------------------------------------------------
const SIZES = [72, 96, 128, 144, 152, 192, 384, 512];
const outDir = path.join(__dirname, 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

for (const size of SIZES) {
  const pixels = drawIcon(size);
  const png = encodePng(pixels, size);
  const out = path.join(outDir, `icon-${size}.png`);
  fs.writeFileSync(out, png);
  console.log(`Wrote ${out}  (${png.length} bytes)`);
}

// Also write a fallback SVG so dev mode still has an icon
const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192" width="192" height="192">
  <rect width="192" height="192" rx="34" fill="#A855F7"/>
  <path d="M48 64 H144" stroke="#fff" stroke-width="14" stroke-linecap="round"/>
  <path d="M96 64 V144" stroke="#fff" stroke-width="14" stroke-linecap="round"/>
</svg>`;
fs.writeFileSync(path.join(__dirname, 'public', 'icon.svg'), svg);
console.log('Wrote public/icon.svg');

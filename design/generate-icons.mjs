/**
 * Generates the PWA / touch icons as PNGs.
 *
 * Written as a committed script rather than checked-in binaries with no
 * provenance: the icons are flat geometry, so they can be encoded exactly
 * and regenerated at any size if the brand changes. Run with:
 *
 *   node design/generate-icons.mjs
 *
 * Colours are Ink and Signal Lime from DESIGN.md §2. The existing
 * favicon.svg is a leftover template mark in #863bff — purple, which that
 * document lists under Banned Colors — so it is deliberately not reused.
 */
import { writeFileSync } from "node:fs"
import { deflateSync } from "node:zlib"

const INK = [0x0e, 0x0f, 0x0c]
const LIME = [0x9f, 0xe8, 0x70]

function crc32(buf) {
  let c
  const table = []
  for (let n = 0; n < 256; n++) {
    c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  let crc = 0xffffffff
  for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, "ascii"), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

/** Encode RGBA pixels as a PNG. */
function encodePng(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // colour type: RGBA
  ihdr[10] = 0 // deflate
  ihdr[11] = 0 // adaptive filtering
  ihdr[12] = 0 // no interlace

  // Each scanline is prefixed with its filter byte; 0 = None. Flat colour
  // fields compress to almost nothing regardless of filter choice.
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }

  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ])
}

/**
 * The navbar mark on an Ink field: a Signal Lime disc carrying an Ink T.
 *
 * The disc rather than a full-bleed lime tile for two reasons. It is the
 * mark the site actually uses, so the home screen matches the header. And a
 * solid lime square at 512px is a lot of saturated colour for something that
 * sits permanently on someone's phone.
 *
 * Full-bleed background with no rounded corners: Android maskable icons and
 * iOS both apply their own mask, and pre-rounding produces a visible
 * double-rounded edge. The disc is kept inside the middle 60% so it survives
 * the maskable safe zone, which is a circle 80% of the icon's width.
 */
function drawIcon(size) {
  const px = Buffer.alloc(size * size * 4)

  const set = (x, y, [r, g, b]) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return
    const i = (y * size + x) * 4
    px[i] = r
    px[i + 1] = g
    px[i + 2] = b
    px[i + 3] = 255
  }

  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) set(x, y, INK)

  // Lime disc, antialiased at the edge by sampling coverage — a hard-edged
  // circle looks visibly jagged at 180px on a phone.
  const cx = (size - 1) / 2
  const cy = (size - 1) / 2
  const radius = size * 0.3
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - cx, y - cy)
      if (d <= radius - 0.5) {
        set(x, y, LIME)
      } else if (d < radius + 0.5) {
        const t = radius + 0.5 - d
        set(x, y, [
          Math.round(INK[0] + (LIME[0] - INK[0]) * t),
          Math.round(INK[1] + (LIME[1] - INK[1]) * t),
          Math.round(INK[2] + (LIME[2] - INK[2]) * t),
        ])
      }
    }
  }

  // Ink T inside the disc, proportioned to match favicon.svg.
  const barWidth = Math.round(size * 0.28)
  const barHeight = Math.round(size * 0.075)
  const stemWidth = Math.round(size * 0.07)
  const stemHeight = Math.round(size * 0.28)

  const barX = Math.round((size - barWidth) / 2)
  const barY = Math.round(cy - stemHeight / 2)
  const stemX = Math.round((size - stemWidth) / 2)

  for (let y = barY; y < barY + barHeight; y++)
    for (let x = barX; x < barX + barWidth; x++) set(x, y, INK)

  for (let y = barY; y < barY + stemHeight; y++)
    for (let x = stemX; x < stemX + stemWidth; x++) set(x, y, INK)

  return encodePng(size, size, px)
}

const targets = [
  ["public/icon-192.png", 192],
  ["public/icon-512.png", 512],
  ["public/apple-touch-icon.png", 180],
]

for (const [path, size] of targets) {
  const png = drawIcon(size)
  writeFileSync(path, png)
  console.log(`  ${path.padEnd(30)} ${size}x${size}  ${png.length} bytes`)
}

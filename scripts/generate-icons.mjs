import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function readColorToken(css, name) {
  const match = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6});`).exec(css);
  if (!match) {
    throw new Error(`Missing --color-${name} token in src/app/globals.css`);
  }
  return match[1].toLowerCase();
}

function hexToRgb(hex) {
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
}

const globalsCss = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
const ACCENT = hexToRgb(readColorToken(globalsCss, "accent"));
const GLYPH = hexToRgb(readColorToken(globalsCss, "accent-foreground"));
const FAVICON_RADIUS = 0.22;

/** Layout of the white D monogram within a square icon, shared by the SVG and raster renderers. */
function glyphLayout(size, heightRatio) {
  const height = size * heightRatio;
  const radius = height / 2;
  const stroke = height * 0.19;
  const width = stroke + radius;
  const left = (size - width) / 2;
  const top = (size - height) / 2;
  return { height, radius, stroke, width, left, top };
}

function roundedSquareContains(x, y, size, radius) {
  const nearestX = Math.min(Math.max(x, radius), size - radius);
  const nearestY = Math.min(Math.max(y, radius), size - radius);
  const dx = x - nearestX;
  const dy = y - nearestY;
  return dx * dx + dy * dy <= radius * radius + 1e-9;
}

function glyphContains(x, y, size, heightRatio) {
  const { height, radius, stroke, width, left, top } = glyphLayout(size, heightRatio);
  const lx = x - left;
  const ly = y - top;
  if (lx < 0 || lx > width || ly < 0 || ly > height) {
    return false;
  }
  const centerX = stroke;
  const centerY = height / 2;
  const dx = lx - centerX;
  const dy = ly - centerY;
  const inStem = lx <= stroke;
  const inOuterBowl = lx >= stroke && dx * dx + dy * dy <= radius * radius;
  if (!inStem && !inOuterBowl) {
    return false;
  }
  const innerRadius = radius - stroke;
  const inHole = lx >= stroke && dx * dx + dy * dy <= innerRadius * innerRadius;
  return !inHole;
}

function renderRgba(size, { rounded, heightRatio }) {
  const samples = 4;
  const totalSamples = samples * samples;
  const radius = size * FAVICON_RADIUS;
  const rgba = Buffer.alloc(size * size * 4);

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let bgCount = 0;
      let glyphCount = 0;
      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const x = px + (sx + 0.5) / samples;
          const y = py + (sy + 0.5) / samples;
          const bgInside = !rounded || roundedSquareContains(x, y, size, radius);
          if (!bgInside) {
            continue;
          }
          bgCount += 1;
          if (glyphContains(x, y, size, heightRatio)) {
            glyphCount += 1;
          }
        }
      }
      const offset = (py * size + px) * 4;
      if (bgCount === 0) {
        continue;
      }
      const glyphMix = glyphCount / bgCount;
      for (let channel = 0; channel < 3; channel += 1) {
        rgba[offset + channel] = Math.round(
          ACCENT[channel] * (1 - glyphMix) + GLYPH[channel] * glyphMix,
        );
      }
      rgba[offset + 3] = Math.round((bgCount / totalSamples) * 255);
    }
  }
  return rgba;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8);
  ihdr.writeUInt8(6, 9);
  ihdr.writeUInt8(0, 10);
  ihdr.writeUInt8(0, 11);
  ihdr.writeUInt8(0, 12);
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function makePng(size, options) {
  return encodePng(size, size, renderRgba(size, options));
}

function encodeIco(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  const directory = Buffer.alloc(entries.length * 16);
  let offset = 6 + directory.length;
  entries.forEach((entry, index) => {
    const start = index * 16;
    directory.writeUInt8(entry.size >= 256 ? 0 : entry.size, start);
    directory.writeUInt8(entry.size >= 256 ? 0 : entry.size, start + 1);
    directory.writeUInt8(0, start + 2);
    directory.writeUInt8(0, start + 3);
    directory.writeUInt16LE(1, start + 4);
    directory.writeUInt16LE(32, start + 6);
    directory.writeUInt32LE(entry.png.length, start + 8);
    directory.writeUInt32LE(offset, start + 12);
    offset += entry.png.length;
  });
  return Buffer.concat([header, directory, ...entries.map((entry) => entry.png)]);
}

function formatNumber(value) {
  return Number(value.toFixed(2));
}

function makeSvg() {
  const size = 64;
  const heightRatio = 0.6;
  const { height, radius, stroke, left, top } = glyphLayout(size, heightRatio);
  const centerX = left + stroke;
  const centerY = top + height / 2;
  const innerRadius = radius - stroke;
  const outerPath = [
    `M${formatNumber(left)} ${formatNumber(top)}`,
    `H${formatNumber(centerX)}`,
    `A${formatNumber(radius)} ${formatNumber(radius)} 0 0 1 ${formatNumber(centerX)} ${formatNumber(top + height)}`,
    `H${formatNumber(left)}`,
    "Z",
  ].join(" ");
  const innerPath = [
    `M${formatNumber(centerX)} ${formatNumber(centerY - innerRadius)}`,
    `A${formatNumber(innerRadius)} ${formatNumber(innerRadius)} 0 0 1 ${formatNumber(centerX)} ${formatNumber(centerY + innerRadius)}`,
    "Z",
  ].join(" ");
  const accentHex = readColorToken(globalsCss, "accent");
  const glyphHex = readColorToken(globalsCss, "accent-foreground");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="David Matias">
  <title>David Matias</title>
  <rect width="${size}" height="${size}" rx="${formatNumber(size * FAVICON_RADIUS)}" fill="${accentHex}"/>
  <path fill="${glyphHex}" fill-rule="evenodd" d="${outerPath} ${innerPath}"/>
</svg>
`;
}

function writeAsset(relativePath, data) {
  const target = join(ROOT, relativePath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, data);
  process.stdout.write(`wrote ${relativePath}\n`);
}

function makeSocialPreview() {
  const width = 1200;
  const height = 630;
  const size = height;
  const offsetX = (width - size) / 2;
  const samples = 2;
  const rgba = Buffer.alloc(width * height * 4);
  for (let py = 0; py < height; py += 1) {
    for (let px = 0; px < width; px += 1) {
      let glyphCount = 0;
      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const x = px - offsetX + (sx + 0.5) / samples;
          const y = py + (sy + 0.5) / samples;
          if (glyphContains(x, y, size, 0.62)) {
            glyphCount += 1;
          }
        }
      }
      const mix = glyphCount / (samples * samples);
      const offset = (py * width + px) * 4;
      for (let channel = 0; channel < 3; channel += 1) {
        rgba[offset + channel] = Math.round(ACCENT[channel] * (1 - mix) + GLYPH[channel] * mix);
      }
      rgba[offset + 3] = 255;
    }
  }
  return encodePng(width, height, rgba);
}

const roundedOptions = { rounded: true, heightRatio: 0.6 };
const squareOptions = { rounded: false, heightRatio: 0.6 };
const maskableOptions = { rounded: false, heightRatio: 0.4 };

writeAsset("src/app/icon.svg", makeSvg());
writeAsset("src/app/apple-icon.png", makePng(180, squareOptions));
writeAsset(
  "src/app/favicon.ico",
  encodeIco([16, 32, 48].map((size) => ({ size, png: makePng(size, roundedOptions) }))),
);
writeAsset("public/icons/icon-192.png", makePng(192, squareOptions));
writeAsset("public/icons/icon-512.png", makePng(512, squareOptions));
writeAsset("public/icons/icon-maskable-512.png", makePng(512, maskableOptions));
writeAsset("public/social-preview.png", makeSocialPreview());

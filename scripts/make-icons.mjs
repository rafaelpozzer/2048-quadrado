// Gera os ícones PNG do app (para instalar como PWA) sem nenhuma biblioteca:
// desenha os pixels "na mão" e monta o arquivo PNG com o zlib do Node.
//
// O desenho é o mesmo do public/favicon.svg: 4 peças neon numa grade 2×2.
// Rode com:  npm run icons

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

// ----------------------------- Desenho -----------------------------
// Tudo é desenhado num quadrado de 64×64 "unidades" (como no SVG) e depois
// escalado para o tamanho do ícone.

const BACKGROUND = [0x0b, 0x0d, 0x18];
const TILES = [
  { x: 9, y: 9, color: [0x00, 0xd9, 0xf5] }, // ciano
  { x: 34, y: 9, color: [0xff, 0x3d, 0xf2] }, // magenta
  { x: 9, y: 34, color: [0x00, 0xf0, 0xa0] }, // verde
  { x: 34, y: 34, color: [0xff, 0xff, 0xff] }, // branco
];
const TILE_SIZE = 21;
const TILE_RADIUS = 5;
const BACKGROUND_RADIUS = 14;

/** O ponto (u, v) está dentro do retângulo de cantos arredondados? */
function insideRoundedRect(u, v, x, y, w, h, r) {
  if (u < x || u > x + w || v < y || v > y + h) return false;
  // Distância até o "miolo" do retângulo (sem os cantos).
  const dx = Math.max(x + r - u, 0, u - (x + w - r));
  const dy = Math.max(y + r - v, 0, v - (y + h - r));
  return dx * dx + dy * dy <= r * r;
}

/**
 * Cor de um ponto do desenho, ou null (transparente).
 * variant:
 *   'rounded'  → fundo com cantos arredondados e transparência fora
 *   'full'     → fundo ocupando o quadrado todo (ex.: ícone do iPhone)
 *   'maskable' → fundo todo e peças menores no centro: o Android pode
 *                recortar o ícone em círculo sem cortar as peças
 */
function colorAt(u, v, variant) {
  let tu = u;
  let tv = v;
  if (variant === 'maskable') {
    // Encolhe as peças para 70% em volta do centro (32, 32).
    tu = 32 + (u - 32) / 0.7;
    tv = 32 + (v - 32) / 0.7;
  }
  for (const tile of TILES) {
    if (insideRoundedRect(tu, tv, tile.x, tile.y, TILE_SIZE, TILE_SIZE, TILE_RADIUS)) return tile.color;
  }
  if (variant === 'rounded' && !insideRoundedRect(u, v, 0, 0, 64, 64, BACKGROUND_RADIUS)) return null;
  return BACKGROUND;
}

/**
 * Pixels RGBA do ícone. Cada pixel é a média de 4×4 amostras
 * ("supersampling"), o que deixa as bordas suaves em vez de serrilhadas.
 */
function renderIcon(size, variant) {
  const SAMPLES = 4;
  const pixels = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SAMPLES; sy++) {
        for (let sx = 0; sx < SAMPLES; sx++) {
          const u = ((x + (sx + 0.5) / SAMPLES) / size) * 64;
          const v = ((y + (sy + 0.5) / SAMPLES) / size) * 64;
          const color = colorAt(u, v, variant);
          if (color) {
            r += color[0];
            g += color[1];
            b += color[2];
            a += 255;
          }
        }
      }
      const n = SAMPLES * SAMPLES;
      const covered = a / 255; // quantas amostras não eram transparentes
      const i = (y * size + x) * 4;
      pixels[i] = covered ? Math.round(r / covered) : 0;
      pixels[i + 1] = covered ? Math.round(g / covered) : 0;
      pixels[i + 2] = covered ? Math.round(b / covered) : 0;
      pixels[i + 3] = Math.round(a / n);
    }
  }
  return pixels;
}

// --------------------------- Formato PNG ---------------------------
// Um PNG é: assinatura + blocos ("chunks"). Cada bloco tem tamanho, tipo,
// dados e um CRC32 (código de verificação).

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, crc]);
}

function encodePng(size, pixels) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0); // largura
  header.writeUInt32BE(size, 4); // altura
  header[8] = 8; // 8 bits por canal
  header[9] = 6; // tipo de cor: RGBA
  // [10..12] = compressão, filtro, entrelaçamento: todos 0

  // Cada linha começa com um byte de "filtro" (0 = nenhum).
  const rows = [];
  for (let y = 0; y < size; y++) {
    rows.push(Buffer.from([0]), pixels.subarray(y * size * 4, (y + 1) * size * 4));
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), // assinatura
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(rows), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ------------------------------ Saída ------------------------------

const ICONS = [
  { file: 'icon-192.png', size: 192, variant: 'rounded' },
  { file: 'icon-512.png', size: 512, variant: 'rounded' },
  { file: 'icon-maskable-512.png', size: 512, variant: 'maskable' },
  { file: 'apple-touch-icon.png', size: 180, variant: 'full' },
];

const outputDir = new URL('../public/icons/', import.meta.url);
mkdirSync(outputDir, { recursive: true });
for (const { file, size, variant } of ICONS) {
  writeFileSync(new URL(file, outputDir), encodePng(size, renderIcon(size, variant)));
  console.log(`public/icons/${file} (${size}×${size}, ${variant})`);
}

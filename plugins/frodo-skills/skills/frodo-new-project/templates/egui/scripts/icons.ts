// Writes the app's icons from crates/app/assets/icon.svg (`mise run icons`), after the drawing changes:
//
//   crates/app/assets/icon.ico  the program's and the installer's icon: 16 to 256 pixels, as Windows picks them
//   crates/app/assets/icon.png  the window's own icon (256 pixels), which the program carries
//
// The ICO holds bitmaps below 256 pixels and a PNG at 256, the layout every Windows tool reads (the resource
// compiler, NSIS, Explorer). Both files are committed (Git LFS), so building needs no script.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { Resvg } from "@resvg/resvg-js";

const assets = join(import.meta.dir, "..", "crates", "app", "assets");
const svg = readFileSync(join(assets, "icon.svg"), "utf8");
const SIZES = [16, 20, 24, 32, 40, 48, 64, 128, 256];

const images = SIZES.map((size) => {
  const rendered = new Resvg(svg, { fitTo: { mode: "width", value: size } }).render();
  if (rendered.width !== size || rendered.height !== size) {
    throw new Error(`icon.svg must be square: it drew ${rendered.width} by ${rendered.height} at ${size}.`);
  }
  return { size, png: Buffer.from(rendered.asPng()), rgba: straight(Buffer.from(rendered.pixels)) };
});

const largest = images.at(-1);
if (!largest) throw new Error("No size to draw.");
writeFileSync(join(assets, "icon.png"), largest.png);
writeFileSync(join(assets, "icon.ico"), ico(images));
console.log(`Wrote icon.ico (${SIZES.join(", ")} pixels) and icon.png (256 pixels) in ${assets}`);

/** resvg's pixels are premultiplied by their alpha; a bitmap wants them straight. */
function straight(rgba: Buffer): Buffer {
  for (let i = 0; i < rgba.length; i += 4) {
    const alpha = rgba[i + 3] ?? 0;
    if (alpha === 0 || alpha === 255) continue;
    for (let channel = 0; channel < 3; channel += 1) {
      rgba[i + channel] = Math.min(255, Math.round(((rgba[i + channel] ?? 0) * 255) / alpha));
    }
  }
  return rgba;
}

/** An ICO file: its header, one directory entry per image, then the images. */
function ico(entries: { size: number; png: Buffer; rgba: Buffer }[]): Buffer {
  const bodies = entries.map(({ size, png, rgba }) => (size >= 256 ? png : bitmap(size, rgba)));
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // an icon
  header.writeUInt16LE(entries.length, 4);
  const directory = Buffer.alloc(16 * entries.length);
  let offset = header.length + directory.length;
  entries.forEach(({ size }, index) => {
    const body = bodies[index] ?? Buffer.alloc(0);
    const at = index * 16;
    directory.writeUInt8(size >= 256 ? 0 : size, at); // 0 stands for 256
    directory.writeUInt8(size >= 256 ? 0 : size, at + 1);
    directory.writeUInt8(0, at + 2); // no palette
    directory.writeUInt8(0, at + 3);
    directory.writeUInt16LE(1, at + 4); // planes
    directory.writeUInt16LE(32, at + 6); // bits per pixel
    directory.writeUInt32LE(body.length, at + 8);
    directory.writeUInt32LE(offset, at + 12);
    offset += body.length;
  });
  return Buffer.concat([header, directory, ...bodies]);
}

/** A 32-bit bitmap as ICO wants it: BITMAPINFOHEADER (twice the height), rows bottom up in BGRA, then the mask. */
function bitmap(size: number, rgba: Buffer): Buffer {
  const info = Buffer.alloc(40);
  info.writeUInt32LE(40, 0);
  info.writeInt32LE(size, 4);
  info.writeInt32LE(size * 2, 8); // the colours and the mask, one above the other
  info.writeUInt16LE(1, 12);
  info.writeUInt16LE(32, 14);
  info.writeUInt32LE(0, 16); // BI_RGB
  const pixels = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const from = (y * size + x) * 4;
      const to = ((size - 1 - y) * size + x) * 4;
      pixels[to] = rgba[from + 2] ?? 0;
      pixels[to + 1] = rgba[from + 1] ?? 0;
      pixels[to + 2] = rgba[from] ?? 0;
      pixels[to + 3] = rgba[from + 3] ?? 0;
    }
  }
  // The mask: one bit a pixel, rows padded to four bytes; all clear, since the alpha says what shows.
  const mask = Buffer.alloc(Math.ceil(size / 32) * 4 * size);
  return Buffer.concat([info, pixels, mask]);
}

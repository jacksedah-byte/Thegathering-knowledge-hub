/**
 * Turns a photo of a signature on paper into clean ink on a transparent background,
 * so it sits on a document's signature line like real ink, not like a pasted photo.
 *
 * Steps: correct the photo's rotation, even out the lighting (phone photos are brighter
 * in the middle), find the ink against the paper, drop dust and shadows, crop tight,
 * and redraw the ink in one ink colour with soft, anti-aliased edges.
 */

export type InkResult = { image: string; width: number; height: number; inkShare: number };

const INK = { r: 22, g: 33, b: 58 }; // deep blue-black, like a good pen
const MAX_SIDE = 1600;
const OUT_MAX_W = 900;
const OUT_MAX_H = 260;

async function load(file: File | Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/** Otsu's threshold on values 0..255. */
function otsu(hist: Uint32Array, total: number) {
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sumB = 0, wB = 0, best = 0, threshold = 128;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = total - wB;
    if (!wF) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > best) { best = between; threshold = t; }
  }
  return threshold;
}

export async function signatureFromPhoto(file: File | Blob): Promise<InkResult> {
  const src = await load(file);
  const sw = "naturalWidth" in src ? src.naturalWidth : src.width;
  const sh = "naturalHeight" in src ? src.naturalHeight : src.height;
  const scale = Math.min(1, MAX_SIDE / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * scale));
  const h = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(src as CanvasImageSource, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;

  // 1. Luminance.
  const lum = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0; j < lum.length; i += 4, j++) {
    // Transparent pixels (a PNG that is already cut out) count as paper.
    lum[j] = px[i + 3] < 16 ? 255 : (px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114) | 0;
  }

  // 2. The paper's brightness across the photo: the brightest value in coarse tiles, smoothed.
  const tile = Math.max(8, Math.round(Math.max(w, h) / 40));
  const tw = Math.ceil(w / tile), th = Math.ceil(h / tile);
  const paperTiles = new Float32Array(tw * th);
  for (let ty = 0; ty < th; ty++) {
    for (let tx = 0; tx < tw; tx++) {
      // 90th percentile rather than the maximum, so a glare spot doesn't count as paper.
      const hist = new Uint32Array(256);
      let n = 0;
      for (let y = ty * tile; y < Math.min(h, (ty + 1) * tile); y++) {
        for (let x = tx * tile; x < Math.min(w, (tx + 1) * tile); x++) { hist[lum[y * w + x]]++; n++; }
      }
      let acc = 0, v = 255;
      for (let k = 255; k >= 0; k--) { acc += hist[k]; if (acc >= n * 0.1) { v = k; break; } }
      paperTiles[ty * tw + tx] = Math.max(v, 40);
    }
  }
  // Smooth the tile grid twice (box blur), so lighting changes gently.
  for (let pass = 0; pass < 2; pass++) {
    const copy = paperTiles.slice();
    for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) {
      let s = 0, c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const yy = ty + dy, xx = tx + dx;
        if (yy >= 0 && yy < th && xx >= 0 && xx < tw) { s += copy[yy * tw + xx]; c++; }
      }
      paperTiles[ty * tw + tx] = s / c;
    }
  }
  const paperAt = (x: number, y: number) => {
    const fx = Math.min(tw - 1, Math.max(0, x / tile - 0.5));
    const fy = Math.min(th - 1, Math.max(0, y / tile - 0.5));
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const x1 = Math.min(tw - 1, x0 + 1), y1 = Math.min(th - 1, y0 + 1);
    const ax = fx - x0, ay = fy - y0;
    const top = paperTiles[y0 * tw + x0] * (1 - ax) + paperTiles[y0 * tw + x1] * ax;
    const bot = paperTiles[y1 * tw + x0] * (1 - ax) + paperTiles[y1 * tw + x1] * ax;
    return top * (1 - ay) + bot * ay;
  };

  // 3. How dark each pixel is compared with the paper around it (0 = paper, 255 = black ink).
  const dark = new Uint8ClampedArray(w * h);
  const hist = new Uint32Array(256);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const j = y * w + x;
    const d = Math.max(0, 1 - lum[j] / paperAt(x, y));
    const v = Math.min(255, Math.round(d * 255 * 1.6));
    dark[j] = v;
    hist[v]++;
  }
  // The split between paper and ink; never so low that paper texture counts as ink.
  const t = Math.max(38, otsu(hist, w * h));
  const lo = t * 0.55, hi = Math.min(255, t * 1.6);

  // 4. Ink mask with soft edges.
  const alpha = new Uint8ClampedArray(w * h);
  for (let j = 0; j < alpha.length; j++) {
    const v = dark[j];
    alpha[j] = v <= lo ? 0 : v >= hi ? 255 : Math.round(((v - lo) / (hi - lo)) * 255);
  }

  // 5. Drop dust and specks: keep only joined-up marks of a reasonable size.
  const label = new Int32Array(w * h).fill(-1);
  const sizes: number[] = [];
  const stack: number[] = [];
  for (let j = 0; j < alpha.length; j++) {
    if (alpha[j] < 110 || label[j] >= 0) continue;
    const id = sizes.length;
    let count = 0;
    stack.push(j);
    label[j] = id;
    while (stack.length) {
      const p = stack.pop()!;
      count++;
      const x = p % w, y = (p - x) / w;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const q = yy * w + xx;
        if (label[q] < 0 && alpha[q] >= 110) { label[q] = id; stack.push(q); }
      }
    }
    sizes.push(count);
  }
  const biggest = sizes.reduce((m, s) => Math.max(m, s), 0);
  const minKeep = Math.max(12, biggest * 0.004);
  // Soft edge pixels belong to the nearest kept stroke; isolated faint pixels are dropped.
  let minX = w, minY = h, maxX = -1, maxY = -1, inkPx = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const j = y * w + x;
    if (!alpha[j]) continue;
    let keep = false;
    if (label[j] >= 0) keep = sizes[label[j]] >= minKeep;
    else {
      for (let dy = -2; dy <= 2 && !keep; dy++) for (let dx = -2; dx <= 2 && !keep; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const l = label[yy * w + xx];
        if (l >= 0 && sizes[l] >= minKeep) keep = true;
      }
    }
    if (!keep) { alpha[j] = 0; continue; }
    inkPx++;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  if (maxX < 0 || inkPx < 60) throw new Error("No signature found in that photo. Sign on plain white paper in dark ink, and take the photo close up in good light.");
  const inkShare = inkPx / (w * h);
  if (inkShare > 0.35) throw new Error("That photo has too much dark area to read the signature. Use plain white paper and crop close to the signature.");

  // 6. Crop with a little breathing room, then redraw in one ink colour.
  const pad = Math.round(Math.max(maxX - minX, maxY - minY) * 0.04) + 2;
  minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad); maxY = Math.min(h - 1, maxY + pad);
  const cw = maxX - minX + 1, ch = maxY - minY + 1;
  const crop = document.createElement("canvas");
  crop.width = cw;
  crop.height = ch;
  const cctx = crop.getContext("2d")!;
  const out = cctx.createImageData(cw, ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const j = (y + minY) * w + (x + minX);
    const o = (y * cw + x) * 4;
    out.data[o] = INK.r;
    out.data[o + 1] = INK.g;
    out.data[o + 2] = INK.b;
    // Denser in the middle of each stroke, like pen ink; edges stay soft.
    const a = alpha[j] / 255;
    out.data[o + 3] = a ? Math.min(255, Math.round(255 * Math.pow(a, 0.6) * 1.08)) : 0;
  }
  cctx.putImageData(out, 0, 0);

  // 7. Final size: crisp on a document, small enough to store.
  const fit = Math.min(1, OUT_MAX_W / cw, OUT_MAX_H / ch);
  const fw = Math.max(1, Math.round(cw * fit)), fh = Math.max(1, Math.round(ch * fit));
  const final = document.createElement("canvas");
  final.width = fw;
  final.height = fh;
  const fctx = final.getContext("2d")!;
  fctx.imageSmoothingEnabled = true;
  fctx.imageSmoothingQuality = "high";
  fctx.drawImage(crop, 0, 0, fw, fh);
  return { image: final.toDataURL("image/png"), width: fw, height: fh, inkShare };
}

// ẢNH ĐỘNG 2D chụp từ mô hình 3D (static/hn/_chup_sprite.html -> static/hn/sprites/<nhân vật>/<động tác>.webp + <nhân vật>.json)
//   const S = await loadChar("oni", onProgress)       -> { name, ppm, h, anims: { di: { img, frames, fps, loop, rect, hand, hit, root, dur } }, weapons }
//   drawChar(ctx, S, "di", dir8, frame, sx, sy, k, { alpha, white, weapon, weaponImg })   vẽ tại điểm chân (sx, sy), k = tỉ lệ (1 = PPM px / m)
//   frameAt(A, t) -> số khung theo thời gian t (giây) · dirOf(vx, vz) -> hướng 0..7 (0 Nam / về phía người xem, 2 Đông, 4 Bắc, 6 Tây)
//   5 hướng có ảnh (0..4); hướng 5..7 = lật gương của 3..1.
const BASE = new URL("../sprites/", import.meta.url).href;   // tương đối: chạy được cả ở máy chủ lẫn bản web / PWA
const cache = {};

const loadImg = (src) => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error("không tải được " + src)); i.src = src; });

export async function loadChar(name, onProgress = () => {}) {
  if (cache[name]) return cache[name];
  const meta = await (await fetch(BASE + name + "/" + name + ".json")).json();
  const keys = Object.keys(meta.anims);
  let done = 0;
  await Promise.all(keys.map(async (k) => {
    const A = meta.anims[k];
    A.img = await loadImg(BASE + name + "/" + A.file);
    A.dur = A.loop ? A.frames / A.fps : (A.frames - 1) / A.fps;
    A.key = k;
    onProgress(++done / keys.length);
  }));
  if (meta.weapons) for (const w of Object.values(meta.weapons)) w.img = await loadImg(BASE + "vu_khi/" + w.file);
  meta.name = name; meta.ks = 72 / (meta.ppm || 72);   // ảnh chụp ở PPM khác 72 (lính 60, rồng lớn 30-36) -> drawChar tự co giãn
  cache[name] = meta;
  return meta;
}

export function frameAt(A, t) {
  const f = Math.floor(t * A.fps + 1e-6);
  return A.loop ? ((f % A.frames) + A.frames) % A.frames : Math.min(A.frames - 1, Math.max(0, f));
}
export function dirOf(vx, vz) {
  const a = Math.atan2(vx, vz);                 // 0 = +z (về phía người xem), +π/2 = +x
  return ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
}
export const DIR_VEC = Array.from({ length: 8 }, (_, d) => [Math.sin(d * Math.PI / 4), Math.cos(d * Math.PI / 4)]);

// bóng trắng của 1 tấm (nháy trắng khi trúng đòn) - tạo khi cần lần đầu
function whiteOf(A) {
  if (A.white) return A.white;
  const c = document.createElement("canvas"); c.width = A.img.width; c.height = A.img.height;
  const x = c.getContext("2d"); x.drawImage(A.img, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  return (A.white = c);
}
// bóng màu (tàn ảnh khi lướt, Tâm Ma sau này) - theo màu, cache theo tấm
function tintOf(A, col) {
  A.tints ??= {};
  if (A.tints[col]) return A.tints[col];
  const c = document.createElement("canvas"); c.width = A.img.width; c.height = A.img.height;
  const x = c.getContext("2d"); x.drawImage(A.img, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
  return (A.tints[col] = c);
}

function drawWeapon(ctx, W, h, flip, sx, sy, k) {
  if (!h || h.length < 4) return;
  const gx = flip ? -h[0] : h[0], gy = h[1], tx = flip ? -h[2] : h[2], ty = h[3];
  const fdx = tx - gx, fdy = ty - gy, lf = Math.hypot(fdx, fdy);
  const idx = W.tip[0] - W.grip[0], idy = W.tip[1] - W.grip[1], li = Math.hypot(idx, idy);
  if (lf < 0.5 || li < 1) return;
  const ang = Math.atan2(fdy, fdx) - Math.atan2(idy, idx);
  ctx.save();
  ctx.translate(sx + gx * k, sy + gy * k);
  ctx.rotate(ang);
  ctx.scale((lf / li) * k, flip ? -k : k);       // dọc trục lưỡi: co theo góc nhìn; lật gương thì lật cả độ cong lưỡi
  ctx.drawImage(W.img, -W.grip[0], -W.grip[1]);
  ctx.restore();
}

// opts: alpha · white (0..1 nháy trắng) · tint (màu: vẽ cả bóng 1 màu) · weapon (tên vũ khí trong S.weapons)
export function drawChar(ctx, S, anim, dir, frame, sx, sy, k = 1, opts = {}) {
  const A = S.anims[anim]; if (!A) return; k *= S.ks ?? 1;
  const flip = dir > 4, d = flip ? 8 - dir : dir;
  const r = A.rect[d]?.[frame]; if (!r) return;
  const W = opts.weapon && S.weapons ? S.weapons[opts.weapon] : null, h = W ? A.hand?.[d]?.[frame] : null;
  const a0 = ctx.globalAlpha; if (opts.alpha != null) ctx.globalAlpha = a0 * opts.alpha;
  if (W && h?.[4]) drawWeapon(ctx, W, h, flip, sx, sy, k);          // vũ khí sau lưng: vẽ trước thân
  const img = opts.tint ? tintOf(A, opts.tint) : A.img;
  const [x, y, w, hh, ox, oy] = r;
  if (flip) { ctx.save(); ctx.translate(sx, sy); ctx.scale(-k, k); ctx.drawImage(img, x, y, w, hh, -ox, -oy, w, hh); ctx.restore(); }
  else ctx.drawImage(img, x, y, w, hh, sx - ox * k, sy - oy * k, w * k, hh * k);
  if (opts.white > 0) {
    const wi = whiteOf(A), aa = ctx.globalAlpha; ctx.globalAlpha = aa * Math.min(1, opts.white);
    if (flip) { ctx.save(); ctx.translate(sx, sy); ctx.scale(-k, k); ctx.drawImage(wi, x, y, w, hh, -ox, -oy, w, hh); ctx.restore(); }
    else ctx.drawImage(wi, x, y, w, hh, sx - ox * k, sy - oy * k, w * k, hh * k);
    ctx.globalAlpha = aa;
  }
  if (W && h && !h[4]) drawWeapon(ctx, W, h, flip, sx, sy, k);
  ctx.globalAlpha = a0;
}
// điểm mũi vũ khí / tay (px so với chân, đã lật) của khung - dùng cho vệt chém
export function tipOf(S, anim, dir, frame) {
  const A = S.anims[anim], flip = dir > 4, d = flip ? 8 - dir : dir, h = A?.hand?.[d]?.[frame];
  if (!h) return null;
  return h.length >= 4 ? { gx: flip ? -h[0] : h[0], gy: h[1], tx: flip ? -h[2] : h[2], ty: h[3] } : { gx: flip ? -h[0] : h[0], gy: h[1], tx: flip ? -h[0] : h[0], ty: h[1] };
}

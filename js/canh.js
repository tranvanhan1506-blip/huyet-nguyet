// CẢNH VẬT (12/12 - nâng cấp đồ hoạ đợt 2-4):
//   loadCanh()                       -> ảnh đồ vật 3D chụp sẵn (sprites/canh: nhà cổ trang, lầu tháp, đại điện, tường thành, cây thật, tinh thể)
//   makeBackdrop(key, props, seed)   -> cảnh xa phía trên bãi (trôi chậm theo máy quay): núi, rừng, thành quách, biển, nhà máy, mây, núi lửa
//   makeWeather(key)                 -> hạt thời tiết theo vùng (cánh hoa tím, bụi đỏ, mưa, tia lửa, đốm sáng, tro tàn)
//   drawRift(ctx, V, t, x, rifts)    -> cổng khe trời xoáy ở mép phải
//   drawAtmo(ctx, t, W, H, key, boss)-> ánh sáng chung: tia nắng chéo, trăng máu đêm trùm (không làm tối màn hình - người dùng muốn luôn thấy rõ quái)
//   drawProp(ctx, d, sx, sy, q, t)   -> vẽ 1 đồ vật (cây: lay gió bằng cách cắt dải ngang lệch dần lên ngọn)
const BASE = new URL("../sprites/canh/", import.meta.url).href;
const loadImg = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

export async function loadCanh() {
  try {
    const meta = await (await fetch(BASE + "canh.json")).json(), out = {};
    await Promise.all(Object.entries(meta).map(async ([k, m]) => { const img = await loadImg(BASE + k + ".webp"); if (img) out[k] = { ...m, img, name: k }; }));
    return out;
  } catch { return {}; }
}
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// ảnh tô 1 màu phủ (cảnh xa: nhuộm sương) - giữ hình, pha màu col với độ a
function fogged(img, col, a) { const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const x = c.getContext("2d");
  x.drawImage(img, 0, 0); x.globalCompositeOperation = "source-atop"; x.globalAlpha = a; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; }

// ---------- CẢNH XA ----------
export const BK = {
  lang: { sky: ["#8ea2bd", "#c6d3e2"], far: "#7f93ae", mid: "#5d6f8a", near: "#3b4a62", fog: "#b8c6d8", kind: "town", snow: true },
  coc: { sky: ["#1a1030", "#3a2660"], far: "#3a2c60", mid: "#2a1e48", near: "#1a1230", fog: "#5a3e90", kind: "spire" },
  hem: { sky: ["#2a0c06", "#6a2a14"], far: "#5a2412", mid: "#3e180c", near: "#260e06", fog: "#7a3418", kind: "canyon" },
  hai: { sky: ["#6a9ec0", "#bcd8e6"], far: "#5a8aa8", mid: "#3e6e8c", near: "#2a5470", fog: "#a8cadc", kind: "sea" },
  thiet: { sky: ["#1a1c22", "#3a3e48"], far: "#33363f", mid: "#262930", near: "#17191e", fog: "#4a4e58", kind: "factory" },
  dai: { sky: ["#d8c8f0", "#fff4dc"], far: "#c8bce0", mid: "#a89ccc", near: "#887cae", fog: "#f2e8f6", kind: "clouds" },
  long: { sky: ["#140404", "#4a1206"], far: "#3a0e06", mid: "#260804", near: "#160402", fog: "#6a1a08", kind: "volcano" },
};
export function makeBackdrop(key, props = {}, seed = 1) {
  const B = BK[key] ?? BK.hem, R = rng(seed * 7 + 3), W = 2400, H = 520, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, B.sky[0]); sky.addColorStop(1, B.sky[1]); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const ridge = (y0, amp, col, rough, step = 40) => {   // dãy núi lặp vòng (2 đầu khớp nhau)
    const n = Math.ceil(W / step), hs = Array.from({ length: n }, () => R()); g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
    for (let i = 0; i <= n; i++) { const a = hs[i % n], b = hs[(i + 1) % n], y = y0 - amp * (0.4 + 0.6 * (Math.sin(i / n * Math.PI * 2 * 3 + seed) * 0.5 + 0.5)) - a * amp * rough; g.lineTo(i * step, y); }
    g.lineTo(W, H); g.fill(); };
  const prop = (k, x, yb, h, col, a) => { const p = props[k]; if (!p) return; const s = h / p.h, im = fogged(p.img, col, a); for (const dx of [0, -W, W]) g.drawImage(im, x + dx - p.ax * s, yb - p.ay * s, p.w * s, p.h * s); };
  // tầng xa nhất
  ridge(H * 0.55, H * 0.35, B.far, 0.5, 60);
  if (B.kind === "volcano") { const x = W * 0.55; g.fillStyle = B.mid; g.beginPath(); g.moveTo(x - 520, H); g.lineTo(x - 70, H * 0.22); g.lineTo(x + 70, H * 0.24); g.lineTo(x + 560, H); g.fill();
    const gl = g.createRadialGradient(x, H * 0.22, 0, x, H * 0.22, 160); gl.addColorStop(0, "rgba(255,150,40,0.9)"); gl.addColorStop(1, "rgba(255,60,0,0)"); g.fillStyle = gl; g.fillRect(x - 200, 0, 400, H * 0.5);
    g.strokeStyle = "rgba(255,110,30,0.8)"; g.lineWidth = 4; for (let i = 0; i < 5; i++) { g.beginPath(); let px = x + (R() - 0.5) * 80, py = H * 0.24; g.moveTo(px, py); for (let k = 0; k < 8; k++) { px += (R() - 0.5) * 40; py += 30; g.lineTo(px, py); } g.stroke(); } }
  if (B.kind === "sea") { const y = H * 0.62; g.fillStyle = "#2f6688"; g.fillRect(0, y, W, H - y); for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(220,240,255,${0.15 + R() * 0.3})`; g.lineWidth = 1.5; const x = R() * W, yy = y + R() * (H - y); g.beginPath(); g.moveTo(x, yy); g.lineTo(x + 10 + R() * 30, yy); g.stroke(); }
    for (let i = 0; i < 4; i++) { const x = R() * W, w = 120 + R() * 200; g.fillStyle = B.mid; g.beginPath(); g.ellipse(x, y + 4, w, 26 + R() * 30, 0, Math.PI, 0); g.fill(); } }
  if (B.kind === "clouds") for (let i = 0; i < 40; i++) { const x = R() * W, y = H * (0.45 + R() * 0.5), r = 60 + R() * 120; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,0.8)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  // tầng giữa: đồ vật đặc trưng vùng
  ridge(H * 0.72, H * 0.22, B.mid, 0.8, 34);
  for (let x = 40; x < W; x += 120 + R() * 220) {
    const yb = H * (0.74 + R() * 0.06);
    if (B.kind === "town") prop(["nha1", "nha2", "thap", "nha3", "dien"][R() * 5 | 0], x, yb, 70 + R() * 70, B.fog, 0.55);
    else if (B.kind === "clouds") prop(R() < 0.5 ? "thap" : "dien", x, yb - 40 - R() * 80, 80 + R() * 90, B.fog, 0.45);
    else if (B.kind === "spire") { g.fillStyle = B.near; const h = 80 + R() * 180, w = 18 + R() * 30; g.beginPath(); g.moveTo(x - w, yb); g.lineTo(x + (R() - 0.5) * 20, yb - h); g.lineTo(x + w, yb); g.fill();
      g.fillStyle = "rgba(190,150,255,0.35)"; g.beginPath(); g.moveTo(x - w * 0.3, yb - 10); g.lineTo(x, yb - h + 8); g.lineTo(x + w * 0.2, yb - 10); g.fill();
      if (R() < 0.4) { const iy = yb - h - 40 - R() * 60, iw = 50 + R() * 60; g.fillStyle = B.mid; g.beginPath(); g.ellipse(x, iy, iw, 14, 0, 0, Math.PI); g.lineTo(x - iw, iy); g.fill(); g.beginPath(); g.moveTo(x - iw * 0.7, iy + 6); g.lineTo(x, iy + 50); g.lineTo(x + iw * 0.7, iy + 6); g.fill(); } }
    else if (B.kind === "canyon") { g.fillStyle = B.near; const h = 100 + R() * 160, w = 40 + R() * 70; g.beginPath(); g.moveTo(x - w, H); g.lineTo(x - w * 0.8, yb - h); g.lineTo(x - w * 0.2, yb - h - 20 * R()); g.lineTo(x + w * 0.6, yb - h * 0.8); g.lineTo(x + w, H); g.fill();
      g.strokeStyle = "rgba(160,70,40,0.4)"; g.lineWidth = 2; for (let k = 0; k < 4; k++) { const yy = yb - h * (0.2 + k * 0.2); g.beginPath(); g.moveTo(x - w * 0.8, yy); g.lineTo(x + w * 0.6, yy + 6); g.stroke(); } }
    else if (B.kind === "factory") { g.fillStyle = B.near; const h = 60 + R() * 140, w = 30 + R() * 60; g.fillRect(x - w / 2, yb - h, w, h + 40);
      if (R() < 0.6) { g.fillRect(x + w * 0.2, yb - h - 60, 12, 60); const sm = g.createRadialGradient(x + w * 0.2 + 6, yb - h - 80, 0, x + w * 0.2 + 6, yb - h - 80, 60); sm.addColorStop(0, "rgba(90,90,100,0.5)"); sm.addColorStop(1, "rgba(90,90,100,0)"); g.fillStyle = sm; g.fillRect(x - 60, yb - h - 160, 140, 140); g.fillStyle = B.near; }
      for (let k = 0; k < 6; k++) { g.fillStyle = R() < 0.5 ? "rgba(255,190,90,0.7)" : "rgba(255,60,40,0.6)"; g.fillRect(x - w / 2 + 4 + R() * (w - 10), yb - h + 8 + R() * (h - 16), 3, 3); } }
    else if (B.kind === "volcano") { prop(R() < 0.5 ? "gocthap" : "tuong", x, yb, 50 + R() * 50, "#1a0604", 0.75); }
    else if (B.kind === "sea") { if (R() < 0.35) prop("dua", x, yb - 20, 60 + R() * 40, B.fog, 0.45); }
  }
  // tầng gần: rừng / tường thành / vách sát mép bãi
  ridge(H * 0.9, H * 0.12, B.near, 1, 22);
  if (B.kind === "town") for (let x = 0; x < W; x += 140) prop("tuong", x, H * 0.97, 46, B.near, 0.35);   // tường thành Trấn Thành chạy dọc phía sau
  if (B.kind === "town" || B.kind === "canyon" || B.kind === "spire") for (let x = 0; x < W; x += 14 + R() * 18) {   // hàng cây nhọn sẫm
    const h = 30 + R() * 50, yb = H * (0.92 + R() * 0.06); g.fillStyle = B.near; g.beginPath(); g.moveTo(x - h * 0.3, yb); g.lineTo(x, yb - h); g.lineTo(x + h * 0.3, yb); g.fill();
    if (B.snow) { g.fillStyle = "rgba(236,242,248,0.8)"; g.beginPath(); g.moveTo(x - h * 0.12, yb - h * 0.6); g.lineTo(x, yb - h); g.lineTo(x + h * 0.1, yb - h * 0.62); g.fill(); } }
  // sương chân cảnh xa (hoà vào mép bãi)
  const fg = g.createLinearGradient(0, H * 0.6, 0, H); fg.addColorStop(0, B.fog + "00"); fg.addColorStop(1, B.fog + "cc"); g.fillStyle = fg; g.fillRect(0, H * 0.6, W, H * 0.4);
  return {
    // vẽ phía trên mép xa của bãi: y0 = mép trên tấm đất trên màn hình, x0 = mép trái; trôi chậm (thị sai 0,55)
    draw(ctx, x0, y0, s) {
      if (y0 <= 0) return;
      const k = Math.max(0.5, s * 1.25), h = H * k, w = W * k, off = ((x0 * 0.55) % w + w) % w - w, top = y0 + h * 0.06 - h;
      for (let x = off; x < ctx.canvas.width + w; x += w) ctx.drawImage(c, x, top, w, h);
      if (top > 0) { ctx.fillStyle = B.sky[0]; ctx.fillRect(0, 0, ctx.canvas.width, top + 1); }
    },
    sky: B.sky,
  };
}

// ---------- THỜI TIẾT (toạ độ màn hình, tính thẳng theo t - không lưu trạng thái) ----------
const WX = {
  coc: { n: 70, col: ["#d8b0ff", "#a0e8ff"], v: 14, sz: 2.2, drift: 30, glow: true, rise: true },
  hem: { n: 60, col: ["#c87850", "#e0a070"], v: 30, sz: 1.4, drift: 60 },
  hai: { n: 120, col: ["#d8ecff"], v: 520, sz: 1, drift: 120, rain: true },
  thiet: { n: 50, col: ["#ffb040", "#ff7020", "#c0c4cc"], v: 40, sz: 1.3, drift: 40, glow: true },
  dai: { n: 60, col: ["#fff2c0", "#ffe0f0"], v: 18, sz: 2, drift: 24, glow: true, rise: true },
  long: { n: 90, col: ["#ff9030", "#ffcf60", "#5a4a44"], v: 34, sz: 1.8, drift: 50, glow: true, rise: true },
};
export function makeWeather(key) {
  const C = WX[key]; if (!C) return { draw() {} };
  const R = rng(91), P = Array.from({ length: matchMedia("(pointer: coarse)").matches ? C.n >> 1 : C.n },   // điện thoại: nửa số hạt cho nhẹ
    () => ({ x: R(), y: R(), v: C.v * (0.6 + R() * 0.8), r: C.sz * (0.6 + R() * 0.9), p: R() * 6.3, w: 0.5 + R(), col: C.col[R() * C.col.length | 0], a: 0.4 + R() * 0.5 }));
  return {
    draw(ctx, t, W, H) {
      ctx.save(); if (C.glow) ctx.globalCompositeOperation = "lighter";
      for (const f of P) { const d = f.v * t, y = C.rise ? (H + 40) - ((f.y * (H + 40) + d) % (H + 40)) - 20 : ((f.y * (H + 40) + d) % (H + 40)) - 20;
        const x = ((f.x * (W + 80) + Math.sin(t * f.w + f.p) * C.drift * 0.4 + (C.rain ? d * 0.25 : t * C.drift * 0.3)) % (W + 80) + W + 80) % (W + 80) - 40;
        ctx.globalAlpha = f.a * (C.glow ? 0.5 + 0.5 * Math.sin(t * 3 + f.p) : 1);
        if (C.rain) { ctx.strokeStyle = f.col; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y - 16); ctx.stroke(); }
        else { ctx.fillStyle = f.col; ctx.beginPath(); ctx.arc(x, y, f.r, 0, 7); ctx.fill(); } }
      ctx.restore();
    },
  };
}

// ---------- CỔNG KHE TRỜI: 4 xoáy đỏ trên mặt đất + màn sáng dọc khe ----------
export function drawRift(ctx, V, t, x, rifts) {
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  const [ax, ay] = V.ts(x, -7.5, 0), [bx, by] = V.ts(x, 7.5, 0), hh = 3.6 * V.k;
  if (ax > ctx.canvas.width + 200) { ctx.restore(); return; }
  for (let i = 0; i < 14; i++) {   // màn sáng dọc khe (cột lửa đỏ rung)
    const f = i / 13, px = ax + (bx - ax) * f + Math.sin(t * 2 + i) * 6, py = ay + (by - ay) * f, h = hh * (0.6 + 0.4 * Math.sin(t * 3 + i * 1.7));
    const g = ctx.createLinearGradient(px, py, px, py - h); g.addColorStop(0, "rgba(255,60,30,0.32)"); g.addColorStop(0.5, "rgba(200,20,40,0.14)"); g.addColorStop(1, "rgba(120,0,40,0)");
    ctx.fillStyle = g; ctx.fillRect(px - 0.6 * V.k, py - h, 1.2 * V.k, h); }
  for (const r of rifts) { const [sx, sy] = V.ts(r.x, r.z, 0), R = 1.4 * V.k;   // xoáy
    for (let k = 0; k < 3; k++) { const a = t * (1.6 + k * 0.5) + k * 2.1; ctx.strokeStyle = `rgba(255,${80 + k * 50},${40 + k * 30},${0.55 - k * 0.12})`; ctx.lineWidth = 2.5 - k * 0.5;
      ctx.beginPath(); ctx.ellipse(sx, sy, R * (1 - k * 0.25), R * 0.42 * (1 - k * 0.25), 0, a, a + 4.2); ctx.stroke(); }
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, R); g.addColorStop(0, "rgba(255,200,150,0.5)"); g.addColorStop(1, "rgba(255,40,20,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(sx, sy, R, R * 0.42, 0, 0, 7); ctx.fill(); }
  ctx.restore();
}

// ---------- ÁNH SÁNG CHUNG ----------
export function drawAtmo(ctx, t, W, H, key, boss) {
  ctx.save();
  if (key === "dai" || key === "coc" || key === "hai" || key === "lang") {   // tia nắng chéo từ góc trên trái, lay nhẹ
    ctx.globalCompositeOperation = "lighter"; const col = key === "coc" ? "180,140,255" : key === "lang" ? "220,235,255" : "255,240,200";
    for (let i = 0; i < 5; i++) { const x = W * (0.08 + i * 0.2) + Math.sin(t * 0.3 + i) * 30, w = 60 + i * 25;
      const g = ctx.createLinearGradient(x, 0, x + H * 0.5, H); g.addColorStop(0, `rgba(${col},${key === "dai" ? 0.07 : 0.045})`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + w, 0); ctx.lineTo(x + w + H * 0.5, H); ctx.lineTo(x + H * 0.5, H); ctx.fill(); } }
  if (boss) {   // trăng máu: nhuộm đỏ nhẹ cả cảnh + quầng đỏ góc trên
    ctx.globalCompositeOperation = "soft-light"; ctx.fillStyle = `rgba(200,20,20,${0.28 + 0.06 * Math.sin(t * 1.5)})`; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter"; const g = ctx.createRadialGradient(W * 0.82, 0, 0, W * 0.82, 0, H * 0.7); g.addColorStop(0, "rgba(255,40,30,0.22)"); g.addColorStop(1, "rgba(255,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}

// ---------- VẼ ĐỒ VẬT (cây lay gió) ----------
export function drawProp(ctx, d, sx, sy, q, t) {
  const im = d.img, w = im.width * q, h = im.height * q, x = sx - d.ax * q, y = sy - d.ay * q;
  if (!d.sway) { ctx.drawImage(im, x, y, w, h); return; }
  const N = 6, ph = t * 1.3 + d.x * 0.37, sh = im.height / N;
  for (let i = 0; i < N; i++) { const f = 1 - (i + 0.5) / N, off = Math.sin(ph + f) * f * f * d.sway * q * 40;   // ngọn lệch nhiều, gốc đứng yên
    ctx.drawImage(im, 0, i * sh, im.width, sh + 1, x + off, y + i * sh * q, w, sh * q + 1); }
}

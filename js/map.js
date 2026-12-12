// BÃI ĐÁNH NGANG (mục 10 kế hoạch): một PHÒNG TUYẾN dài trái -> phải, nhìn chéo 3/4 như cũ.
//   Trấn Thành Bia đứng ở gốc toạ độ (mép trái), khe trời ở mép phải, quái đi theo 1 đường thẳng sang trái.
//   Ô xây (slots) rải theo cụm hai bên đường - bước 2 dựng công trình lên đó.
//   Mặt đất vẽ 1 lần ra tấm canvas (đã nén chiều sâu theo góc chéo), vết máu / nứt vẽ thẳng lên tấm đó; đồ trang trí vẽ sẵn từng tấm nhỏ.
//   const M = createMap(V, seed, theme) -> { rifts, slots, decor, ground: { decal }, drawGround, drawSnow, ... } · drawStele(ctx, x, y, k, hp01, flash, t)
import { paintGround, PAL } from "./nendat.js";
import { makeBackdrop, makeWeather, drawRift, drawProp, BK } from "./canh.js";
export const X_MIN = -12, X_MAX = 176, HALF_H = 11;     // bãi: x -12..176 (188 m), z -11..11 (m)
export const LANE_Z = 2.4;                               // nửa bề rộng con đường
export const HALF_W = (X_MAX - X_MIN) / 2;               // giữ tên cũ cho mã khác
const GK = matchMedia("(pointer: coarse)").matches ? 32 : 40;   // px / m của tấm đất (12/12: máy tính nét hơn 40, điện thoại giữ 32 cho nhẹ)

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// CẢNH THEO VÙNG: tint = nhuộm màu đất (giữ sáng tối), decor = số đồ trang trí mỗi loại, night = màu đêm (r,g,b)
//   (chế độ Truyện đang tạm khoá - các vùng dùng chung bố cục đường ngang, chỉ khác màu + đồ trang trí)
export const THEMES = {
  lang: { vi: "Làng Thanh Thạch", snow: true },   // nền tuyết (mục 9): đỡ rối mắt, quái / máu nổi trên nền trắng
  coc: { vi: "Tử Vân Cốc", tint: ["#9058e0", 0.34], decor: { crystal: 24, tree: 10 }, night: "22,12,34" },
  hem: { vi: "Hẻm Nanh Heo", tint: ["#c25a2a", 0.42], decor: { spike: 30, tree: 16 }, night: "30,12,10" },
  hai: { vi: "Biển Tinh Hải", tint: ["#3a86b0", 0.3], decor: { tree: 0 }, night: "8,18,32" },
  thiet: { vi: "Thiết Vương quốc", tint: ["#8890a8", 0.28], decor: { tree: 0, pylon: 24 }, night: "16,16,20" },
  long: { vi: "Long Uyên", tint: ["#b03a18", 0.36], decor: { tree: 0, spike: 22 }, night: "34,10,6" },
  dai: { vi: "Phi Thăng Đài", tint: ["#e0d0a0", 0.26], decor: { tree: 0, pillar: 30 }, lift: 34, night: "18,14,40" },
};
// 12/12: props = ảnh đồ vật 3D (canh.js loadCanh) - nhà / tháp / cây thật / tường thành dọc mép xa, cây nhỏ / tinh thể rải 2 bên
// [tên ảnh, cỡ (x m thật), nhuộm màu?] · top: hàng sau (mép xa) · side: rải thưa 2 bên đường
const PROPS_OF = {   // số thứ 2 = CAO bao nhiêu mét trên bãi (không phải tỉ lệ)
  lang: { top: [["nha1", 5.5], ["nha2", 6.5], ["nha3", 5.5], ["thap", 10], ["tuong", 4.2]], side: [] },
  coc: { top: [["lieu", 7, ["#8a50e0", 0.45]], ["thap", 9, ["#5a3a9a", 0.35]], ["lieu", 6, ["#8a50e0", 0.45]]], side: [["lieu", 4, ["#8a50e0", 0.6]]], ns: 6 },
  hem: { top: [["cay1", 6.5, ["#a04a20", 0.3]], ["cay2", 6, ["#a04a20", 0.3]], ["gocthap", 7, ["#c06040", 0.4]]], side: [["cay2", 4, ["#a04a20", 0.3]]], ns: 8 },
  hai: { top: [["dua", 7.5], ["nha3", 5.5], ["dua", 6.5]], side: [["dua", 5]], ns: 10 },
  thiet: { top: [["tuong", 4.5, ["#7080a0", 0.4]], ["gocthap", 7, ["#7080a0", 0.4]], ["cong", 6.5, ["#7080a0", 0.4]]], side: [] },
  dai: { top: [["thap", 10], ["dien", 7], ["thap", 8]], side: [["lieu", 4, ["#fff0d0", 0.25]]], ns: 6 },
  long: { top: [["gocthap", 7, ["#c05030", 0.4]], ["tuong", 4.5, ["#c05030", 0.4]], ["gocthap", 6, ["#c05030", 0.4]]], side: [] },   // đồn luỹ cháy sém (cây xanh lạc màu nên bỏ)
};
export function createMap(V, seed = 7, T = THEMES.lang, props = {}) {
  const key = Object.keys(THEMES).find((k) => THEMES[k] === T) ?? "lang"; T.key = key;
  const NEW = !T.snow && !!PAL[key];   // vùng có bảng màu mới (nendat.js) - Làng tuyết giữ cách vẽ cũ
  const R = rng(seed), gy = V.gy, S = !!T.snow, DC = { pillar: 12, tree: 46, grave: 6, boulder: 14, ...(T.decor ?? {}) };
  const LEN = X_MAX - X_MIN, cw = Math.round(LEN * GK), ch = Math.round(HALF_H * 2 * GK * gy);
  const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch;
  const g = cv.getContext("2d");
  const gcv = document.createElement("canvas"); gcv.width = cw; gcv.height = ch; const glow = gcv.getContext("2d");   // lớp phát sáng (phù văn, dung nham) - vẽ cộng sáng nhấp nháy
  const P = (x, z) => [(x - X_MIN) * GK, (z + HALF_H) * GK * gy];    // m -> px tấm đất
  const rx = () => X_MIN + R() * LEN, rz = () => (R() * 2 - 1) * HALF_H;
  const blob = (px, py, r, col, sx = 1.4) => { const gr = g.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, "0)"));
    g.save(); g.translate(px, py); g.scale(sx, gy); g.translate(-px, -py); g.fillStyle = gr; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); g.restore(); };

  if (NEW) paintGround({ g, glow, P, R, cw, ch, GK, gy, T, X0: X_MIN, X1: X_MAX, HH: HALF_H, LANE: LANE_Z });
  else {
  // ---- NỀN: tuyết trắng xanh (vùng khác: đất đá tối) - phía xa (trên) hơi lam / tối hơn ----
  { const bg = g.createLinearGradient(0, 0, 0, ch);
    if (S) { bg.addColorStop(0, "#b7c4d5"); bg.addColorStop(0.4, "#d3dde8"); bg.addColorStop(1, "#e7eef5"); } else { bg.addColorStop(0, "#1c1a21"); bg.addColorStop(0.35, "#25232b"); bg.addColorStop(1, "#302c34"); }
    g.fillStyle = bg; g.fillRect(0, 0, cw, ch); }
  for (let i = 0; i < LEN * 0.8; i++) { const lt = R() < 0.55, A = 0.08 + R() * 0.12;   // mảng dày / mỏng
    blob(...P(rx(), rz()), (2 + R() * 5) * GK, S ? (lt ? `rgba(252,253,255,${A})` : `rgba(140,160,190,${A * 0.8})`) : (lt ? `rgba(70,70,78,${A * 0.6})` : `rgba(10,10,14,${A})`), 1.3 + R() * 0.8); }
  for (let i = 0; i < LEN * 0.35; i++) { const z = rz(); if (Math.abs(z) < 5) continue;   // chiều sâu: vũng lam mờ ở 2 mép trên / dưới
    blob(...P(rx(), z), (3 + R() * 6) * GK, S ? `rgba(96,116,156,${0.06 + (Math.abs(z) / HALF_H) * 0.08})` : `rgba(8,8,12,${0.2 + (Math.abs(z) / HALF_H) * 0.2})`, 1.6); }
  if (S) for (let i = 0; i < LEN * 3.5; i++) { const x = rx(), z = rz(); if (Math.abs(z) < LANE_Z + 0.4) continue;   // gợn tuyết do gió
    const [px, py] = P(x, z), L = (0.5 + R() * 1.5) * GK, bend = (2 + R() * 4) * gy, tl = -0.15 + (R() - 0.5) * 0.2;
    g.save(); g.translate(px, py); g.rotate(tl);
    g.strokeStyle = `rgba(120,142,176,${0.14 + R() * 0.1})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-L / 2, 1.5); g.quadraticCurveTo(0, 1.5 - bend, L / 2, 1.5); g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 1; g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, -bend, L / 2, 0); g.stroke(); g.restore(); }
  for (let i = 0; i < LEN * 0.5; i++) { const x = rx(), z = rz(); if (Math.abs(z) < LANE_Z + 0.6) continue;   // đá đen nhỏ (phủ tuyết)
    const [px, py] = P(x, z), sz = 2 + R() * 5, l = S ? 38 + R() * 16 | 0 : 60 + R() * 30 | 0;
    g.fillStyle = S ? "rgba(70,90,130,0.25)" : "rgba(6,6,10,0.45)"; g.beginPath(); g.ellipse(px + 2, py + sz * 0.4, sz * 1.4, sz * 0.5, 0, 0, 7); g.fill();
    g.fillStyle = `rgb(${l},${l + 3},${l + 10})`; g.beginPath(); g.ellipse(px, py, sz, sz * 0.62, R() * 0.6, 0, 7); g.fill();
    if (S) { g.fillStyle = "rgba(244,248,252,0.95)"; g.beginPath(); g.ellipse(px - sz * 0.1, py - sz * 0.3, sz * 0.85, sz * 0.36, 0, 0, 7); g.fill(); } }
  for (let i = 0; i < LEN * 0.7; i++) { const x = rx(), z = rz(); if (Math.abs(z) < LANE_Z + 0.3) continue;   // cỏ khô lú lên, thưa
    const [px, py] = P(x, z); g.strokeStyle = `rgba(${74 + R() * 20 | 0},${64 + R() * 14 | 0},${50 + R() * 10 | 0},0.65)`; g.lineWidth = 0.9;
    for (let k = 0; k < 3 + R() * 4; k++) { g.beginPath(); g.moveTo(px + k * 1.8, py); g.lineTo(px + k * 1.8 + (R() - 0.5) * 5, py - 3 - R() * 6); g.stroke(); } }

  // ---- CON ĐƯỜNG: tuyết bị giẫm xám xanh từ bia tới khe trời, 2 vệt lún, gờ tuyết 2 bên ----
  const RX0 = 2.5, RX1 = X_MAX - 4;
  for (let x = RX0; x < RX1; x += 0.45) { const z = (R() - 0.5) * LANE_Z * 1.1, rr = (1.1 + R() * 0.6) * GK;
    blob(...P(x, z), rr, S ? "rgba(104,122,154,0.3)" : "rgba(80,78,86,0.3)", 1.3);
    if (R() < 0.3) { const [px, py] = P(x + R(), (R() - 0.5) * LANE_Z * 1.4); g.fillStyle = S ? `rgba(70,80,98,${0.15 + R() * 0.18})` : `rgba(20,20,24,${0.2 + R() * 0.2})`; g.beginPath(); g.ellipse(px, py, 2 + R() * 5, 1 + R() * 2, 0, 0, 7); g.fill(); } }
  for (const zr of [-0.85, 0.85]) { g.strokeStyle = S ? "rgba(84,100,130,0.22)" : "rgba(10,10,14,0.35)"; g.lineWidth = 0.22 * GK * gy;   // vệt lún
    g.beginPath(); for (let x = RX0 + 2; x <= RX1; x += 2) { const [px, py] = P(x, zr + Math.sin(x * 0.21) * 0.12); x === RX0 + 2 ? g.moveTo(px, py) : g.lineTo(px, py); } g.stroke(); }
  if (S) for (const side of [-1, 1]) for (let x = RX0; x < RX1; x += 0.7 + R() * 0.6) {   // gờ tuyết bị gạt ra 2 bên đường
    const [px, py] = P(x, side * (LANE_Z + 0.15 + R() * 0.3)), r = (0.25 + R() * 0.3) * GK;
    g.fillStyle = "rgba(90,112,150,0.22)"; g.beginPath(); g.ellipse(px + 1, py + 2, r * 1.3, r * gy * 0.55, 0, 0, 7); g.fill();
    g.fillStyle = "rgba(246,249,253,0.9)"; g.beginPath(); g.ellipse(px, py, r * 1.3, r * gy * 0.5, 0, 0, 7); g.fill(); }
  // sân tuyết nén quanh bia (không lát gạch)
  blob(...P(0, 0), 5 * GK, S ? "rgba(150,166,192,0.35)" : "rgba(70,68,76,0.5)", 1.2);
  blob(...P(0, 0), 2.6 * GK, S ? "rgba(120,136,164,0.3)" : "rgba(40,38,44,0.5)", 1.2);
  }

  // ---- Ô XÂY: cụm 4 ô mỗi 20 m (2 trên, 2 dưới đường); đế đá tròn có vành tuyết + ấn khắc mờ ----
  const slots = [];
  for (let x = 16, k = 0; x < X_MAX - 12; x += 20, k++) for (const [dx, z] of [[0, -1], [5, -1], [0, 1], [5, 1]]) slots.push({ id: slots.length, x: x + dx, z: z * (LANE_Z + 2.3), grp: k });
  for (const s of slots) { const [px, py] = P(s.x, s.z), r = 1.25 * GK;
    g.save(); g.translate(px, py); g.scale(1, gy);
    g.fillStyle = S ? "rgba(60,80,120,0.3)" : "rgba(0,0,0,0.4)"; g.beginPath(); g.arc(3, 5, r * 1.05, 0, 7); g.fill();
    const gr = g.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r); gr.addColorStop(0, "#59606e"); gr.addColorStop(1, "#30353f"); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.strokeStyle = "rgba(20,24,32,0.8)"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
    g.strokeStyle = "rgba(200,160,90,0.35)"; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, r * 0.66, 0, 7); g.stroke();   // vòng ấn khắc
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66); g.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9); g.stroke(); }
    if (S) for (let i = 0; i < 9; i++) { const a = R() * 6.283; g.fillStyle = `rgba(240,245,251,${0.7 + R() * 0.3})`; g.beginPath(); g.ellipse(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, 4 + R() * 6, 2.5 + R() * 3, a, 0, 7); g.fill(); }
    g.restore(); }

  // ---- KHE TRỜI ở mép phải: đất cháy đen + vết nứt đỏ rực (4 điểm ra quái dọc khe) ----
  const RIFT_X = X_MAX - 3;
  const rifts = [-4.5, -1.5, 1.5, 4.5].map((z, i) => ({ x: RIFT_X, z, name: "Khe trời " + (i + 1) }));
  blob(...P(RIFT_X, 0), 8 * GK, "rgba(20,8,10,0.75)", 0.7);
  blob(...P(RIFT_X, 0), 5 * GK, "rgba(120,10,10,0.6)", 0.6);
  { g.lineCap = "round"; for (const [col, lw] of [["rgba(40,0,0,0.9)", 7], ["rgba(255,60,30,0.85)", 3], ["rgba(255,210,170,0.9)", 1]]) { const R2 = rng(seed + 99);
      g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); let [px, py] = P(RIFT_X, -7); g.moveTo(px, py);
      for (let z = -7; z <= 7; z += 0.7) { [px, py] = P(RIFT_X + (R2() - 0.5) * 1.4, z); g.lineTo(px, py); } g.stroke(); } }
  if (T.lift && !NEW) { g.fillStyle = `rgba(255,250,235,${T.lift / 255})`; g.globalCompositeOperation = "screen"; g.fillRect(0, 0, cw, ch); g.globalCompositeOperation = "source-over"; }
  if (T.tint && !NEW) { g.globalCompositeOperation = "color"; g.globalAlpha = T.tint[1]; g.fillStyle = T.tint[0]; g.fillRect(0, 0, cw, ch); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }
  // mép bãi: vực lam sẫm (trên / dưới / 2 đầu)
  const EDGE = T.lift ? "222,214,240" : S ? "26,36,58" : "4,4,8";
  { const fade = (x0, y0, x1, y1, rx0, ry0, w, h) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, `rgba(${EDGE},0.95)`); gr.addColorStop(1, `rgba(${EDGE},0)`); g.fillStyle = gr; g.fillRect(rx0, ry0, w, h); };
    const fog = BK[key]?.fog; if (fog) { const [r, gg, b] = [1, 3, 5].map((i) => parseInt(fog.slice(i, i + 2), 16)), gr = g.createLinearGradient(0, 0, 0, ch * 0.14);   // mép xa: hoà vào sương chân cảnh xa
      gr.addColorStop(0, `rgba(${r},${gg},${b},0.85)`); gr.addColorStop(1, `rgba(${r},${gg},${b},0)`); g.fillStyle = gr; g.fillRect(0, 0, cw, ch * 0.14); } else fade(0, 0, 0, ch * 0.1, 0, 0, cw, ch * 0.1);
    fade(0, ch, 0, ch * 0.9, 0, ch * 0.9, cw, ch * 0.1);
    fade(0, 0, 4 * GK, 0, 0, 0, 4 * GK, ch); fade(cw, 0, cw - 3 * GK, 0, cw - 3 * GK, 0, 3 * GK, ch); }

  // ---- đồ trang trí (đứng, vẽ theo chiều sâu cùng nhân vật) ----
  const decor = [];
  // đồ trang trí vẽ ở độ nét x2 (RES) rồi thu lại khi vẽ -> đỡ mờ khi phóng to; toạ độ trong fn vẫn là px logic (72 px / m)
  const RES = 2;
  const sprite = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w * RES; c.height = h * RES; const x = c.getContext("2d"); x.scale(RES, RES); fn(x, w, h); return c; };
  // chi tiết dùng chung: lốm đốm nhám, vết rạn có mép sáng, rêu bám
  const speck = (c, x0, y0, w, h, n) => { for (let i = 0; i < n; i++) { const lt = R() < 0.5; c.fillStyle = lt ? `rgba(200,200,210,${0.05 + R() * 0.07})` : `rgba(0,0,0,${0.08 + R() * 0.1})`; c.fillRect(x0 + R() * w, y0 + R() * h, 0.6 + R() * 1.2, 0.6 + R() * 1.2); } };
  const crack = (c, x, y, len, ang) => { const pts = [[x, y]]; let a = ang; for (let i = 0; i < 5; i++) { a += (R() - 0.5) * 1.1; x += Math.cos(a) * len / 5; y += Math.sin(a) * len / 5; pts.push([x, y]); }
    for (const [col, dx, lw] of [["rgba(170,172,180,0.22)", 0.8, 0.9], ["rgba(12,12,16,0.65)", 0, 1]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(px + dx, py + dx * 0.5) : c.moveTo(px + dx, py + dx * 0.5)); c.stroke(); } };
  const moss = (c, x, y, w, n) => { for (let i = 0; i < n; i++) { const px = x + R() * w, py = y - Math.pow(R(), 2) * 10, r = 1 + R() * 2.8; c.fillStyle = S ? `rgba(${232 + R() * 20 | 0},${240 + R() * 12 | 0},252,${0.6 + R() * 0.35})` : `rgba(${52 + R() * 14 | 0},${62 + R() * 16 | 0},${48 + R() * 10 | 0},${0.45 + R() * 0.35})`; c.beginPath(); c.ellipse(px, py, r * 1.3, r, 0, 0, 7); c.fill(); } };   // nền tuyết: rêu -> tuyết đọng
  // mũ tuyết trên mặt phẳng (x0..x1 tại y): mép dưới gợn rủ, bóng lam mảnh dưới, ánh sáng trên
  const snowCap = (c, x0, x1, y, th) => { if (!S) return; const n = Math.max(3, (x1 - x0) / 5 | 0);
    c.fillStyle = "rgba(90,112,150,0.45)"; c.beginPath(); c.moveTo(x0 - 1, y); for (let i = 0; i <= n; i++) c.lineTo(x0 - 1 + (x1 - x0 + 2) * i / n, y + 1 + R() * th * 0.9); c.lineTo(x1 + 1, y - th); c.lineTo(x0 - 1, y - th); c.fill();
    c.fillStyle = "#eef3f8"; c.beginPath(); c.moveTo(x0 - 2, y); for (let i = 0; i <= n; i++) c.lineTo(x0 - 2 + (x1 - x0 + 4) * i / n, y + R() * th * 0.7); c.lineTo(x1 + 2, y);
    c.quadraticCurveTo(x1, y - th * 1.2, (x0 + x1) / 2, y - th * 1.3); c.quadraticCurveTo(x0, y - th * 1.2, x0 - 2, y); c.fill();
    c.fillStyle = "rgba(255,255,255,0.9)"; c.fillRect(x0 + (x1 - x0) * 0.15, y - th * 1.05, (x1 - x0) * 0.4, 1.2); };
  // cột đá: khối xếp có mạch, rãnh dọc, sáng bên trái (độ tương phản vừa phải), rạn, sứt mẻ, rêu ở chân + mạch
  const PILLAR = (broken) => sprite(60, 170, (c, w, h) => {
    const top = broken ? 60 + R() * 40 : 14, x0 = 14, x1 = 46, bot = h - 22;
    const gr = c.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, "#3d3e43"); gr.addColorStop(0.32, "#6c6e74"); gr.addColorStop(0.62, "#53555a"); gr.addColorStop(1, "#2c2d31");
    c.fillStyle = gr; c.fillRect(x0, top, x1 - x0, bot - top);
    for (const fx of [20, 26, 34, 40]) { c.fillStyle = "rgba(0,0,0,0.16)"; c.fillRect(fx, top + 4, 1.6, bot - top - 6); c.fillStyle = "rgba(200,200,210,0.07)"; c.fillRect(fx - 1, top + 4, 1, bot - top - 6); }   // rãnh dọc
    for (let y = bot - 32; y > top + 8; y -= 30 + R() * 10) { c.fillStyle = "rgba(10,10,14,0.45)"; c.fillRect(x0, y, x1 - x0, 1.4); c.fillStyle = "rgba(190,190,200,0.12)"; c.fillRect(x0, y + 1.4, x1 - x0, 1);   // mạch khối
      if (!S && R() < 0.6) moss(c, x0 + R() * 20, y + 1, 12, 5); if (R() < 0.4) { c.fillStyle = "#2a2b2f"; c.beginPath(); c.moveTo(x1, y - 4); c.lineTo(x1 - 4 - R() * 3, y); c.lineTo(x1, y + 5); c.fill(); } }   // sứt mép
    speck(c, x0, top, x1 - x0, bot - top, 180);
    crack(c, x0 + 6 + R() * 18, top + 10 + R() * 30, 30 + R() * 30, Math.PI / 2 + (R() - 0.5) * 0.8); if (R() < 0.7) crack(c, x0 + 4 + R() * 20, bot - 40 - R() * 30, 20 + R() * 20, -Math.PI / 2 + (R() - 0.5));
    c.fillStyle = "rgba(150,60,56,0.16)"; c.fillRect(29, top + 34, 1.4, 26);   // phù văn khắc mờ (đỏ rất nhạt, không giành chú ý)
    // chân cột: bệ 2 tầng có sứt + rêu dày
    c.fillStyle = "#4b4d52"; c.fillRect(8, h - 22, 44, 12); c.fillStyle = "rgba(200,200,210,0.1)"; c.fillRect(8, h - 22, 44, 2); c.fillStyle = "#2f3034"; c.fillRect(6, h - 12, 48, 6);
    c.fillStyle = "#26272b"; c.beginPath(); c.moveTo(52, h - 22); c.lineTo(46, h - 18); c.lineTo(52, h - 14); c.fill();
    speck(c, 6, h - 22, 48, 16, 40); moss(c, 8, h - 10, 44, 22);
    if (broken) {   // đỉnh gãy: mặt vỡ sáng hơn, răng cưa, vài mảnh vụn dưới chân
      c.fillStyle = "#5d5f64"; c.beginPath(); c.moveTo(x0, top + 6); for (let x = x0; x <= x1; x += 4) c.lineTo(x, top + (R() - 0.5) * 12); c.lineTo(x1, top + 8); c.closePath(); c.fill();
      c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(x0, top + 6, x1 - x0, 3); moss(c, x0 + 2, top + 2, 20, 6); snowCap(c, x0 + 2, x1 - 6, top + 2, 5);
      for (let i = 0; i < 4; i++) { c.fillStyle = `rgb(${70 + R() * 20 | 0},${70 + R() * 20 | 0},${76 + R() * 20 | 0})`; c.fillRect(2 + R() * 50, h - 10 + R() * 4, 3 + R() * 4, 2 + R() * 3); }
    } else { c.fillStyle = "#5c5e63"; c.fillRect(8, top - 6, 44, 10); c.fillStyle = "rgba(200,200,210,0.12)"; c.fillRect(8, top - 6, 44, 2); c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(8, top + 2, 44, 2); speck(c, 8, top - 6, 44, 10, 30); snowCap(c, 8, 52, top - 5, 6); }
    snowCap(c, 8, 52, h - 21, 4);   // bệ cột
  });
  // cây chết: thân xám than (không đen tuyền), mép trái có ánh sáng mảnh, rễ bè ra, cành treo lủng lẳng
  const TREE = () => sprite(150, 190, (c, w, h) => {
    c.lineCap = "round"; const segs = [];
    const br = (x, y, a, L, wd, d) => { if (d > 6 || L < 6) return; const x2 = x + Math.cos(a) * L + (R() - 0.5) * 4, y2 = y + Math.sin(a) * L; segs.push([x, y, x2, y2, wd]);
      br(x2, y2, a - 0.35 - R() * 0.4, L * 0.72, wd * 0.68, d + 1); if (R() < 0.8) br(x2, y2, a + 0.3 + R() * 0.4, L * 0.7, wd * 0.66, d + 1); };
    br(w / 2, h - 6, -Math.PI / 2 + (R() - 0.5) * 0.2, 52, 11, 0);
    for (const s2 of [-1, 1]) segs.push([w / 2, h - 10, w / 2 + s2 * (10 + R() * 8), h - 3, 5]);   // rễ
    c.strokeStyle = "#1e1f24"; for (const [a, b, x, y, wd] of segs) { c.lineWidth = wd; c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); }
    c.strokeStyle = "rgba(130,132,142,0.28)"; for (const [a, b, x, y, wd] of segs) if (wd > 2) { c.lineWidth = Math.max(0.8, wd * 0.22); c.beginPath(); c.moveTo(a - wd * 0.35, b); c.lineTo(x - wd * 0.35, y); c.stroke(); }
    c.strokeStyle = "rgba(10,10,14,0.5)"; c.lineWidth = 0.8; for (let i = 0; i < 8; i++) { const y = h - 20 - R() * 40; c.beginPath(); c.moveTo(w / 2 - 3 + R() * 6, y); c.lineTo(w / 2 - 3 + R() * 6, y - 6 - R() * 8); c.stroke(); }   // vân vỏ
    c.strokeStyle = "rgba(40,42,46,0.8)"; c.lineWidth = 0.7; for (let i = 0; i < 5; i++) { const s2 = segs[4 + (R() * (segs.length - 5) | 0)]; if (!s2) continue; c.beginPath(); c.moveTo(s2[2], s2[3]); c.quadraticCurveTo(s2[2] + 2, s2[3] + 8, s2[2] + (R() - 0.5) * 4, s2[3] + 12 + R() * 10); c.stroke(); }   // cành rủ
    moss(c, w / 2 - 10, h - 6, 20, 10);
  });
  // đèn đá: mái 2 tầng, khung cửa sổ, ô sáng ấm có quầng trong, rêu, rạn
  const LANTERN = () => sprite(40, 90, (c, w, h) => {
    const sg = (x0, x1, c0, c1) => { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; };
    c.fillStyle = sg(15, 25, "#55575c", "#36383c"); c.fillRect(15, 42, 10, 40); c.fillStyle = "#3c3e42"; c.fillRect(8, 80, 24, 7); c.fillStyle = "rgba(200,200,210,0.1)"; c.fillRect(8, 80, 24, 1.5);
    c.fillStyle = sg(6, 34, "#5f6166", "#3a3c40"); c.fillRect(6, 22, 28, 21);
    c.fillStyle = "#2f3034"; c.fillRect(11, 25, 18, 15);
    const gw = c.createRadialGradient(20, 32, 1, 20, 32, 10); gw.addColorStop(0, "#ffe0a0"); gw.addColorStop(0.5, "#ffa850"); gw.addColorStop(1, "#c05a20"); c.fillStyle = gw; c.fillRect(13, 27, 14, 11);
    c.fillStyle = "#3a3c40"; c.fillRect(19.3, 27, 1.4, 11); c.fillRect(13, 32, 14, 1.2);   // song cửa
    c.fillStyle = "#34363a"; c.beginPath(); c.moveTo(1, 24); c.quadraticCurveTo(20, 14, 39, 24); c.lineTo(36, 20); c.quadraticCurveTo(20, 4, 4, 20); c.fill();
    c.fillStyle = "#3f4145"; c.beginPath(); c.moveTo(8, 12); c.quadraticCurveTo(20, 2, 32, 12); c.lineTo(20, 4); c.fill(); c.fillRect(18, 0, 4, 5);
    c.fillStyle = "rgba(200,200,210,0.12)"; c.beginPath(); c.moveTo(4, 20); c.quadraticCurveTo(20, 6, 36, 20); c.lineTo(36, 21); c.quadraticCurveTo(20, 8, 4, 21); c.fill();
    speck(c, 6, 4, 28, 80, 60); crack(c, 17, 50, 18, Math.PI / 2); moss(c, 6, 86, 28, 12); moss(c, 4, 23, 30, 6);
    snowCap(c, 4, 36, 19, 4); snowCap(c, 10, 30, 10, 3); snowCap(c, 8, 32, 80, 3);
  });
  // bia mộ: đá nghiêng nhẹ, mép sứt, chữ thập khắc mờ, rạn, rêu chân + gò đất trước mộ
  const GRAVE = () => sprite(50, 64, (c) => {
    c.fillStyle = "rgba(30,28,30,0.55)"; c.beginPath(); c.ellipse(25, 60, 22, 4, 0, 0, 7); c.fill();
    c.save(); c.translate(25, 58); c.rotate((R() - 0.5) * 0.14); c.translate(-25, -58);
    const g = c.createLinearGradient(10, 0, 40, 0); g.addColorStop(0, "#4b4d52"); g.addColorStop(0.35, "#5d5f64"); g.addColorStop(1, "#36383c");
    c.fillStyle = g; c.beginPath(); c.moveTo(10, 58); c.lineTo(10, 20); c.quadraticCurveTo(25, 4, 40, 20); c.lineTo(40, 58); c.fill();
    c.fillStyle = "rgba(200,200,210,0.1)"; c.beginPath(); c.moveTo(11, 20); c.quadraticCurveTo(25, 6, 39, 20); c.lineTo(39, 21.5); c.quadraticCurveTo(25, 8, 11, 21.5); c.fill();
    c.fillStyle = "#2c2d31"; c.beginPath(); c.moveTo(40, 26); c.lineTo(35, 30); c.lineTo(40, 34); c.fill();   // sứt mép
    c.fillStyle = "rgba(14,14,18,0.45)"; c.fillRect(23, 24, 4, 20); c.fillRect(17, 30, 16, 3.5);
    c.fillStyle = "rgba(190,190,200,0.1)"; c.fillRect(27, 24, 0.8, 20); c.fillRect(17, 33.5, 16, 0.8);
    speck(c, 10, 12, 30, 46, 70); crack(c, 14 + R() * 8, 40, 14, -Math.PI / 2 + 0.6); moss(c, 10, 58, 30, 14); snowCap(c, 15, 35, 15, 4);
    c.restore();
  });
  const free = (x, z, r) => x > 5 && x < X_MAX - 9 && Math.abs(z) < HALF_H - 1.2 && Math.abs(z) > LANE_Z + 1.3 && slots.every((s) => Math.hypot(s.x - x, s.z - z) > 2.3 + r) && decor.every((d) => Math.hypot(d.x - x, d.z - z) > d.r + r + 1.2);
  const put = (x, z, r, img, light, big) => decor.push({ x, z, r, img, ax: img.width / 2, ay: img.height - 8 * RES, light, res: RES, big });
  const place = (n, r, mk, light) => { let tries = 0; while (n > 0 && tries++ < 3000) { const x = rx(), z = rz(); if (!free(x, z, r)) continue; put(x, z, r, mk(), light); n--; } };
  // --- đồ riêng từng vùng ---
  const CRYSTAL = () => sprite(44, 80, (c) => {   // linh thạch tím: 4 tinh thể nhọn mọc từ đá, lõi sáng
    c.fillStyle = "#2e2a36"; c.beginPath(); c.ellipse(22, 74, 18, 5, 0, 0, 7); c.fill();
    for (let i = 0; i < 4; i++) { const x = 10 + i * 8 + (R() - 0.5) * 4, hh = 30 + R() * 34 * (i === 1 || i === 2 ? 1 : 0.55), w = 5 + R() * 3, lean = (i - 1.5) * 4;
      const gr = c.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, "#5a3a9a"); gr.addColorStop(0.45, "#c8a8ff"); gr.addColorStop(1, "#3a2468");
      c.fillStyle = gr; c.beginPath(); c.moveTo(x - w, 74); c.lineTo(x + lean, 74 - hh); c.lineTo(x + w, 74); c.fill();
      c.fillStyle = "rgba(255,245,255,0.55)"; c.beginPath(); c.moveTo(x - 1, 72); c.lineTo(x + lean * 0.9, 76 - hh); c.lineTo(x + 1, 72); c.fill(); }
  });
  const SPIKE = () => sprite(70, 70, (c) => {   // cọc rào nhọn của tộc heo: 3 cọc gỗ chéo, buộc dây, đầu nhọn sẫm máu
    for (let i = 0; i < 3; i++) { const x = 14 + i * 20, a = (i - 1) * 0.35 + (R() - 0.5) * 0.2; c.save(); c.translate(x, 64); c.rotate(a);
      c.fillStyle = "#4a3222"; c.fillRect(-3.5, -52, 7, 52); c.fillStyle = "rgba(220,180,140,0.18)"; c.fillRect(-3.5, -52, 2, 52);
      c.fillStyle = "#3a2418"; c.beginPath(); c.moveTo(-3.5, -52); c.lineTo(0, -64); c.lineTo(3.5, -52); c.fill(); c.fillStyle = "rgba(120,16,10,0.6)"; c.beginPath(); c.moveTo(-2, -55); c.lineTo(0, -64); c.lineTo(2, -55); c.fill(); c.restore(); }
    c.strokeStyle = "#8a7050"; c.lineWidth = 2; c.beginPath(); c.moveTo(8, 40); c.lineTo(62, 38); c.stroke();
  });
  const BOULDER = () => sprite(70, 50, (c) => {   // tảng đá to: mặt trên sáng, rạn
    const pal = T.water ? ["#4a5258", "#7a8288"] : T.cliffs ? ["#5a3a2a", "#a0704a"] : S ? ["#1e222a", "#3e4552"] : ["#45474c", "#7a7c82"];
    c.fillStyle = "rgba(0,0,0,0.4)"; c.beginPath(); c.ellipse(35, 46, 30, 5, 0, 0, 7); c.fill();
    const gr = c.createLinearGradient(0, 8, 0, 46); gr.addColorStop(0, pal[1]); gr.addColorStop(1, pal[0]); c.fillStyle = gr;
    c.beginPath(); c.moveTo(6, 46); for (let i = 0; i <= 8; i++) { const a = Math.PI + i / 8 * Math.PI; c.lineTo(35 + Math.cos(a) * (26 + R() * 4), 42 + Math.sin(a) * (28 + R() * 8)); } c.lineTo(64, 46); c.fill();
    speck(c, 10, 12, 50, 32, 60); crack(c, 30 + R() * 10, 18, 20, Math.PI / 2 + 0.4);
    if (S) { c.fillStyle = "#eef3f8"; c.beginPath(); c.ellipse(35, 20, 22, 8, 0, Math.PI, 0); c.quadraticCurveTo(46, 24, 35, 23); c.quadraticCurveTo(22, 25, 13, 20); c.fill();
      c.fillStyle = "rgba(90,112,150,0.4)"; c.fillRect(16, 21, 36, 1.4); }
  });
  // thông đen phủ tuyết (nền tuyết thay cây chết): thân sẫm, 5 tầng tán nhọn sẫm xanh đen, tuyết đè mặt trên mỗi tầng
  const PINE = () => sprite(110, 200, (c, w, h) => {
    const cx = w / 2 + (R() - 0.5) * 6, base = h - 8, top = 14 + R() * 20, tiers = 5, tw = 40 + R() * 10;
    c.fillStyle = "rgba(60,80,120,0.3)"; c.beginPath(); c.ellipse(cx + 6, base + 2, 30, 6, 0, 0, 7); c.fill();
    c.fillStyle = "#1c1612"; c.fillRect(cx - 4, base - 40, 8, 40); c.fillStyle = "rgba(150,140,130,0.2)"; c.fillRect(cx - 4, base - 40, 2, 40);
    for (let i = 0; i < tiers; i++) { const f = i / (tiers - 1), yb = base - 26 - (base - 26 - top - 20) * f, yt = yb - 46 + f * 8, hw = tw * (1 - f * 0.72) * (0.9 + R() * 0.2);
      const pts = []; for (let k = 0; k <= 8; k++) { const u = k / 8; pts.push([cx - hw + 2 * hw * u, yb + Math.sin(u * Math.PI * 4) * 3 + (R() - 0.5) * 3]); }
      c.fillStyle = i % 2 ? "#14201c" : "#18241f"; c.beginPath(); c.moveTo(cx, yt); for (const [x, y] of pts) c.lineTo(x, y); c.closePath(); c.fill();
      c.fillStyle = "rgba(0,0,0,0.35)"; c.beginPath(); c.moveTo(cx, yt + 4); for (const [x, y] of pts.slice(4)) c.lineTo(x, y); c.closePath(); c.fill();   // nửa phải tối
      c.fillStyle = "#e9f0f7"; c.beginPath(); c.moveTo(cx, yt - 1); c.lineTo(cx - hw * 0.78, yb - 7 - R() * 3);   // tuyết đè mặt trên, rủ xuống ở mép
      for (let k = 0; k <= 6; k++) { const u = k / 6, x = cx - hw * 0.78 + hw * 1.5 * u; c.lineTo(x, yb - 9 + Math.sin(u * 9 + i) * 2.5 - (u > 0.5 ? (u - 0.5) * 10 : 0)); }
      c.lineTo(cx + hw * 0.4, yb - 16); c.closePath(); c.fill();
      c.fillStyle = "rgba(120,145,185,0.5)"; c.beginPath(); c.moveTo(cx + 2, yt + 4); c.lineTo(cx + hw * 0.72, yb - 10); c.lineTo(cx + hw * 0.4, yb - 14); c.closePath(); c.fill(); }
    c.fillStyle = "#f4f8fb"; c.beginPath(); c.moveTo(cx, top - 6); c.lineTo(cx - 5, top + 8); c.lineTo(cx + 5, top + 8); c.fill();
    moss(c, cx - 16, base, 32, 10);
  });
  const PYLON = () => sprite(40, 150, (c) => {   // cột sắt Thiết Vương quốc: khung giàn, đèn đỏ trên đỉnh
    c.strokeStyle = "#3a3e48"; c.lineWidth = 3; c.beginPath(); c.moveTo(8, 144); c.lineTo(17, 12); c.moveTo(32, 144); c.lineTo(23, 12); c.stroke();
    c.lineWidth = 1.4; for (let y = 140; y > 20; y -= 16) { const f = (144 - y) / 132, f2 = (144 - y + 16) / 132; c.beginPath(); c.moveTo(8 + f * 9, y); c.lineTo(32 - f2 * 9, y - 16); c.moveTo(32 - f * 9, y); c.lineTo(8 + f2 * 9, y - 16); c.stroke(); }
    c.fillStyle = "#2a2e36"; c.fillRect(12, 6, 16, 8); const gw = c.createRadialGradient(20, 6, 0, 20, 6, 8); gw.addColorStop(0, "#ffd0c0"); gw.addColorStop(0.4, "#ff3020"); gw.addColorStop(1, "rgba(255,30,20,0)"); c.fillStyle = gw; c.fillRect(10, -2, 20, 16);
  });
  place(DC.crystal ?? 0, 0.35, CRYSTAL, "#b890ff"); place(DC.spike ?? 0, 0.4, SPIKE, null); place(DC.boulder ?? 0, 0.6, BOULDER, null); place(DC.pylon ?? 0, 0.35, PYLON, "#ff3020");
  place(DC.pillar, 0.45, () => PILLAR(R() < 0.7), null);
  place(DC.tree, 0.35, S ? PINE : TREE, null);
  place(DC.grave, 0.3, GRAVE, null);
  // ---- đồ vật 3D chụp sẵn (12/12) ----
  const PO = PROPS_OF[key], tinted = {};
  const pimg = (name, tint) => { const p = props[name]; if (!p) return null; if (!tint) return p.img; const k = name + tint.join();
    if (!tinted[k]) { const c = document.createElement("canvas"); c.width = p.w; c.height = p.h; const x = c.getContext("2d"); x.drawImage(p.img, 0, 0); x.globalCompositeOperation = "multiply"; x.globalAlpha = Math.min(1, tint[1] * 1.6); x.fillStyle = tint[0]; x.fillRect(0, 0, p.w, p.h);   // nhân màu (giữ sáng tối) rồi cắt lại theo hình
      x.globalAlpha = 1; x.globalCompositeOperation = "destination-in"; x.drawImage(p.img, 0, 0); tinted[k] = c; }
    return tinted[k]; };
  const putProp = (name, hm, tint, x, z, solid = true) => { const p = props[name], img = pimg(name, tint); if (!img) return; const sc = hm / (p.h / p.ppm);
    decor.push({ x, z, r: solid ? Math.min(1.2, p.foot[0] * sc * 0.12) : 0, img, ax: p.ax, ay: p.ay, res: p.ppm / (72 * sc), prop: true, sway: /^(cay|coThu|lieu|dua)/.test(name) ? (name === "dua" ? 0.12 : 0.08) : 0 }); };
  if (PO) {
    // hàng sau: đứng ngoài mép xa bãi (z < -HALF_H) - làm nền, không chắn đường đánh
    for (let x = -10; x < X_MAX - 6;) { const [name, hm, tint] = PO.top[R() * PO.top.length | 0], p = props[name]; if (!p) { x += 8; continue; }
      const w = p.w / p.h * hm; putProp(name, hm, tint, x + w / 2, -HALF_H - 0.6 - R() * 0.8, false); x += w * 0.8 + 0.5 + R() * 4; }
    let n = PO.ns ?? 0, tries = 0; while (n > 0 && tries++ < 2000) { const x = rx(), z = rz(); if (!free(x, z, 1.2) || z < -6 || Math.abs(z) < LANE_Z + 2) continue; const [name, hm, tint] = PO.side[R() * PO.side.length | 0]; putProp(name, hm * (0.8 + R() * 0.4), tint, x, z); n--; }
  }
  // đèn đá dọc đường (so le 2 bên, mỗi 16 m) + 2 đèn trước bia; 2 cột lớn đứng gác sau bia
  for (let x = 9, k = 0; x < X_MAX - 10; x += 16, k++) put(x, (k % 2 ? 1 : -1) * (LANE_Z + 0.9), 0.3, LANTERN(), "#ffa040");
  for (const z of [-3.2, 3.2]) put(3, z, 0.3, LANTERN(), "#ffa040");
  for (const z of [-4.4, 4.4]) put(-3, z, 0.5, PILLAR(false), null, 1.25);

  const FLAKES = S ? Array.from({ length: 150 }, (_, i) => { const L = i < 80 ? 0 : i < 125 ? 1 : 2;   // 0 xa: nhỏ chậm mờ · 2 gần: to nhanh
    return { x: R(), y: R(), v: [22, 38, 62][L] * (0.8 + R() * 0.4), r: [0.9, 1.6, 2.6][L], al: [0.45, 0.6, 0.75][L], a: 8 + R() * 18, w: 0.6 + R() * 0.8, p: R() * 6.3 }; }) : [];
  // ---- vết vẽ lên đất ----
  const ground = { decal(fn, x, z) { const [px, py] = P(x, z); fn(g, px, py, GK); } };

  return {
    rifts, slots, decor, ground, GK, canvas: cv, pools: [], theme: T, key,
    back: makeBackdrop(key, props, seed), weather: makeWeather(key), RIFT_X,
    drawRift(ctx, t) { drawRift(ctx, V, t, RIFT_X, rifts); },
    drawProp,
    inWater() { return false; },
    drawSeals() {}, drawRuneGlow() {},   // bãi tròn cũ: vòng ấn ký + trận khắc quanh bia - bãi ngang không còn
    // tuyết rơi nhẹ (chỉ nền tuyết): hạt toạ độ màn hình tính thẳng theo t (không lưu trạng thái), 3 lớp xa / vừa / gần
    drawSnow(ctx, t, W, H) {
      if (!S) return; ctx.save();
      for (let i = 0; i < FLAKES.length; i++) { const f = FLAKES[i], fall = f.v * t;
        const y = ((f.y * (H + 40) + fall) % (H + 40)) - 20, x = ((f.x * (W + 80) + Math.sin(t * f.w + f.p) * f.a + fall * 0.25) % (W + 80) + W + 80) % (W + 80) - 40;
        ctx.globalAlpha = f.al; ctx.fillStyle = "#f6f9ff"; ctx.beginPath(); ctx.arc(x, y, f.r, 0, 7); ctx.fill(); }
      ctx.restore();
    },
    drawGround(ctx, t = 0) {
      // vẽ phần đang thấy: px màn hình = V.ts; tấm đất GK px / m -> tỉ lệ V.k / GK
      const [x0, y0] = V.ts(X_MIN, -HALF_H, 0), s = V.k / GK;
      this.back.draw(ctx, x0, y0 + ch * s * 0.06, V.k / 40);   // cảnh xa phía trên mép bãi
      ctx.drawImage(cv, x0, y0, cw * s, ch * s);
      if (NEW && PAL[key].glow || PAL[key]?.mote === "crystal" || PAL[key]?.mote === "cloud") { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.55 + 0.3 * Math.sin(t * 2.1); ctx.drawImage(gcv, x0, y0, cw * s, ch * s); ctx.restore(); }
    },
  };
}

// TRẤN THÀNH BIA: tấm bia đá cổ khắc phù văn, nứt dần theo máu còn lại, nháy khi bị đánh
export function drawStele(ctx, sx, sy, k, hp01, flash, t) {
  const s = k / 72, W = 70 * s, H = 210 * s, glow = 0.55 + Math.sin(t * 2.2) * 0.2;
  ctx.save();
  // bệ
  ctx.fillStyle = "#45474c"; ctx.beginPath(); ctx.ellipse(sx, sy, 78 * s, 30 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#5c5e64"; ctx.fillRect(sx - 62 * s, sy - 36 * s, 124 * s, 30 * s); ctx.fillStyle = "#36383c"; ctx.fillRect(sx - 62 * s, sy - 8 * s, 124 * s, 8 * s);
  // thân bia
  const gr = ctx.createLinearGradient(sx - W / 2, 0, sx + W / 2, 0); gr.addColorStop(0, "#3a3c42"); gr.addColorStop(0.4, "#7c7e84"); gr.addColorStop(1, "#2a2c30");
  ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(sx - W / 2, sy - 34 * s); ctx.lineTo(sx - W / 2, sy - H); ctx.quadraticCurveTo(sx, sy - H - 30 * s, sx + W / 2, sy - H); ctx.lineTo(sx + W / 2, sy - 34 * s); ctx.fill();
  // phù văn phát sáng (mờ dần khi máu thấp)
  const g2 = Math.max(0.15, hp01) * glow;
  ctx.shadowColor = hp01 > 0.35 ? "#ffcf6a" : "#ff4a3a"; ctx.shadowBlur = 14 * s;
  ctx.fillStyle = hp01 > 0.35 ? `rgba(255,214,120,${g2})` : `rgba(255,80,60,${g2})`;
  ctx.font = `bold ${26 * s}px serif`; ctx.textAlign = "center";
  "鎮城碑".split("").forEach((c, i) => ctx.fillText(c, sx, sy - H + 50 * s + i * 40 * s));
  ctx.shadowBlur = 0;
  // vết nứt theo máu mất
  const cracks = Math.floor((1 - hp01) * 7);
  ctx.strokeStyle = "rgba(8,8,12,0.85)"; ctx.lineWidth = 2 * s;
  for (let i = 0; i < cracks; i++) { let x = sx + ((i * 37) % 50 - 25) * s, y = sy - H + 20 * s + ((i * 53) % 140) * s; ctx.beginPath(); ctx.moveTo(x, y);
    for (let j = 0; j < 4; j++) { x += (((i * 7 + j * 13) % 11) - 5) * 2 * s; y += 12 * s; ctx.lineTo(x, y); } ctx.stroke(); }
  if (flash > 0) { ctx.globalAlpha = flash; ctx.fillStyle = "#fff"; ctx.globalCompositeOperation = "lighter"; ctx.fillRect(sx - W / 2, sy - H - 20 * s, W, H - 14 * s); }
  ctx.restore();
}

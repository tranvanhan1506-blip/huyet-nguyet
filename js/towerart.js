// HÌNH CÔNG TRÌNH CỔ PHONG (10/12/2026, người dùng: "các tháp đang có giao diện khá đơn giản")
//   6 loại x 5 mốc hình (tầng 1-2 gỗ đơn sơ · 3-4 đá · 5-6 thêm lầu / giá vũ khí · 7-9 cột son mái ngói đỏ viền vàng · 10 mái vàng ngọc trắng hào quang)
//   Phần đứng yên vẽ 1 lần vào ảnh đệm (theo loại + tầng + cỡ phóng) -> mỗi khung chỉ drawImage + vài nét động (cung thủ, ngọc lửa, cờ, đèn lồng, băng tinh)
//   import { drawTowerArt, bandOf, TRIM } from "./towerart.js";
//   const top = drawTowerArt(ctx, tw, sx, sy, u, v, t)   // tw: { type, t, x, bob, flash, pulse, aim, kick, upT } · u = px / m ngang · v = px / m cao · trả về y đỉnh (px màn hình)
//   drawUpBeam(ctx, tw, sx, sy, u, v) : cột sáng lúc mới xây / nâng tầng (tw.upT giảm dần)

export const bandOf = (t) => (t >= 10 ? 4 : t >= 7 ? 3 : t >= 5 ? 2 : t >= 3 ? 1 : 0);
export const TRIM = ["#6a5a48", "#a8743a", "#b83a2a", "#e0b040", "#ffe27a"];
const SNOW = "#eef3f8", SNOW2 = "rgba(150,180,215,0.55)";
const STONE = [["#5a5650", "#7a756c", "#3e3b36"], ["#4c525c", "#7a828e", "#363a42"], ["#525a5e", "#7e8a8a", "#363e40"], ["#3e4250", "#687084", "#2a2d36"], ["#b4b8ac", "#e6eadd", "#878b80"]];
const ROOF = ["#8a7448", "#3c4450", "#2f3b4a", "#5a1e1c", "#c89a2a"];
const WOOD = ["#6a4a2e", "#6a4a2e", "#5e3f26", "#8e2a20", "#a8322a"];

function shade(hex, k) {   // k > 0: sáng lên (pha trắng), k < 0: tối đi
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const T = k > 0 ? 255 : 0, a = Math.min(1, Math.abs(k));
  r = Math.round(r + (T - r) * a); g = Math.round(g + (T - g) * a); b = Math.round(b + (T - b) * a); return `rgb(${r},${g},${b})`;
}
function rnd(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const poly = (c, p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
const hgrad = (c, x0, x1, cols) => { const g = c.createLinearGradient(x0, 0, x1, 0); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); return g; };

// ---------- mảnh dùng chung ----------
function snowCap(c, x0, x1, y, th, R) {   // tuyết đọng dọc mép trên (mép dưới lượn sóng)
  c.fillStyle = SNOW; c.beginPath(); c.moveTo(x0, y + th * 0.2); c.quadraticCurveTo((x0 + x1) / 2, y - th * 0.55, x1, y + th * 0.2);
  const n = Math.max(3, Math.round((x1 - x0) / (th * 2.2)));
  for (let i = n; i > 0; i--) { const xa = x0 + (x1 - x0) * i / n, xb = x0 + (x1 - x0) * (i - 1) / n; c.quadraticCurveTo((xa + xb) / 2, y + th * (0.7 + R() * 0.9), xb, y + th * 0.2); }
  c.fill(); c.strokeStyle = SNOW2; c.lineWidth = 1; c.stroke();
}
function rocks(c, u, R, n, spread, col = "#5a5c62") {   // đá lổn nhổn quanh chân
  for (let i = 0; i < n; i++) { const x = (R() * 2 - 1) * u * spread, y = (R() * 0.5 - 0.1) * u * 0.25, r = u * (0.1 + R() * 0.12);
    c.fillStyle = shade(col, (R() - 0.5) * 0.3); c.beginPath(); c.ellipse(x, y, r * 1.3, r * 0.8, 0, Math.PI, 0); c.lineTo(x + r * 1.3, y); c.ellipse(x, y, r * 1.3, r * 0.3, 0, 0, Math.PI); c.fill();
    c.fillStyle = SNOW; c.beginPath(); c.ellipse(x - r * 0.2, y - r * 0.55, r * 0.8, r * 0.28, 0, 0, 7); c.fill(); }
}
// bệ đá xếp viên (hình thang), viên lệch hàng, đổ bóng trái sáng phải tối, tuyết trên mặt
function plinth(c, hw, h, b, u, R) {
  const P = STONE[b], rows = b >= 2 ? 3 : 2, taper = 0.12;
  for (let i = 0; i < rows; i++) {
    const yb = -h * i / rows, yt = -h * (i + 1) / rows, wb = hw * (1 - taper * i / rows), wt = hw * (1 - taper * (i + 1) / rows);
    const n = 4 + (i % 2), off = i % 2 ? 0.5 : 0;
    for (let k = -off; k < n; k++) { const a = Math.max(0, k / n), z = Math.min(1, (k + 1) / n); if (z <= a) continue;
      const xb0 = -wb + 2 * wb * a, xb1 = -wb + 2 * wb * z, xt0 = -wt + 2 * wt * a, xt1 = -wt + 2 * wt * z;
      c.fillStyle = shade(P[1], (R() - 0.55) * 0.35); poly(c, [xb0, yb, xb1, yb, xt1, yt, xt0, yt]); c.fill();
      c.strokeStyle = "rgba(10,12,16,0.45)"; c.lineWidth = 1; c.stroke(); }
    if (b === 2 && R() < 0.8) { c.fillStyle = "rgba(90,120,70,0.55)"; c.beginPath(); c.ellipse(-wb * (0.2 + R() * 0.6), yb - h / rows * 0.15, u * 0.18, u * 0.05, 0, 0, 7); c.fill(); }   // rêu
  }
  c.fillStyle = hgrad(c, -hw, hw, ["rgba(255,255,255,0.14)", "rgba(0,0,0,0)", "rgba(0,0,0,0.4)"]); poly(c, [-hw, 0, hw, 0, hw * (1 - taper), -h, -hw * (1 - taper), -h]); c.fill();
  const tw = hw * (1 - taper) + u * 0.06, th = Math.max(3, u * 0.08);   // mặt đá trên
  c.fillStyle = shade(P[1], 0.15); c.fillRect(-tw, -h - th, tw * 2, th); c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(-tw, -h - 1, tw * 2, 1);
  if (b >= 3) { c.fillStyle = TRIM[b]; c.fillRect(-tw, -h - th * 0.45, tw * 2, Math.max(1.5, th * 0.25)); }
  snowCap(c, -tw, tw, -h - th, u * 0.07, R);
  if (b >= 2) { const sw = u * 0.32, sh = h / 3;   // bậc thềm giữa
    for (let s = 0; s < 2; s++) { c.fillStyle = shade(P[1], 0.05 - s * 0.12); c.fillRect(-sw + s * u * 0.04, -sh * (s + 1) + 1, (sw - s * u * 0.04) * 2, sh); c.strokeStyle = "rgba(0,0,0,0.35)"; c.strokeRect(-sw + s * u * 0.04, -sh * (s + 1) + 1, (sw - s * u * 0.04) * 2, sh); } }
  return -h - th;
}
// mái cong cổ phong: mép dưới vểnh 2 đầu, ngói dọc, bờ nóc, tuyết phủ nửa trên (curl 0 = mái rạ)
function roof(c, cx, y, w, h, b, u, R, { curl = 1, col = ROOF[b], ridge = true } = {}) {
  const tip = h * 0.32 * curl, path = () => { c.beginPath(); c.moveTo(cx - w * 1.1, y - tip); c.quadraticCurveTo(cx - w * 0.85, y + h * 0.04, cx - w * 0.6, y + h * 0.02); c.lineTo(cx + w * 0.6, y + h * 0.02);
    c.quadraticCurveTo(cx + w * 0.85, y + h * 0.04, cx + w * 1.1, y - tip); c.quadraticCurveTo(cx + w * 0.72, y - h * 0.42, cx + w * 0.38, y - h); c.lineTo(cx - w * 0.38, y - h); c.quadraticCurveTo(cx - w * 0.72, y - h * 0.42, cx - w * 1.1, y - tip); c.closePath(); };
  path(); const g = c.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, shade(col, 0.12)); g.addColorStop(1, shade(col, -0.25)); c.fillStyle = g; c.fill();
  c.save(); path(); c.clip();
  c.strokeStyle = curl ? "rgba(0,0,0,0.28)" : "rgba(60,40,10,0.45)"; c.lineWidth = curl ? Math.max(1, u * 0.025) : 1;
  const step = curl ? u * 0.11 : u * 0.07; for (let x = -w * 1.1; x <= w * 1.1; x += step) { const j = curl ? 0 : (R() - 0.5) * u * 0.05; c.beginPath(); c.moveTo(cx + x * 0.36 + j, y - h); c.lineTo(cx + x + j, y + h * 0.05); c.stroke(); }
  c.fillStyle = hgrad(c, cx - w, cx + w, ["rgba(255,255,255,0.1)", "rgba(0,0,0,0)", "rgba(0,0,0,0.3)"]); c.fillRect(cx - w * 1.2, y - h, w * 2.4, h * 1.1);
  // tuyết phủ nửa trên
  c.fillStyle = SNOW; c.beginPath(); c.moveTo(cx - w * 0.42, y - h - 1); c.lineTo(cx + w * 0.42, y - h - 1);
  const n = 7; for (let i = 0; i <= n; i++) { const p = 1 - i / n; c.lineTo(cx + (w * 0.78) * (2 * p - 1), y - h * (0.42 + R() * 0.16)); }
  c.closePath(); c.fill(); c.restore();
  // mép mái (diềm) + viền màu theo cấp
  c.beginPath(); c.moveTo(cx - w * 1.1, y - tip); c.quadraticCurveTo(cx - w * 0.85, y + h * 0.04, cx - w * 0.6, y + h * 0.02); c.lineTo(cx + w * 0.6, y + h * 0.02); c.quadraticCurveTo(cx + w * 0.85, y + h * 0.04, cx + w * 1.1, y - tip);
  c.strokeStyle = shade(col, -0.45); c.lineWidth = Math.max(2, u * 0.07); c.stroke(); if (curl) { c.strokeStyle = TRIM[b]; c.lineWidth = Math.max(1, u * 0.025); c.stroke(); }
  if (ridge && curl) { const rw = w * 0.42, rh = Math.max(3, u * 0.08); c.fillStyle = shade(col, -0.4); c.fillRect(cx - rw, y - h - rh, rw * 2, rh); c.fillStyle = SNOW; c.fillRect(cx - rw, y - h - rh - 1.5, rw * 2, 2);
    if (b >= 3) for (const s of [-1, 1]) { c.strokeStyle = TRIM[b]; c.lineWidth = Math.max(1.5, u * 0.035); c.beginPath(); c.moveTo(cx + s * rw, y - h - rh * 0.5); c.quadraticCurveTo(cx + s * (rw + u * 0.16), y - h - rh * 0.5, cx + s * (rw + u * 0.1), y - h - rh - u * 0.14); c.stroke(); }   // đuôi rồng cong
    if (curl && b >= 1) for (const s of [-1, 1]) { c.fillStyle = TRIM[b]; c.beginPath(); c.arc(cx + s * w * 1.1, y - tip, Math.max(1.5, u * 0.035), 0, 7); c.fill(); } }   // chuông góc mái
  return { tipL: [cx - w * 1.1, y - tip], tipR: [cx + w * 1.1, y - tip], top: y - h - Math.max(3, u * 0.08) };
}
function pillar(c, x, yb, yt, w, col) {
  c.fillStyle = hgrad(c, x - w / 2, x + w / 2, [shade(col, 0.2), col, shade(col, -0.45)]); c.fillRect(x - w / 2, yt, w, yb - yt);
  c.fillStyle = "#2a2420"; c.fillRect(x - w * 0.7, yb - w * 0.4, w * 1.4, w * 0.4); c.fillRect(x - w * 0.65, yt, w * 1.3, w * 0.3);
}
function railing(c, x0, x1, y, h, col, u) {
  c.strokeStyle = shade(col, -0.2); c.lineWidth = Math.max(1, u * 0.025); for (let x = x0; x <= x1 + 0.1; x += u * 0.13) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke(); }
  c.fillStyle = col; c.fillRect(x0 - 1, y - h - Math.max(2, u * 0.045), x1 - x0 + 2, Math.max(2, u * 0.045)); c.fillStyle = shade(col, -0.35); c.fillRect(x0 - 1, y - Math.max(2, u * 0.04), x1 - x0 + 2, Math.max(2, u * 0.04));
}
function brickBody(c, x0, x1, yb, yt, b, u, R, col = STONE[b][1]) {   // thân xây đá (chữ nhật) + bóng
  const rows = Math.max(2, Math.round((yb - yt) / (u * 0.22)));
  for (let i = 0; i < rows; i++) { const y0 = yb - (yb - yt) * i / rows, y1 = yb - (yb - yt) * (i + 1) / rows, n = 3, off = i % 2 ? 0.5 : 0;
    for (let k = -off; k < n; k++) { const a = Math.max(0, k / n), z = Math.min(1, (k + 1) / n); if (z <= a) continue; c.fillStyle = shade(col, (R() - 0.55) * 0.3); c.fillRect(x0 + (x1 - x0) * a, y1, (x1 - x0) * (z - a), y0 - y1); c.strokeStyle = "rgba(10,12,16,0.4)"; c.lineWidth = 1; c.strokeRect(x0 + (x1 - x0) * a, y1, (x1 - x0) * (z - a), y0 - y1); } }
  c.fillStyle = hgrad(c, x0, x1, ["rgba(255,255,255,0.12)", "rgba(0,0,0,0)", "rgba(0,0,0,0.42)"]); c.fillRect(x0, yt, x1 - x0, yb - yt);
}
function plankBody(c, x0, x1, yb, yt, col, u) {   // vách ván gỗ
  c.fillStyle = hgrad(c, x0, x1, [shade(col, 0.15), col, shade(col, -0.4)]); c.fillRect(x0, yt, x1 - x0, yb - yt);
  c.strokeStyle = "rgba(20,10,4,0.45)"; c.lineWidth = 1; for (let x = x0 + u * 0.12; x < x1; x += u * 0.12) { c.beginPath(); c.moveTo(x, yt); c.lineTo(x, yb); c.stroke(); }
}
function archWin(c, x, y, w, h) { c.fillStyle = "#16100e"; c.beginPath(); c.moveTo(x - w / 2, y + h / 2); c.lineTo(x - w / 2, y - h / 2 + w / 2); c.arc(x, y - h / 2 + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, y + h / 2); c.closePath(); c.fill(); c.strokeStyle = "rgba(200,180,140,0.35)"; c.lineWidth = 1; c.stroke(); }
function lanternBody(c, x, y, u) { const r = u * 0.1; c.strokeStyle = "#2a1a10"; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - r * 2.2); c.lineTo(x, y - r); c.stroke(); c.fillStyle = "#8a1a14"; c.beginPath(); c.ellipse(x, y, r * 0.8, r, 0, 0, 7); c.fill(); c.fillStyle = "#d8a040"; c.fillRect(x - r * 0.5, y - r * 1.05, r, r * 0.25); c.fillRect(x - r * 0.5, y + r * 0.8, r, r * 0.25); }
function flagPole(c, x, y, h) { c.strokeStyle = "#3a2a22"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke(); }
function target(c, x, y, r, u) { c.strokeStyle = "#4a3220"; c.lineWidth = Math.max(1.5, u * 0.04); c.beginPath(); c.moveTo(x - r * 0.6, y + r * 1.9); c.lineTo(x, y); c.lineTo(x + r * 0.6, y + r * 1.9); c.stroke();
  for (const [k, col] of [[1, "#e8dfcc"], [0.72, "#b83a2a"], [0.45, "#e8dfcc"], [0.2, "#b83a2a"]]) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r * k, r * k * 1.08, 0, 0, 7); c.fill(); }
  c.strokeStyle = "#5a4630"; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, r, r * 1.08, 0, 0, 7); c.stroke(); }

// ---------- từng loại: vẽ phần tĩnh, trả về các điểm neo cho phần động ----------
// toạ độ: gốc = tâm chân tháp trên mặt đất, y âm = lên trên
const BUILD = {
  cung(c, b, u, v, R) {
    const A = { flags: [], lanterns: [], archer: null, top: 0 };
    if (b === 0) {   // chòi canh gỗ trên đá
      rocks(c, u, R, 5, 0.7); const H = v * 1.9, lx = u * 0.5, tx = u * 0.4;
      c.strokeStyle = "#4a3220"; c.lineWidth = Math.max(2, u * 0.07); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * lx, 0); c.lineTo(s * tx, -H); c.stroke(); }
      c.lineWidth = Math.max(1.5, u * 0.04); c.strokeStyle = "#5a3e28"; for (const f of [0.15, 0.55]) { c.beginPath(); c.moveTo(-lx + (lx - tx) * f, -H * f); c.lineTo(lx - (lx - tx) * (f + 0.4), -H * (f + 0.4)); c.moveTo(lx - (lx - tx) * f, -H * f); c.lineTo(-lx + (lx - tx) * (f + 0.4), -H * (f + 0.4)); c.stroke(); }
      plankBody(c, -u * 0.62, u * 0.62, -H + u * 0.12, -H - u * 0.04, "#7a5634", u); railing(c, -u * 0.58, u * 0.58, -H - u * 0.04, u * 0.22, "#6a4a2e", u);
      for (const s of [-1, 1]) { c.fillStyle = "#4a3220"; c.fillRect(s * u * 0.5 - u * 0.03, -H - v * 0.95, u * 0.06, v * 0.95); }
      const r = roof(c, 0, -H - v * 0.9, u * 0.72, v * 0.55, 0, u, R, { curl: 0 }); A.archer = [0, -H - u * 0.04]; A.top = r.top; return A;
    }
    const pTop = plinth(c, u * (0.82 + 0.03 * b), v * (0.5 + 0.05 * b), b, u, R);
    const bw = u * (0.5 + 0.03 * b), Hb = v * (1.15 + 0.15 * b), yP = pTop - Hb;
    if (b === 1) brickBody(c, -bw, bw, pTop, yP, b, u, R); else { brickBody(c, -bw, bw, pTop, pTop - Hb * 0.55, b, u, R); plankBody(c, -bw * 0.92, bw * 0.92, pTop - Hb * 0.55, yP, WOOD[b], u); }
    for (let i = 0; i < (b >= 2 ? 2 : 1); i++) { c.fillStyle = "#120c0a"; c.fillRect(-u * 0.035, pTop - Hb * (0.3 + i * 0.42) - u * 0.13, u * 0.07, u * 0.26); }   // khe bắn tên
    // sàn đua ra + con sơn đỡ
    const fw = u * (0.98 + 0.05 * b), fh = Math.max(3, u * 0.12);
    if (b >= 2) for (let k = -2; k <= 2; k++) { c.fillStyle = shade(WOOD[b], -0.3); c.fillRect(k * fw * 0.4 - u * 0.05, yP, u * 0.1, u * 0.14); }
    c.fillStyle = hgrad(c, -fw, fw, [shade(WOOD[b], 0.1), WOOD[b], shade(WOOD[b], -0.4)]); c.fillRect(-fw, yP - fh, fw * 2, fh); c.fillStyle = TRIM[b]; c.fillRect(-fw, yP - fh * 0.5, fw * 2, Math.max(1.5, u * 0.025));
    const yF = yP - fh, px = u * (0.66 + 0.04 * b), Hr = v * (0.95 + 0.05 * b), yR = yF - Hr;
    for (const s of [-1, 1]) pillar(c, s * px, yF, yR, Math.max(3, u * 0.08), WOOD[b]);
    railing(c, -fw * 0.92, fw * 0.92, yF, u * 0.24, WOOD[b], u);
    const r1 = roof(c, 0, yR, u * (0.95 + 0.06 * b), v * (0.5 + 0.05 * b), b, u, R);
    A.archer = [0, yF]; A.top = r1.top;
    if (b >= 2) A.flags.push([r1.tipL[0], r1.tipL[1], -1], [r1.tipR[0], r1.tipR[1], 1]);
    if (b >= 3) { A.lanterns.push([-px - u * 0.18, yR + v * 0.22], [px + u * 0.18, yR + v * 0.22]); for (const [lx, ly] of A.lanterns) lanternBody(c, lx, ly, u);
      const lw = u * 0.3, lh = v * 0.42, yb = r1.top + 2; plankBody(c, -lw, lw, yb, yb - lh, WOOD[b], u); archWin(c, 0, yb - lh * 0.5, u * 0.14, lh * 0.6);
      const r2 = roof(c, 0, yb - lh, u * 0.55, v * 0.4, b, u, R); A.top = r2.top; }
    if (b >= 4) { c.fillStyle = TRIM[4]; c.beginPath(); c.arc(0, A.top - u * 0.14, u * 0.1, 0, 7); c.fill(); c.fillStyle = "rgba(255,255,255,0.7)"; c.beginPath(); c.arc(-u * 0.03, A.top - u * 0.17, u * 0.035, 0, 7); c.fill(); A.top -= u * 0.25; }
    for (const f of A.flags) flagPole(c, f[0], f[1], v * 0.7);
    return A;
  },
  phap(c, b, u, v, R) {
    const A = { flags: [], lanterns: [], wins: [], orb: null, top: 0 };
    if (b === 0) {   // trụ đá + chậu lửa
      rocks(c, u, R, 4, 0.6); const w0 = u * 0.36, H = v * 1.5;
      brickBody(c, -w0, w0, 0, -H, 0, u, R, "#6a655c"); c.fillStyle = "#3a3530"; poly(c, [-w0 * 1.4, -H, w0 * 1.4, -H, w0 * 0.9, -H - u * 0.2, -w0 * 0.9, -H - u * 0.2]); c.fill();
      c.fillStyle = "#2a2420"; c.beginPath(); c.ellipse(0, -H - u * 0.2, w0 * 1.1, u * 0.1, 0, 0, 7); c.fill();
      A.orb = [0, -H - u * 0.42]; A.top = -H - u * 0.8; A.wins.push([0, -H * 0.55, u * 0.13, u * 0.28]); archWin(c, 0, -H * 0.55, u * 0.13, u * 0.28); return A;
    }
    let y = plinth(c, u * (0.8 + 0.03 * b), v * (0.5 + 0.05 * b), b, u, R);
    const tiers = b >= 3 ? 3 : b >= 2 ? 2 : 1, bodyCol = b >= 4 ? "#d6d8cc" : b >= 3 ? "#4a3450" : STONE[b][1];
    let w = u * (0.55 + 0.02 * b);
    for (let i = 0; i < tiers; i++) {
      const bh = v * [1.15, 0.85, 0.7][i] * (tiers === 1 ? 1.25 : 1), yt = y - bh;
      if (i === 0 && b < 3) brickBody(c, -w, w, y, yt, b, u, R, bodyCol); else plankBody(c, -w, w, y, yt, i === 0 ? bodyCol : b >= 3 ? WOOD[b] : "#4a3a30", u);
      if (b >= 3) for (const s of [-1, 1]) pillar(c, s * (w - u * 0.03), y, yt, Math.max(2.5, u * 0.065), WOOD[b]);
      const ww = u * 0.15, wh = bh * 0.42; archWin(c, 0, y - bh * 0.5, ww, wh); A.wins.push([0, y - bh * 0.5, ww, wh]);
      const r = roof(c, 0, yt, w * 1.75, v * 0.42, b, u, R, { ridge: i === tiers - 1 });
      if (b >= 3 && i === 0) { A.lanterns.push([-w * 1.55, yt + v * 0.2], [w * 1.55, yt + v * 0.2]); for (const [lx, ly] of A.lanterns) lanternBody(c, lx, ly, u); }
      y = yt - v * 0.42 * 0.62; w *= 0.78; A.top = r.top;
    }
    // chóp nhọn + giá đỡ ngọc
    const sp = v * (0.45 + 0.05 * b); c.fillStyle = b >= 3 ? TRIM[b] : "#5a5a66"; poly(c, [-u * 0.05, A.top, u * 0.05, A.top, 0, A.top - sp]); c.fill();
    c.strokeStyle = b >= 3 ? TRIM[b] : "#7a7a88"; c.lineWidth = Math.max(1.5, u * 0.03); c.beginPath(); c.arc(0, A.top - sp - u * 0.2, u * 0.2, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
    A.orb = [0, A.top - sp - u * 0.24]; A.top = A.orb[1] - u * 0.4; return A;
  },
  kiem(c, b, u, v, R) {
    const A = { flags: [], lanterns: [], emblem: null, top: 0 };
    const pTop = b === 0 ? 0 : plinth(c, u * (0.9 + 0.03 * b), v * (0.32 + 0.04 * b), b, u, R);
    const w = u * (0.72 + 0.05 * b), h = v * (0.9 + 0.1 * b), yt = pTop - h;
    if (b === 0) rocks(c, u, R, 3, 0.9);
    plankBody(c, -w, w, pTop, yt, b >= 3 ? "#5a3a26" : "#6e4c30", u);
    if (b >= 3) for (const s of [-1, 1]) pillar(c, s * (w - u * 0.02), pTop, yt, Math.max(3, u * 0.09), WOOD[b]);
    c.fillStyle = "#1a120c"; c.fillRect(-u * 0.17, pTop - h * 0.6, u * 0.34, h * 0.6); c.fillStyle = shade(WOOD[b], -0.2); c.fillRect(-u * 0.2, pTop - h * 0.63, u * 0.4, u * 0.05);   // cửa
    for (const s of [-1, 1]) { c.fillStyle = "#16100c"; c.fillRect(s * w * 0.6 - u * 0.1, pTop - h * 0.7, u * 0.2, u * 0.16); c.strokeStyle = shade(WOOD[b], 0.1); c.lineWidth = 1; for (let k = 1; k < 3; k++) { c.beginPath(); c.moveTo(s * w * 0.6 - u * 0.1 + u * 0.2 * k / 3, pTop - h * 0.7); c.lineTo(s * w * 0.6 - u * 0.1 + u * 0.2 * k / 3, pTop - h * 0.7 + u * 0.16); c.stroke(); } }   // cửa sổ song
    if (b >= 1) { const sy = yt + h * 0.18; c.fillStyle = b >= 3 ? "#1a1010" : "#3a2a1e"; c.fillRect(-u * 0.32, sy - u * 0.09, u * 0.64, u * 0.18); c.strokeStyle = TRIM[b]; c.lineWidth = Math.max(1, u * 0.025); c.strokeRect(-u * 0.32, sy - u * 0.09, u * 0.64, u * 0.18);   // biển hiệu: 2 kiếm chéo
      c.strokeStyle = b >= 3 ? "#ffe08a" : "#c8d0dc"; c.lineWidth = Math.max(1.2, u * 0.03); c.beginPath(); c.moveTo(-u * 0.12, sy + u * 0.06); c.lineTo(u * 0.12, sy - u * 0.06); c.moveTo(u * 0.12, sy + u * 0.06); c.lineTo(-u * 0.12, sy - u * 0.06); c.stroke(); A.emblem = [0, sy]; }
    if (b >= 2) { const rx = w + u * 0.32;   // giá vũ khí bên phải: giáo + kiếm + khiên
      c.fillStyle = "#4a3220"; c.fillRect(rx - u * 0.2, pTop - v * 0.85, u * 0.04, v * 0.85); c.fillRect(rx + u * 0.16, pTop - v * 0.85, u * 0.04, v * 0.85); c.fillRect(rx - u * 0.22, pTop - v * 0.6, u * 0.44, u * 0.04);
      c.strokeStyle = "#b8c0cc"; c.lineWidth = Math.max(1, u * 0.022); for (let k = 0; k < 3; k++) { const x = rx - u * 0.12 + k * u * 0.12; c.beginPath(); c.moveTo(x, pTop); c.lineTo(x, pTop - v * 1.15); c.stroke(); c.fillStyle = "#d8dee8"; poly(c, [x - u * 0.03, pTop - v * 1.1, x + u * 0.03, pTop - v * 1.1, x, pTop - v * 1.25]); c.fill(); }
      c.fillStyle = b >= 3 ? "#8a1a14" : "#3a5a8a"; c.beginPath(); c.ellipse(rx, pTop - v * 0.3, u * 0.16, u * 0.2, 0, 0, 7); c.fill(); c.strokeStyle = TRIM[b]; c.lineWidth = Math.max(1.2, u * 0.03); c.stroke(); }
    if (b === 0) { for (let k = -3; k <= 3; k++) { const x = k * u * 0.3, hh = v * (0.55 + R() * 0.15); c.fillStyle = shade("#6a4a2e", (R() - 0.5) * 0.3); poly(c, [x - u * 0.06, u * 0.18, x + u * 0.06, u * 0.18, x + u * 0.06, u * 0.18 - hh, x, u * 0.18 - hh - u * 0.1, x - u * 0.06, u * 0.18 - hh]); c.fill(); }   // hàng rào cọc nhọn phía trước
      c.fillStyle = "#5a3e28"; c.fillRect(-u * 1.0, u * 0.18 - v * 0.4, u * 2.0, u * 0.05); }
    const r1 = roof(c, 0, yt, w * 1.25, v * (0.5 + 0.06 * b), b, u, R, { curl: b === 0 ? 0 : 1 }); A.top = r1.top;
    if (b >= 4) { const r2 = roof(c, 0, r1.top + v * 0.18, w * 0.75, v * 0.38, b, u, R); A.top = r2.top; }
    if (b >= 1) { A.flags.push([w * 1.15, yt + u * 0.05, 1]); if (b >= 3) A.flags.push([-w * 1.15, yt + u * 0.05, -1]); }
    if (b >= 3) { A.lanterns.push([-w * 0.95, yt + v * 0.25], [w * 0.95, yt + v * 0.25]); for (const [lx, ly] of A.lanterns) lanternBody(c, lx, ly, u); }
    for (const f of A.flags) flagPole(c, f[0], f[1], v * 0.85);
    return A;
  },
  cungthu(c, b, u, v, R) {
    const A = { flags: [], lanterns: [], top: 0 };
    if (b <= 1) {   // lều vải (tầng 3-4: lều to, khung gỗ, viền màu)
      if (b === 0) rocks(c, u, R, 3, 0.9);
      const w = u * (0.8 + 0.15 * b), h = v * (1.45 + 0.25 * b), cloth = b ? "#cdbb92" : "#b8a77e";
      c.fillStyle = hgrad(c, -w, w, [shade(cloth, 0.15), cloth, shade(cloth, -0.45)]); poly(c, [-w, 0, 0, -h, w, 0]); c.fill();
      c.strokeStyle = "rgba(90,60,30,0.45)"; c.lineWidth = 1; for (const f of [-0.66, -0.33, 0.33, 0.66]) { c.beginPath(); c.moveTo(0, -h); c.lineTo(w * f, 0); c.stroke(); }
      c.fillStyle = "#2a1c10"; poly(c, [-w * 0.24, 0, 0, -h * 0.5, w * 0.24, 0]); c.fill(); c.fillStyle = shade(cloth, -0.2); poly(c, [0, -h * 0.5, w * 0.26, 0, w * 0.1, 0]); c.fill();   // cửa lều vén
      if (b) { c.strokeStyle = TRIM[b]; c.lineWidth = Math.max(1.5, u * 0.035); c.beginPath(); c.moveTo(-w, 0); c.lineTo(0, -h); c.lineTo(w, 0); c.stroke(); c.strokeStyle = "#4a3220"; c.lineWidth = Math.max(2, u * 0.05); c.beginPath(); c.moveTo(0, -h); c.lineTo(0, -h - u * 0.25); c.stroke(); }
      snowCap(c, -w * 0.42, w * 0.42, -h * 0.62, u * 0.07, R); c.fillStyle = SNOW; poly(c, [-w * 0.42, -h * 0.6, 0, -h - 1, w * 0.42, -h * 0.6]); c.fill();
      target(c, w + u * 0.42, -v * 0.6, u * 0.28, u); A.flags.push([-w - u * 0.1, 0, -1]); A.top = -h - u * 0.3;
      for (const f of A.flags) flagPole(c, f[0], f[1], v * 1.2); return A;
    }
    // đình mở 4 cột: giá cung + 2 bia
    const pTop = plinth(c, u * (0.95 + 0.03 * b), v * (0.32 + 0.04 * b), b, u, R), px = u * (0.72 + 0.04 * b), H = v * (1.2 + 0.1 * b), yR = pTop - H;
    c.fillStyle = "rgba(20,14,10,0.55)"; c.fillRect(-px, yR, px * 2, H);   // trong đình tối
    c.fillStyle = "#4a3220"; c.fillRect(-px * 0.7, pTop - v * 0.75, px * 1.4, u * 0.05); c.fillRect(-px * 0.7, pTop - v * 0.4, px * 1.4, u * 0.05);   // giá cung
    c.strokeStyle = "#c09060"; c.lineWidth = Math.max(1.2, u * 0.03); for (let k = 0; k < 4; k++) { const x = -px * 0.55 + k * px * 0.36; c.beginPath(); c.arc(x, pTop - v * 0.58, u * 0.16, -1.2, 1.2); c.stroke(); }
    for (const s of [-1, 1]) pillar(c, s * px, pTop, yR, Math.max(3, u * 0.09), WOOD[b]);
    railing(c, -px, -u * 0.2, pTop, u * 0.2, WOOD[b], u); railing(c, u * 0.2, px, pTop, u * 0.2, WOOD[b], u);
    const r1 = roof(c, 0, yR, px * 1.25, v * (0.55 + 0.05 * b), b, u, R); A.top = r1.top;
    if (b >= 4) { const r2 = roof(c, 0, r1.top + v * 0.18, px * 0.7, v * 0.36, b, u, R); A.top = r2.top; }
    target(c, px + u * 0.55, pTop - v * 0.25, u * 0.3, u); if (b >= 3) target(c, -px - u * 0.5, pTop - v * 0.2, u * 0.26, u);
    A.flags.push([r1.tipL[0], r1.tipL[1], -1], [r1.tipR[0], r1.tipR[1], 1]);
    if (b >= 3) { A.lanterns.push([-px * 0.55, yR + v * 0.22], [px * 0.55, yR + v * 0.22]); for (const [lx, ly] of A.lanterns) lanternBody(c, lx, ly, u); }
    for (const f of A.flags) flagPole(c, f[0], f[1], v * 0.7);
    return A;
  },
  bang(c, b, u, v, R) {
    const A = { flags: [], lanterns: [], crystals: [], rune: null, top: 0 };
    const rr = u * (0.85 + 0.05 * b), dh = v * (0.28 + 0.04 * b), P = STONE[Math.max(1, b)];
    // trận đài bát giác: mặt bên xếp đá + mặt trên có vòng trận văn khắc
    const levels = b >= 2 ? 2 : 1; let y = 0, r = rr;
    for (let L = 0; L < levels; L++) {
      const hh = dh / levels * (L ? 0.8 : 1.2);
      c.fillStyle = hgrad(c, -r, r, [shade(P[1], 0.1), P[1], shade(P[1], -0.45)]); c.beginPath(); c.ellipse(0, y, r, r * 0.34, 0, 0, Math.PI); c.lineTo(-r, y - hh); c.ellipse(0, y - hh, r, r * 0.34, 0, Math.PI, 0, true); c.closePath(); c.fill();
      c.strokeStyle = "rgba(10,12,16,0.4)"; c.lineWidth = 1; for (let k = 1; k < 8; k++) { const a = Math.PI * k / 8, x = -Math.cos(a) * r; c.beginPath(); c.moveTo(x, y + Math.sin(a) * r * 0.34); c.lineTo(x, y - hh + Math.sin(a) * r * 0.34); c.stroke(); }
      y -= hh; c.fillStyle = shade(P[1], 0.12); c.beginPath(); c.ellipse(0, y, r, r * 0.34, 0, 0, 7); c.fill(); c.strokeStyle = b >= 3 ? TRIM[b] : "rgba(20,24,30,0.5)"; c.lineWidth = Math.max(1, u * 0.025); c.stroke();
      if (L === levels - 1) { c.strokeStyle = "rgba(60,90,120,0.6)"; c.lineWidth = 1; c.beginPath(); c.ellipse(0, y, r * 0.72, r * 0.245, 0, 0, 7); c.stroke(); c.beginPath(); c.ellipse(0, y, r * 0.45, r * 0.15, 0, 0, 7); c.stroke();
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.15); c.lineTo(Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.245); c.stroke(); } }
      else snowCap(c, -r * 0.9, -r * 0.3, y + r * 0.2, u * 0.05, R);
      r *= 0.78;
    }
    A.rune = [0, y, rr * (levels > 1 ? 0.78 : 1)];
    if (b >= 3) for (const [px, pz] of [[-0.95, -0.1], [0.95, -0.1]]) { const x = px * rr, yb = pz * rr * 0.34, ph = v * 1.1;   // 2 cột đá đầu băng
      brickBody(c, x - u * 0.1, x + u * 0.1, yb, yb - ph, b, u, R); c.fillStyle = "#cdeefc"; poly(c, [x - u * 0.13, yb - ph, x + u * 0.13, yb - ph, x, yb - ph - u * 0.28]); c.fill(); }
    // cụm băng tinh: nhiều + cao dần theo cấp
    const n = Math.min(7, 3 + b), base = v * (0.75 + 0.14 * b);
    const spots = [[0, 0, 1], [-0.35, 0.04, 0.62], [0.33, 0.05, 0.7], [-0.18, 0.12, 0.45], [0.18, 0.13, 0.5], [-0.52, 0.1, 0.4], [0.5, 0.11, 0.38]].slice(0, n).sort((a, q) => a[1] - q[1]);
    for (const [dx, dz, hk] of spots) { const x = dx * rr, yb = y + dz * rr, H = base * hk, wd = u * (0.1 + hk * 0.12);
      const g = c.createLinearGradient(x - wd, 0, x + wd, 0); g.addColorStop(0, "#5aa8d8"); g.addColorStop(0.45, "#eaf9ff"); g.addColorStop(1, "#2f7cb4"); c.fillStyle = g;
      poly(c, [x, yb - H, x + wd, yb - H * 0.68, x + wd * 0.8, yb, x - wd * 0.8, yb, x - wd, yb - H * 0.68]); c.fill();
      c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x, yb - H); c.lineTo(x - wd * 0.1, yb); c.stroke(); c.strokeStyle = "rgba(30,80,120,0.5)"; c.beginPath(); c.moveTo(x, yb - H); c.lineTo(x + wd, yb - H * 0.68); c.stroke();
      A.crystals.push([x, yb - H]); }
    A.top = y - base - (b >= 4 ? u * 1.0 : 0); return A;
  },
  lo(c, b, u, v, R) {
    const A = { flags: [], lanterns: [], mouth: null, gem: null, top: 0 };
    if (b <= 1) {   // lò đá tròn có ống khói
      if (b === 0) rocks(c, u, R, 3, 0.8);
      const pTop = b ? plinth(c, u * 0.85, v * 0.4, b, u, R) : 0, w = u * (0.58 + 0.08 * b), h = v * (0.95 + 0.2 * b);
      c.save(); c.beginPath(); c.moveTo(-w, pTop); c.lineTo(-w * 0.92, pTop - h * 0.7); c.quadraticCurveTo(0, pTop - h * 1.25, w * 0.92, pTop - h * 0.7); c.lineTo(w, pTop); c.closePath(); c.clip();
      brickBody(c, -w, w, pTop, pTop - h * 1.1, Math.max(1, b), u, R, b ? "#6e6a64" : "#6a655c"); c.restore();
      c.fillStyle = "#140c0a"; c.beginPath(); c.ellipse(0, pTop - h * 0.32, u * 0.22, u * 0.2, 0, Math.PI, 0); c.lineTo(u * 0.22, pTop - h * 0.12); c.lineTo(-u * 0.22, pTop - h * 0.12); c.fill(); A.mouth = [0, pTop - h * 0.25];
      const cx = w * 0.45; brickBody(c, cx - u * 0.1, cx + u * 0.1, pTop - h * 0.8, pTop - h * 1.35, Math.max(1, b), u, R, "#5a5650"); A.smoke = [cx, pTop - h * 1.35];
      snowCap(c, -w * 0.55, w * 0.25, pTop - h * 0.92, u * 0.07, R); A.gem = [-u * 0.15, pTop - h * 1.25]; A.top = pTop - h * 1.6; return A;
    }
    // đỉnh đồng (tầng 5+): thân bầu, 3 chân (7+: phương đỉnh 4 chân), 2 quai, hoa văn
    const pTop = plinth(c, u * (0.85 + 0.03 * b), v * (0.45 + 0.05 * b), b, u, R), metal = b >= 4 ? "#9ad8c4" : "#8a6a3a", w = u * (0.6 + 0.06 * b), h = v * (0.75 + 0.1 * b), yb = pTop - v * 0.32;
    c.strokeStyle = shade(metal, -0.35); c.lineWidth = Math.max(3, u * 0.09); for (const s of b >= 3 ? [-0.7, -0.25, 0.25, 0.7] : [-0.6, 0, 0.6]) { c.beginPath(); c.moveTo(s * w, yb - u * 0.05); c.lineTo(s * w * 1.08, pTop); c.stroke(); }
    c.fillStyle = hgrad(c, -w, w, [shade(metal, 0.25), metal, shade(metal, -0.5)]);
    if (b >= 3) c.fillRect(-w, yb - h, w * 2, h); else { c.beginPath(); c.moveTo(-w, yb - h); c.quadraticCurveTo(-w * 1.05, yb, 0, yb); c.quadraticCurveTo(w * 1.05, yb, w, yb - h); c.closePath(); c.fill(); }
    c.strokeStyle = b >= 3 ? TRIM[b] : shade(metal, 0.3); c.lineWidth = Math.max(1, u * 0.025);   // hoa văn mây
    for (let k = -2; k <= 2; k++) { c.beginPath(); c.arc(k * w * 0.36, yb - h * 0.45, u * 0.08, Math.PI * 0.2, Math.PI * 1.7); c.stroke(); }
    c.beginPath(); c.moveTo(-w * 0.95, yb - h * 0.75); c.lineTo(w * 0.95, yb - h * 0.75); c.stroke();
    c.fillStyle = shade(metal, -0.2); c.beginPath(); c.ellipse(0, yb - h, w * 1.04, u * 0.14, 0, 0, 7); c.fill(); c.fillStyle = "#0e1418"; c.beginPath(); c.ellipse(0, yb - h, w * 0.85, u * 0.1, 0, 0, 7); c.fill(); A.mouth = [0, yb - h];
    c.strokeStyle = shade(metal, -0.25); c.lineWidth = Math.max(2, u * 0.06); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * w * 0.55, yb - h); c.lineTo(s * w * 0.55, yb - h - u * 0.24); c.lineTo(s * w * 0.85, yb - h - u * 0.24); c.lineTo(s * w * 0.85, yb - h); c.stroke(); }   // 2 quai
    if (b >= 3) { A.lanterns.push([-w - u * 0.35, pTop - v * 0.6], [w + u * 0.35, pTop - v * 0.6]); for (const [lx, ly] of A.lanterns) { c.fillStyle = "#3a2a22"; c.fillRect(lx - u * 0.025, ly, u * 0.05, pTop - ly); lanternBody(c, lx, ly, u); } }
    A.gem = [0, yb - h - u * 0.75]; A.smoke = [0, yb - h]; A.top = yb - h - u * 1.2; return A;
  },
};

// ---------- ảnh đệm ----------
const CACHE = new Map(), MAXC = 90;
function baked(type, t, u, v) {
  const uq = Math.max(8, Math.round(u / 3) * 3), vq = uq * (v / u), key = type + t + ":" + uq;
  let e = CACHE.get(key); if (e) return e;
  const W = Math.ceil(uq * 3.8), H = Math.ceil(vq * 7.6), ax = W / 2, ay = H - uq * 0.6;
  const cv = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(W, H) : Object.assign(document.createElement("canvas"), { width: W, height: H });
  const c = cv.getContext("2d"); c.translate(ax, ay);
  c.fillStyle = "rgba(30,40,70,0.35)"; c.beginPath(); c.ellipse(uq * 0.2, 2, uq * 1.05, uq * 0.38, 0, 0, 7); c.fill();   // bóng
  const A = BUILD[type](c, bandOf(t), uq, vq, rnd(t * 7 + type.length * 131));
  e = { cv, ax, ay, s: u / uq, A, uq }; CACHE.set(key, e);
  if (CACHE.size > MAXC) CACHE.delete(CACHE.keys().next().value);
  return e;
}

// ---------- phần động ----------
function glow(c, x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function flagLive(c, x, y, s, h, col, t, ph, u) { const w = Math.sin(t * 4 + ph) * u * 0.07, L = u * 0.48;
  c.fillStyle = col; c.beginPath(); c.moveTo(x, y - h); c.quadraticCurveTo(x + s * L * 0.5, y - h + u * 0.02 + w, x + s * L, y - h + u * 0.1 + w * 1.4); c.lineTo(x + s * L * 0.8, y - h + u * 0.2 + w); c.quadraticCurveTo(x + s * L * 0.4, y - h + u * 0.3 + w * 0.6, x, y - h + u * 0.32); c.closePath(); c.fill();
  c.fillStyle = "rgba(0,0,0,0.25)"; c.beginPath(); c.moveTo(x, y - h + u * 0.32); c.quadraticCurveTo(x + s * L * 0.4, y - h + u * 0.3 + w * 0.6, x + s * L * 0.8, y - h + u * 0.2 + w); c.lineTo(x + s * L * 0.75, y - h + u * 0.24 + w); c.lineTo(x, y - h + u * 0.26); c.fill(); }
function archer(c, x, y, u, aim, kick, b) {   // cung thủ đứng sau lan can, cung xoay về mục tiêu, giật khi bắn
  const k = u, bx = x + Math.cos(aim) * k * 0.05 * (1 - kick);
  c.fillStyle = b >= 3 ? "#5a1a18" : "#22262e"; c.beginPath(); c.ellipse(bx, y - k * 0.32, k * 0.15, k * 0.24, 0, 0, 7); c.fill();
  c.fillStyle = "#e0c8a8"; c.beginPath(); c.arc(bx, y - k * 0.62, k * 0.09, 0, 7); c.fill(); c.fillStyle = b >= 3 ? "#e0b040" : "#3a3028"; c.beginPath(); c.ellipse(bx, y - k * 0.69, k * 0.12, k * 0.05, 0, 0, 7); c.fill();   // nón
  const ax = bx + Math.cos(aim) * k * 0.2, ay = y - k * 0.42 + Math.sin(aim) * k * 0.08;
  c.strokeStyle = b >= 3 ? "#ffd870" : "#a07848"; c.lineWidth = Math.max(1.5, k * 0.04); c.beginPath(); c.arc(ax, ay, k * 0.26, aim - 1.15, aim + 1.15); c.stroke();
  const pull = (1 - kick) * k * 0.14; c.strokeStyle = "rgba(240,240,240,0.8)"; c.lineWidth = 1; c.beginPath(); c.moveTo(ax + Math.cos(aim - 1.15) * k * 0.26, ay + Math.sin(aim - 1.15) * k * 0.26); c.lineTo(ax - Math.cos(aim) * pull, ay - Math.sin(aim) * pull); c.lineTo(ax + Math.cos(aim + 1.15) * k * 0.26, ay + Math.sin(aim + 1.15) * k * 0.26); c.stroke();
}
export function drawTowerArt(c, tw, sx, sy, u, v, t) {
  const b = bandOf(tw.t), E = baked(tw.type, tw.t, u, v), s = E.s, A = E.A, P = (p) => [sx + p[0] * s, sy + p[1] * s], fl = tw.flash ?? 0;
  c.save();
  if (b === 4) glow(c, sx, sy + A.top * s * 0.55, u * 2.6, "255,220,120", 0.22 + Math.sin(t * 3) * 0.06);   // hào quang tầng 10
  c.drawImage(E.cv, sx - E.ax * s, sy - E.ay * s, E.cv.width * s, E.cv.height * s);
  if (fl > 0) { c.globalAlpha = Math.min(0.5, fl * 0.5); c.globalCompositeOperation = "lighter"; c.drawImage(E.cv, sx - E.ax * s, sy - E.ay * s, E.cv.width * s, E.cv.height * s); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; }
  for (const L of A.lanterns) { const [x, y] = P(L); glow(c, x, y, u * 0.32, "255,170,80", 0.55 + Math.sin(t * 2.3 + L[0]) * 0.12); c.fillStyle = "#ffcf80"; c.beginPath(); c.ellipse(x, y, u * 0.045, u * 0.06, 0, 0, 7); c.fill(); }
  const fc = b >= 3 ? "#e0b040" : tw.type === "kiem" ? "#4a70c8" : tw.type === "cungthu" ? "#6aa040" : "#b83a2a";
  for (const f of A.flags) { const [x, y] = P(f); flagLive(c, x, y, f[2], (tw.type === "cungthu" && b <= 1 ? 1.2 : tw.type === "kiem" ? 0.85 : 0.7) * v, fc, t, f[0] + (tw.x ?? 0), u); }
  if (tw.type === "cung" && A.archer) { const [x, y] = P(A.archer); archer(c, x, y, u, tw.aim ?? Math.PI, Math.max(0, tw.kick ?? 0), b); }
  if (tw.type === "phap") {
    for (const w of A.wins) { const [x, y] = P(w), a = Math.min(1, 0.55 + Math.sin(t * 5 + (tw.x ?? 0) + w[1]) * 0.2 + fl); c.fillStyle = b >= 3 ? `rgba(220,180,255,${a})` : `rgba(255,${150 + b * 20},60,${a})`; c.fillRect(x - w[2] * s * 0.32, y - w[3] * s * 0.25, w[2] * s * 0.64, w[3] * s * 0.62); }
    const [ox, oy0] = P(A.orb), oy = oy0 + Math.sin((tw.bob ?? 0) * 2) * u * 0.06, kick = Math.max(0, tw.kick ?? 0), orr = u * (0.13 + b * 0.025) * (1 + kick * 0.5), oc = b >= 3 ? "200,170,255" : "255,140,50";
    glow(c, ox, oy, orr * (3.2 + kick * 2), oc, 0.9); glow(c, ox, oy, orr * 1.1, "255,250,235", 1);
    if (b >= 2) { c.strokeStyle = `rgba(${oc},0.7)`; c.lineWidth = 1.5; c.beginPath(); c.ellipse(ox, oy, u * 0.45, u * 0.12, 0, (tw.bob ?? 0) * 2, (tw.bob ?? 0) * 2 + 4.5); c.stroke(); }
    if (b >= 4) for (let k = 0; k < 4; k++) { const a = (tw.bob ?? 0) * 1.6 + k * 1.57, rx = Math.cos(a) * u * 0.6, ry = Math.sin(a) * u * 0.18; c.fillStyle = `rgba(255,230,150,${0.6 + 0.4 * Math.sin(a)})`; c.font = `bold ${Math.round(u * 0.18)}px serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("✦", ox + rx, oy + ry); }
    if (b >= 3 && Math.random() < 0.08) { c.strokeStyle = "rgba(230,220,255,0.8)"; c.lineWidth = 1; c.beginPath(); c.moveTo(ox, oy); let x = ox, y = oy; for (let k = 0; k < 4; k++) { x += (Math.random() - 0.5) * u * 0.3; y += u * 0.12; c.lineTo(x, y); } c.stroke(); }
  }
  if (tw.type === "kiem" && b >= 4 && A.emblem) { const [x, y] = P(A.emblem); glow(c, x, y, u * 0.4, "255,225,140", 0.45 + Math.sin(t * 3) * 0.15); }
  if (tw.type === "bang") { const p = tw.pulse ?? 0, [rx, ry] = P([A.rune[0], A.rune[1]]), R = A.rune[2] * s;
    c.strokeStyle = `rgba(150,220,255,${0.4 + p * 0.5})`; c.lineWidth = 2; c.beginPath(); c.ellipse(rx, ry, R * 0.72, R * 0.245, 0, tw.bob ?? 0, (tw.bob ?? 0) + 5.2); c.stroke();
    glow(c, rx, ry - u * 0.5, u * (1.0 + b * 0.12), "170,230,255", 0.22 + p * 0.25);
    for (const q of A.crystals) if (Math.random() < 0.04) { const [x, y] = P(q); c.fillStyle = "#fff"; c.fillRect(x - 1, y - 1, 2, 2); }
    if (b >= 2) { c.fillStyle = TRIM[b]; for (let k = 0; k < 3; k++) { const a = (tw.bob ?? 0) * 1.5 + k * 2.09; c.beginPath(); c.arc(rx + Math.cos(a) * R * 0.75, ry - u * 0.5 + Math.sin(a) * R * 0.2, Math.max(1.5, u * 0.04), 0, 7); c.fill(); } }
    if (b >= 4) { const y = ry - u * 1.9 + Math.sin((tw.bob ?? 0) * 2) * u * 0.08, w = u * 0.2, H = u * 0.55; glow(c, rx, y, u * 0.7, "190,240,255", 0.5);
      const g = c.createLinearGradient(rx - w, 0, rx + w, 0); g.addColorStop(0, "#7ac0e8"); g.addColorStop(0.5, "#ffffff"); g.addColorStop(1, "#4a98d0"); c.fillStyle = g; poly(c, [rx, y - H, rx + w, y, rx, y + H * 0.6, rx - w, y]); c.fill(); } }
  if (tw.type === "lo") { const gl = Math.min(1, 0.55 + Math.sin(t * 3 + (tw.x ?? 0)) * 0.2 + fl), [mx, my] = P(A.mouth);
    glow(c, mx, my, u * (b >= 2 ? 0.7 : 0.4), "120,240,255", gl * 0.8);
    if (A.smoke) { const [smx, smy] = P(A.smoke); for (let k = 0; k < 3; k++) { const ph = (t * 0.5 + k / 3) % 1, x = smx + Math.sin(ph * 6 + k) * u * 0.12, y = smy - ph * u * 1.1; glow(c, x, y, u * (0.12 + ph * 0.2), b >= 2 ? "150,240,255" : "200,200,210", 0.35 * (1 - ph)); } }
    const [gx, gy0] = P(A.gem), gy = gy0 + Math.sin((tw.bob ?? 0) * 2) * u * 0.08, cr = u * (0.14 + b * 0.03);
    glow(c, gx, gy, cr * 3.2, "110,230,255", 0.6); c.fillStyle = "#9ff4ff"; poly(c, [gx, gy - cr * 1.4, gx + cr, gy, gx, gy + cr * 1.4, gx - cr, gy]); c.fill(); c.fillStyle = "rgba(255,255,255,0.7)"; poly(c, [gx, gy - cr * 1.4, gx + cr * 0.35, gy, gx, gy + cr * 0.4]); c.fill();
    if (b >= 3) for (let k = 0; k < 3; k++) { const a = (tw.bob ?? 0) * 1.3 + k * 2.09, x = gx + Math.cos(a) * u * 0.5, y = gy + Math.sin(a) * u * 0.14, r2 = cr * 0.45; c.fillStyle = "#c8fbff"; poly(c, [x, y - r2 * 1.4, x + r2, y, x, y + r2 * 1.4, x - r2, y]); c.fill(); } }
  c.restore();
  return sy + A.top * s;
}
// cột sáng lúc xây / nâng tầng: trụ sáng vàng từ chân lên cao, mờ dần
export function drawUpBeam(c, tw, sx, sy, u, v) {
  const p = tw.upT ?? 0; if (p <= 0) return; const a = Math.min(1, p) ** 1.5, H = v * 5.5, w = u * (0.35 + (1 - a) * 0.5);   // dịu: nền tuyết trắng, cộng sáng dễ cháy trắng
  c.save(); c.globalCompositeOperation = "lighter";
  const g = c.createLinearGradient(0, sy - H, 0, sy); g.addColorStop(0, "rgba(255,190,60,0)"); g.addColorStop(0.6, `rgba(255,180,60,${0.16 * a})`); g.addColorStop(1, `rgba(255,210,110,${0.3 * a})`);
  c.fillStyle = g; c.fillRect(sx - w, sy - H, w * 2, H); c.fillStyle = `rgba(255,220,140,${0.18 * a})`; c.fillRect(sx - w * 0.2, sy - H, w * 0.4, H);
  c.strokeStyle = `rgba(255,230,150,${a})`; c.lineWidth = 2; c.beginPath(); c.ellipse(sx, sy, u * (1.2 + (1 - a) * 1.5), u * (0.4 + (1 - a) * 0.5), 0, 0, 7); c.stroke();
  c.restore();
}
// hình tháp thu nhỏ cho bảng xây / nâng (dataURL, vẽ 2x cho nét) - đứng yên, không hào quang động
const THUMB = new Map();
export const BAND_VI = ["Mộc lâu", "Thạch đài", "Lầu các", "Son điện", "Kim điện"];
export function towerThumb(type, t, u = 40) {
  const key = type + t + ":" + u; let s = THUMB.get(key); if (s) return s;
  const v = u * 0.766, E = baked(type, t, u, v), top = -E.A.top, H = Math.ceil(top + u * 0.85), W = Math.ceil(u * 2.5);
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
  drawTowerArt(c, { type, t, x: 0, bob: 1, aim: Math.PI * 0.85, kick: 0, flash: 0, pulse: 0.3 }, W / 2, H - u * 0.45, u, v, 1.2);
  s = { url: cv.toDataURL(), w: W, h: H }; THUMB.set(key, s); return s;
}

// NỀN ĐẤT THEO VÙNG (12/12 - nâng cấp đồ hoạ đợt 1): thay "đất xám + nhuộm màu" bằng bảng màu + vân riêng từng vùng,
//   con đường lát riêng (đá phiến tím có phù văn, đất đỏ vệt bánh xe, cầu ván gỗ trên cát, tấm thép đinh tán, đá cẩm thạch viền vàng, đá bazan nứt dung nham).
//   paintGround({ g, glow, P, R, cw, ch, GK, gy, T, X0, X1, HH, LANE, slotsFree }) - vẽ thẳng lên tấm đất g; glow = tấm phát sáng (vẽ cộng sáng, nhấp nháy)
//   Làng (tuyết) giữ cách vẽ cũ trong map.js.

export const PAL = {
  coc: { base: ["#231c33", "#2e2443", "#382c50"], lt: "120,96,170", dk: "10,6,20", grass: [150, 110, 220], pebble: [70, 60, 96], road: "slate", glow: "120,220,255", mote: "crystal" },
  hem: { base: ["#33190f", "#43231a", "#51301f"], lt: "150,80,50", dk: "16,6,2", grass: [150, 110, 60], pebble: [96, 60, 44], road: "dirt", mote: "bone" },
  hai: { base: ["#7a6b4c", "#98865f", "#ad9a70"], lt: "230,214,170", dk: "70,58,36", grass: [96, 120, 70], pebble: [150, 140, 120], road: "plank", mote: "shell" },
  thiet: { base: ["#24262c", "#2d3037", "#363a42"], lt: "120,126,140", dk: "6,6,8", grass: [90, 96, 80], pebble: [80, 84, 92], road: "steel", mote: "gear" },
  dai: { base: ["#a89f8b", "#bdb5a0", "#cdc6b2"], lt: "250,246,232", dk: "90,80,64", grass: [150, 160, 110], pebble: [200, 194, 178], road: "marble", glow: "255,214,120", mote: "cloud" },
  long: { base: ["#1d100b", "#27150e", "#311b12"], lt: "110,60,40", dk: "4,1,0", grass: [90, 50, 30], pebble: [60, 40, 32], road: "basalt", glow: "255,110,30", mote: "lava" },
};

export function paintGround({ g, glow, P, R, cw, ch, GK, gy, T, X0, X1, HH, LANE }) {
  const pal = PAL[T.key] ?? PAL.hem, LEN = X1 - X0;
  const rx = () => X0 + R() * LEN, rz = () => (R() * 2 - 1) * HH;
  const blob = (c, px, py, r, col, sx = 1.4) => { const gr = c.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, "0)"));
    c.save(); c.translate(px, py); c.scale(sx, gy); c.translate(-px, -py); c.fillStyle = gr; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill(); c.restore(); };
  // ---- nền: dải màu xa -> gần ----
  const bg = g.createLinearGradient(0, 0, 0, ch); bg.addColorStop(0, pal.base[0]); bg.addColorStop(0.4, pal.base[1]); bg.addColorStop(1, pal.base[2]); g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
  // ---- hạt nhám mịn (lặp 1 tấm 128 px) ----
  { const n = document.createElement("canvas"); n.width = n.height = 128; const x = n.getContext("2d"), im = x.createImageData(128, 128);
    for (let i = 0; i < 128 * 128; i++) { const v = R(), k = i * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = v < 0.5 ? 0 : 255; im.data[k + 3] = 10 + Math.abs(v - 0.5) * 40 | 0; }
    x.putImageData(im, 0, 0); g.fillStyle = g.createPattern(n, "repeat"); g.fillRect(0, 0, cw, ch); }
  // ---- mảng sáng / tối lớn (đất loang) ----
  for (let i = 0; i < LEN * 1.1; i++) { const lt = R() < 0.5, A = 0.06 + R() * 0.12; blob(g, ...P(rx(), rz()), (2 + R() * 6) * GK, lt ? `rgba(${pal.lt},${A})` : `rgba(${pal.dk},${A * 1.4})`, 1.3 + R() * 0.9); }
  // ---- vết nứt mảnh khắp nền ----
  g.lineCap = "round";
  for (let i = 0; i < LEN * 0.9; i++) { let [px, py] = P(rx(), rz()), a = R() * 6.28; const L = (0.8 + R() * 2.2) * GK;
    g.strokeStyle = `rgba(${pal.dk},${0.25 + R() * 0.25})`; g.lineWidth = 0.8 + R(); g.beginPath(); g.moveTo(px, py);
    for (let k = 0; k < 4; k++) { a += (R() - 0.5) * 1.2; px += Math.cos(a) * L / 4; py += Math.sin(a) * L / 4 * gy; g.lineTo(px, py); } g.stroke(); }
  // ---- sỏi đá nhỏ có bóng + mặt sáng ----
  for (let i = 0; i < LEN * 2.2; i++) { const x = rx(), z = rz(); if (Math.abs(z) < LANE + 0.5) continue; const [px, py] = P(x, z), s = 1.5 + R() * 4.5, [r0, g0, b0] = pal.pebble, l = 0.75 + R() * 0.5;
    g.fillStyle = "rgba(0,0,0,0.35)"; g.beginPath(); g.ellipse(px + s * 0.4, py + s * 0.35, s * 1.2, s * 0.5, 0, 0, 7); g.fill();
    g.fillStyle = `rgb(${r0 * l | 0},${g0 * l | 0},${b0 * l | 0})`; g.beginPath(); g.ellipse(px, py, s, s * 0.62, R() * 0.6, 0, 7); g.fill();
    g.fillStyle = `rgba(${pal.lt},0.35)`; g.beginPath(); g.ellipse(px - s * 0.25, py - s * 0.2, s * 0.5, s * 0.25, 0, 0, 7); g.fill(); }
  // ---- cụm cỏ (màu theo vùng) ----
  const [gr0, gg0, gb0] = pal.grass;
  for (let i = 0; i < LEN * 1.6; i++) { const x = rx(), z = rz(); if (Math.abs(z) < LANE + 0.4) continue; const [px, py] = P(x, z), n = 4 + R() * 6 | 0, hgt = 4 + R() * 7;
    for (let k = 0; k < n; k++) { const l = 0.6 + R() * 0.6, bx = px + (R() - 0.5) * 7; g.strokeStyle = `rgba(${gr0 * l | 0},${gg0 * l | 0},${gb0 * l | 0},0.8)`; g.lineWidth = 1;
      g.beginPath(); g.moveTo(bx, py); g.quadraticCurveTo(bx + (R() - 0.5) * 3, py - hgt * 0.6, bx + (R() - 0.5) * 6, py - hgt * (0.6 + R() * 0.5)); g.stroke(); } }
  // ---- đồ nhỏ rải đất theo vùng ----
  for (let i = 0; i < LEN * 0.5; i++) { const x = rx(), z = rz(); if (Math.abs(z) < LANE + 0.8) continue; const [px, py] = P(x, z);
    if (pal.mote === "crystal") { const c = `rgba(${170 + R() * 60 | 0},${130 + R() * 60 | 0},255,0.9)`; for (let k = 0; k < 3; k++) { const h = 4 + R() * 8, w = 1.5 + R() * 1.5, ox = (k - 1) * 3; g.fillStyle = c; g.beginPath(); g.moveTo(px + ox - w, py); g.lineTo(px + ox + (R() - 0.5) * 3, py - h); g.lineTo(px + ox + w, py); g.fill(); }
      blob(glow, px, py - 3, 10, "rgba(170,120,255,0.5)", 1.2); }
    else if (pal.mote === "bone") { g.strokeStyle = "rgba(220,206,180,0.75)"; g.lineWidth = 2; const a = R() * 3; g.beginPath(); g.moveTo(px - Math.cos(a) * 5, py - Math.sin(a) * 2); g.lineTo(px + Math.cos(a) * 5, py + Math.sin(a) * 2); g.stroke();
      g.fillStyle = "rgba(220,206,180,0.75)"; for (const s of [-1, 1]) { g.beginPath(); g.arc(px + s * Math.cos(a) * 5, py + s * Math.sin(a) * 2, 1.6, 0, 7); g.fill(); } }
    else if (pal.mote === "shell") { if (R() < 0.5) { g.fillStyle = `rgba(${230 + R() * 25 | 0},${200 + R() * 40 | 0},${190 + R() * 40 | 0},0.85)`; g.beginPath(); g.arc(px, py, 2 + R() * 2, Math.PI, 0); g.fill(); }
      else blob(g, px, py, (0.6 + R() * 1.2) * GK, "rgba(60,96,120,0.35)", 1.8); }   // vũng nước đọng (cát ướt)
    else if (pal.mote === "gear") { if (R() < 0.4) { g.strokeStyle = "rgba(120,124,132,0.7)"; g.lineWidth = 1.5; const r = 3 + R() * 3; g.beginPath(); g.arc(px, py, r, 0, 7); g.stroke(); for (let k = 0; k < 8; k++) { const a = k * 0.785; g.beginPath(); g.moveTo(px + Math.cos(a) * r, py + Math.sin(a) * r * 0.6); g.lineTo(px + Math.cos(a) * (r + 2), py + Math.sin(a) * (r + 2) * 0.6); g.stroke(); } }
      else blob(g, px, py, (0.5 + R()) * GK, "rgba(10,10,14,0.5)", 1.6); }   // vết dầu
    else if (pal.mote === "cloud") blob(glow, px, py, (1 + R() * 2) * GK, "rgba(255,250,235,0.22)", 2.2);
    else if (pal.mote === "lava") { if (R() < 0.6) crackGlow(px, py, (1.2 + R() * 2.5) * GK); } }
  function crackGlow(px, py, L) {   // khe nứt dung nham: mép đen trên tấm đất + lõi cam trên tấm sáng
    let a = R() * 6.28; const pts = [[px, py]]; for (let k = 0; k < 6; k++) { a += (R() - 0.5) * 1.3; px += Math.cos(a) * L / 6; py += Math.sin(a) * L / 6 * gy; pts.push([px, py]); }
    const line = (c, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
    line(g, "rgba(0,0,0,0.85)", 5); line(g, "rgba(200,60,10,0.9)", 2); line(glow, "rgba(255,120,30,0.9)", 4); line(glow, "rgba(255,230,160,0.9)", 1.2);
  }

  // ---- CON ĐƯỜNG ----
  const RX0 = 2.5, RX1 = X1 - 4, road = pal.road, W2 = LANE * 0.95;
  const [ry0, ry1] = [P(0, -W2)[1], P(0, W2)[1]];
  // nền đường + mép tối 2 bên
  { const gr = g.createLinearGradient(0, ry0 - 6, 0, ry1 + 6); const c = road === "plank" ? "92,66,44" : road === "marble" ? "226,220,206" : road === "steel" ? "70,74,84" : road === "dirt" ? "90,52,34" : road === "basalt" ? "30,24,24" : "58,52,72";
    gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(0.12, `rgba(${c},0.92)`); gr.addColorStop(0.88, `rgba(${c},0.92)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(P(RX0, 0)[0], ry0 - 6, P(RX1, 0)[0] - P(RX0, 0)[0], ry1 - ry0 + 12); }
  const stone = (x0, z0, w, d, col, edge) => {   // 1 viên lát (m): đa giác méo nhẹ, mặt sáng trên, mạch tối
    const pts = [[x0, z0], [x0 + w, z0], [x0 + w, z0 + d], [x0, z0 + d]].map(([x, z]) => P(x + (R() - 0.5) * 0.08, z + (R() - 0.5) * 0.08));
    g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
    g.strokeStyle = edge; g.lineWidth = 1.4; g.stroke();
    g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(pts[0][0] + 2, pts[0][1] + 1, (pts[1][0] - pts[0][0]) * 0.8, 1.5);
  };
  if (road === "slate" || road === "marble" || road === "basalt") {
    const SZ = road === "marble" ? 1.2 : road === "basalt" ? 0.8 : 0.9;
    for (let z = -W2; z < W2 - 0.05; z += SZ * 0.75) { const off = (Math.round((z + W2) / (SZ * 0.75)) % 2) * SZ * 0.5;
      for (let x = RX0 + off; x < RX1; x += SZ) { if (R() < (road === "basalt" ? 0.06 : 0.03)) continue; const l = 0.85 + R() * 0.3;
        const col = road === "marble" ? `rgb(${230 * l | 0},${224 * l | 0},${210 * l | 0})` : road === "basalt" ? `rgb(${44 * l | 0},${36 * l | 0},${34 * l | 0})` : `rgb(${76 * l | 0},${68 * l | 0},${96 * l | 0})`;
        stone(x, z, SZ * 0.96, SZ * 0.7, col, road === "marble" ? "rgba(120,100,70,0.45)" : "rgba(0,0,0,0.6)"); } }
    if (road === "marble") for (const z of [-W2, W2]) { g.strokeStyle = "rgba(210,160,60,0.85)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(...P(RX0, z)); g.lineTo(...P(RX1, z)); g.stroke(); }   // viền vàng
    if (road === "slate") for (let x = RX0 + 3; x < RX1; x += 6 + R() * 5) { const [px, py] = P(x, (R() - 0.5) * W2);   // phù văn sáng trên đá phiến
      for (const [c, w] of [[glow, 3], [g, 1.2]]) { c.strokeStyle = c === glow ? `rgba(${pal.glow},0.7)` : "rgba(200,240,255,0.8)"; c.lineWidth = w; c.beginPath(); c.ellipse(px, py, 7, 7 * gy, 0, 0, 7); c.moveTo(px - 4, py); c.lineTo(px + 4, py); c.moveTo(px, py - 4 * gy); c.lineTo(px, py + 4 * gy); c.stroke(); } }
    if (road === "basalt") for (let x = RX0 + 2; x < RX1; x += 3 + R() * 4) crackGlow(...P(x, (R() - 0.5) * W2 * 1.6), (1 + R() * 2) * GK);
  } else if (road === "plank") {   // cầu ván gỗ: ván ngang, đinh, ván mất / lệch
    for (let x = RX0; x < RX1; x += 0.42) { if (R() < 0.04) continue; const l = 0.8 + R() * 0.35, w = 0.38;
      stone(x, -W2 * 0.85, w, W2 * 1.7, `rgb(${120 * l | 0},${86 * l | 0},${56 * l | 0})`, "rgba(30,18,8,0.7)");
      const [a, b] = P(x + 0.05, -W2 * 0.7), [c2, d2] = P(x + 0.05, W2 * 0.7); g.fillStyle = "rgba(40,30,20,0.8)"; g.fillRect(a, b, 2, 2); g.fillRect(c2, d2, 2, 2); }
    for (const z of [-W2 * 0.85, W2 * 0.85]) { g.strokeStyle = "rgba(50,34,20,0.9)"; g.lineWidth = 3; g.beginPath(); g.moveTo(...P(RX0, z)); g.lineTo(...P(RX1, z)); g.stroke(); }
  } else if (road === "steel") {   // tấm thép đinh tán + vạch vàng đen 2 mép
    for (let x = RX0; x < RX1; x += 2) for (const z0 of [-W2, 0]) { const l = 0.85 + R() * 0.25; stone(x, z0, 1.96, W2 * 0.98, `rgb(${78 * l | 0},${82 * l | 0},${92 * l | 0})`, "rgba(10,10,12,0.8)");
      g.fillStyle = "rgba(170,175,185,0.5)"; for (const [dx, dz] of [[0.15, 0.15], [1.8, 0.15], [0.15, W2 * 0.85], [1.8, W2 * 0.85]]) { const [px, py] = P(x + dx, z0 + dz); g.beginPath(); g.arc(px, py, 1.3, 0, 7); g.fill(); }
      if (R() < 0.25) blob(g, ...P(x + R() * 2, z0 + R() * W2), 0.5 * GK, "rgba(120,60,20,0.35)", 1.5); }   // gỉ sét
    for (const z of [-W2 - 0.12, W2 + 0.12]) for (let x = RX0; x < RX1; x += 0.6) { const [a, b] = P(x, z), [c2] = P(x + 0.3, z); g.fillStyle = (Math.round(x / 0.6) % 2) ? "#d8a820" : "#1a1a1a"; g.fillRect(a, b - 2, c2 - a, 4); }
  } else {   // dirt: đất nện, 2 vệt bánh xe, dấu móng
    for (let x = RX0; x < RX1; x += 0.5) blob(g, ...P(x, (R() - 0.5) * W2 * 1.2), (1 + R() * 0.6) * GK, "rgba(110,64,40,0.35)", 1.3);
    for (const zr of [-0.85, 0.85]) { g.strokeStyle = "rgba(30,14,6,0.55)"; g.lineWidth = 0.25 * GK * gy; g.beginPath(); for (let x = RX0 + 1; x <= RX1; x += 2) { const [px, py] = P(x, zr + Math.sin(x * 0.21) * 0.12); x === RX0 + 1 ? g.moveTo(px, py) : g.lineTo(px, py); } g.stroke(); }
    for (let i = 0; i < LEN * 1.2; i++) { const [px, py] = P(RX0 + R() * (RX1 - RX0), (R() - 0.5) * W2 * 1.4); g.fillStyle = "rgba(40,18,8,0.4)"; g.beginPath(); g.ellipse(px, py, 2.2, 1.2, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(px + 4, py, 2.2, 1.2, 0, 0, 7); g.fill(); }
  }
  // mép đường: gờ đá / cỏ lấn vào
  for (const side of [-1, 1]) for (let x = RX0; x < RX1; x += 0.35 + R() * 0.4) { const [px, py] = P(x, side * (W2 + 0.1 + R() * 0.25)), s = 2 + R() * 3, [r0, g0, b0] = pal.pebble, l = 0.6 + R() * 0.5;
    g.fillStyle = `rgb(${r0 * l | 0},${g0 * l | 0},${b0 * l | 0})`; g.beginPath(); g.ellipse(px, py, s * 1.3, s * 0.6, 0, 0, 7); g.fill(); }
}

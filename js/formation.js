// TRẬN PHÁP VẼ TAY (bước 3) - luật riêng của Huyết Nguyệt: Trấn Thành
//   Trận nhãn = cột đá cố định trên bãi. F (hoặc Tab) bật chế độ trận pháp (ban đêm thời gian chậm lại 30%), chọn hệ 1 Hoả / 2 Lôi / 3 Băng,
//   kéo chuột từ trận nhãn này sang trận nhãn khác = 1 ĐƯỜNG TRẬN (tốn linh thạch, dài tối đa 14 m). Chuột phải lên đường trận = gỡ (trả nửa giá).
//   Đường: Hoả thiêu cháy · Lôi giật sét từng nhịp (3 con) · Băng làm chậm.
//   3 đường khép kín = TAM GIÁC, 4 đường = TỨ GIÁC (x1,5): cả vùng trong có hiệu ứng mạnh; trộn hệ = Hỗn Nguyên (yếu hơn nhưng đủ cả 3).
//   PHẢN ỨNG: trăng lưỡi liềm (E) bay qua đường trận nhiễm hệ (Trăng Sét nảy 3 con / Trăng Lửa nổ / Trăng Băng đóng băng);
//     đứng trong vùng trận thuần 1 hệ -> đòn chém mang hệ đó (Trận Ấn); Giáng Thế (R) trong vùng -> TRẬN BẠO; Nhảy Chém (Q) đáp lên đường -> đường bùng x3.
//   const Fm = createFormation({ V, fx, sfx, st, near, damage, banner, hero, log })
export const ELEMS = {
  hoa: { vi: "Hoả", col: "#ff7a2a", glow: "255,110,40", cost: 4, moon: "Trăng Lửa", key: 1 },
  loi: { vi: "Lôi", col: "#a68ae8", glow: "166,138,232", cost: 5, moon: "Trăng Sét", key: 2 },
  bang: { vi: "Băng", col: "#8fe0ff", glow: "130,220,255", cost: 4, moon: "Trăng Băng", key: 3 },
  hon: { vi: "Hỗn Nguyên", col: "#ffd27a", glow: "255,210,120" },
};
const MAXLEN = 14, LINE_R = 0.7;

function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}
function segCross(ax, az, bx, bz, cx, cz, dx, dz) {
  const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (Math.abs(d) < 1e-9) return false;
  const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d;
  return t > 0 && t < 1 && u > 0 && u < 1;
}
function inPoly(x, z, pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) c = !c; }
  return c;
}

export function createFormation({ V, fx, sfx, st, near, damage, banner, hero, log }) {
  // ---- trận nhãn: 6 vòng trong (r 6,8 m) + 8 vòng ngoài (elip 15,5 x 11 m) ----
  const nodes = [];
  for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; nodes.push({ id: nodes.length, x: Math.cos(a) * 6.8, z: Math.sin(a) * 6.8 * 0.85, ring: 0 }); }
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; nodes.push({ id: nodes.length, x: Math.cos(a) * 15.5, z: Math.sin(a) * 11, ring: 1 }); }
  const lines = [], polys = [], _n = [];
  let mode = false, elem = "loi", drag = null, cur = { x: 0, z: 0 }, hoverLine = null, t0 = 0;

  const nodeAt = (x, z, r = 1.3) => { let b = null, bd = r; for (const n of nodes) { const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; b = n; } } return b; };
  const lineOf = (a, b) => lines.find((L) => (L.a === a && L.b === b) || (L.a === b && L.b === a));
  const costOf = (a, b, el = elem) => Math.max(2, ELEMS[el].cost + Math.floor(Math.hypot(a.x - b.x, a.z - b.z) / 4) + (st.fmCost ?? 0));

  function rebuildPolys() {
    polys.length = 0;
    const adj = new Map(nodes.map((n) => [n, new Map()]));
    for (const L of lines) { adj.get(L.a).set(L.b, L); adj.get(L.b).set(L.a, L); }
    const N = nodes.length;
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const a = nodes[i], b = nodes[j], ab = adj.get(a).get(b); if (!ab) continue;
      for (let k = j + 1; k < N; k++) { const c = nodes[k], bc = adj.get(b).get(c), ca = adj.get(c).get(a); if (bc && ca) polys.push(makePoly([a, b, c], [ab, bc, ca])); } }
    // tứ giác không có đường chéo (có chéo thì đã thành 2 tam giác)
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) for (let l = 0; l < N; l++) {
      const a = nodes[i], b = nodes[j], c = nodes[k], d = nodes[l];
      if (!(i < j && i < k && i < l && j < l) || j === k || k === l || i === k) continue;
      const ab = adj.get(a).get(b), bc = adj.get(b).get(c), cd = adj.get(c).get(d), da = adj.get(d).get(a);
      if (!ab || !bc || !cd || !da || adj.get(a).get(c) || adj.get(b).get(d)) continue;
      if (segCross(a.x, a.z, b.x, b.z, c.x, c.z, d.x, d.z) || segCross(b.x, b.z, c.x, c.z, d.x, d.z, a.x, a.z)) continue;
      polys.push(makePoly([a, b, c, d], [ab, bc, cd, da]));
    }
  }
  function makePoly(pts, ls) {
    const el = ls.every((L) => L.elem === ls[0].elem) ? ls[0].elem : "hon";
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length, cz = pts.reduce((s, p) => s + p.z, 0) / pts.length;
    const R = Math.max(...pts.map((p) => Math.hypot(p.x - cx, p.z - cz)));
    const area = Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p.x * q.z - q.x * p.z; }, 0)) / 2;
    return { pts, lines: ls, elem: el, cx, cz, R, area, k: pts.length === 4 ? 1.5 : 1, t: 0, novaT: 2.2, rot: Math.random() * 6 };
  }
  function addLine(a, b) {
    if (a === b) return "trùng trận nhãn";
    if (lineOf(a, b)) return "đã có đường";
    const len = Math.hypot(a.x - b.x, a.z - b.z); if (len > MAXLEN) return `dài quá (${len.toFixed(1)} / ${MAXLEN} m)`;
    const c = costOf(a, b); if (st.stone < c) return `thiếu linh thạch (cần ${c})`;
    st.stone -= c;
    lines.push({ a, b, elem, len, zapT: 0.5, cost: c, born: t0, jag: [] }); st.onLine?.(a, b, elem);   // Ngộ Đạo: Trấn Hồn Lôi Văn
    const np = polys.length; rebuildPolys();
    fx.sparks(a.x, a.z, 1.2, 10, ELEMS[elem].col); fx.sparks(b.x, b.z, 1.2, 10, ELEMS[elem].col);
    sfx.play(elem === "loi" ? "thunder" : elem === "hoa" ? "fire" : "snare", { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
    if (polys.length > np) { const p = polys[polys.length - 1]; st.onPoly?.(p); banner(p.pts.length === 4 ? "Tứ Tượng Trận" : "Tam Tài Trận", `${ELEMS[p.elem].vi} trận thành hình${p.elem !== "hon" ? " · đứng trong vùng: đòn chém mang hệ " + ELEMS[p.elem].vi : ""}`, 2.2); sfx.play("levelUp"); }
    return null;
  }
  function removeLine(L) {
    lines.splice(lines.indexOf(L), 1); st.stone += Math.floor(L.cost / 2); rebuildPolys(); sfx.play("click");
  }

  // ---- hiệu ứng lên quái ----
  function applyElem(m, el, p = 1) {
    if (el === "hoa") { m.burn = Math.max(m.burn, 10 * p); m.burnT = Math.max(m.burnT, 2.2); }
    else if (el === "bang") { m.slow = Math.max(m.slow, Math.min(0.8, 0.5 * p + 0.1)); m.slowT = Math.max(m.slowT, 1.2); }
    else if (el === "loi") { chain(m, 1, 14 * p); }
  }
  function chain(m, n, dmg, exclude = new Set([m])) {
    let from = m;
    for (let i = 0; i < n; i++) {
      let best = null, bd = 5;
      for (const o of near(from.x, from.z, 5, _n)) if (!exclude.has(o)) { const d = Math.hypot(o.x - from.x, o.z - from.z); if (d < bd) { bd = d; best = o; } }
      if (!best) return;
      exclude.add(best); fx.bolt(from.x, from.z, 1, best.x, best.z, 1, "#e0d0ff", 0.2, 2.5);
      damage(best, dmg, { canCrit: false, elem: "loi", stun: 0.2, blood: false });
      from = best;
    }
  }
  function strike(m, dmg) { fx.bolt(m.x + 0.4, m.z - 1.2, 9, m.x, m.z, 0, "#efe4ff", 0.25, 4); fx.sparks(m.x, m.z, 0.2, 8, "#d8c8ff", 5); fx.ring(m.x, m.z, 1.2, "rgba(200,170,255,", 0.25, 3); damage(m, dmg, { canCrit: false, elem: "loi", stun: 0.35, blood: false }); }

  function update(dt, mobs) {
    t0 += dt;
    // đường trận
    for (const L of lines) {
      const mx = (L.a.x + L.b.x) / 2, mz = (L.a.z + L.b.z) / 2, on = [];
      for (const m of near(mx, mz, L.len / 2 + LINE_R + 0.5, _n)) if (segDist(m.x, m.z, L.a.x, L.a.z, L.b.x, L.b.z) < LINE_R + m.r * 0.5) on.push(m);
      L.on = on.length;
      if (L.elem === "hoa") for (const m of on) { m.burn = Math.max(m.burn, 9); m.burnT = Math.max(m.burnT, 2.5); }
      else if (L.elem === "bang") for (const m of on) { m.slow = Math.max(m.slow, 0.55); m.slowT = Math.max(m.slowT, 0.8); if (Math.random() < dt * 2) fx.shards(m.x, m.z, 1); }
      else if (L.elem === "loi") { L.zapT -= dt; if (L.zapT <= 0 && on.length) { L.zapT = 1.0; on.sort(() => Math.random() - 0.5).slice(0, 3).forEach((m) => { const src = Math.hypot(m.x - L.a.x, m.z - L.a.z) < Math.hypot(m.x - L.b.x, m.z - L.b.z) ? L.a : L.b; fx.bolt(src.x, src.z, 1.6, m.x, m.z, 0.9, "#e6dcff", 0.2, 3); damage(m, 24, { canCrit: false, elem: "loi", stun: 0.25, blood: false }); }); sfx.play("thunder", { x: mx, z: mz }); } }
      if (L.elem === "hoa" && Math.random() < dt * L.len * 0.8) { const f = Math.random(); fx.embers(L.a.x + (L.b.x - L.a.x) * f, L.a.z + (L.b.z - L.a.z) * f, 1, "#ff8a30", 0.05); }
    }
    // vùng trận
    for (const P of polys) {
      P.t += dt; P.rot += dt * 0.4;
      const ins = near(P.cx, P.cz, P.R + 0.5, _n).filter((m) => inPoly(m.x, m.z, P.pts));
      P.on = ins.length;
      const k = P.k * (st.fmPow ?? 1), el = P.elem;
      if (el === "hoa" || el === "hon") for (const m of ins) { m.burn = Math.max(m.burn, (el === "hon" ? 6 : 14) * k); m.burnT = Math.max(m.burnT, 1.5); }
      if (el === "bang" || el === "hon") for (const m of ins) { m.slow = Math.max(m.slow, el === "hon" ? 0.35 : 0.75); m.slowT = Math.max(m.slowT, 0.6); }
      if (el === "bang") { P.novaT -= dt; if (P.novaT <= 0) { P.novaT = 2.2 / k; for (const m of ins) { m.frozen = Math.max(m.frozen, 1); fx.shards(m.x, m.z, 3); } if (ins.length) { fx.ring(P.cx, P.cz, P.R, "rgba(150,230,255,", 0.5, 4); sfx.play("snare", { x: P.cx, z: P.cz }); } } }
      if (el === "loi" || el === "hon") { P.zap = (P.zap ?? 0) - dt; if (P.zap <= 0 && ins.length) { P.zap = el === "hon" ? 0.9 : 0.35 / k; strike(ins[Math.random() * ins.length | 0], (el === "hon" ? 28 : 42) * k); if (Math.random() < 0.4) sfx.play("thunder", { x: P.cx, z: P.cz }); } }
      if ((el === "hoa" || el === "hon") && Math.random() < dt * P.area * 0.06) { const p = randIn(P); fx.embers(p.x, p.z, 1, "#ff7020", 0); }
    }
    // vùng có tướng đứng trong -> Trận Ấn
    heroPoly = null; if (!hero.dead) for (const P of polys) if (P.elem !== "hon" && inPoly(hero.x, hero.z, P.pts)) { heroPoly = P; break; }
  }
  let heroPoly = null;
  function randIn(P) { for (let i = 0; i < 12; i++) { const x = P.cx + (Math.random() * 2 - 1) * P.R, z = P.cz + (Math.random() * 2 - 1) * P.R; if (inPoly(x, z, P.pts)) return { x, z }; } return { x: P.cx, z: P.cz }; }

  // ---- vẽ ----
  const P2 = (x, z, h = 0) => V.ts(x, z, h);
  // vùng nào được vẽ vòng phù văn: ưu tiên vùng nhỏ, bỏ vùng có tâm nằm trong / sát vùng đã chọn -> không chồng vòng
  let runeCache = null, runeKey = "";
  function runePolys() {
    const key = polys.length + ":" + lines.length; if (runeCache && key === runeKey) return runeCache;
    const out = [];
    for (const P of [...polys].sort((a, b) => a.area - b.area)) {
      if (out.some((Q) => inPoly(P.cx, P.cz, Q.pts) || inPoly(Q.cx, Q.cz, P.pts) || Math.hypot(P.cx - Q.cx, P.cz - Q.cz) < 3.5)) continue;
      out.push(P);
    }
    runeKey = key; return (runeCache = out);
  }
  function drawGround(ctx, t) {
    for (const el in ELEMS) {
      const ps = polys.filter((P) => P.elem === el); if (!ps.length) continue;
      const on = Math.min(0.06, ps.reduce((a, P) => a + (P.on ?? 0), 0) * 0.01);
      ctx.fillStyle = `rgba(${ELEMS[el].glow},${0.07 + Math.sin(t * 2.2) * 0.015 + on})`; ctx.beginPath();
      for (const P of ps) { P.pts.forEach((p, i) => { const [x, y] = P2(p.x, p.z); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); }
      ctx.fill("nonzero");
    }
    for (const P of runePolys()) {
      const g = ELEMS[P.elem].glow;
      // vòng phù văn xoay ở giữa (mảnh, mờ)
      const [cx, cy] = P2(P.cx, P.cz), r = Math.min(P.R * 0.45, 2.6) * V.k;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, V.gy); ctx.rotate(P.rot);
      ctx.strokeStyle = `rgba(${g},0.3)`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, 7); ctx.stroke();
      const n = P.pts.length === 4 ? 8 : 6; ctx.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2 * (n === 6 ? 2 : 3); const x = Math.cos(a) * r * 0.72, y = Math.sin(a) * r * 0.72; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
      ctx.restore();
    }
    ctx.save(); ctx.lineCap = "round";
    for (const L of lines) {
      const [ax, ay] = P2(L.a.x, L.a.z), [bx, by] = P2(L.b.x, L.b.z), E = ELEMS[L.elem], g = E.glow, hl = L === hoverLine && mode;
      const grow = Math.min(1, (t0 - L.born) * 3), ex = ax + (bx - ax) * grow, ey = ay + (by - ay) * grow;
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = `rgba(${g},${hl ? 0.45 : 0.12})`; ctx.lineWidth = LINE_R * V.k * 0.75; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.stroke();
      if (L.elem === "loi") {
        if (!L.jag.length || t - (L.jagT ?? 0) > 0.13) { L.jagT = t; L.jag = []; const n = Math.max(4, L.len * 1.5 | 0); for (let i = 0; i <= n; i++) L.jag.push((i === 0 || i === n) ? 0 : (Math.random() - 0.5) * 0.35); }
        const nx = -(by - ay), ny = bx - ax, nl = Math.hypot(nx, ny) || 1;
        ctx.strokeStyle = "rgba(225,212,255,0.7)"; ctx.lineWidth = 1.6; ctx.beginPath();
        L.jag.forEach((j, i) => { const f = i / (L.jag.length - 1) * grow; const x = ax + (bx - ax) * f + nx / nl * j * V.k * 0.5, y = ay + (by - ay) * f + ny / nl * j * V.k * 0.5; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
      } else {
        ctx.strokeStyle = L.elem === "hoa" ? `rgba(255,${150 + Math.sin(t * 12 + L.len) * 40 | 0},60,0.75)` : "rgba(200,245,255,0.7)";
        ctx.lineWidth = L.elem === "hoa" ? 2.2 + Math.sin(t * 9) * 0.6 : 1.8; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.stroke();
        if (L.elem === "bang") { ctx.fillStyle = "rgba(220,250,255,0.7)"; const n = L.len / 2.4 | 0; for (let i = 1; i < n; i++) { const f = i / n * grow, x = ax + (bx - ax) * f, y = ay + (by - ay) * f; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 2, y); ctx.lineTo(x, y + 2); ctx.lineTo(x - 2, y); ctx.fill(); } }
      }
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.restore();
    if (mode) for (const n of nodes) { const [x, y] = P2(n.x, n.z); ctx.strokeStyle = drag?.from === n ? "#fff" : "rgba(255,230,160,0.55)"; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.ellipse(x, y, 1.0 * V.k, 1.0 * V.k * V.gy, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
  }
  // cột trận nhãn (đứng, theo chiều sâu)
  function drawNode(ctx, n, t) {
    const [x, y] = P2(n.x, n.z), s = V.k / 72, ls = lines.filter((L) => L.a === n || L.b === n);
    const col = ls.length ? ELEMS[ls[ls.length - 1].elem] : null;
    { ctx.save(); ctx.globalCompositeOperation = "lighter"; const pool = ctx.createRadialGradient(x, y, 0, x, y, 70 * s); pool.addColorStop(0, `rgba(${col ? col.glow : "216,196,154"},0.22)`); pool.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = pool; ctx.beginPath(); ctx.ellipse(x, y, 70 * s, 32 * s, 0, 0, 7); ctx.fill(); ctx.restore(); }   // quầng sáng nến hắt xuống đất
    ctx.fillStyle = "#393b40"; ctx.beginPath(); ctx.ellipse(x, y, 22 * s, 9 * s, 0, 0, 7); ctx.fill();
    const g = ctx.createLinearGradient(x - 10 * s, 0, x + 10 * s, 0); g.addColorStop(0, "#43454b"); g.addColorStop(0.5, "#878990"); g.addColorStop(1, "#323439");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 11 * s, y - 2 * s); ctx.lineTo(x - 7 * s, y - 62 * s); ctx.lineTo(x, y - 72 * s); ctx.lineTo(x + 7 * s, y - 62 * s); ctx.lineTo(x + 11 * s, y - 2 * s); ctx.fill();
    const bob = Math.sin(t * 2.5 + n.id) * 3 * s, cy = y - 88 * s + bob, glow = col ? col.glow : "216,196,154";
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const gr = ctx.createRadialGradient(x, cy, 0, x, cy, 26 * s); gr.addColorStop(0, `rgba(${glow},${col ? 0.8 : 0.35})`); gr.addColorStop(1, `rgba(${glow},0)`); ctx.fillStyle = gr; ctx.fillRect(x - 26 * s, cy - 26 * s, 52 * s, 52 * s);
    ctx.fillStyle = col ? col.col : "#d8c49a"; ctx.beginPath(); ctx.moveTo(x, cy - 10 * s); ctx.lineTo(x + 6 * s, cy); ctx.lineTo(x, cy + 10 * s); ctx.lineTo(x - 6 * s, cy); ctx.fill();
    ctx.restore();
  }
  function drawTop(ctx, t) {
    if (!mode) return;
    if (drag) {
      const a = drag.from, tgt = nodeAt(cur.x, cur.z), b = tgt ?? cur, [ax, ay] = P2(a.x, a.z), [bx, by] = P2(b.x, b.z);
      const len = Math.hypot(a.x - b.x, a.z - b.z), c = tgt ? costOf(a, tgt) : Math.max(2, ELEMS[elem].cost + Math.floor(len / 4) + (st.fmCost ?? 0));
      const ok = len <= MAXLEN && st.stone >= c && tgt !== a && !(tgt && lineOf(a, tgt));
      ctx.strokeStyle = ok ? ELEMS[elem].col : "#ff3030"; ctx.lineWidth = 3; ctx.setLineDash([10, 6]); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = "bold 15px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = "#000";
      const txt = `${ELEMS[elem].vi} · ${len.toFixed(1)} m · ${c} 💎${len > MAXLEN ? " · dài quá" : st.stone < c ? " · thiếu" : ""}`;
      ctx.strokeText(txt, (ax + bx) / 2, (ay + by) / 2 - 12); ctx.fillStyle = ok ? "#fff" : "#ff8080"; ctx.fillText(txt, (ax + bx) / 2, (ay + by) / 2 - 12);
    }
  }

  // ---- phản ứng chiêu ----
  function onSkill(kind, x, z) {
    if (kind === "r") {
      const P = polys.find((p) => inPoly(x, z, p.pts)); if (!P) return;
      const ins = near(P.cx, P.cz, P.R + 0.5, []).filter((m) => inPoly(m.x, m.z, P.pts)), k = P.k;
      banner("TRẬN BẠO", `${ELEMS[P.elem].vi} trận bùng nổ · ${ins.length} quái trong vùng`, 1.6); st.reactions = (st.reactions ?? 0) + 1;
      fx.flash(ELEMS[P.elem].col, 0.35); fx.shake(18); fx.ring(P.cx, P.cz, P.R * 1.1, `rgba(${ELEMS[P.elem].glow},`, 0.7, 10);
      if (P.elem === "hoa" || P.elem === "hon") for (const m of ins) { damage(m, 60 * k, { elem: "hoa", kb: 4, fromX: P.cx, fromZ: P.cz }); m.burn = 18; m.burnT = 4; fx.sparks(m.x, m.z, 0.5, 6, "#ff8030"); fx.decalScorch(m.x, m.z, 1); }
      if (P.elem === "loi" || P.elem === "hon") for (let i = 0; i < 6 * k; i++) setTimeout(() => { const live = ins.filter((m) => !m.dead); if (live.length) strike(live[Math.random() * live.length | 0], 50 * k); }, i * 90);
      if (P.elem === "bang" || P.elem === "hon") for (const m of ins) { m.frozen = Math.max(m.frozen, 2.5); fx.shards(m.x, m.z, 6); damage(m, 25 * k, { elem: "bang", canCrit: false }); }
      sfx.play("explosion", { x: P.cx, z: P.cz });
    } else if (kind === "q") {
      const L = lines.find((L) => segDist(x, z, L.a.x, L.a.z, L.b.x, L.b.z) < 1.4); if (!L) return;
      const mx = (L.a.x + L.b.x) / 2, mz = (L.a.z + L.b.z) / 2, on = near(mx, mz, L.len / 2 + 2, []).filter((m) => segDist(m.x, m.z, L.a.x, L.a.z, L.b.x, L.b.z) < 2.2);
      banner("Trận Mạch Bùng", `đường ${ELEMS[L.elem].vi} bùng gấp 3`, 1.2); st.reactions = (st.reactions ?? 0) + 1;
      for (const m of on) {
        if (L.elem === "hoa") { damage(m, 30, { elem: "hoa" }); m.burn = 20; m.burnT = 3; fx.sparks(m.x, m.z, 0.4, 5, "#ff7a2a"); }
        else if (L.elem === "loi") { fx.bolt(x, z, 1.5, m.x, m.z, 1, "#e6dcff", 0.25, 3); damage(m, 36, { elem: "loi", stun: 0.6 }); }
        else { m.frozen = Math.max(m.frozen, 1.8); fx.shards(m.x, m.z, 4); }
      }
      fx.ring(mx, mz, L.len / 2, `rgba(${ELEMS[L.elem].glow},`, 0.5, 6);
    }
  }
  function moonReact(el, m, s) {
    if (el === "loi") chain(m, 3, 25);
    else if (el === "hoa") { fx.ring(m.x, m.z, 1.8, "rgba(255,120,40,", 0.3, 5); fx.sparks(m.x, m.z, 0.8, 10, "#ff8a30"); for (const o of near(m.x, m.z, 1.8, [])) if (o !== m) { damage(o, 20, { elem: "hoa", canCrit: false, kb: 2, fromX: m.x, fromZ: m.z }); o.burn = Math.max(o.burn, 10); o.burnT = 2.5; } m.burn = Math.max(m.burn, 12); m.burnT = 3; }
    else if (el === "bang") { m.frozen = Math.max(m.frozen, 1.2); fx.shards(m.x, m.z, 5); }
  }

  const api = {
    nodes, lines, polys, applyElem, onSkill, moonReact,
    get mode() { return mode; },
    get hoverNode() { return mode ? nodeAt(cur.x, cur.z) : null; },
    get elemCol() { return ELEMS[elem].col; },
    toggle() { mode = !mode; drag = null; sfx.play("click"); },
    pick(el) { elem = el; if (!mode) mode = true; sfx.play("click"); },
    move(x, z) { cur = { x, z }; hoverLine = null; if (mode && !drag) { let bd = 0.8; for (const L of lines) { const d = segDist(x, z, L.a.x, L.a.z, L.b.x, L.b.z); if (d < bd) { bd = d; hoverLine = L; } } } },
    down(x, z, btn) {
      cur = { x, z };
      if (btn === 2) { api.move(x, z); if (hoverLine) removeLine(hoverLine); return; }
      const n = nodeAt(x, z); if (n) drag = { from: n }; else sfx.play("deny");
    },
    up(x, z) {
      if (!drag) return; const n = nodeAt(x, z), from = drag.from; drag = null;
      if (!n || n === from) return;
      const err = addLine(from, n); if (err) { banner("Không nối được", err, 1.2); sfx.play("deny"); }
    },
    lineCross(x0, z0, x1, z1) { for (const L of lines) if (segCross(x0, z0, x1, z1, L.a.x, L.a.z, L.b.x, L.b.z) || segDist(x1, z1, L.a.x, L.a.z, L.b.x, L.b.z) < 0.3) return L.elem; return null; },
    heroBuff() { return heroPoly ? heroPoly.elem : null; },
    inZone(x, z) { return polys.some((P) => inPoly(x, z, P.pts)); },
    zoneOf(x, z) { return polys.find((P) => inPoly(x, z, P.pts)) ?? null; },
    onKill(m) { if (polys.some((P) => inPoly(m.x, m.z, P.pts)) && Math.random() < 0.35) st.stone += 1; },
    update, drawGround, drawTop,
    drawables() { return nodes.map((n) => ({ z: n.z, draw: (ctx, t) => drawNode(ctx, n, t) })); },
    hudHtml() {
      if (!mode) return `<span class="k">F</span> Trận pháp${heroPoly ? ` · <b style="color:${ELEMS[heroPoly.elem].col}">Trận Ấn ${ELEMS[heroPoly.elem].vi}</b>` : ""}`;
      return Object.entries(ELEMS).filter(([k]) => k !== "hon").map(([k, E]) => `<span class="el ${k === elem ? "on" : ""}" style="--c:${E.col}"><span class="k">${E.key}</span> ${E.vi} <small>${E.cost}💎+</small></span>`).join("")
        + `<div class="tip">Kéo từ trận nhãn này sang trận nhãn khác · chuột phải lên đường: gỡ · 3 đường khép kín = trận vùng · F: thoát</div>`;
    },
    // tự chơi: dựng tam giác Lôi ở vòng trong rồi đường Hoả / Băng chắn khe Bắc
    // quái phá trận nhãn: cắt hết đường trận nối vào n (không hoàn linh thạch) -> số đường bị cắt
    breakLinesAt(n) { const ls = lines.filter((L) => L.a === n || L.b === n); for (const L of ls) lines.splice(lines.indexOf(L), 1); if (ls.length) rebuildPolys(); return ls.length; },
    botBuild() {
      const plan = [[0, 2, "loi"], [2, 4, "loi"], [4, 0, "loi"], [11, 12, "hoa"], [12, 13, "bang"], [1, 3, "hoa"]];
      for (const [i, j, el] of plan) { const a = nodes.find((q) => q.id === i), b = nodes.find((q) => q.id === j); if (!a || !b || lineOf(a, b)) continue; /* trận nhãn có thể đã mất (Linh Mạch Đứt) */ elem = el; const err = addLine(a, b); if (!err) { log("dựng đường trận", el, i, j, "còn", st.stone, "linh thạch"); return true; } return false; }
      return false;
    },
  };
  return api;
}

// HIỆU ỨNG 2D dùng chung: hạt (máu, tia lửa, băng vụn, bụi), số sát thương bay, vòng sóng trên mặt đất, tia sét, vết trên đất (máu, nứt, cháy xém),
//   rung màn hình, chớp màn hình. Toạ độ thế giới (x, z mét trên mặt đất, h mét độ cao) -> V.ts(x, z, h) đổi ra px màn hình.
//   const F = createFx(V, ground)    V: { ts(x,z,h) -> [sx, sy], k (tỉ lệ px / m), gy (hệ số chiều sâu mặt đất) } · ground: { decal(fn(ctx, px, py, s)) }
//   F.blood(x, z, n, dirX, dirZ) · F.sparks(x, z, h, n, col) · F.num(x, z, text, col, big) · F.ring(x, z, r, col, t, w) · F.bolt(x0,z0,h0,x1,z1,h1,col)
//   F.hit(x, z, h, dirX, dirZ, màu "r,g,b", mạnh) chớp sáng hình sao + vệt cắt ngang chỗ trúng đòn
//   F.wave(x, z, r, "r,g,b", t, dày) sóng xung kích trên đất · F.rocks(x, z, n, r) đá vụn bay · F.beam(x, z, "r,g,b", t, rộng m) cột sáng từ trời
//   F.rune(x, z, r, "r,g,b", t) vòng phù văn xoay trên đất (mờ vào, tan ra)
//   F.shake(mạnh) · F.flash(màu, mạnh) · F.update(dt) · F.drawGround(ctx) (vòng, vết dưới chân) · F.drawAir(ctx) (hạt, sét, số) · F.drawScreen(ctx, W, H)
const MAXP = 1400;

export function createFx(V, ground) {
  const P = [], N = [], RINGS = [], BOLTS = [], HITS = [], WAVES = [], BEAMS = [], RUNES = [];
  let shakeA = 0, flashC = null, flashA = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function add(p) { if (P.length >= MAXP) P.shift(); P.push(p); return p; }

  const F = {
    sx: 0, sy: 0,                                   // độ lệch rung hiện tại (px)
    blood(x, z, n = 10, dx = 0, dz = 0, col = "#8a0d12") {
      for (let i = 0; i < n; i++) {
        const sp = rnd(1.5, 5.5), a = Math.random() * Math.PI * 2;
        add({ kind: "blood", x, z, h: rnd(0.7, 1.3), vx: Math.cos(a) * sp * 0.6 + dx * sp, vz: Math.sin(a) * sp * 0.6 + dz * sp, vh: rnd(1, 5), life: 1.5, max: 1.5, size: rnd(1.6, 3.6), col, grav: 14, decal: Math.random() < 0.35 });
      }
    },
    sparks(x, z, h, n = 8, col = "#ffcf70", sp0 = 6) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = rnd(sp0 * 0.4, sp0);
        add({ kind: "spark", x, z, h, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vh: rnd(-1, 4), life: rnd(0.2, 0.45), max: 0.45, size: rnd(1.5, 2.6), col, grav: 6 });
      }
    },
    embers(x, z, n = 3, col = "#ff7a2a", h0 = 0.2) {
      for (let i = 0; i < n; i++) add({ kind: "ember", x: x + rnd(-0.3, 0.3), z: z + rnd(-0.3, 0.3), h: h0 + rnd(0, 0.4), vx: rnd(-0.4, 0.4), vz: rnd(-0.4, 0.4), vh: rnd(0.8, 2.2), life: rnd(0.4, 0.9), max: 0.9, size: rnd(1.5, 3), col, grav: -0.5 });
    },
    shards(x, z, n = 8, col = "#bfe8ff") {
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, sp = rnd(1.5, 4.5);
        add({ kind: "shard", x, z, h: rnd(0.3, 1.2), vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vh: rnd(1, 4), life: rnd(0.4, 0.8), max: 0.8, size: rnd(2, 4), col, grav: 12, rot: Math.random() * 6 }); }
    },
    dustCol: "rgba(90,70,60,",   // 12/12: game đặt theo vùng (tuyết trắng, cát vàng, tro đỏ...)
    dust(x, z, n = 10, r = 1, col = F.dustCol) {
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, sp = rnd(1, 3.5) * r;
        add({ kind: "dust", x, z, h: 0.1, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vh: rnd(0.2, 1), life: rnd(0.5, 0.9), max: 0.9, size: rnd(6, 14), col, grav: 0, drag: 2.5 }); }
    },
    num(x, z, text, col = "#fff", big = false, h = 2) {
      N.push({ x: x + rnd(-0.3, 0.3), z, h, vh: big ? 2.6 : 2, text: String(text), col, size: big ? 26 : 17, life: big ? 1.0 : 0.8, max: big ? 1.0 : 0.8 });
      if (N.length > 120) N.shift();
    },
    ring(x, z, r, col = "rgba(255,80,60,", t = 0.45, w = 5, r0 = 0.2) { RINGS.push({ x, z, r0, r1: r, col, life: t, max: t, w }); },
    bolt(x0, z0, h0, x1, z1, h1, col = "#d9c8ff", t = 0.22, w = 3) {
      const pts = [], n = 9;
      for (let i = 0; i <= n; i++) { const f = i / n, j = i === 0 || i === n ? 0 : 0.45;
        pts.push([x0 + (x1 - x0) * f + rnd(-j, j), z0 + (z1 - z0) * f + rnd(-j, j) * 0.5, h0 + (h1 - h0) * f + rnd(-j, j)]); }
      BOLTS.push({ pts, col, life: t, max: t, w });
    },
    hit(x, z, h, dx, dz, col = "255,92,44", big = false) {
      const L = big ? 0.2 : 0.14;
      HITS.push({ x, z, h, dx, dz, col, big, life: L, max: L, rot: Math.random() * 0.6 - 0.3, tilt: (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.4) });
      if (HITS.length > 40) HITS.shift();
      // tia lửa văng theo hướng chém
      for (let i = 0; i < (big ? 9 : 5); i++) { const a = Math.atan2(dz, dx) + (Math.random() - 0.5) * 1.6, sp = rnd(5, big ? 12 : 9);
        add({ kind: "spark", x, z, h, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vh: rnd(-1, 5), life: rnd(0.15, 0.32), max: 0.32, size: rnd(1.4, 2.4), col: `rgb(${col})`, grav: 9 }); }
    },
    wave(x, z, r, col = "255,90,50", t = 0.5, w = 0.9) { WAVES.push({ x, z, r, col, life: t, max: t, w }); },
    rocks(x, z, n = 10, r = 1) {
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, sp = rnd(1.5, 5) * r;
        add({ kind: "rock", x: x + Math.cos(a) * 0.3, z: z + Math.sin(a) * 0.3, h: 0.1, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vh: rnd(3, 8), life: rnd(0.9, 1.4), max: 1.4, size: rnd(4, 9), col: `rgb(${70 + Math.random() * 25 | 0},${68 + Math.random() * 20 | 0},${74 + Math.random() * 20 | 0})`, grav: 22, rot: Math.random() * 6, vr: rnd(-12, 12), sides: 4 + (Math.random() * 3 | 0) }); }
    },
    beam(x, z, col = "255,60,50", t = 0.55, w = 1.3) { BEAMS.push({ x, z, col, life: t, max: t, w }); },
    rune(x, z, r, col = "255,70,60", t = 1.2) { RUNES.push({ x, z, r, col, life: t, max: t, spin: Math.random() * 6 }); },
    shake(a) { shakeA = Math.min(26, Math.max(shakeA, a)); },
    flash(col, a) { flashC = col; flashA = Math.max(flashA, a); },
    decalBlood(x, z, s = 1) { ground.decal((g, px, py, k) => { const r = s * k * rnd(0.025, 0.06); g.fillStyle = `rgba(${55 + Math.random() * 30 | 0},4,8,${0.3 + Math.random() * 0.25})`;
      g.beginPath(); g.ellipse(px, py, r * rnd(1, 2.2), r * rnd(0.5, 0.9), rnd(-0.4, 0.4), 0, 7); g.fill();
      // 12/12: giọt bắn văng quanh + đốm sáng ướt (máu trông tươi trên nền mới)
      for (let i = 0, n = 2 + Math.random() * 4 | 0; i < n; i++) { const a = Math.random() * 6.3, d = r * rnd(1.4, 3); g.beginPath(); g.ellipse(px + Math.cos(a) * d, py + Math.sin(a) * d * 0.55, r * rnd(0.12, 0.3), r * rnd(0.08, 0.18), a, 0, 7); g.fill(); }
      if (r > 1.5) { g.fillStyle = "rgba(255,120,120,0.18)"; g.beginPath(); g.ellipse(px - r * 0.3, py - r * 0.2, r * 0.4, r * 0.15, 0, 0, 7); g.fill(); } }, x, z); },
    decalPool(x, z, s = 1) { ground.decal((g, px, py, k) => { for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(45,3,6,${0.18 + Math.random() * 0.14})`; g.beginPath(); g.ellipse(px + rnd(-0.3, 0.3) * k * s, py + rnd(-0.15, 0.15) * k * s, rnd(0.2, 0.4) * k * s, rnd(0.1, 0.2) * k * s, rnd(-0.3, 0.3), 0, 7); g.fill(); } }, x, z); },
    decalCrack(x, z, r = 3) { ground.decal((g, px, py, k) => {
      g.strokeStyle = "rgba(20,8,8,0.32)"; g.lineWidth = 1.1;
      for (let i = 0; i < 9; i++) { let a = Math.random() * 6.28, cx = px, cy = py; g.beginPath(); g.moveTo(cx, cy);
        for (let s = 0; s < 5; s++) { a += rnd(-0.5, 0.5); const L = r * k * rnd(0.12, 0.25); cx += Math.cos(a) * L; cy += Math.sin(a) * L * 0.64; g.lineTo(cx, cy); } g.stroke(); }
      g.fillStyle = "rgba(25,10,10,0.35)"; g.beginPath(); g.ellipse(px, py, r * k * 0.35, r * k * 0.22, 0, 0, 7); g.fill(); }, x, z); },
    decalScorch(x, z, r = 1.5) { ground.decal((g, px, py, k) => { const gr = g.createRadialGradient(px, py, 0, px, py, r * k); gr.addColorStop(0, "rgba(15,8,5,0.55)"); gr.addColorStop(1, "rgba(15,8,5,0)");
      g.fillStyle = gr; g.save(); g.translate(px, py); g.scale(1, 0.64); g.translate(-px, -py); g.beginPath(); g.arc(px, py, r * k, 0, 7); g.fill(); g.restore(); }, x, z); },

    update(dt) {
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i]; p.life -= dt;
        if (p.vr) p.rot += p.vr * dt;
        if (p.drag) { const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vh *= d; }
        p.x += p.vx * dt; p.z += p.vz * dt; p.h += p.vh * dt; p.vh -= p.grav * dt;
        if (p.h <= 0 && p.grav > 0) {
          if (p.kind === "blood") { if (p.decal) F.decalBlood(p.x, p.z, p.size * 0.6); P.splice(i, 1); continue; }
          p.h = 0; p.vh *= -0.3; p.vx *= 0.5; p.vz *= 0.5; if (p.vr) p.vr *= 0.4;
        }
        if (p.life <= 0) P.splice(i, 1);
      }
      for (let i = N.length - 1; i >= 0; i--) { const n = N[i]; n.life -= dt; n.h += n.vh * dt; n.vh *= Math.exp(-3 * dt); if (n.life <= 0) N.splice(i, 1); }
      for (let i = RINGS.length - 1; i >= 0; i--) if ((RINGS[i].life -= dt) <= 0) RINGS.splice(i, 1);
      for (let i = BOLTS.length - 1; i >= 0; i--) if ((BOLTS[i].life -= dt) <= 0) BOLTS.splice(i, 1);
      for (let i = HITS.length - 1; i >= 0; i--) if ((HITS[i].life -= dt) <= 0) HITS.splice(i, 1);
      for (const A of [WAVES, BEAMS, RUNES]) for (let i = A.length - 1; i >= 0; i--) if ((A[i].life -= dt) <= 0) A.splice(i, 1);
      shakeA *= Math.exp(-9 * dt); if (shakeA < 0.3) shakeA = 0;
      F.sx = (Math.random() * 2 - 1) * shakeA; F.sy = (Math.random() * 2 - 1) * shakeA * 0.7;
      flashA = Math.max(0, flashA - dt * 3.5);
    },
    drawGround(ctx) {
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for (const q of RUNES) {   // vòng phù văn: 2 vòng + 12 ký hiệu + ngôi sao 6 cánh, mờ vào 15% đầu, tan 35% cuối
        const f = 1 - q.life / q.max, a = Math.min(1, f / 0.15) * Math.min(1, q.life / q.max / 0.35), [x, y] = V.ts(q.x, q.z, 0), R = q.r * V.k * (0.85 + 0.15 * Math.min(1, f / 0.15)), rot = q.spin + f * 1.4;
        ctx.save(); ctx.translate(x, y); ctx.scale(1, V.gy); ctx.strokeStyle = `rgba(${q.col},${0.85 * a})`; ctx.fillStyle = `rgba(${q.col},${0.85 * a})`;
        ctx.lineWidth = 9; ctx.strokeStyle = `rgba(${q.col},${0.25 * a})`; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke();
        ctx.strokeStyle = `rgba(${q.col},${0.85 * a})`; ctx.lineWidth = 3; ctx.stroke();
        ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R * 0.84, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, R * 0.42, 0, 7); ctx.stroke();
        ctx.beginPath(); for (let i = 0; i < 6; i++) { const b = rot + i * Math.PI / 3, c = b + 2 * Math.PI / 3; ctx.moveTo(Math.cos(b) * R * 0.84, Math.sin(b) * R * 0.84); ctx.lineTo(Math.cos(c) * R * 0.84, Math.sin(c) * R * 0.84); } ctx.stroke();
        for (let i = 0; i < 12; i++) { const b = -rot * 0.7 + i * Math.PI / 6; ctx.save(); ctx.translate(Math.cos(b) * R * 0.92, Math.sin(b) * R * 0.92); ctx.rotate(b + Math.PI / 2);
          ctx.fillRect(-R * 0.035, -R * 0.05, R * 0.07, R * 0.018); ctx.fillRect(-R * 0.008, -R * 0.05, R * 0.016, R * 0.1); if (i % 2) ctx.fillRect(-R * 0.03, R * 0.03, R * 0.06, R * 0.016); ctx.restore(); }
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, `rgba(${q.col},${0.28 * a})`); g.addColorStop(1, `rgba(${q.col},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
        ctx.restore();
      }
      for (const q of WAVES) {   // sóng: vành sáng dày toả ra, mép ngoài sắc, mép trong mờ
        const f = 1 - q.life / q.max, e = 1 - Math.pow(1 - f, 3), a = Math.pow(1 - f, 1.3), [x, y] = V.ts(q.x, q.z, 0), R = (0.3 + (q.r - 0.3) * e) * V.k, W = Math.min(R * 0.5, q.w * V.k * (1 - f * 0.6));
        ctx.save(); ctx.translate(x, y); ctx.scale(1, V.gy);
        const g = ctx.createRadialGradient(0, 0, R - W, 0, 0, R); g.addColorStop(0, `rgba(${q.col},0)`); g.addColorStop(0.72, `rgba(${q.col},${0.22 * a})`); g.addColorStop(0.94, `rgba(255,236,220,${0.8 * a})`); g.addColorStop(1, `rgba(${q.col},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.arc(0, 0, R - W, 0, 7, true); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      for (const r of RINGS) {
        const f = 1 - r.life / r.max, rr = r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - f, 3)), [x, y] = V.ts(r.x, r.z, 0);
        ctx.strokeStyle = r.col + (1 - f).toFixed(3) + ")"; ctx.lineWidth = r.w * (1 - f * 0.6);
        ctx.beginPath(); ctx.ellipse(x, y, rr * V.k, rr * V.k * V.gy, 0, 0, 7); ctx.stroke();
      }
    },
    drawAir(ctx) {
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for (const b of BOLTS) {
        const a = b.life / b.max; ctx.strokeStyle = b.col; ctx.globalAlpha = a; ctx.lineWidth = b.w * (0.5 + a); ctx.lineJoin = "round";
        ctx.beginPath(); b.pts.forEach(([x, z, h], i) => { const [sx, sy] = V.ts(x, z, h); i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); }); ctx.stroke();
        ctx.globalAlpha = a * 0.35; ctx.lineWidth = b.w * 4; ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.lineCap = "round";
      for (const p of P) {
        if (p.kind === "blood" || p.kind === "dust" || p.kind === "shard" || p.kind === "rock") continue;
        const [x, y] = V.ts(p.x, p.z, p.h), a = Math.max(0, p.life / p.max), s = p.size * (V.k / 72);
        if (p.kind === "spark") {   // vệt dài theo hướng bay, đuôi = vị trí 0,035 s trước
          const [x0, y0] = V.ts(p.x - p.vx * 0.035, p.z - p.vz * 0.035, p.h - p.vh * 0.035);
          ctx.globalAlpha = a; ctx.strokeStyle = p.col; ctx.lineWidth = s * 1.1; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke();
          ctx.globalAlpha = a * 0.9; ctx.strokeStyle = "#fff6ea"; ctx.lineWidth = s * 0.45; ctx.stroke();
        } else { ctx.globalAlpha = a * 0.18; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(x, y, s * 1.2, 0, 7); ctx.fill(); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, s * 0.45, 0, 7); ctx.fill(); }
      }
      for (const q of BEAMS) {   // cột sáng từ trời xuống, hẹp dần rồi tắt; quầng sáng ở chân cột
        const f = 1 - q.life / q.max, a = f < 0.1 ? f / 0.1 : Math.pow(1 - (f - 0.1) / 0.9, 1.5), [x, y] = V.ts(q.x, q.z, 0), w = q.w * V.k * (f < 0.1 ? 0.4 + 6 * f : 1 - (f - 0.1) * 0.8) / 2;
        ctx.globalAlpha = 1;
        const g = ctx.createLinearGradient(x - w * 2.2, 0, x + w * 2.2, 0); g.addColorStop(0, `rgba(${q.col},0)`); g.addColorStop(0.3, `rgba(${q.col},${0.45 * a})`); g.addColorStop(0.5, `rgba(255,244,232,${a})`); g.addColorStop(0.7, `rgba(${q.col},${0.45 * a})`); g.addColorStop(1, `rgba(${q.col},0)`);
        ctx.fillStyle = g; ctx.fillRect(x - w * 2.2, -50, w * 4.4, y + 50);
        const r = V.k * q.w * 1.6, gg = ctx.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, `rgba(255,240,225,${0.9 * a})`); gg.addColorStop(0.35, `rgba(${q.col},${0.5 * a})`); gg.addColorStop(1, `rgba(${q.col},0)`);
        ctx.fillStyle = gg; ctx.save(); ctx.translate(x, y); ctx.scale(1, V.gy); ctx.translate(-x, -y); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
      }
      // chỗ trúng đòn: quầng + sao 4 cánh + vệt cắt ngang người
      for (const q of HITS) {
        const f = 1 - q.life / q.max, a = 1 - f, [x, y] = V.ts(q.x, q.z, q.h), k = V.k * (q.big ? 1.25 : 1);
        const g = ctx.createRadialGradient(x, y, 0, x, y, k * 0.7); g.addColorStop(0, `rgba(255,250,240,${0.6 * a})`); g.addColorStop(0.3, `rgba(${q.col},${0.38 * a})`); g.addColorStop(1, `rgba(${q.col},0)`);
        ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, k * 0.7, 0, 7); ctx.fill();
        const r = k * (0.35 + f * 0.5), th = k * 0.045 * a;
        ctx.save(); ctx.translate(x, y); ctx.rotate(q.rot); ctx.fillStyle = `rgba(255,248,236,${a})`;
        ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(0, -th); ctx.lineTo(r, 0); ctx.lineTo(0, th); ctx.moveTo(0, -r * 0.6); ctx.lineTo(th, 0); ctx.lineTo(0, r * 0.6); ctx.lineTo(-th, 0); ctx.fill();
        // vệt cắt: vuông góc hướng chém, nghiêng ngẫu nhiên, dài ra rồi mảnh dần
        const sa = Math.atan2(q.dz * 0.64, q.dx) + Math.PI / 2 + q.tilt, len = k * (0.36 + Math.min(1, f * 4) * 0.3), w = k * 0.07 * Math.pow(a, 0.7);
        ctx.rotate(sa - q.rot);
        ctx.fillStyle = `rgba(${q.col},${0.75 * a})`; ctx.beginPath(); ctx.moveTo(-len, 0); ctx.quadraticCurveTo(0, -w * 2.2, len, 0); ctx.quadraticCurveTo(0, w * 2.2, -len, 0); ctx.fill();
        ctx.fillStyle = `rgba(255,250,244,${a})`; ctx.beginPath(); ctx.moveTo(-len * 0.9, 0); ctx.quadraticCurveTo(0, -w * 0.8, len * 0.9, 0); ctx.quadraticCurveTo(0, w * 0.8, -len * 0.9, 0); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      for (const p of P) {
        if (p.kind === "rock") { const [x, y] = V.ts(p.x, p.z, p.h), s = p.size * (V.k / 72), a = Math.min(1, p.life / 0.3);
          ctx.globalAlpha = a; ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.beginPath();
          for (let i = 0; i < p.sides; i++) { const b = i / p.sides * Math.PI * 2, rr = s * (0.7 + ((i * 7) % 3) * 0.15); ctx.lineTo(Math.cos(b) * rr, Math.sin(b) * rr * 0.8); } ctx.fill();
          ctx.fillStyle = "rgba(170,170,178,0.6)"; ctx.fillRect(-s * 0.5, -s * 0.6, s * 0.8, s * 0.22); ctx.restore(); ctx.globalAlpha = 1; continue; }
        if (p.kind !== "blood" && p.kind !== "dust" && p.kind !== "shard") continue;
        const [x, y] = V.ts(p.x, p.z, p.h), a = Math.max(0, p.life / p.max), s = p.size * (V.k / 72);
        if (p.kind === "dust") { ctx.fillStyle = p.col + (a * 0.35).toFixed(3) + ")"; ctx.beginPath(); ctx.arc(x, y, s * (1.6 - a * 0.6), 0, 7); ctx.fill(); }
        else if (p.kind === "shard") { ctx.globalAlpha = a; ctx.fillStyle = p.col; ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot + p.life * 8); ctx.fillRect(-s / 2, -s, s, s * 2); ctx.restore(); ctx.globalAlpha = 1; }
        else {   // máu: giọt dài theo hướng bay, đầu tròn
          const [x0, y0] = V.ts(p.x - p.vx * 0.03, p.z - p.vz * 0.03, p.h - p.vh * 0.03);
          ctx.strokeStyle = p.col; ctx.lineWidth = s * 0.9; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke();
          ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(x, y, s * 0.6, 0, 7); ctx.fill();
        }
      }
      ctx.textAlign = "center"; ctx.lineJoin = "round";
      for (const n of N) {
        const [x, y] = V.ts(n.x, n.z, n.h), a = Math.min(1, n.life / n.max * 2), pop = 1 + Math.max(0, (n.life / n.max - 0.8)) * 2.5;
        ctx.globalAlpha = a; ctx.font = `900 ${Math.round(n.size * pop)}px "Segoe UI", sans-serif`;
        ctx.lineWidth = 4; ctx.strokeStyle = "rgba(10,0,0,0.85)"; ctx.strokeText(n.text, x, y); ctx.fillStyle = n.col; ctx.fillText(n.text, x, y);
      }
      ctx.globalAlpha = 1;
    },
    drawScreen(ctx, W, H) {
      if (flashA > 0 && flashC) { ctx.fillStyle = flashC; ctx.globalAlpha = Math.min(0.6, flashA); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    },
    get count() { return P.length + HITS.length + WAVES.length + BEAMS.length + RUNES.length; },
  };
  return F;
}

// CÔNG TRÌNH ĐẶT Ô (kế hoạch mục 10, bước 2): bấm ô đá dọc đường -> dựng tháp, nâng tầng 1..10, bán lại 60 %.
//   Mỗi tầng: sát thương x1,17, nhanh hơn, xa hơn; tầng 1 / 3 / 5 / 7 / 10 mở kỹ năng mới. Tất cả tự bắn quái gần bia nhất trong tầm.
//   Quái do công trình hạ: linh thạch vào thẳng túi (không rơi xuống đất).
//   const CT = initThanhTri({ V, map, st, mobs, near, damage, fx, sfx, banner, log })
//   CT.update(dt) · CT.drawGround(ctx, t) · CT.drawables() -> [{ z, draw }] · CT.drawAir(ctx, t) · CT.click(sx, sy, wx, wz) -> true nếu đã xử lý
//   CT.hover(sx, sy, wx, wz) · CT.isOpen() · CT.close() · CT.botBuild() · CT.list (các tháp đã dựng)

import { dirOf } from "./sprites.js";

export const MAXT = 10;
const G = 1.12;   // mỗi tầng mạnh thêm 12 % (05/12: công trình yếu đi nhưng rẻ hơn)
export const TOWERS = {
  cung: {
    vi: "Tháp Cung", icon: "🏹", cost: 9, col: "#d8b070", desc: "bắn tên nhanh, xa - mỗi lần 1 mục tiêu",
    stat: (t) => ({ dmg: 8 * G ** (t - 1), rate: 1.1 * (1 + 0.05 * (t - 1)), range: 9 + 0.3 * (t - 1) }),
    rows: [["⚔", "Sát thương", "dmg", 0], ["⏱", "", "rate", 2, "/giây"], ["◎", "Tầm", "range", 1, " m"]],
    skills: { 1: ["Đơn Tiễn", "bắn 1 tên"], 3: ["Song Tiễn", "bắn 2 mục tiêu cùng lúc"], 5: ["Hoả Tiễn", "tên cháy: thiêu quái 3 giây"], 7: ["Xuyên Tiễn", "tên xuyên qua cả hàng quái phía sau"], 10: ["Vạn Tiễn", "mỗi 8 giây mưa tên xuống chỗ quái đông nhất"] },
  },
  phap: {
    vi: "Tháp Pháp", icon: "🔥", cost: 11, col: "#ff7a3a", desc: "cầu lửa nổ lan - trị quái đông",
    stat: (t) => ({ dmg: 17 * G ** (t - 1), rate: 0.45 * (1 + 0.04 * (t - 1)), range: 8 + 0.3 * (t - 1), splash: (1.6 + 0.08 * (t - 1)) * (t >= 3 ? 1.4 : 1) }),
    rows: [["⚔", "Sát thương", "dmg", 0], ["⏱", "", "rate", 2, "/giây"], ["◎", "Tầm", "range", 1, " m"], ["✸", "Nổ", "splash", 1, " m"]],
    skills: { 1: ["Hoả Cầu", "cầu lửa nổ lan"], 3: ["Bạo Hoả", "vùng nổ to hơn 40 %"], 5: ["Thiêu Địa", "chỗ nổ cháy tiếp 3 giây"], 7: ["Lôi Liên", "mỗi lần nổ phóng sét sang 3 quái gần"], 10: ["Thiên Hoả", "mỗi 10 giây thiên thạch rơi: nổ lớn + choáng"] },
  },
  kiem: {
    vi: "Trại Kiếm", icon: "⚔", cost: 10, col: "#8ab0ff", unit: "kiem", desc: "lính kiếm ra chặn quái giữa đường",
    stat: (t) => ({ dmg: 7 * G ** (t - 1), hp: 100 * G ** (t - 1), n: t >= 10 ? 5 : t >= 7 ? 4 : 3, range: 3.4 }),
    rows: [["⚔", "Sát thương", "dmg", 0], ["❤", "Máu lính", "hp", 0], ["👥", "Số lính", "n", 0]],
    skills: { 1: ["Kiếm Vệ", "3 lính kiếm chặn quái, chết thì 10 giây sau ra lại"], 3: ["Thiết Thuẫn", "khiên: lính chịu ít hơn 35 % sát thương"], 5: ["Toàn Phong Trảm", "mỗi 6 giây chém xoáy quanh 2 m"], 7: ["Tứ Vệ", "thêm lính thứ 4; đứng nghỉ hồi 4 % máu mỗi giây"], 10: ["Thống Lĩnh", "thêm tướng lĩnh: máu x3, chém x2, gầm choáng quái quanh 1 giây"] },
  },
  cungthu: {
    vi: "Doanh Trại Cung", icon: "🎯", cost: 10, col: "#a8e070", unit: "cung", desc: "cung thủ đứng ở cờ, bắn được cả quái bay",
    stat: (t) => ({ dmg: 5 * G ** (t - 1), hp: 70 * G ** (t - 1), rate: 0.8 * (1 + 0.04 * (t - 1)) * (t >= 3 ? 1.35 : 1), range: 7 + 0.2 * (t - 1), n: 3 }),
    rows: [["⚔", "Sát thương", "dmg", 0], ["⏱", "", "rate", 2, "/giây"], ["◎", "Tầm", "range", 1, " m"], ["❤", "Máu", "hp", 0]],
    skills: { 1: ["Cung Vệ", "3 cung thủ bắn từ cờ tập hợp"], 3: ["Liên Xạ", "bắn nhanh hơn 35 %"], 5: ["Độc Tiễn", "tên độc: rút máu 4 giây, chậm 20 %"], 7: ["Nảy Tiễn", "tên trúng nảy sang 1 quái gần"], 10: ["Thần Tiễn", "mỗi 6 giây 1 mũi thần tiễn x5 sát thương, xuyên cả hàng"] },
  },
  bang: {
    vi: "Trận Đài Băng", icon: "❄", cost: 10, col: "#8fe0ff", desc: "toả hàn khí làm chậm quái quanh đài",
    stat: (t) => ({ dmg: 3.5 * G ** (t - 1), rate: 1 / 1.6, range: (3.2 + 0.12 * (t - 1)) * (t >= 5 ? 1.35 : 1), slow: 0.3 + 0.02 * (t - 1) }),
    rows: [["⚔", "Sát thương", "dmg", 0], ["🐌", "Chậm", "slow", "%"], ["◎", "Vùng", "range", 1, " m"]],
    skills: { 1: ["Hàn Khí", "mỗi 1,6 giây làm chậm quái trong vùng"], 3: ["Băng Kết", "25 % đóng băng quái 1 giây"], 5: ["Hàn Vực", "vùng to hơn 35 %"], 7: ["Phá Giáp", "quái trong vùng chịu thêm 20 % sát thương"], 10: ["Băng Phong", "mỗi 12 giây bão tuyết: đóng băng cả vùng 2 giây"] },
  },
  lo: {
    vi: "Lò Linh Thạch", icon: "⛲", cost: 14, col: "#8ff0ff", desc: "không đánh, tự sinh linh thạch",
    stat: (t) => ({ gen: (0.8 + 0.25 * (t - 1)) * (t >= 10 ? 2 : t >= 3 ? 1.5 : 1), range: 6 }),
    rows: [["💎", "Mỗi 10 s", "gen", 1], ["◎", "Vùng", "range", 0, " m"]],
    skills: { 1: ["Tụ Linh", "mỗi 10 giây sinh linh thạch"], 3: ["Linh Mạch", "sản lượng x1,5"], 5: ["Hút Hồn", "quái chết trong 6 m: +1 linh thạch"], 7: ["Linh Áp", "tháp trong 6 m bắn nhanh hơn 10 %"], 10: ["Tụ Bảo", "sản lượng x2; tháp trong 6 m nhanh hơn 25 %"] },
  },
};
// giá nâng từ tầng t lên t+1
export const upCost = (type, t) => Math.round(TOWERS[type].cost * 3.2 * 1.32 ** (t - 1));   // 05/12: nâng tầng đắt (gấp 4 lần bản trước), tầng cao đắt nhanh;
const REFUND = 0.6;

const OFF = [[-0.2, -0.75], [-0.2, 0.75], [0.55, 0], [-0.95, 0], [1.1, 0]];   // chỗ đứng quanh cờ (ô cuối: tướng lĩnh)
const RALLY_R = 7;   // cờ tập hợp cắm được trong 7 m quanh trại

export function initThanhTri({ V, map, st, mobs, near, damage, fx, sfx, banner, log, drawUnit }) {
  const list = [], shots = [], fires = [], rains = [], falls = [], units = [], poisons = [];
  let sel = null, hov = null, menuT = 0, rallyMode = false;
  const _n = [];

  // ---------- bắn ----------
  const alive = (m) => m && !m.dead && !m.def.passive && m.state !== "spawn";
  // mục tiêu: quái trong tầm, ưu tiên con gần bia nhất (x nhỏ nhất)
  function targets(tw, r, n) {
    const a = near(tw.x, tw.z, r, _n).filter((m) => alive(m) && Math.hypot(m.x - tw.x, m.z - tw.z) <= r);
    a.sort((p, q) => p.x - q.x); return a.slice(0, n);
  }
  function densest(tw, r) {   // quái có nhiều con quanh 3 m nhất (cho mưa tên / thiên thạch)
    let best = null, bn = 0; for (const m of near(tw.x, tw.z, r, [])) { if (!alive(m)) continue; const c = near(m.x, m.z, 3, _n).filter(alive).length; if (c > bn) { bn = c; best = m; } } return best;
  }
  const hit = (m, v, o = {}) => damage(m, v, { canCrit: false, noFlinch: true, blood: false, src: "ct", ...o });

  function fire(tw, dt) {
    const S = TOWERS[tw.type].stat(tw.t), t = tw.t;
    tw.cd -= dt;
    if (tw.type === "kiem" || tw.type === "cungthu") return;   // trại: lính tự đánh (updateUnits)
    if (tw.type === "lo") { tw.acc = (tw.acc ?? 0) + S.gen * dt / 10;
      if (tw.acc >= 1) { const n = Math.floor(tw.acc); tw.acc -= n; st.stone += n; tw.flash = 0.6; if (!quiet) fx.num(tw.x, tw.z, "+" + n + " 💎", "#8ff0ff", false, 3.2); } return; }
    if (tw.type === "bang") {
      if (t >= 10 && (tw.sk -= dt) <= 0) { tw.sk = 12; const hs = targets(tw, S.range, 99); if (hs.length) {   // Băng Phong
        fx.ring(tw.x, tw.z, S.range, "rgba(200,240,255,", 0.7, 9); fx.dust(tw.x, tw.z, 20, S.range * 0.6, "rgba(225,240,255,"); sfx?.play("whirl", { x: tw.x, z: tw.z });
        for (const m of hs) { m.frozen = Math.max(m.frozen, 2); hit(m, S.dmg * 3, { elem: "bang" }); } } else tw.sk = 1; }
      if (tw.cd > 0) return; tw.cd = 1 / (S.rate * (tw.haste ?? 1));
      const hs = targets(tw, S.range, 99); tw.pulse = 1; if (!hs.length) return;
      fx.ring(tw.x, tw.z, S.range, "rgba(150,220,255,", 0.45, 3);
      for (const m of hs) { m.slow = Math.max(m.slow, S.slow); m.slowT = Math.max(m.slowT, 1.8); if (t >= 7) m.chill = 1.8;
        if (t >= 3 && Math.random() < 0.25) { m.frozen = Math.max(m.frozen, 1); fx.sparks(m.x, m.z, 0.8, 5, "#c8f0ff", 3); }
        hit(m, S.dmg, { elem: "bang", quiet: true }); }
      return; }
    if (tw.type === "cung") {
      if (t >= 10 && (tw.sk -= dt) <= 0) { const m = densest(tw, S.range + 2); if (m) { tw.sk = 8; rains.push({ x: m.x, z: m.z, t: 0, d: 0, dmg: S.dmg * 0.9 }); sfx?.play("swish", { x: m.x, z: m.z }); } else tw.sk = 0.5; }
      if (tw.cd > 0) return;
      const T = targets(tw, S.range, t >= 3 ? 2 : 1); if (!T.length) return;
      tw.cd = 1 / (S.rate * (tw.haste ?? 1));
      for (const m of T) shots.push({ kind: "arrow", x: tw.x, z: tw.z, h: 3.1, sx: tw.x, sz: tw.z, m, dmg: S.dmg, fire: t >= 5, pierce: t >= 7 });
      tw.aim = Math.atan2(T[0].z - tw.z, T[0].x - tw.x); sfx?.play("swish", { x: tw.x, z: tw.z });
    } else {
      if (t >= 10 && (tw.sk -= dt) <= 0) { const m = densest(tw, S.range + 3); if (m) { tw.sk = 10; falls.push({ x: m.x, z: m.z, t: 0, T: 0.8, dmg: S.dmg * 4 }); } else tw.sk = 0.5; }
      if (tw.cd > 0) return;
      const m = targets(tw, S.range, 1)[0]; if (!m) return;
      tw.cd = 1 / (S.rate * (tw.haste ?? 1));
      const lead = 0.5, tx = m.x - (m.def.speed ?? 1) * lead * 0.8, tz = m.z, d = Math.hypot(tx - tw.x, tz - tw.z);   // nhắm trước 1 chút (quái đi sang trái)
      shots.push({ kind: "fireball", x0: tw.x, z0: tw.z, tx, tz, t: 0, T: Math.max(0.35, d / 13), dmg: S.dmg, splash: S.splash, burnGround: t >= 5, chain: t >= 7 });
      sfx?.play("fire", { x: tw.x, z: tw.z });
    }
  }
  function boom(s) {   // cầu lửa chạm đất
    fx.ring(s.tx, s.tz, s.splash, "rgba(255,130,50,", 0.35, 5); fx.sparks(s.tx, s.tz, 0.4, 12, "#ffb050", 6); fx.dust(s.tx, s.tz, 6, s.splash * 0.5, "rgba(60,50,50,");
    sfx?.play("explosion", { x: s.tx, z: s.tz });
    const hits = near(s.tx, s.tz, s.splash, []).filter((m) => alive(m) && Math.hypot(m.x - s.tx, m.z - s.tz) <= s.splash);
    for (const m of hits) hit(m, s.dmg * (1 - 0.4 * Math.hypot(m.x - s.tx, m.z - s.tz) / s.splash), { elem: "hoa", fromX: s.tx, fromZ: s.tz, kb: 1 });
    if (s.burnGround) fires.push({ x: s.tx, z: s.tz, r: s.splash * 0.85, t: 3, tick: 0, dmg: s.dmg * 0.2 });
    if (s.chain) { const done = new Set(hits); let from = { x: s.tx, z: s.tz };
      for (let k = 0; k < 3; k++) { const nx = near(from.x, from.z, 5, []).filter((m) => alive(m) && !done.has(m)).sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))[0]; if (!nx) break;
        done.add(nx); fx.bolt(from.x, from.z, 0.8, nx.x, nx.z, 0.9, "#c8b4ff", 0.2, 3); hit(nx, s.dmg * 0.4, { elem: "loi" }); from = nx; }
      if (done.size > hits.length) sfx?.play("thunder", { x: s.tx, z: s.tz }); }
  }

  function update(dt) {
    for (const tw of list) { tw.haste = 1;   // Linh Áp / Tụ Bảo: lò gần làm tháp bắn nhanh hơn
      for (const L of list) if (L.type === "lo" && L.t >= 7 && L !== tw && Math.hypot(L.x - tw.x, L.z - tw.z) <= 6) tw.haste = Math.max(tw.haste, L.t >= 10 ? 1.25 : 1.1); }
    for (const tw of list) { tw.bob += dt; tw.flash = Math.max(0, tw.flash - dt * 2); tw.pulse = Math.max(0, (tw.pulse ?? 0) - dt * 1.5); fire(tw, dt); }
    updateUnits(dt);
    for (let i = poisons.length - 1; i >= 0; i--) { const P = poisons[i]; P.t -= dt; P.acc = (P.acc ?? 0) + P.dps * dt;
      if (P.acc >= 3 && alive(P.m)) { hit(P.m, P.acc, { quiet: true }); P.acc = 0; if (Math.random() < 0.5) fx.sparks(P.m.x, P.m.z, 0.9, 2, "#9ee060", 2); }
      if (P.t <= 0 || P.m.dead) poisons.splice(i, 1); }
    for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i];
      if (s.kind === "arrow") {
        const m = s.m, tx = m.x, tz = m.z, th = 0.9, dx = tx - s.x, dz = tz - s.z, dh = th - s.h, d = Math.hypot(dx, dz, dh), sp = 26 * dt;
        if (d <= sp || m.dead) { shots.splice(i, 1); if (m.dead) continue;
          hit(m, s.dmg * (s.big ? 5 : 1), s.big ? { kb: 2, fromX: s.sx, fromZ: s.sz } : {}); if (s.fire) { m.burn = Math.max(m.burn, s.dmg * 0.45); m.burnT = Math.max(m.burnT, 3); }
          if (s.poison) { poisons.push({ m, dps: s.dmg * 0.35, t: 4 }); m.slow = Math.max(m.slow, 0.2); m.slowT = Math.max(m.slowT, 4); }
          if (s.bounce) { const o = near(tx, tz, 3.5, []).filter((q) => q !== m && alive(q))[0]; if (o) shots.push({ ...s, m: o, x: tx, z: tz, h: 0.9, sx: tx, sz: tz, bounce: false, dmg: s.dmg * 0.7 }); }
          if (s.pierce) { const ux = tx - s.sx, uz = tz - s.sz, L = Math.hypot(ux, uz) || 1, ex = ux / L, ez = uz / L;   // xuyên: trúng cả quái nằm trên đường tên kéo dài thêm 4 m
            for (const o of near(tx, tz, 4.5, [])) { if (o === m || !alive(o)) continue; const px = o.x - tx, pz = o.z - tz, along = px * ex + pz * ez; if (along > 0 && along < 4.5 && Math.abs(px * ez - pz * ex) < 0.7) hit(o, s.dmg * (s.big ? 3 : 0.7)); } }
          continue; }
        s.x += dx / d * sp; s.z += dz / d * sp; s.h += dh / d * sp; s.a = Math.atan2(dz, dx);
      } else { s.t += dt; if (s.t >= s.T) { shots.splice(i, 1); boom(s); } }
    }
    for (let i = fires.length - 1; i >= 0; i--) { const f = fires[i]; f.t -= dt; f.tick -= dt;
      if (f.tick <= 0) { f.tick = 0.5; for (const m of near(f.x, f.z, f.r, [])) if (alive(m) && Math.hypot(m.x - f.x, m.z - f.z) <= f.r) { hit(m, f.dmg, { elem: "hoa", quiet: true }); m.burn = Math.max(m.burn, f.dmg); m.burnT = Math.max(m.burnT, 1); } }
      if (Math.random() < dt * 10) fx.embers(f.x + (Math.random() - 0.5) * f.r, f.z + (Math.random() - 0.5) * f.r * 0.6, 1);
      if (f.t <= 0) fires.splice(i, 1); }
    for (let i = rains.length - 1; i >= 0; i--) { const r = rains[i]; r.t += dt; r.d -= dt;   // Vạn Tiễn: 1,5 s, mỗi 0,08 s 1 mũi tên rơi
      if (r.d <= 0 && r.t < 1.5) { r.d = 0.08; const a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * 3.4, x = r.x + Math.cos(a) * q, z = r.z + Math.sin(a) * q * 0.8;
        falls.push({ x, z, t: 0, T: 0.25, arrow: true, dmg: r.dmg }); }
      if (r.t >= 1.8) rains.splice(i, 1); }
    for (let i = falls.length - 1; i >= 0; i--) { const f = falls[i]; f.t += dt; if (f.t < f.T) continue; falls.splice(i, 1);
      if (f.arrow) { for (const m of near(f.x, f.z, 1.1, [])) if (alive(m) && Math.hypot(m.x - f.x, m.z - f.z) <= 1.1) hit(m, f.dmg, { quiet: true }); fx.dust(f.x, f.z, 2, 0.3, "rgba(200,210,225,"); }
      else {   // Thiên Hoả
        fx.ring(f.x, f.z, 4, "rgba(255,110,40,", 0.5, 8); fx.wave(f.x, f.z, 4, "255,120,50", 0.5); fx.rocks(f.x, f.z, 12, 1); fx.decalScorch(f.x, f.z, 2.4); fx.shake(7); sfx?.play("explosion", { x: f.x, z: f.z });
        for (const m of near(f.x, f.z, 4, [])) if (alive(m) && Math.hypot(m.x - f.x, m.z - f.z) <= 4) hit(m, f.dmg, { elem: "hoa", stun: 1.2, fromX: f.x, fromZ: f.z, kb: 3 }); } }
    if (sel && (menuT -= dt) <= 0) { menuT = 0.3; renderMenu(); }
  }

  // ---------- lính (trại kiếm / doanh trại cung) ----------
  function syncUnits(tw) {
    const T = TOWERS[tw.type]; if (!T.unit) return; const S = T.stat(tw.t);
    tw.units ??= []; const want = S.n;
    while (tw.units.length < want) { const i = tw.units.length, lead = T.unit === "kiem" && i === 4;
      const u = { tw, kind: T.unit, lead, i, x: tw.x, z: tw.z, hp: 1, maxHp: 1, dead: false, rt: 0, cd: Math.random() * 0.5, tgt: null, dir: 0, anim: "dung", at: Math.random(), atk: 0, hurt: 0, wh: 3 + Math.random() * 3, roar: 4 };
      tw.units.push(u); units.push(u); }
    for (const u of tw.units) { const mh = S.hp * (u.lead ? 3 : 1), r = u.maxHp > 1 ? u.hp / u.maxHp : 1; u.maxHp = mh; u.hp = u.dead ? 0 : mh * r; }
  }
  const home = (u) => { const R = u.tw.rally, o = OFF[u.i] ?? [0, 0], sp = u.kind === "cung" ? 1.15 : 1; return [R.x + o[0] * sp, R.z + o[1] * sp]; };
  const step = (u, x, z, sp, dt) => { const dx = x - u.x, dz = z - u.z, d = Math.hypot(dx, dz); if (d < 0.05) return d; const k = Math.min(d, sp * dt) / d; u.x += dx * k; u.z += dz * k; u.dir = dirOf(dx, dz); if (u.anim !== "chay") { u.anim = "chay"; u.at = 0; } u.at += dt; return d; };
  function hurtUnit(u, v) {
    if (!u || u.dead) return; const T = TOWERS[u.tw.type];
    v *= u.kind === "kiem" && u.tw.t >= 3 ? 0.65 : 1; u.hp -= v; u.hurt = 1;
    if (u.hp <= 0) { u.hp = 0; u.dead = true; u.rt = 10; u.tgt = null; fx.blood(u.x, u.z, 10); if (!quiet) fx.num(u.x, u.z, (u.lead ? "Thống lĩnh" : T.unit === "kiem" ? "Lính" : "Cung thủ") + " ngã", "#c8c0b0", false, 2.2); }
  }
  function updateUnits(dt) {
    for (const u of units) {
      u.hurt = Math.max(0, u.hurt - dt * 4); const tw = u.tw, S = TOWERS[tw.type].stat(tw.t), [hx, hz] = home(u);
      if (u.dead) { if ((u.rt -= dt) <= 0) { u.dead = false; u.hp = u.maxHp; u.x = tw.x; u.z = tw.z * 0.8; fx.ring(u.x, u.z, 0.8, "rgba(200,220,255,", 0.3, 3); } continue; }
      u.cd -= dt;
      if (u.atk > 0) { u.atk -= dt; u.at += dt * 1.7;
        if (!u.hitDone && u.atk < u.atk0 * 0.55) { u.hitDone = true; const m = u.tgt;
          if (u.kind === "kiem" && m && alive(m) && Math.hypot(m.x - u.x, m.z - u.z) < m.r + 1.3) { hit(m, S.dmg * (u.lead ? 2 : 1), { kb: 0.6, fromX: u.x, fromZ: u.z }); if (!quiet && Math.random() < 0.3) sfx?.play("swish", { x: u.x, z: u.z }); } }
        continue; }
      if (u.kind === "cung") {   // cung thủ: đứng ở cờ, bắn quái gần bia nhất trong tầm (kể cả quái bay)
        const d = step(u, hx, hz, 3.4, dt); if (d > 0.3) continue;
        if (u.anim !== "dung") { u.anim = "dung"; u.at = 0; } u.at += dt;
        if (tw.t >= 10 && u.i === 0 && (u.sk = (u.sk ?? 2) - dt) <= 0) { const m = near(u.x, u.z, S.range + 2, []).filter(alive).sort((a, b) => b.hp - a.hp)[0];
          if (m) { u.sk = 6; shots.push({ kind: "arrow", x: u.x, z: u.z, h: 1.4, sx: u.x, sz: u.z, m, dmg: S.dmg, big: true, pierce: true }); fx.sparks(u.x, u.z, 1.4, 8, "#fff0a0", 4); sfx?.play("whirl", { x: u.x, z: u.z }); } else u.sk = 0.5; }
        if (u.cd > 0) continue;
        const m = near(u.x, u.z, S.range, []).filter((q) => alive(q) && Math.hypot(q.x - u.x, q.z - u.z) <= S.range).sort((a, b) => a.x - b.x)[0]; if (!m) continue;
        u.cd = 1 / S.rate * (0.9 + Math.random() * 0.2); u.dir = dirOf(m.x - u.x, m.z - u.z);
        shots.push({ kind: "arrow", x: u.x, z: u.z, h: 1.2, sx: u.x, sz: u.z, m, dmg: S.dmg, poison: tw.t >= 5, bounce: tw.t >= 7 });
        if (!quiet && Math.random() < 0.25) sfx?.play("swish", { x: u.x, z: u.z }); continue;
      }
      // lính kiếm: giữ mục tiêu trong 4,2 m quanh cờ; ưu tiên quái chưa ai chặn
      const R = tw.rally; if (u.tgt && (!alive(u.tgt) || Math.hypot(u.tgt.x - R.x, u.tgt.z - R.z) > 4.6)) { if (u.tgt?.blk === u) u.tgt.blk = null; u.tgt = null; }
      if (!u.tgt && (u.look = (u.look ?? 0) - dt) <= 0) { u.look = 0.25; let best = null, bs = 1e9;
        for (const m of near(R.x, R.z, S.range, [])) { if (!alive(m) || m.def.fly || m.def.ranged) continue; const sc = Math.hypot(m.x - u.x, m.z - u.z) + (m.blk && !m.blk.dead && m.blk !== u ? 6 : 0); if (sc < bs) { bs = sc; best = m; } }
        u.tgt = best; }
      const m = u.tgt;
      if (m) { if (!m.blk || m.blk.dead) m.blk = u;
        const d = Math.hypot(m.x - u.x, m.z - u.z), reach = m.r + 0.75;
        if (d > reach) { step(u, m.x - (m.x - u.x) / d * (reach - 0.1), m.z - (m.z - u.z) / d * (reach - 0.1), 3.6, dt); continue; }
        u.dir = dirOf(m.x - u.x, m.z - u.z);
        if (tw.t >= 5 && (u.wh -= dt) <= 0) { u.wh = 6; fx.ring(u.x, u.z, 2, "rgba(190,210,255,", 0.3, 4); fx.sparks(u.x, u.z, 0.8, 8, "#d8e4ff", 4);   // Toàn Phong Trảm
          for (const o of near(u.x, u.z, 2, [])) if (alive(o) && Math.hypot(o.x - u.x, o.z - u.z) <= 2 + o.r) hit(o, S.dmg * 1.5, { kb: 1.5, fromX: u.x, fromZ: u.z, quiet: true }); }
        if (u.lead && (u.roar -= dt) <= 0) { u.roar = 10; fx.ring(u.x, u.z, 2.6, "rgba(255,220,120,", 0.4, 5); sfx?.play("horn", { x: u.x, z: u.z });
          for (const o of near(u.x, u.z, 2.6, [])) if (alive(o)) o.stun = Math.max(o.stun, 1); }
        if (u.cd <= 0) { u.anim = "chem1"; u.at = 0; u.atk = u.atk0 = 0.42; u.hitDone = false; u.cd = 1; }
        else if (u.anim !== "dung") { u.anim = "dung"; u.at = 0; }
        u.at += dt; continue; }
      const d = step(u, hx, hz, 3.2, dt);
      if (d < 0.1) { if (u.anim !== "dung") { u.anim = "dung"; u.at = 0; } u.at += dt; u.dir = 6; u.hp = Math.min(u.maxHp, u.hp + u.maxHp * (tw.t >= 7 ? 0.04 : 0.012) * dt); }
    }
  }
  // quái hỏi: có lính đang chặn mình không (game.js gọi trong updateMobs)
  function blocker(m) { const u = m.blk; if (!u || u.dead || u.tgt !== m || Math.hypot(u.x - m.x, u.z - m.z) > 3) { m.blk = null; return null; } return u; }
  function hurtArea(x, z, r, v) { for (const u of units) if (!u.dead && Math.hypot(u.x - x, u.z - z) <= r) hurtUnit(u, v); }
  function onKill(m) { for (const L of list) if (L.type === "lo" && L.t >= 5 && Math.hypot(L.x - m.x, L.z - m.z) <= 6) { st.stone += 1; if (!quiet) fx.num(L.x, L.z, "+1 💎", "#8ff0ff", false, 3.2); return; } }
  function newDay() { for (const u of units) { u.dead = false; u.hp = u.maxHp; u.tgt = null; } for (const tw of list) tw.hp = towerHp(tw); }
  // quái phá trận đánh công trình: hết máu -> tụt 2 tầng (tầng 1-2 thì sập hẳn) · sáng ra sửa đủ máu
  const towerHp = (tw) => 160 + 45 * tw.t;
  function hitTower(tw, v) {
    if (!list.includes(tw)) return true; tw.hp = (tw.hp ?? towerHp(tw)) - v; tw.flash = Math.max(tw.flash, 0.5); tw.hitT = 3;
    fx.sparks(tw.x, tw.z, 1.5, 6, "#d0c0a0", 4); if (!quiet) sfx?.play("rock", { x: tw.x, z: tw.z });
    if (tw.hp > 0) return false;
    const T = TOWERS[tw.type]; fx.rocks(tw.x, tw.z, 12, 0.8); fx.dust(tw.x, tw.z, 16, 1.4, "rgba(120,110,100,"); fx.shake(6);
    if (tw.t <= 2) { const s = tw.slot; list.splice(list.indexOf(tw), 1); s.tw = null; for (const u of tw.units ?? []) { units.splice(units.indexOf(u), 1); if (u.tgt?.blk === u) u.tgt.blk = null; }
      if (sel === s) close(); banner(`${T.icon} ${T.vi} bị phá sập!`, "", 2); return true; }
    tw.t -= 2; tw.spent = Math.round(tw.spent * 0.6); tw.hp = towerHp(tw); syncUnits(tw); banner(`${T.icon} ${T.vi} bị đánh tụt 2 tầng`, `còn tầng ${tw.t}`, 2); return true;
  }

  // ---------- vẽ ----------
  const band = (t) => t >= 10 ? 4 : t >= 7 ? 3 : t >= 5 ? 2 : t >= 3 ? 1 : 0;   // màu trang trí theo mốc
  const TRIM = ["#6a5a48", "#a8743a", "#b83a2a", "#e0b040", "#ffe27a"];
  function drawTower(tw, ctx, t) {
    const [sx, sy] = V.ts(tw.x, tw.z, 0), u = V.k, hm = sy - V.ts(tw.x, tw.z, 1)[1], b = band(tw.t), grow = 1 + (tw.t - 1) * 0.035;
    ctx.save();
    if (b === 4) { const g = ctx.createRadialGradient(sx, sy - hm * 2, 0, sx, sy - hm * 2, u * 2.4); g.addColorStop(0, `rgba(255,220,120,${0.35 + Math.sin(t * 3) * 0.1})`); g.addColorStop(1, "rgba(255,200,90,0)"); ctx.fillStyle = g; ctx.fillRect(sx - u * 2.4, sy - hm * 2 - u * 2.4, u * 4.8, u * 4.8); }
    ctx.fillStyle = "rgba(30,40,70,0.35)"; ctx.beginPath(); ctx.ellipse(sx + u * 0.2, sy + 2, u * 1.0, u * 0.36, 0, 0, 7); ctx.fill();
    // bệ đá
    const bw = u * 0.78, bh = hm * 0.9;
    const gs = ctx.createLinearGradient(sx - bw, 0, sx + bw, 0); gs.addColorStop(0, "#3a404c"); gs.addColorStop(0.4, "#6a7280"); gs.addColorStop(1, "#2a2f38");
    ctx.fillStyle = gs; ctx.beginPath(); ctx.moveTo(sx - bw, sy); ctx.lineTo(sx - bw * 0.8, sy - bh); ctx.lineTo(sx + bw * 0.8, sy - bh); ctx.lineTo(sx + bw, sy); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(15,18,24,0.6)"; ctx.lineWidth = 1; for (let k = 1; k < 3; k++) { const y = sy - bh * k / 3; ctx.beginPath(); ctx.moveTo(sx - bw * (1 - 0.2 * k / 3), y); ctx.lineTo(sx + bw * (1 - 0.2 * k / 3), y); ctx.stroke(); }
    ctx.fillStyle = "#eef3f8"; ctx.fillRect(sx - bw * 0.82, sy - bh - 2, bw * 1.64, 3);
    if (tw.type === "kiem" || tw.type === "cungthu" || tw.type === "bang" || tw.type === "lo") drawBuilding(tw, ctx, t, sx, sy - bh, u, hm, b, grow);
    else if (tw.type === "cung") {
      const top = sy - bh - hm * 1.25 * grow, pw = u * 0.62;
      ctx.fillStyle = "#5a3e28"; ctx.fillRect(sx - pw * 0.8, top, pw * 0.25, sy - bh - top); ctx.fillRect(sx + pw * 0.55, top, pw * 0.25, sy - bh - top);   // 2 cột gỗ
      ctx.strokeStyle = "#4a3220"; ctx.lineWidth = Math.max(1.5, u * 0.05); ctx.beginPath(); ctx.moveTo(sx - pw * 0.7, sy - bh); ctx.lineTo(sx + pw * 0.7, top + 4); ctx.moveTo(sx + pw * 0.7, sy - bh); ctx.lineTo(sx - pw * 0.7, top + 4); ctx.stroke();   // giằng chéo
      ctx.fillStyle = "#6e4c30"; ctx.fillRect(sx - u * 0.75, top - u * 0.14, u * 1.5, u * 0.16);   // sàn
      ctx.fillStyle = TRIM[b]; ctx.fillRect(sx - u * 0.75, top - u * 0.02, u * 1.5, Math.max(2, u * 0.04));
      // cung thủ: thân tối + cung hướng về mục tiêu
      const ay = top - u * 0.42, aim = tw.aim ?? Math.PI;
      ctx.fillStyle = "#22262e"; ctx.beginPath(); ctx.ellipse(sx, ay + u * 0.12, u * 0.16, u * 0.26, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(sx, ay - u * 0.2, u * 0.1, 0, 7); ctx.fill();
      ctx.strokeStyle = b >= 3 ? "#ffd870" : "#c09060"; ctx.lineWidth = Math.max(1.5, u * 0.04); ctx.beginPath(); ctx.arc(sx + Math.cos(aim) * u * 0.18, ay + Math.sin(aim) * u * 0.08, u * 0.24, aim - 1.2, aim + 1.2); ctx.stroke();
      // mái
      const ry = top - u * 0.95; ctx.fillStyle = b >= 3 ? "#5a2420" : "#3a2a22";
      ctx.beginPath(); ctx.moveTo(sx - u * 0.95, ry + u * 0.35); ctx.quadraticCurveTo(sx, ry - u * 0.25, sx + u * 0.95, ry + u * 0.35); ctx.lineTo(sx + u * 0.75, ry + u * 0.2); ctx.lineTo(sx, ry - u * 0.35); ctx.lineTo(sx - u * 0.75, ry + u * 0.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#eef3f8"; ctx.beginPath(); ctx.moveTo(sx - u * 0.7, ry + u * 0.17); ctx.lineTo(sx, ry - u * 0.33); ctx.lineTo(sx + u * 0.7, ry + u * 0.17); ctx.lineTo(sx, ry - u * 0.2); ctx.closePath(); ctx.fill();   // tuyết trên mái
      ctx.strokeStyle = TRIM[b]; ctx.lineWidth = Math.max(1, u * 0.03); ctx.beginPath(); ctx.moveTo(sx - u * 0.95, ry + u * 0.35); ctx.quadraticCurveTo(sx, ry - u * 0.25, sx + u * 0.95, ry + u * 0.35); ctx.stroke();
      ctx.strokeStyle = "#4a3220"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx - u * 0.6, top - u * 0.12); ctx.lineTo(sx - u * 0.6, ry + u * 0.28); ctx.moveTo(sx + u * 0.6, top - u * 0.12); ctx.lineTo(sx + u * 0.6, ry + u * 0.28); ctx.stroke();
      if (b >= 2) for (const s2 of [-1, 1]) { const fx0 = sx + s2 * u * 0.95, fy = ry + u * 0.35, w = Math.sin(t * 4 + s2) * u * 0.06;   // cờ đỏ / vàng
        ctx.strokeStyle = "#3a2a22"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(fx0, fy); ctx.lineTo(fx0, fy - u * 0.7); ctx.stroke();
        ctx.fillStyle = b >= 3 ? "#e0b040" : "#b83a2a"; ctx.beginPath(); ctx.moveTo(fx0, fy - u * 0.7); ctx.lineTo(fx0 + s2 * u * 0.4, fy - u * 0.6 + w); ctx.lineTo(fx0, fy - u * 0.45); ctx.fill(); }
    } else {
      const th = hm * 1.9 * grow, tw0 = u * 0.5, top = sy - bh - th;
      const gt = ctx.createLinearGradient(sx - tw0, 0, sx + tw0, 0); gt.addColorStop(0, "#3a3648"); gt.addColorStop(0.4, "#6a6478"); gt.addColorStop(1, "#28242f");
      ctx.fillStyle = gt; ctx.fillRect(sx - tw0, top, tw0 * 2, th); ctx.beginPath(); ctx.ellipse(sx, sy - bh, tw0, tw0 * 0.3, 0, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = "rgba(15,14,20,0.5)"; ctx.lineWidth = 1; for (let k = 1; k < 4; k++) { const y = top + th * k / 4; ctx.beginPath(); ctx.ellipse(sx, y, tw0, tw0 * 0.18, 0, 0, Math.PI); ctx.stroke(); }
      const glow = 0.6 + Math.sin(t * 5 + tw.x) * 0.25 + tw.flash;   // cửa sổ sáng
      ctx.fillStyle = `rgba(255,${150 + b * 20},60,${Math.min(1, glow)})`; ctx.fillRect(sx - u * 0.08, top + th * 0.3, u * 0.16, u * 0.26); ctx.fillRect(sx - u * 0.08, top + th * 0.65, u * 0.16, u * 0.22);
      ctx.fillStyle = TRIM[b]; ctx.fillRect(sx - tw0 - 2, top - 2, tw0 * 2 + 4, Math.max(3, u * 0.06));
      // mái nhọn
      ctx.fillStyle = b >= 3 ? "#3a2260" : "#2a2a44"; ctx.beginPath(); ctx.moveTo(sx - tw0 * 1.35, top); ctx.lineTo(sx, top - u * 1.25); ctx.lineTo(sx + tw0 * 1.35, top); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#eef3f8"; ctx.beginPath(); ctx.moveTo(sx - tw0 * 0.5, top - u * 0.78); ctx.lineTo(sx, top - u * 1.25); ctx.lineTo(sx + tw0 * 0.25, top - u * 0.9); ctx.closePath(); ctx.fill();
      // ngọc lửa trên đỉnh (tầng 7+: tím trắng có tia sét)
      const oy = top - u * 1.45 + Math.sin(tw.bob * 2) * u * 0.06, orr = u * (0.13 + b * 0.025), oc = b >= 3 ? "200,170,255" : "255,140,50";
      const go = ctx.createRadialGradient(sx, oy, 0, sx, oy, orr * 3); go.addColorStop(0, `rgba(255,250,235,1)`); go.addColorStop(0.3, `rgba(${oc},0.9)`); go.addColorStop(1, `rgba(${oc},0)`);
      ctx.fillStyle = go; ctx.beginPath(); ctx.arc(sx, oy, orr * 3, 0, 7); ctx.fill();
      if (b >= 2) { ctx.strokeStyle = `rgba(${oc},0.7)`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(sx, oy, u * 0.45, u * 0.12, 0, tw.bob * 2, tw.bob * 2 + 4.5); ctx.stroke(); }   // vòng phù văn xoay
    }
    if (tw.hitT > 0 && tw.hp < towerHp(tw)) { tw.hitT -= 1 / 60; const w = u * 1.2, y = sy - bh - hm * 2.6;   // thanh máu khi đang bị đánh
      ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(sx - w / 2, y, w, 5); ctx.fillStyle = "#e0a040"; ctx.fillRect(sx - w / 2, y, w * Math.max(0, tw.hp / towerHp(tw)), 5); }
    // huy hiệu tầng
    const bx = sx + bw * 0.95, by = sy - bh * 0.35, br = Math.max(8, u * 0.17);
    ctx.fillStyle = "rgba(14,12,16,0.85)"; ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.fill(); ctx.strokeStyle = TRIM[b]; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = b >= 3 ? "#ffe9a0" : "#f0e0c8"; ctx.font = `bold ${Math.round(br * 1.15)}px serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(tw.t, bx, by + 1);
    ctx.restore();
  }
  function drawBuilding(tw, ctx, t, sx, sy, u, hm, b, grow) {
    const snowCap = (x0, x1, y0, yTop) => { ctx.fillStyle = "#eef3f8"; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo((x0 + x1) / 2, yTop); ctx.lineTo(x1, y0); ctx.lineTo((x0 + x1) / 2, yTop + (y0 - yTop) * 0.45); ctx.closePath(); ctx.fill(); };
    const flag = (x, y, col) => { const w = Math.sin(t * 4 + tw.x) * u * 0.06; ctx.strokeStyle = "#3a2a22"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - u * 0.9); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - u * 0.9); ctx.lineTo(x + u * 0.45, y - u * 0.8 + w); ctx.lineTo(x, y - u * 0.62); ctx.fill(); };
    if (tw.type === "kiem") {   // nhà gỗ, mái đỏ sẫm, 2 kiếm chéo trên vách
      const w = u * 0.7 * grow, h = hm * 1.1 * grow, top = sy - h;
      const g = ctx.createLinearGradient(sx - w, 0, sx + w, 0); g.addColorStop(0, "#4a3422"); g.addColorStop(0.45, "#7a5634"); g.addColorStop(1, "#3a2818");
      ctx.fillStyle = g; ctx.fillRect(sx - w, top, w * 2, h);
      ctx.strokeStyle = "rgba(20,12,6,0.55)"; ctx.lineWidth = 1; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(sx - w, top + h * k / 4); ctx.lineTo(sx + w, top + h * k / 4); ctx.stroke(); }
      ctx.fillStyle = "#1a120c"; ctx.fillRect(sx - u * 0.16, sy - h * 0.55, u * 0.32, h * 0.55);   // cửa
      ctx.strokeStyle = b >= 3 ? "#ffe08a" : "#c8d0dc"; ctx.lineWidth = Math.max(1.5, u * 0.045);   // kiếm chéo
      ctx.beginPath(); ctx.moveTo(sx - w * 0.75, top + h * 0.15); ctx.lineTo(sx - w * 0.3, top + h * 0.45); ctx.moveTo(sx - w * 0.3, top + h * 0.15); ctx.lineTo(sx - w * 0.75, top + h * 0.45); ctx.stroke();
      const ry = top - u * 0.55; ctx.fillStyle = b >= 3 ? "#6a1c1a" : "#4a2a24";
      ctx.beginPath(); ctx.moveTo(sx - w * 1.3, top + u * 0.05); ctx.lineTo(sx, ry); ctx.lineTo(sx + w * 1.3, top + u * 0.05); ctx.closePath(); ctx.fill(); snowCap(sx - w * 1.1, sx + w * 1.1, top - u * 0.02, ry);
      ctx.fillStyle = TRIM[b]; ctx.fillRect(sx - w * 1.3, top, w * 2.6, Math.max(2, u * 0.04));
      flag(sx + w * 1.1, top, b >= 3 ? "#e0b040" : "#4a70c8");
    } else if (tw.type === "cungthu") {   // lều vải + bia tập bắn
      const w = u * 0.8 * grow, h = hm * 1.5 * grow, top = sy - h;
      const g = ctx.createLinearGradient(sx - w, 0, sx + w, 0); g.addColorStop(0, "#8a7a5a"); g.addColorStop(0.5, "#d8c8a0"); g.addColorStop(1, "#6a5a40");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx - w, sy); ctx.lineTo(sx, top); ctx.lineTo(sx + w, sy); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(90,60,30,0.5)"; ctx.lineWidth = 1; for (const f of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(sx, top); ctx.lineTo(sx + w * f, sy); ctx.stroke(); }
      ctx.fillStyle = "#2a1c10"; ctx.beginPath(); ctx.moveTo(sx - w * 0.22, sy); ctx.lineTo(sx, sy - h * 0.5); ctx.lineTo(sx + w * 0.22, sy); ctx.fill();
      snowCap(sx - w * 0.45, sx + w * 0.45, top + h * 0.35, top);
      ctx.fillStyle = TRIM[b]; ctx.beginPath(); ctx.arc(sx, top, Math.max(2, u * 0.06), 0, 7); ctx.fill();
      const bx = sx + w * 1.15, by = sy - u * 0.45, br = u * 0.3;   // bia tập bắn
      ctx.strokeStyle = "#4a3220"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, sy); ctx.stroke();
      for (const [rr, c] of [[1, "#f0e8d8"], [0.7, "#b83a2a"], [0.42, "#f0e8d8"], [0.18, "#b83a2a"]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(bx, by, br * rr, br * rr * 1.1, 0, 0, 7); ctx.fill(); }
      flag(sx - w * 0.95, sy - u * 0.1, b >= 3 ? "#e0b040" : "#6aa040");
    } else if (tw.type === "bang") {   // cụm băng tinh trên trận đài, vòng phù văn xoay
      const p = tw.pulse ?? 0, h = hm * 1.6 * grow;
      ctx.strokeStyle = `rgba(150,220,255,${0.35 + p * 0.5})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx, sy, u * 0.85, u * 0.28, 0, tw.bob, tw.bob + 5.2); ctx.stroke();
      const g0 = ctx.createRadialGradient(sx, sy - h * 0.5, 0, sx, sy - h * 0.5, u * (1.1 + b * 0.12)); g0.addColorStop(0, `rgba(170,230,255,${0.35 + p * 0.3})`); g0.addColorStop(1, "rgba(170,230,255,0)");
      ctx.fillStyle = g0; ctx.beginPath(); ctx.arc(sx, sy - h * 0.5, u * (1.1 + b * 0.12), 0, 7); ctx.fill();
      for (const [dx, hh, ww] of [[-0.32, 0.6, 0.16], [0.3, 0.7, 0.15], [0, 1, 0.22]]) { const x = sx + dx * u, y0 = sy - u * 0.05, yt = y0 - h * hh, wd = u * ww;
        const g = ctx.createLinearGradient(x - wd, 0, x + wd, 0); g.addColorStop(0, "#5aa8d8"); g.addColorStop(0.5, "#e8f8ff"); g.addColorStop(1, "#3a88c0");
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, yt); ctx.lineTo(x + wd, y0 - h * hh * 0.35); ctx.lineTo(x, y0); ctx.lineTo(x - wd, y0 - h * hh * 0.35); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, yt); ctx.lineTo(x, y0); ctx.stroke(); }
      if (b >= 2) { ctx.fillStyle = TRIM[b]; for (let k = 0; k < 3; k++) { const a = tw.bob * 1.5 + k * 2.09; ctx.beginPath(); ctx.arc(sx + Math.cos(a) * u * 0.6, sy - h * 0.55 + Math.sin(a) * u * 0.2, Math.max(1.5, u * 0.04), 0, 7); ctx.fill(); } }
    } else {   // lò linh thạch: lò đá tròn, miệng lò xanh sáng, linh thạch nổi trên đỉnh
      const w = u * 0.62 * grow, h = hm * 1.05 * grow, top = sy - h, glow = 0.55 + Math.sin(t * 3 + tw.x) * 0.2 + (tw.flash ?? 0);
      const g = ctx.createLinearGradient(sx - w, 0, sx + w, 0); g.addColorStop(0, "#3a3e48"); g.addColorStop(0.45, "#707888"); g.addColorStop(1, "#2a2e36");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx - w, sy); ctx.lineTo(sx - w * 0.9, top + u * 0.1); ctx.quadraticCurveTo(sx, top - u * 0.45, sx + w * 0.9, top + u * 0.1); ctx.lineTo(sx + w, sy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(120,240,255,${Math.min(1, glow)})`; ctx.beginPath(); ctx.ellipse(sx, sy - h * 0.38, u * 0.2, u * 0.16, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#eef3f8"; ctx.beginPath(); ctx.ellipse(sx, top - u * 0.08, w * 0.6, u * 0.1, 0, Math.PI, 0); ctx.fill();
      const cy = top - u * 0.75 + Math.sin(tw.bob * 2) * u * 0.08, cr = u * (0.16 + b * 0.03);
      const gc = ctx.createRadialGradient(sx, cy, 0, sx, cy, cr * 3.2); gc.addColorStop(0, "rgba(220,255,255,0.9)"); gc.addColorStop(0.35, "rgba(110,230,255,0.6)"); gc.addColorStop(1, "rgba(110,230,255,0)");
      ctx.fillStyle = gc; ctx.beginPath(); ctx.arc(sx, cy, cr * 3.2, 0, 7); ctx.fill();
      ctx.fillStyle = "#9ff4ff"; ctx.beginPath(); ctx.moveTo(sx, cy - cr * 1.4); ctx.lineTo(sx + cr, cy); ctx.lineTo(sx, cy + cr * 1.4); ctx.lineTo(sx - cr, cy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = TRIM[b]; ctx.fillRect(sx - w, sy - u * 0.08, w * 2, Math.max(2, u * 0.05));
    }
  }
  function drawUnits(u0, ctx, t) {
    if (u0.dead) return; const [sx, sy] = V.ts(u0.x, u0.z, 0);
    if (sx < -60 || sx > innerWidth + 60) return;
    if (drawUnit) drawUnit(ctx, u0); else { ctx.fillStyle = u0.kind === "kiem" ? "#4a70c8" : "#6aa040"; ctx.beginPath(); ctx.arc(sx, sy - V.k * 0.5, V.k * 0.2, 0, 7); ctx.fill(); }
    if (u0.hp < u0.maxHp) { const bw = V.k * 0.6, y = sy - V.k * (u0.lead ? 1.75 : 1.35); ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(sx - bw / 2, y, bw, 3); ctx.fillStyle = "#60c8ff"; ctx.fillRect(sx - bw / 2, y, bw * u0.hp / u0.maxHp, 3); }
  }
  function drawGround(ctx, t) {
    const ring = (x, z, r, col, w = 2, dash) => { const [sx, sy] = V.ts(x, z, 0), [, sy2] = V.ts(x, z + r, 0); ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.ellipse(sx, sy, r * V.k, sy2 - sy, 0, 0, 7); ctx.stroke(); ctx.restore(); };
    for (const f of fires) { const [sx, sy] = V.ts(f.x, f.z, 0), [, sy2] = V.ts(f.x, f.z + f.r, 0), a = Math.min(1, f.t) * (0.5 + Math.sin(t * 14 + f.x) * 0.1);
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, f.r * V.k); g.addColorStop(0, `rgba(255,120,30,${a})`); g.addColorStop(0.6, `rgba(200,40,10,${a * 0.6})`); g.addColorStop(1, "rgba(80,10,0,0)");
      ctx.save(); ctx.translate(sx, sy); ctx.scale(1, (sy2 - sy) / (f.r * V.k)); ctx.translate(-sx, -sy); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, f.r * V.k, 0, 7); ctx.fill(); ctx.restore(); }
    for (const r of rains) if (r.t < 1.5) ring(r.x, r.z, 3.4, "rgba(120,20,10,0.5)", 2, [6, 6]);
    for (const f of falls) if (!f.arrow) { const p = f.t / f.T; ring(f.x, f.z, 4 * (0.4 + 0.6 * p), `rgba(200,40,10,${0.4 + p * 0.5})`, 3); }
    for (const tw of list) if (tw.type === "bang") { const r = TOWERS.bang.stat(tw.t).range, [sx, sy] = V.ts(tw.x, tw.z, 0), [, sy2] = V.ts(tw.x, tw.z + r, 0);   // vùng hàn khí mờ
      const g = ctx.createRadialGradient(sx, sy, r * V.k * 0.3, sx, sy, r * V.k); g.addColorStop(0, "rgba(160,225,255,0)"); g.addColorStop(0.85, `rgba(160,225,255,${0.12 + (tw.pulse ?? 0) * 0.12})`); g.addColorStop(1, "rgba(160,225,255,0)");
      ctx.save(); ctx.translate(sx, sy); ctx.scale(1, (sy2 - sy) / (r * V.k)); ctx.translate(-sx, -sy); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, r * V.k, 0, 7); ctx.fill(); ctx.restore(); }
    for (const tw of list) if (tw.rally && (tw === sel?.tw || rallyMode)) { const [fx0, fy] = V.ts(tw.rally.x, tw.rally.z, 0), F = V.k;   // cờ tập hợp
      ctx.save(); ctx.setLineDash([4, 5]); ctx.strokeStyle = "rgba(255,230,160,0.55)"; ctx.lineWidth = 1.5; const [tx0, ty0] = V.ts(tw.x, tw.z, 0); ctx.beginPath(); ctx.moveTo(tx0, ty0); ctx.lineTo(fx0, fy); ctx.stroke(); ctx.restore();
      ctx.strokeStyle = "#3a2a22"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx0, fy); ctx.lineTo(fx0, fy - F * 0.9); ctx.stroke();
      ctx.fillStyle = TOWERS[tw.type].col; ctx.beginPath(); ctx.moveTo(fx0, fy - F * 0.9); ctx.lineTo(fx0 + F * 0.4, fy - F * 0.78 + Math.sin(t * 5) * 2); ctx.lineTo(fx0, fy - F * 0.6); ctx.fill(); }
    if (rallyMode && sel?.tw) ring(sel.x, sel.z, RALLY_R, `rgba(160,220,255,${0.6 + Math.sin(t * 6) * 0.2})`, 2, [8, 6]);
    const hs = hov && hov !== sel ? hov : null;
    if (hs) ring(hs.x, hs.z, 1.35, "rgba(255,230,160,0.9)", 2.5);
    if (sel) { ring(sel.x, sel.z, 1.4, "rgba(255,210,110,1)", 3);
      if (sel.tw) { const T = TOWERS[sel.tw.type]; ring(sel.x, sel.z, T.stat(sel.tw.t).range, "rgba(255,220,140,0.75)", 2, [10, 8]);
        if (upHover && sel.tw.t < MAXT) { const r2 = T.stat(sel.tw.t + 1).range, [lx, ly] = V.ts(sel.x + r2, sel.z, 0);   // xem trước tầm tầng sau
          ring(sel.x, sel.z, r2, `rgba(150,240,120,${0.65 + Math.sin(t * 6) * 0.25})`, 2.5);
          ctx.save(); ctx.font = "bold 13px 'Segoe UI',sans-serif"; ctx.fillStyle = "#b8ff98"; ctx.strokeStyle = "#000"; ctx.lineWidth = 3; ctx.textAlign = "left";
          const tx = `${T.stat(sel.tw.t).range.toFixed(1)} → ${r2.toFixed(1)} m`; ctx.strokeText(tx, lx + 6, ly - 4); ctx.fillText(tx, lx + 6, ly - 4); ctx.restore(); } } }
  }
  function drawAir(ctx, t) {
    for (const s of shots) {
      if (s.kind === "arrow") { const [x, y] = V.ts(s.x, s.z, s.h), a = s.a ?? 0, L = V.k * 0.55, dx = Math.cos(a) * L, dy = Math.sin(a) * L * 0.6;
        ctx.strokeStyle = s.fire ? "#ff8a3a" : "#3a2a1a"; ctx.lineWidth = Math.max(1.5, V.k * 0.03); ctx.beginPath(); ctx.moveTo(x - dx, y - dy); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = s.fire ? "#ffd070" : "#d8dce4"; ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, V.k * 0.03), 0, 7); ctx.fill();
        if (s.fire && Math.random() < 0.4) fx.embers(s.x, s.z, 1, "#ff7a2a", s.h); }
      else { const p = s.t / s.T, x = s.x0 + (s.tx - s.x0) * p, z = s.z0 + (s.tz - s.z0) * p, h = 3.6 * (1 - p) + 0.4 + Math.sin(p * Math.PI) * 2.2, [px, py] = V.ts(x, z, h), r = V.k * 0.22;
        const g = ctx.createRadialGradient(px, py, 0, px, py, r * 2.2); g.addColorStop(0, "rgba(255,250,220,1)"); g.addColorStop(0.35, "rgba(255,140,40,0.95)"); g.addColorStop(1, "rgba(160,30,0,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r * 2.2, 0, 7); ctx.fill(); if (Math.random() < 0.6) fx.embers(x, z, 1, "#ff7a2a", h); }
    }
    for (const f of falls) { const p = Math.min(1, f.t / f.T);
      if (f.arrow) { const [x, y] = V.ts(f.x, f.z, 6 * (1 - p)), L = V.k * 0.5; ctx.strokeStyle = "#2a2018"; ctx.lineWidth = Math.max(1.5, V.k * 0.03); ctx.beginPath(); ctx.moveTo(x - L * 0.2, y - L); ctx.lineTo(x, y); ctx.stroke(); }
      else { const [x, y] = V.ts(f.x + (1 - p) * 3, f.z, 14 * (1 - p) + 0.3), r = V.k * 0.55;   // thiên thạch rơi chéo
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4); g.addColorStop(0, "rgba(255,255,230,1)"); g.addColorStop(0.3, "rgba(255,120,30,0.95)"); g.addColorStop(1, "rgba(120,20,0,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, 7); ctx.fill(); } }
  }
  const vis = (x, z, mg) => { const [sx, sy] = V.ts(x, z, 0); return sx > -mg && sx < innerWidth + mg && sy > -mg && sy < innerHeight + mg * 2; };   // ngoài màn hình thì không vẽ
  const drawables = () => [...list.filter((tw) => vis(tw.x, tw.z, 200)).map((tw) => ({ z: tw.z, draw: (ctx, t) => drawTower(tw, ctx, t) })), ...units.filter((q) => !q.dead && vis(q.x, q.z, 80)).map((q) => ({ z: q.z, draw: (ctx, t) => drawUnits(q, ctx, t) }))];

  // ---------- chọn ô / bảng ----------
  function pick(sx, sy, wx, wz) {
    for (const s of map.slots) { if (!s.tw) continue; const [bx, by] = V.ts(s.x, s.z, 0), hm = by - V.ts(s.x, s.z, 1)[1];   // tháp cao: bấm vào thân tháp
      if (Math.abs(sx - bx) < V.k * 0.85 && sy < by + 6 && sy > by - hm * 4.6) return s; }
    let b = null, bd = 1.45; for (const s of map.slots) { const d = Math.hypot(s.x - wx, (s.z - wz) * 1.2); if (d < bd) { bd = d; b = s; } } return b;
  }
  const el = document.createElement("div"); el.id = "ctMenu"; document.body.appendChild(el);
  const css = document.createElement("style"); css.textContent = `
#ctMenu{position:fixed;display:none;z-index:103;width:300px;overflow-x:hidden;overflow-y:auto;padding:10px 12px;background:rgba(16,13,15,.95);border:1px solid #8a6a3a;border-radius:5px;color:#f0e2c4;font:13px/1.45 "Segoe UI",Tahoma,Arial,sans-serif;letter-spacing:0;box-shadow:0 6px 24px rgba(0,0,0,.6);pointer-events:auto;text-align:left}
#ctMenu *{letter-spacing:0}
#ctMenu h4{margin:0 22px 4px 0;font:700 16px "Segoe UI",Tahoma,sans-serif;color:#ffd98a}
#ctMenu .stone{color:#cdbb98;font-size:12px;margin:0 0 6px}#ctMenu .stone b{color:#8ff0ff}
#ctMenu .grid{display:grid;grid-template-columns:1fr 1fr;gap:3px 6px;margin-bottom:6px;padding:5px 8px;background:rgba(255,255,255,.04);border-radius:4px;font-size:12px;color:#cdbb98}
#ctMenu .grid div{white-space:nowrap;overflow:hidden;text-overflow:clip}#ctMenu .grid b{color:#f4e6c8;font-size:13px}#ctMenu .grid i{font-style:normal;color:#9fe07a;font-size:11px}
#ctMenu .ctsk{display:grid;grid-template-columns:26px 1fr auto;column-gap:8px;align-items:center;margin:3px 0;padding:3px 8px;line-height:1.35;border:1px solid #3a2e26;border-radius:4px;background:rgba(255,255,255,.02)}
#ctMenu .ctsk .ic{grid-row:1/3;font-size:18px;text-align:center}
#ctMenu .ctsk .nm{font-weight:700;color:#e8d8b8}#ctMenu .ctsk .nm small{font-weight:400;color:#a89878}
#ctMenu .ctsk .tg{font-size:11px;white-space:nowrap;color:#a89878}
#ctMenu .ctsk .ds{grid-column:2/4;font-size:12px;color:#b8a888}
#ctMenu .ctsk.on{background:rgba(255,220,140,.07);border-color:#6a5434}#ctMenu .ctsk.on .tg{color:#9fe07a}
#ctMenu .ctsk.nx{border-color:#d6a84a;box-shadow:0 0 0 1px #d6a84a55,0 0 10px #d6a84a33}#ctMenu .ctsk.nx .tg{color:#ffd860}
#ctMenu .ctsk.lk{opacity:.45}
#ctMenu button.flag{margin:2px 0 6px;background:#1e2430;border-color:#4a6a8a}#ctMenu button.flag.on{background:#2a3e58;border-color:#8ac0ff;color:#fff}
#ctMenu .max{margin:8px 0;color:#ffd860;font-weight:700}
#ctMenu button{display:block;width:100%;margin-top:5px;padding:6px 10px;background:#2a2024;color:#f4e6c8;border:1px solid #7a5a32;border-radius:4px;font:600 13px "Segoe UI",Tahoma,sans-serif;letter-spacing:0;cursor:pointer;text-align:left;text-transform:none}
#ctMenu button:hover:not(:disabled){background:#3e2e26;border-color:#d0a050}
#ctMenu button:disabled{cursor:default;background:#1e1b1c;border-color:#3a3434;color:#7a7470}
#ctMenu button .c{float:right;color:#8ff0ff}#ctMenu button:disabled .c{color:#ff6a5a}
#ctMenu button small{display:block;font-weight:400;color:#bba985}#ctMenu button:disabled small{color:#6a6460}
#ctMenu button.up{margin-top:8px;background:#33281a;border-color:#b08a3a}
#ctMenu button.sell{background:#2a1618;border-color:#7a3a36;color:#f0b8b0}#ctMenu button.sell:hover{background:#4a1e20;border-color:#d06050}
#ctMenu button.sell.arm{background:#6a1c1c;border-color:#ff7060;color:#fff}
#ctMenu .x{position:absolute;right:6px;top:4px;width:auto;margin:0;padding:0 6px;background:none;border:none;color:#a89070;font-size:16px}`;
  document.head.appendChild(css);
  const SKIC = { cung: { 1: "➶", 3: "⇉", 5: "🔥", 7: "➹", 10: "🌧" }, phap: { 1: "☄", 3: "💥", 5: "🔥", 7: "⚡", 10: "🌋" },
    kiem: { 1: "🗡", 3: "🛡", 5: "🌀", 7: "➕", 10: "👑" }, cungthu: { 1: "🏹", 3: "⏩", 5: "🧪", 7: "↯", 10: "✴" },
    bang: { 1: "❄", 3: "🧊", 5: "◎", 7: "💔", 10: "🌨" }, lo: { 1: "💎", 3: "⛏", 5: "👻", 7: "✨", 10: "🏺" } };
  let lastH = "", upHover = false, sellArm = 0;
  function renderMenu() {
    if (!sel) { el.style.display = "none"; lastH = ""; return; }
    if (sellArm && performance.now() - sellArm > 2500) sellArm = 0;
    const tw = sel.tw; let h = `<button class="x" data-a="close">✕</button>`;
    if (!tw) {
      h += `<h4>Ô xây trống</h4><div class="stone">Đang có <b>${st.stone} 💎</b></div>`;
      for (const [k, T] of Object.entries(TOWERS)) h += `<button data-a="build" data-k="${k}" ${st.stone < T.cost ? "disabled" : ""}>${T.icon} ${T.vi}<span class="c">${T.cost} 💎</span><small>${T.desc}</small></button>`;
    } else {
      const T = TOWERS[tw.type], S = T.stat(tw.t), N = tw.t < MAXT ? T.stat(tw.t + 1) : null;
      const up = (a, b, f = 1) => N && b - a > 0.0001 ? ` <i>→ ${f ? b.toFixed(f) : Math.round(b)}</i>` : "";
      h += `<h4>${T.icon} ${T.vi} · Tầng ${tw.t}/${MAXT}</h4><div class="stone">Đang có <b>${st.stone} 💎</b></div>`;
      const fm = (v, f) => f === "%" ? Math.round(v * 100) + " %" : v.toFixed(f);
      h += `<div class="grid">` + T.rows.map(([ic, lb, k, f, un = ""]) => `<div>${ic} ${lb} <b>${fm(S[k], f)}${f === "%" ? "" : un}</b>${N && N[k] - S[k] > 1e-4 ? ` <i>→ ${fm(N[k], f)}</i>` : ""}</div>`).join("") + (T.rows.length % 2 ? "<div></div>" : "") + `</div>`;
      if (T.unit) { const us = tw.units ?? [], up = us.filter((q) => !q.dead).length, rt = Math.max(0, ...us.filter((q) => q.dead).map((q) => q.rt));
        h += `<div class="stone">👥 Lính đang đứng: <b>${up}/${us.length}</b>${rt > 0 ? ` · người ngã ra lại sau ${Math.ceil(rt)} s` : ""}</div>`;
        h += rallyMode ? `<button class="flag on" data-a="flag">🚩 Bấm xuống đường để cắm cờ (trong ${RALLY_R} m) · bấm lại để huỷ</button>` : `<button class="flag" data-a="flag">🚩 Dời cờ tập hợp</button>`; }
      const lvs = Object.keys(T.skills).map(Number), nextLv = lvs.find((lv) => lv > tw.t);
      for (const lv of lvs) { const [n, d] = T.skills[lv], on = tw.t >= lv, nx = lv === nextLv;
        h += `<div class="ctsk ${on ? "on" : nx ? "nx" : "lk"}"><span class="ic">${SKIC[tw.type]?.[lv] ?? "•"}</span><span class="nm"><small>Tầng ${lv} ·</small> ${n}</span>`
          + `<span class="tg">${on ? "✔ đã mở" : nx ? `🔒 còn ${lv - tw.t} tầng` : "🔒"}</span><span class="ds">${d}</span></div>`; }
      if (N) { const c = upCost(tw.type, tw.t), sk = T.skills[tw.t + 1];
        h += `<button class="up" data-a="up" ${st.stone < c ? "disabled" : ""}>⬆ Nâng lên tầng ${tw.t + 1}<span class="c">${c} 💎</span>${sk ? `<small>mở ${sk[0]}</small>` : ""}</button>`; }
      else h += `<div class="max">★ Đã tới tầng tối đa</div>`;
      const ref = Math.floor(tw.spent * REFUND);
      h += sellArm ? `<button class="sell arm" data-a="sell">Bấm lần nữa để bán<span class="c">+${ref} 💎</span></button>` : `<button class="sell" data-a="sell">Bán ${T.vi}<span class="c">+${ref} 💎</span></button>`;
    }
    if (h !== lastH) { el.innerHTML = h; lastH = h; }
    el.style.display = "block";
    // neo cạnh phải; tháp nằm sát mép phải thì sang cạnh trái - không che tháp
    if (document.body.classList.contains("touch")) {   // điện thoại: neo phía tháp không nằm (tháp bên trái -> bảng bên phải), cao gần hết màn; CSS zoom --uz nên chia px
      const uz = +getComputedStyle(document.body).getPropertyValue("--uz") || 1, [tx] = V.ts(sel.x, sel.z, 0), R = tx < innerWidth / 2;
      el.style.top = 8 / uz + "px"; el.style.maxHeight = (innerHeight - 16) / uz + "px"; el.style.right = R ? 8 / uz + "px" : ""; el.style.left = R ? "" : 8 / uz + "px"; return; }
    const [sx] = V.ts(sel.x, sel.z, 0), right = sx < innerWidth - 310 - 80;
    const top = right ? 150 : 16; el.style.top = top + "px"; el.style.maxHeight = (innerHeight - top - (right ? 36 : 140)) + "px";   // phải: dưới linh thạch + nút loa, trên chữ Huyết Đao; trái: trên khung Quỷ Cơ
    el.style.right = right ? "16px" : ""; el.style.left = right ? "" : "16px";
  }
  el.addEventListener("mousedown", (e) => e.stopPropagation());
  el.addEventListener("mouseover", (e) => { upHover = !!e.target.closest?.("button.up:not(:disabled)"); });
  el.addEventListener("mouseleave", () => { upHover = false; });
  el.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || b.disabled) return; e.stopPropagation();
    const a = b.dataset.a;
    if (a === "close") close(); else if (a === "build") build(sel, b.dataset.k); else if (a === "up") upgrade(sel);
    else if (a === "sell") { if (sellArm) { sellArm = 0; sell(sel); } else sellArm = performance.now(); }
    else if (a === "flag") rallyMode = !rallyMode;
    if (a !== "flag") rallyMode = false;
    if (a !== "sell") sellArm = 0;
    renderMenu(); });

  let quiet = false;   // dựng sẵn để thử: không hiệu ứng / báo
  function build(s, type) {
    const T = TOWERS[type]; if (!s || s.tw || st.stone < T.cost) return false;
    st.stone -= T.cost; s.tw = { type, t: 1, x: s.x, z: s.z, cd: 0.5, sk: 3, bob: Math.random() * 6, flash: 1, spent: T.cost, slot: s }; list.push(s.tw);
    if (T.unit) { s.tw.rally = { x: s.x, z: Math.sign(s.z) * (T.unit === "cung" ? 1.9 : 0.9) }; syncUnits(s.tw); }
    if (!quiet) { fx.dust(s.x, s.z, 14, 1.2, "rgba(200,210,225,"); fx.ring(s.x, s.z, 1.6, "rgba(255,220,140,", 0.5, 4); sfx?.play("rock", { x: s.x, z: s.z }); }
    log("XÂY", T.vi, "ô", s.id); return true;
  }
  function upgrade(s) {
    const tw = s?.tw; if (!tw || tw.t >= MAXT) return false; const c = upCost(tw.type, tw.t); if (st.stone < c) return false;
    st.stone -= c; tw.spent += c; tw.t++; tw.flash = 1; syncUnits(tw);
    if (quiet) return true;
    fx.ring(s.x, s.z, 2, "rgba(255,215,110,", 0.6, 5); fx.sparks(s.x, s.z, 2.5, 16, "#ffe08a", 5); fx.num(s.x, s.z, "Tầng " + tw.t, "#ffd860", true, 4); sfx?.play("levelUp", { x: s.x, z: s.z });
    const sk = TOWERS[tw.type].skills[tw.t]; if (sk) banner(`${TOWERS[tw.type].icon} ${TOWERS[tw.type].vi} tầng ${tw.t}: ${sk[0]}`, sk[1], 2.2);
    log("NÂNG", TOWERS[tw.type].vi, "tầng", tw.t); return true;
  }
  function sell(s) {
    const tw = s?.tw; if (!tw) return; st.stone += Math.floor(tw.spent * REFUND); list.splice(list.indexOf(tw), 1); s.tw = null;
    for (const u of tw.units ?? []) { units.splice(units.indexOf(u), 1); if (u.tgt?.blk === u) u.tgt.blk = null; } rallyMode = false;
    fx.dust(s.x, s.z, 12, 1.2, "rgba(120,110,100,"); sfx?.play("rock", { x: s.x, z: s.z });
  }
  function close() { sel = null; rallyMode = false; upHover = false; sellArm = 0; lastH = ""; el.style.display = "none"; }

  return {
    list, update, drawGround, drawables, drawAir,
    isOpen: () => !!sel, close, units, hitTower, blocker, hurtUnit, hurtArea, onKill, newDay,
    hover(sx, sy, wx, wz) { hov = pick(sx, sy, wx, wz); },
    hovering: () => !!hov,
    click(sx, sy, wx, wz) {
      if (rallyMode && sel?.tw?.rally) { const tw = sel.tw, dx = wx - tw.x, dz = wz - tw.z, d = Math.hypot(dx, dz), k = d > RALLY_R ? RALLY_R / d : 1;   // cắm cờ tập hợp
        tw.rally = { x: tw.x + dx * k, z: Math.max(-6, Math.min(6, tw.z + dz * k)) }; rallyMode = false; for (const u of tw.units) if (u.tgt?.blk === u) { u.tgt.blk = null; u.tgt = null; } else u.tgt = null;
        fx.ring(tw.rally.x, tw.rally.z, 0.9, "rgba(255,230,160,", 0.4, 4); sfx?.play("click"); lastH = ""; renderMenu(); return true; }
      const s = pick(sx, sy, wx, wz);
      if (s) { if (s !== sel) { sellArm = 0; upHover = false; } sel = s; menuT = 0.3; renderMenu(); sfx?.play("click"); return true; }
      if (sel) { close(); return true; }
      return false;
    },
    // lưu ván: công trình đã dựng (ô, loại, tầng, tiền đã bỏ, cờ tập hợp) · nạp lại không tốn linh thạch
    save: () => list.map((tw) => ({ id: tw.slot.id, type: tw.type, t: tw.t, spent: tw.spent, rally: tw.rally ?? null })),
    load(arr) { for (const q of arr ?? []) { const s = map.slots[q.id]; if (!s || s.tw || !TOWERS[q.type]) continue; const sv = st.stone; st.stone = 1e7; quiet = true;
      build(s, q.type); while (s.tw.t < q.t) upgrade(s); quiet = false; st.stone = sv; s.tw.spent = q.spent; if (q.rally) s.tw.rally = q.rally; } },
    devOpen(i, up) { sel = map.slots[i] ?? null; renderMenu(); upHover = !!up; log("BẢNG THÁP", innerWidth + "x" + innerHeight, "top", el.style.top, "max", el.style.maxHeight, "cao", el.offsetHeight, "nội dung", el.scrollHeight); },   // thử: mở bảng ô i, giả rê chuột nút Nâng
    // thử: dựng sẵn tháp loại type tầng t ở ô i (không tốn linh thạch)
    dev(i, type, t) { const s = map.slots[i]; if (!s || s.tw || !TOWERS[type]) return; const sv = st.stone; st.stone = 1e6; quiet = true; build(s, type); while (s.tw.t < t) upgrade(s); quiet = false; st.stone = sv; },
    // bot thử: ưu tiên nâng tháp thấp nhất tới tầng 3, rồi xây thêm ở cụm gần giữa đường
    botBuild() {
      const low = list.filter((tw) => tw.t < 3).sort((a, b) => a.t - b.t)[0];
      if (low && st.stone >= upCost(low.type, low.t)) return upgrade(low.slot);
      const free = map.slots.filter((s) => !s.tw).sort((a, b) => Math.abs(a.x - 100) - Math.abs(b.x - 100))[0];
      const W = { cung: 2, phap: 2, kiem: 2, cungthu: 1, bang: 1, lo: 1 }, cnt = (k) => list.filter((tw) => tw.type === k).length;   // giữ tỉ lệ các loại
      const type = Object.keys(W).sort((a, b) => cnt(a) / W[a] - cnt(b) / W[b] || TOWERS[a].cost - TOWERS[b].cost)[0];
      if (free && st.stone >= TOWERS[type].cost) return build(free, type);
      const any = list.filter((tw) => tw.t < MAXT).sort((a, b) => a.t - b.t)[0]; if (any && st.stone >= upCost(any.type, any.t)) return upgrade(any.slot);
      return false;
    },
  };
}

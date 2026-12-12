// QUÁI TINH ANH (kế hoạch mục 11, bước 2-3 - 12/12): chế độ Tự do, từ đợt 2 một số quái mang 1-3 "ấn".
//   Ấn: Thiết Bì (chịu ít sát thương) · Phân Thân (chết tách 2) · Huyết Tế (chết -> 1 s sau nổ máu) · Cuồng Phong (nhanh)
//       Hộ Thuẫn (quái quanh 4 m chịu ít sát thương) · Hồi Xuân (hồi máu quái quanh 4 m)
//   Tinh anh to hơn, nhiều máu hơn, đánh đau hơn; rơi nhiều linh thạch + tu vi. Cảnh giới tướng càng cao -> càng nhiều tinh anh, nhiều ấn, máu dày hơn (bước 3).
//   const EL = initTinhAnh({ st, mobs, near, makeMob, hurtHero, hurtStele, CT, fx, sfx, mobDmg, V, HY, headH, log })
//   EL.roll(m) khi quái ra · EL.dmgMul(m) trong damage() · EL.onKill(m) · EL.update(dt) · EL.drawUnder(ctx, m, sx, sy, t) · EL.drawOver(ctx, m, sx, sy, t)

export const AFFIX = {
  thietbi: { vi: "Thiết Bì", ic: "⛨", col: "#a8b4c8", rgb: "168,180,200", txt: "chịu ít hơn 45 % sát thương" },
  phanthan: { vi: "Phân Thân", ic: "⧉", col: "#c890ff", rgb: "200,144,255", txt: "chết thì tách thành 2" },
  huyette: { vi: "Huyết Tế", ic: "✺", col: "#ff4a3a", rgb: "255,74,58", txt: "chết thì 1 giây sau nổ máu - tránh xa" },
  cuongphong: { vi: "Cuồng Phong", ic: "≫", col: "#7ae0c8", rgb: "122,224,200", txt: "chạy và đánh nhanh gấp rưỡi" },
  hothuan: { vi: "Hộ Thuẫn", ic: "◈", col: "#6aa8ff", rgb: "106,168,255", txt: "quái quanh 4 m chịu ít hơn 35 % sát thương" },
  hoixuan: { vi: "Hồi Xuân", ic: "✚", col: "#7ad860", rgb: "122,216,96", txt: "hồi máu quái quanh 4 m" },
};
const KEYS = Object.keys(AFFIX);

export function initTinhAnh({ st, mobs, near, makeMob, hurtHero, hurtStele, CT, fx, sfx, mobDmg, V, GY, HY, headH, hero, log, on }) {
  const blasts = [], _n = [];
  let auraT = 0;
  // tỉ lệ / số ấn / máu theo đợt + cảnh giới tướng (bước 3: cảnh giới cao thì tinh anh dày hơn)
  const realm = () => st.realm ?? 0;
  function chance() { if (!on() || st.night < 1) return 0; return Math.min(0.35, (0.012 + 0.008 * st.night + 0.012 * realm()) * (st.kheElite ?? 1)); }
  function nAffix() { const r = realm(), x = Math.random(), n = r >= 6 && x < 0.35 ? 3 : (r >= 3 && x < 0.45) || x < 0.12 + 0.02 * st.night ? 2 : 1; return Math.min(3, n + ((st.kheElite ?? 1) > 1 && Math.random() < 0.5 ? 1 : 0)); }
  const hpMul = (n) => (2.4 + 0.6 * n) * (1 + 0.35 * realm());

  function make(m, n, keys) {
    const a = keys ?? [...KEYS].sort(() => Math.random() - 0.5).slice(0, n), d = m.def, cf = a.includes("cuongphong");
    m.def = { ...d, k: d.k * 1.18, r: d.r * 1.12, dmg: d.dmg * 1.3, speed: d.speed * (cf ? 1.5 : 1), run: d.run || cf, xp: d.xp * 4 + 2, stone: d.stone * 3 + 2, poise: Math.max(d.poise, 12), elite: true };
    m.r = m.def.r; m.ea = a; m.hp = m.maxHp = m.hp * hpMul(a.length); m.eph = Math.random() * 6;
    m.ename = a.map((k) => AFFIX[k].vi).join(" · ");
    return m;
  }
  function roll(m) {
    if (m.def.boss || m.def.passive || m.def.sap || m.noElite || Math.random() >= chance()) return m;
    make(m, nAffix());
    if (log) log("TINH ANH", m.type, m.ename);
    return m;
  }
  // nhận sát thương: Thiết Bì, được Hộ Thuẫn che
  const dmgMul = (m) => (m.ea?.includes("thietbi") ? 0.55 : 1) * (m.guard > 0 && !m.ea?.includes("hothuan") ? 0.65 : 1);

  function onKill(m) {
    if (!m.ea) return;
    if (m.ea.includes("phanthan")) for (let j = 0; j < 2; j++) {   // tách 2: nửa cỡ, mỗi con 35 % máu, không ấn
      const a = j * Math.PI + Math.random(), c = makeMob(m.type, m.x + Math.cos(a) * 0.9, m.z + Math.sin(a) * 0.7);
      c.noElite = true; c.def = { ...c.def, k: c.def.k * 0.85, xp: c.def.xp, stone: 0 }; c.hp = c.maxHp = m.maxHp * 0.35; c.state = "move"; c.split2 = true;
      mobs.push(c); fx.sparks(c.x, c.z, 0.6, 10, "#c890ff", 5);
    }
    if (m.ea.includes("huyette")) { blasts.push({ x: m.x, z: m.z, t: 1, R: 2.6, dmg: 26 * mobDmg() }); sfx?.play("deny", { x: m.x, z: m.z }); }
    fx.ring(m.x, m.z, 1.4, "rgba(255,215,110,", 0.4, 4); fx.num(m.x, m.z, "Tinh anh", "#ffd860", true, 3);
  }

  function update(dt) {
    for (const m of mobs) if (m.guard > 0) m.guard -= dt;
    if ((auraT -= dt) <= 0) { auraT = 0.5;   // hào quang mỗi 0,5 s
      for (const m of mobs) { if (m.dead || !m.ea) continue;
        if (m.ea.includes("hothuan")) for (const o of near(m.x, m.z, 4, _n)) if (!o.dead) o.guard = 0.7;
        if (m.ea.includes("hoixuan")) { let healed = false; for (const o of near(m.x, m.z, 4, _n)) if (!o.dead && !o.def.boss && o.hp < o.maxHp) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.02 * 0.5); healed = true; }
          if (healed && Math.random() < 0.5) fx.ring(m.x, m.z, 4, "rgba(122,216,96,", 0.25, 2); }
      } }
    for (let i = blasts.length - 1; i >= 0; i--) { const b = blasts[i]; if ((b.t -= dt) > 0) continue; blasts.splice(i, 1);
      fx.ring(b.x, b.z, b.R, "rgba(255,60,40,", 0.5, 7); fx.blood(b.x, b.z, 26); fx.shake(6); sfx?.play("explosion", { x: b.x, z: b.z });
      if (!hero.dead && hero.dashT <= 0 && Math.hypot(hero.x - b.x, hero.z - b.z) < b.R + 0.3) hurtHero(b.dmg, b.x, b.z);
      if (Math.hypot(b.x, b.z) < b.R + 1.3) hurtStele(b.dmg);
      CT.hurtArea(b.x, b.z, b.R, b.dmg); }
  }

  // vẽ: vòng ấn dưới chân (màu ấn đầu, nhiều ấn thì nhiều vòng) - source-over cho thấy rõ trên tuyết
  function drawUnder(ctx, m, sx, sy, t) {
    if (!m.ea || m.dead) return; const k = V.k, r = m.r * 1.9 * k;
    ctx.save();
    m.ea.forEach((key, i) => { const A = AFFIX[key], rr = r * (1 + i * 0.22), a0 = t * (1.4 - i * 0.5) + m.eph;
      ctx.strokeStyle = `rgba(${A.rgb},0.85)`; ctx.lineWidth = 2.2; ctx.setLineDash([rr * 0.5, rr * 0.22]); ctx.lineDashOffset = -a0 * rr * 0.4;
      ctx.beginPath(); ctx.ellipse(sx, sy, rr, rr * GY, 0, 0, 7); ctx.stroke(); });
    ctx.setLineDash([]);
    const A = AFFIX[m.ea[0]], g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r); g.addColorStop(0, `rgba(${A.rgb},0.35)`); g.addColorStop(1, `rgba(${A.rgb},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(sx, sy, r, r * GY, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
  // tên + ấn trên đầu (chỉ khi ở gần màn giữa cho đỡ rối) · vòng nổ Huyết Tế báo trước
  function drawOver(ctx, m, sx, sy, t) {
    if (m.dead) return;
    if (m.def.hunter) { const y = sy - (headH(m) + 0.15) * HY * V.k - 6; ctx.save(); ctx.font = "700 12px 'Segoe UI',Tahoma,sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
      ctx.lineWidth = 3; ctx.strokeStyle = "rgba(10,6,8,0.9)"; ctx.strokeText("☯ Tâm Ma", sx, y); ctx.fillStyle = "#d8a0ff"; ctx.fillText("☯ Tâm Ma", sx, y); ctx.restore(); return; }
    if (!m.ea) return;
    const y = sy - (headH(m) + 0.15) * HY * V.k - 6;
    ctx.save(); ctx.font = "700 11px 'Segoe UI',Tahoma,sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    const ics = m.ea.map((k) => AFFIX[k].ic).join(" "), s = `${ics}  ${m.ename}`;
    ctx.lineWidth = 3; ctx.strokeStyle = "rgba(10,6,8,0.85)"; ctx.strokeText(s, sx, y); ctx.fillStyle = "#ffe08a"; ctx.fillText(s, sx, y);
    ctx.restore();
  }
  function drawBlasts(ctx, t) {
    for (const b of blasts) { const [sx, sy] = V.ts(b.x, b.z, 0), R = b.R * V.k, p = 1 - b.t;
      ctx.save(); ctx.strokeStyle = `rgba(255,50,40,${0.5 + 0.5 * Math.sin(t * 30)})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(sx, sy, R, R * GY, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = "rgba(200,20,20,0.22)"; ctx.beginPath(); ctx.ellipse(sx, sy, R * p, R * GY * p, 0, 0, 7); ctx.fill(); ctx.restore(); }
  }
  return { roll, make, dmgMul, onKill, update, drawUnder, drawOver, drawBlasts, blasts, chance, hpMul };
}

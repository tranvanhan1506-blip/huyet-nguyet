// LỘT XÁC bước 2: CHIÊU TIẾN HOÁ - 4 chiêu (N chém thường · Q Phi Trảm · E Huyết Nguyệt · R Giáng Thế) x 4 hình thái (st.realm 1-4)
//   Mỗi hình thái THAY hẳn kiểu tiến hoá của chiêu (không cộng dồn hiệu ứng các hình thái trước) -> màn hình gọn, mỗi hình thái một lối đánh:
//   1 Quỷ Văn = khống chế (chậm, hút, phơi yếu) · 2 Kim Giáp = kiếm vàng (kiếm khí, kiếm cắm đất, giáp hộ thân) · 3 Huyết Anh = nguyên anh đánh cùng + hút máu · 4 Pháp Tướng = đòn khổng lồ
//   const TH = initTienHoa({ st, hero, fx, sfx, near, damage, ghostSwing, kiemKhi, later, ACTS, dmK, power })
//   Ô chiêu hiện tên ngắn (s), bảng gợi ý hiện tên đủ (vi) + mô tả (d)
//   TH.actMod(kind, a) · TH.onStart(kind) · TH.onHit(m, kind, v) · TH.onAct(act, n) · TH.taken() · TH.vuln(m) · TH.tick(dt) · TH.sync() · TH.name(tk) · TH.desc(tk)
export const TRK_OF = { chem1: "N", chem2: "N", chem3: "N", q: "Q", e: "E", r: "R" };
export const EVO = {
  N: [null,
    { vi: "Quỷ Văn Trảm", d: "Chém 3 in vân tím: quái chậm 40 % trong 2 s" },
    { vi: "Kim Quang Trảm", d: "Chém 3 phóng 1 kiếm khí vàng thẳng trước mặt (60 %)" },
    { vi: "Anh Huyết Trảm", d: "Chém 3: nguyên anh bắn tia máu vào quái gần nhất (60 %), hồi 4 máu" },
    { vi: "Pháp Tướng Trảm", d: "Chém 3: pháp tướng chém theo vòng rộng 5,5 m (45 %)" }],
  Q: [null,
    { vi: "Quỷ Văn Phi Trảm", s: "Quỷ Trảm", d: "Chỗ đáp hiện vòng vân tím 2,5 s: quái trong vòng chậm 50 %" },
    { vi: "Kim Kiếm Trấn Địa", s: "Trấn Địa", d: "Đáp xuống cắm 4 kiếm vàng quanh mình, nổ sau 0,4 s (35 % mỗi kiếm)" },
    { vi: "Song Thân Phi Trảm", s: "Song Thân", d: "Nguyên anh nhảy chém thêm quái khác trong 7 m (50 %)" },
    { vi: "Pháp Tướng Đạp Địa", s: "Đạp Địa", d: "Pháp tướng giẫm: sóng chấn 6,5 m (40 %) + choáng 0,6 s" }],
  E: [null,
    { vi: "Quỷ Nguyệt Triền", s: "Quỷ Nguyệt", d: "Mỗi vòng xoay kéo quái quanh mình lại gần" },
    { vi: "Kim Giáp Hộ Thể", s: "Kim Giáp", d: "Ra chiêu: giáp vàng giảm 40 % sát thương nhận trong 2,5 s" },
    { vi: "Huyết Anh Thôn Phệ", s: "Thôn Phệ", d: "Mỗi quái trúng vòng xoay hồi 2 máu" },
    { vi: "Pháp Tướng Nguyệt Luân", s: "Nguyệt Luân", d: "Vòng xoay rộng hơn 40 %" }],
  R: [null,
    { vi: "Quỷ Văn Giáng Thế", s: "Quỷ Trận", d: "Để lại vân trận tím 3 s: quái trong trận nhận thêm 25 % sát thương" },
    { vi: "Kim Kiếm Thiên Hàng", s: "Kim Kiếm Vũ", d: "6 kiếm vàng rơi xuống quái quanh mình (40 % mỗi kiếm)" },
    { vi: "Huyết Anh Giáng Thế", s: "Anh Giáng", d: "0,5 s sau nguyên anh giáng thêm 1 lần vào cụm quái đông nhất trong 9 m (50 %)" },
    { vi: "Thiên Địa Pháp Tướng", s: "Pháp Tướng", d: "Tầm +30 %, sát thương +40 %, cột sáng khổng lồ" }],
};
const COL = [null, "170,120,255", "255,205,80", "255,58,80", "255,240,200"];
const SLOT = { Q: "q", E: "e", R: "r" };

export function initTienHoa({ st, hero, fx, sfx, near, damage, ghostSwing, kiemKhi, later, ACTS, dmK, power }) {
  const ZONES = [];   // { x, z, r, t, max, kind: "slow" | "vuln" }
  const F = () => Math.max(0, Math.min(4, st.realm ?? 0));
  const alive = (x, z, r) => near(x, z, r, []).filter((m) => !m.dead && !m.def.passive);
  const nearest = (x, z, r, skip) => alive(x, z, r).filter((m) => m !== skip).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];

  function actMod(kind, a) {
    const f = F();
    if (kind === "e" && f === 4) return { ...a, range: a.range * 1.4 };
    if (kind === "r" && f === 4) return { ...a, range: a.range * 1.3, dmg: a.dmg * 1.4 };
    return a;
  }
  function onStart(kind) {
    if (kind === "e" && F() === 2) { hero.kgT = 2.5; fx.ring(hero.x, hero.z, 1.1, "rgba(255,205,80,", 0.5, 4); sfx?.play("charge"); }
  }
  // mỗi quái trúng đòn trực tiếp của tướng
  function onHit(m, kind, v) {
    const f = F(); if (!f || !v) return;
    if (kind === "chem3" && f === 1 && !m.dead) { m.slow = Math.max(m.slow, 0.4); m.slowT = Math.max(m.slowT, 2); fx.ring(m.x, m.z, 0.6, "rgba(170,120,255,", 0.35, 2); }
    if (kind === "e" && f === 1 && !m.dead && !m.def.boss) { const dx = hero.x - m.x, dz = hero.z - m.z, d = Math.hypot(dx, dz) || 1; if (d > 1.1) { m.x += dx / d * 0.35; m.z += dz / d * 0.35; } }
    if (kind === "e" && f === 3 && !hero.dead) hero.hp = Math.min(hero.maxHp, hero.hp + 2);
  }
  // sau mỗi khung chém của chiêu (n = số quái trúng)
  function onAct(act, n) {
    const f = F(), k = act.kind, a = act.a, x = hero.x, z = hero.z, col = COL[f]; if (!f) return;
    const P = power(), last = act.hitI >= a.hits.length;
    if (k === "chem3") {
      if (f === 2) kiemKhi(x, z, hero.face[0], hero.face[1], 0.6, false);
      if (f === 3) { const m = nearest(x, z, 6); if (m) { const side = hero.dir >= 1 && hero.dir <= 3 ? -1 : 1;
        fx.bolt(x + side * 0.62, z, 1.4, m.x, m.z, 0.8, "#ff5068", 0.25, 3); damage(m, ACTS.chem3.dmg * 0.6 * P * dmK("chem3"), { canCrit: false, src: "anh", blood: true });
        if (!hero.dead) hero.hp = Math.min(hero.maxHp, hero.hp + 4); } }
      if (f === 4) { later(0.12, () => ghostSwing({ ...ACTS.chem3, range: 5.5 }, "chem3", 0.45, x, z, col)); fx.beam(x, z, col, 0.3, 1.8); }
    }
    if (k === "q") {
      if (f === 1) { ZONES.push({ x, z, r: a.range * 0.9, t: 2.5, max: 2.5, kind: "slow" }); fx.rune(x, z, a.range * 0.9, col, 2.5); }
      if (f === 2) for (let i = 0; i < 4; i++) { const q = i / 4 * Math.PI * 2 + Math.PI / 4, px = x + Math.cos(q) * 2, pz = z + Math.sin(q) * 2;
        fx.beam(px, pz, col, 0.25, 0.35);
        later(0.4, () => { for (const m of alive(px, pz, 1.6)) damage(m, ACTS.q.dmg * 0.35 * P * dmK("q"), { kb: 3, fromX: px, fromZ: pz, canCrit: false, src: "kim" });
          fx.ring(px, pz, 1.6, "rgba(255,205,80,", 0.3, 4); fx.sparks(px, pz, 0.4, 8, "#ffd060", 6); if (i === 0) sfx?.play("thud", { x: px, z: pz }); }); }
      if (f === 3) { const m = alive(x, z, 7).filter((o) => Math.hypot(o.x - x, o.z - z) > a.range).sort(() => Math.random() - 0.5)[0];
        if (m) later(0.25, () => { if (m.dead) return; fx.bolt(x, z, 1.3, m.x, m.z, 1.3, "#ff5068", 0.2, 2); ghostSwing({ ...ACTS.q, range: 2.2 }, "q", 0.5, m.x, m.z, col); fx.blood(m.x, m.z, 8); }); }
      if (f === 4) later(0.15, () => { for (const m of alive(x, z, 6.5)) damage(m, ACTS.q.dmg * 0.4 * P * dmK("q"), { kb: 4, stun: 0.6, fromX: x, fromZ: z, canCrit: false, src: "phap" });
        fx.wave(x, z, 6.5, col, 0.5, 0.9); fx.rocks(x, z, 10, 2.5); fx.shake(10); sfx?.play("rock", { x, z }); });
    }
    if (k === "r") {
      if (f === 1) { ZONES.push({ x, z, r: a.range, t: 3, max: 3, kind: "vuln" }); fx.rune(x, z, a.range, col, 3); }
      if (f === 2) alive(x, z, 7.5).sort(() => Math.random() - 0.5).slice(0, 6).forEach((m, i) => later(0.12 + 0.09 * i, () => { if (m.dead) return;
        fx.beam(m.x, m.z, col, 0.35, 0.45); fx.ring(m.x, m.z, 1.1, "rgba(255,205,80,", 0.3, 4); fx.sparks(m.x, m.z, 0.3, 8, "#ffd060", 7);
        damage(m, ACTS.r.dmg * 0.4 * P * dmK("r"), { kb: 2, fromX: m.x, fromZ: m.z - 0.1, canCrit: false, src: "kim" }); sfx?.play("sword", { x: m.x, z: m.z }); }));
      if (f === 3) { let best = null, bn = 0; for (const m of alive(x, z, 9)) { const c = alive(m.x, m.z, 3).length; if (c > bn && Math.hypot(m.x - x, m.z - z) > 3) { bn = c; best = m; } }
        if (best) { const bx = best.x, bz = best.z; fx.rune(bx, bz, 3, col, 0.6);
          later(0.5, () => { fx.beam(bx, bz, col, 0.45, 1.1); ghostSwing({ ...ACTS.r, range: 3.2 }, "r", 0.5, bx, bz, col); fx.rocks(bx, bz, 10, 1); fx.shake(8); }); } }
      if (f === 4) { fx.beam(x, z, col, 0.8, 3.2); fx.wave(x, z, a.range + 1.2, col, 0.6, 1.4); }
    }
    void n; void last;
  }
  const taken = () => (hero.kgT > 0 ? 0.6 : 1);
  const vuln = (m) => (m.vulnT > 0 ? 1.25 : 1);
  function tick(dt) {
    if (hero.kgT > 0) { hero.kgT -= dt; if (Math.random() < dt * 10) fx.embers(hero.x + (Math.random() - 0.5) * 0.8, hero.z + (Math.random() - 0.5) * 0.4, 1, "#ffd060", 0.6); }
    for (let i = ZONES.length - 1; i >= 0; i--) {
      const Z = ZONES[i]; Z.t -= dt; if (Z.t <= 0) { ZONES.splice(i, 1); continue; }
      for (const m of near(Z.x, Z.z, Z.r, [])) { if (m.dead) continue;
        if (Z.kind === "slow") { m.slow = Math.max(m.slow, 0.5); m.slowT = Math.max(m.slowT, 0.25); }
        else m.vulnT = 0.25; }
    }
    for (const m of near(hero.x, hero.z, 40, [])) if (m.vulnT > 0) m.vulnT -= dt;
  }
  // tên trên ô chiêu Q E R (daodiem.js đọc dataset.vi)
  function sync() {
    for (const tk of ["Q", "E", "R"]) { const el = document.getElementById("sk_" + SLOT[tk]), b = el?.querySelector("b"); if (!b) continue;
      b.dataset.base ??= b.textContent; const v = EVO[tk][F()]?.s ?? b.dataset.base; b.dataset.vi = v; b.textContent = v; b.dataset.col = F() ? `rgb(${COL[F()]})` : ""; b.style.color = b.dataset.col; }
  }
  const name = (tk) => EVO[tk]?.[F()]?.vi ?? null;
  const desc = (tk) => EVO[tk]?.[F()]?.d ?? null;
  function announce() {   // sau thẻ tên Lột Xác + báo đột phá
    const f = F(); if (!f) return "";
    return ["Q", "E", "R"].map((tk) => `${tk} ${EVO[tk][f].vi}`).join(" · ") + ` · chém 3: ${EVO.N[f].vi}`;
  }
  return { actMod, onStart, onHit, onAct, taken, vuln, tick, sync, name, desc, announce, ZONES };
}

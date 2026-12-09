// LỘT XÁC (bước 1): 5 hình thái của Quỷ Cơ theo đại cảnh giới + khoảnh khắc phá kén khi đột phá
//   Hình thái = st.realm: 0 Quỷ Cơ · 1 Quỷ Văn (vân tím) · 2 Kim Giáp (kiếm + giáp vàng) · 3 Huyết Anh (nguyên anh đỏ bay cạnh) · 4 Pháp Tướng (bóng khổng lồ sau lưng)
//   Bản đầu vẽ chồng lên ảnh động sẵn có (đổi màu vũ khí, phủ sáng, bản thu nhỏ / phóng to) - có ảnh riêng thì thay sau.
//   Phá kén ~2,4 s: tụ khí (chậm cảnh, phóng gần) -> kén nứt -> vỡ (sóng nổ hất quái) -> thẻ tên. Bấm phím / chuột = bỏ qua (vẫn nổ).
//   const LX = initLotXac({ V, fx, sfx, st, hero, near, damage, setZoom, getZoom, log })
//   LX.S(S_ONI) ảnh động theo hình thái · LX.drawBack / drawFront(ctx, S, f, sx, sy, k, t) · LX.drawScreen(ctx, W, H) · LX.start(R) · LX.update(dt) · LX.scale · LX.active · LX.skip()
import { drawChar } from "./sprites.js";

export const FORMS = [
  { vi: "Quỷ Cơ", han: "鬼姬", sub: "Phàm thân", wpn: null },
  { vi: "Quỷ Văn", han: "鬼紋現世", sub: "Vân tím khắc lên thân · Trúc Cơ", wpn: "rgba(170,120,255,0.5)", glow: "#9a6bff", mote: "#c8a8ff" },
  { vi: "Kim Giáp", han: "金甲凝元", sub: "Kiếm hoá kim quang · Kim Đan", wpn: "rgba(255,205,80,0.62)", glow: "#ffcf55", mote: "#ffe08a" },
  { vi: "Huyết Anh", han: "血嬰出世", sub: "Nguyên anh huyết hồng xuất khiếu · Nguyên Anh", wpn: "rgba(255,50,70,0.55)", glow: "#ff3a50", mote: "#ff7080" },
  { vi: "Pháp Tướng", han: "法相天地", sub: "Pháp tướng hiện thân sau lưng · Hoá Thần", wpn: "rgba(255,240,200,0.6)", glow: "#fff0c0", mote: "#fff4d8" },
  // 09/12: 3 cảnh giới mới - pháp tướng đổi màu + to dần (pt / pt2 = màu bóng, sc = cỡ)
  { vi: "Hư Thân", han: "虛空化身", sub: "Thân hoá hư không, pháp tướng lam · Luyện Hư", wpn: "rgba(130,205,255,0.62)", glow: "#7fd0ff", mote: "#c0ecff", pt: "#a8dcff", pt2: "#5aa0ff", sc: 2.1 },
  { vi: "Thiên Nhân", han: "天人合一", sub: "Thiên nhân hợp nhất, pháp tướng ngọc bích · Hợp Thể", wpn: "rgba(120,255,190,0.62)", glow: "#7dffc0", mote: "#c8ffe0", pt: "#b0ffd8", pt2: "#50d090", sc: 2.3 },
  { vi: "Kim Thân", han: "大乘金身", sub: "Đại Thừa kim thân bất hoại · Đại Thừa", wpn: "rgba(255,215,110,0.7)", glow: "#ffd870", mote: "#fff2b0", pt: "#fff0b0", pt2: "#ffc040", sc: 2.55 },
];
const DUR = 2.5, BURST = 1.6;

// vũ khí nhuộm màu hình thái (cache theo hình thái)
function tintWeapons(S, col) {
  const out = {};
  for (const [k, w] of Object.entries(S.weapons ?? {})) {
    const c = document.createElement("canvas"); c.width = w.img.width; c.height = w.img.height;
    const x = c.getContext("2d"); x.drawImage(w.img, 0, 0);
    x.globalCompositeOperation = "source-atop"; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = "lighter"; x.globalAlpha = 0.25; x.drawImage(w.img, 0, 0);
    out[k] = { ...w, img: c };
  }
  return out;
}

export function initLotXac({ V, fx, sfx, st, hero, near, damage, setZoom, getZoom, log = () => {} }) {
  const cache = [];
  let cur = null;   // { R, t, z0, burst, cracks }
  const form = () => FORMS[Math.min(FORMS.length - 1, st.realm ?? 0)];

  function S(base) {
    const R = Math.min(FORMS.length - 1, st.realm ?? 0);
    if (!FORMS[R].wpn) return base;
    return (cache[R] ??= { ...base, weapons: tintWeapons(base, FORMS[R].wpn) });
  }

  // ---- vẽ phía sau thân: pháp tướng, nguyên anh ----
  function drawBack(ctx, Sx, f, sx, sy, k, t) {
    const R = st.realm ?? 0, kV = V.k, hy = V.hy, FP = FORMS[Math.min(FORMS.length - 1, R)], sc = FP.sc ?? 1.9;
    if (R >= 4) {   // Pháp Tướng: bóng khổng lồ mờ đứng lùi sau, thở nhẹ
      // 09/12: vẽ thường (không "lighter") - nền tuyết ban ngày làm bóng cộng sáng thành mảng trắng; lớp ngoài màu đậm, lớp trong màu sáng
      ctx.save();
      const br = 1 + 0.03 * Math.sin(t * 1.6), y2 = sy - 0.45 * kV * V.gy;
      ctx.globalAlpha = 0.16; drawChar(ctx, Sx, hero.anim, hero.dir, f, sx, y2, k * (sc + 0.15) * br, { tint: FP.pt2 ?? "#ffb860" });
      ctx.globalAlpha = 0.26 + 0.05 * Math.sin(t * 2.2);
      drawChar(ctx, Sx, hero.anim, hero.dir, f, sx, y2, k * sc * br, { tint: FP.pt2 ?? "#ffb860" });
      ctx.restore();
    }
    if (R === 3) {   // Huyết Anh: nguyên anh nhỏ bay lượn sau vai, làm theo động tác
      const side = hero.dir >= 1 && hero.dir <= 3 ? -1 : 1, bob = Math.sin(t * 3.1) * 0.12;
      const ax = sx + side * 0.62 * kV, ay = sy - (1.35 + bob) * hy * kV;
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(ax, ay - 0.35 * hy * kV, 0, ax, ay - 0.35 * hy * kV, 0.7 * kV);
      g.addColorStop(0, "rgba(255,80,100,0.45)"); g.addColorStop(1, "rgba(255,20,40,0)"); ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(ax, ay - 0.35 * hy * kV, 0.7 * kV, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.85; drawChar(ctx, Sx, hero.anim, hero.dir, f, ax, ay, k * 0.42, { tint: "#ff5068" });
      ctx.globalAlpha = 0.18; drawChar(ctx, Sx, hero.anim, hero.dir, f, ax, ay, k * 0.42, { tint: "#ffd0d8" });
      ctx.restore();
      if (Math.random() < 0.25) fx.embers(hero.x + side * 0.62, hero.z + 0.05, 1, "#ff6070", 0.4);
    }
  }

  // ---- phủ lên thân: vân sáng theo nhịp, kén lột xác ----
  function drawFront(ctx, Sx, f, sx, sy, k, t) {
    const R = st.realm ?? 0, F = FORMS[Math.min(FORMS.length - 1, R)], kV = V.k, hy = V.hy;
    if (R >= 1 && F.glow) {
      // nhịp đập: Quỷ Văn đập mạnh (vân chạy), Kim Giáp loé sáng quét qua, Huyết Anh / Pháp Tướng âm ỉ
      const p = R === 1 ? Math.pow((Math.sin(t * 3.2) + 1) / 2, 3) : R === 2 ? Math.max(0, 1 - ((t * 0.45) % 1) * 5) : (Math.sin(t * 2) + 1) / 2;
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = (R === 1 ? 0.06 + 0.26 * p : R === 2 ? 0.1 + 0.3 * p : 0.08 + 0.1 * p);
      drawChar(ctx, Sx, hero.anim, hero.dir, f, sx, sy, k, { tint: F.glow });
      ctx.restore();
      if (Math.random() < 0.06 + R * 0.03) fx.embers(hero.x + (Math.random() - 0.5) * 0.6, hero.z + (Math.random() - 0.5) * 0.3, 1, F.mote, 0.9);
    }
    if (!cur) return;
    // kén: sáng dần, nứt, vỡ
    const u = cur.t, cx = sx, cy = sy - 0.95 * hy * kV, rw = 0.75 * kV, rh = 1.25 * hy * kV;
    if (u < BURST) {
      const a = Math.min(1, u / 0.9), F2 = FORMS[cur.R];
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rh * 1.3);
      g.addColorStop(0, `rgba(255,255,255,${0.55 * a})`); g.addColorStop(0.55, hexA(F2.glow, 0.35 * a)); g.addColorStop(1, hexA(F2.glow, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rw * 1.6, rh * 1.3, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.25 + 0.65 * a; drawChar(ctx, Sx, hero.anim, hero.dir, f, sx, sy, k, { tint: "#ffffff" });
      ctx.globalAlpha = 1; ctx.strokeStyle = hexA(F2.glow, 0.5 + 0.4 * a); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(cx, cy, rw * (1.3 - 0.25 * a), rh * (1.1 - 0.12 * a), 0, 0, 7); ctx.stroke();
      if (u > 0.9) {   // vết nứt lan dần
        const c = Math.min(1, (u - 0.9) / (BURST - 0.9));
        ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = 2; ctx.shadowColor = F2.glow; ctx.shadowBlur = 10;
        for (const L of cur.cracks) { ctx.beginPath(); ctx.moveTo(cx, cy); const n = Math.max(1, Math.round(L.length * c));
          for (let i = 0; i < n; i++) ctx.lineTo(cx + L[i][0] * rw * 1.15, cy + L[i][1] * rh * 1.05); ctx.stroke(); }
      }
      ctx.restore();
    } else if (u < BURST + 0.5) {   // mảnh kén văng + vòng sáng
      const v = (u - BURST) / 0.5;
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 1 - v;
      ctx.strokeStyle = FORMS[cur.R].glow; ctx.lineWidth = 6 * (1 - v) + 1;
      ctx.beginPath(); ctx.ellipse(cx, cy, rw * (1.2 + v * 3), rh * (1 + v * 2), 0, 0, 7); ctx.stroke(); ctx.restore();
    }
  }

  // ---- thẻ tên hình thái (màn hình) ----
  function drawScreen(ctx, W, H) {
    if (!cur || cur.t < BURST) return;
    const v = cur.t - BURST, a = Math.min(1, v / 0.2) * Math.min(1, Math.max(0, (cur.hold - v) / 0.5)), F = FORMS[cur.R];
    if (a <= 0) return;
    const y = H * 0.3;
    ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(0, y - 70, 0, y + 60); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.5, "rgba(8,4,14,0.72)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(0, y - 70, W, 130);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const s = 1 + 0.25 * Math.max(0, 1 - v / 0.25);
    ctx.font = `bold ${Math.round(52 * s)}px "KaiTi","STKaiti","SimSun",serif`; ctx.shadowColor = F.glow; ctx.shadowBlur = 24;
    ctx.fillStyle = "#fff3d6"; ctx.fillText(F.han, W / 2, y - 14);
    ctx.shadowBlur = 8; ctx.font = `600 22px "Segoe UI",sans-serif`; ctx.fillStyle = F.glow;
    ctx.fillText(`Lột Xác · ${F.vi}`, W / 2, y + 30);
    ctx.font = `14px "Segoe UI",sans-serif`; ctx.fillStyle = "rgba(255,240,220,0.8)"; ctx.shadowBlur = 0;
    ctx.fillText(F.sub, W / 2, y + 54);
    ctx.restore();
  }

  function start(R) {
    if (R < 1 || R >= FORMS.length) return;
    const cracks = [];
    for (let i = 0; i < 7; i++) { let a = i / 7 * Math.PI * 2 + Math.random() * 0.5, x = 0, y = 0; const L = [];
      for (let j = 0; j < 5; j++) { a += (Math.random() - 0.5) * 0.9; x += Math.cos(a) * 0.2; y += Math.sin(a) * 0.2; L.push([x, y]); } cracks.push(L); }
    cur = { R, t: 0, z0: getZoom(), burst: false, cracks, hold: 1.8 };
    sfx?.play("charge"); log("LỘT XÁC", FORMS[R].vi);
  }
  function skip() { if (cur && cur.t < BURST) cur.t = BURST - 0.001; else if (cur) cur.hold = Math.min(cur.hold, cur.t - BURST + 0.3); }
  function burst() {
    const F = FORMS[cur.R]; cur.burst = true;
    fx.flash(F.glow, 0.55); fx.shake(22); fx.ring(hero.x, hero.z, 6, "rgba(255,240,200,", 0.8, 12); fx.ring(hero.x, hero.z, 3.5, hexA(F.glow, null), 0.6, 8);
    fx.sparks(hero.x, hero.z, 1, 40, F.glow, 9);
    sfx?.play("levelUp"); sfx?.play("thunder", { x: hero.x, z: hero.z });
    for (const m of near(hero.x, hero.z, 6, [])) if (!m.dead) damage(m, 30 + 25 * cur.R, { kb: 8, fromX: hero.x, fromZ: hero.z, stun: 1.2, canCrit: false });
  }
  // dt thật (không bị chậm cảnh): trả về hệ số thời gian cho cảnh
  function update(dt) {
    if (!cur) return;
    cur.t += dt;
    if (cur.t < BURST) {
      if (Math.random() < dt * 40) { const a = Math.random() * 7, r = 2 + Math.random() * 2.5; fx.embers(hero.x + Math.cos(a) * r, hero.z + Math.sin(a) * r * 0.7, 1, FORMS[cur.R].mote, 0.3); }
      if (cur.t > 0.9 && Math.random() < dt * 8) fx.shake(3);
    } else if (!cur.burst) burst();
    // phóng gần lúc tụ khí, trả lại sau khi vỡ
    const zin = cur.t < BURST ? Math.min(1, cur.t / 0.6) : Math.max(0, 1 - (cur.t - BURST) / 0.6);
    setZoom(cur.z0 * (1 + 0.28 * zin));
    if (cur.t >= BURST + cur.hold) { setZoom(cur.z0); cur = null; }
  }
  return {
    S, drawBack, drawFront, drawScreen, start, skip, update, form,
    get active() { return !!cur && cur.t < BURST + 0.15; },
    get busy() { return !!cur; },
    get scale() { return !cur ? 1 : cur.t < BURST ? 0.12 : Math.min(1, 0.3 + (cur.t - BURST) * 1.4); },
  };
}
function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return a == null ? `rgba(${r},${g},${b},` : `rgba(${r},${g},${b},${a})`;
}

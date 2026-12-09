// ĐẠO ĐIỂM (Huyết Nguyệt, 2026-11-28): cộng điểm TỰ CHỌN, GIỮ QUA VÁN - cùng luật Đạo Điểm Vương quốc (static/vq/lib3d/daodiem.js), viết lại cho game 2D.
//   Ngộ Đạo (bốc 1 trong 3 ngọc giản trong ván) vẫn giữ: thẻ = mỗi ván một khác · Đạo Điểm = tiến bộ lâu dài.
//   4 CHIÊU x 25 tầng: N đòn chém thường · Q Phi Trảm · E Huyết Nguyệt · R Giáng Thế
//     mỗi tầng nhỏ +8 % sát thương chiêu đó, hồi chiêu x0,97 · 5 tầng lớn (cấp 1 / 6 / 11 / 16 / 21):
//     SƠ NHẬP · TIỂU THÀNH (hiệu ứng mới + tầm +10 %) · ĐẠI THÀNH (chọn nhánh A / B) · HOÁ CẢNH (dư chấn) · VIÊN MÃN ("Thần · …", bóng ảnh lặp đòn, tầm +20 %)
//     giá 1 tầng nhỏ (09/12): tầng 1-15 = 1 điểm · 16-25 = 2 (đủ 25 tầng 1 chiêu = 35 điểm)
//   4 CHỈ SỐ GỐC x 25 tầng (giá như chiêu), mỗi 5 tầng 1 mốc: Lực · Thân Pháp · Thần Thức · Hộ Thành
//   ĐIỂM: 4 sẵn + 1 / tiểu cảnh lần đầu đạt (Sơ / Trung / Hậu kỳ mỗi cảnh giới) + 3 / chương thắng lần đầu (Tự do: thắng lần đầu) + 1 / trùm hạ lần đầu
//   09/12: thêm điểm NHẬN LẠI MỖI VÁN (sv.ext): mỗi tiểu cảnh đạt trong ván +1 (kể cả đã từng đạt) · Tự do mỗi đợt vô tận qua được +1
//   Lưu riêng 2 chế độ: localStorage "hn_dao_truyen" / "hn_dao_tudo". Tẩy điểm miễn phí ở menu (ngoài trận).
//   import { daoLoad, daoMods, initDao } from "./daodiem.js";
//     daoMods(sv) -> { dmg: {N,Q,E,R}, cd: {Q,E,R}, rng: {..}, tier: {..}, br: {..}, luc, than, thuc, ho, crit, maxHp, taken, speed, atkSpd, dashCd, fm, stele }
//     daoGain(mode, kind, key) -> true nếu lần đầu (kind: "sub" idx | "win" id | "boss" id)
//     initDao({ mode: () => "truyen" | "tudo", inRun: () => bool, onChange }) -> { open(mode?), close(), isOpen, hud(el) }
export const TRACK_MAX = 25, STAT_MAX = 25, BRANCH_LV = 11;
export const BIG = ["Sơ Nhập", "Tiểu Thành", "Đại Thành", "Hoá Cảnh", "Viên Mãn"];
export const BIG_DESC = ["chỉ tăng sức mạnh", "mở hiệu ứng mới · tầm +10 %", "chọn 1 trong 2 nhánh đổi cách đánh", "dư chấn: 0,3 s sau đòn trúng nổ thêm 50 %", "tên \"Thần · …\" · bóng ảnh lặp đòn 60 % · tầm +20 %"];
export const BIG_COLOR = ["#b98aff", "#7ad7ff", "#7dffa8", "#ffb35a", "#ffd166"];
export const tierOf = (lv) => (lv > 0 ? Math.ceil(lv / 5) : 0);
export const costOf = (lv) => (lv <= 15 ? 1 : 2);   // 09/12: rẻ hơn - đủ 25 tầng 1 chiêu = 35 điểm (trước 45)
export const lvCost = (n) => { let s = 0; for (let i = 1; i <= n; i++) s += costOf(i); return s; };
export const mile = (n) => Math.floor((n ?? 0) / 5);
const odd = (n) => Math.ceil(mile(n) / 2), even = (n) => Math.floor(mile(n) / 2);   // mốc 5/15/25 · mốc 10/20

export const TRACKS = {
  N: { vi: "Liên Hoàn Trảm", key: "Chuột", icon: "⚔", fx: "Chảy máu: đòn trúng rỉ máu 3 s",
    A: { vi: "Kiếm Khí Tung Hoành", d: "đòn chém thứ 3 phóng 3 tia kiếm khí" }, B: { vi: "Cuồng Đao", d: "chém nhanh +25 %, mỗi đòn trúng hút 1 máu" } },
  Q: { vi: "Phi Trảm", key: "Q", icon: "🗡", fx: "Hoả Ngân: chỗ đáp đất cháy 2 s",
    A: { vi: "Liên Trảm", d: "tự nhảy chém thêm 1 lần vào quái gần nhất (60 %)" }, B: { vi: "Địa Chấn", d: "vòng đáp đất to gấp 1,6, choáng 0,8 s" } },
  E: { vi: "Huyết Nguyệt", key: "E", icon: "☾", fx: "Hút Huyết: mỗi đòn trúng hồi 1 máu",
    A: { vi: "Song Nguyệt", d: "phóng 2 trăng lưỡi liềm toả chữ V" }, B: { vi: "Huyết Bạo", d: "quái chết khi trúng chiêu nổ máu quanh 2 m (40 %)" } },
  R: { vi: "Giáng Thế", key: "R", icon: "✸", fx: "Lôi Phạt: choáng lâu hơn 0,6 s + sét lan 3 quái",
    A: { vi: "Thiên Lôi", d: "6 đạo sét giáng xuống quái quanh 7 m" }, B: { vi: "Hắc Động", d: "hút quái vào tâm 0,6 s trước khi giáng (+25 %)" } },
};
export const STATS = {
  luc: { vi: "Lực", icon: "💪", d: "+2 % sát thương mọi đòn / tầng", m: "mốc 5 / 15 / 25: +4 % bạo kích · mốc 10 / 20: +8 % máu tối đa" },
  than: { vi: "Thân Pháp", icon: "🌬️", d: "+1,5 % tốc chạy, +2 % tốc chém, lướt hồi -2 % / tầng", m: "mốc 5 / 15 / 25: -5 % sát thương nhận · mốc 10 / 20: +4 % tốc chạy" },
  thuc: { vi: "Thần Thức", icon: "👁️", d: "-1,6 % hồi chiêu Q E R / tầng", m: "mốc 5 / 15 / 25: trận pháp +10 % sát thương · mốc 10 / 20: +1 Đổi Quẻ" },
  ho: { vi: "Hộ Thành", icon: "🏯", d: "+2 % máu Trấn Thành Bia / tầng", m: "mốc 5 / 15 / 25: bình minh bia hồi thêm 4 % · mốc 10 / 20: +10 linh thạch đầu ván" },
};

const KEY = { truyen: "hn_dao_truyen", tudo: "hn_dao_tudo" };
const EMPTY = () => ({ lv: {}, br: {}, sub: -1, win: [], boss: [], ext: 0 });   // ext: điểm nhận lại mỗi ván (tiểu cảnh đã từng đạt, đợt vô tận)
export function daoLoad(mode) { try { return { ...EMPTY(), ...JSON.parse(localStorage.getItem(KEY[mode]) || "{}") }; } catch { return EMPTY(); } }
export function daoSave(mode, sv) { try { localStorage.setItem(KEY[mode], JSON.stringify(sv)); } catch { /* chế độ riêng tư */ } }
export const daoPoints = (sv) => 4 + Math.max(0, sv.sub + 1) + 3 * sv.win.length + sv.boss.length + (sv.ext ?? 0);
export function daoAdd(mode, n) { const sv = daoLoad(mode); sv.ext = (sv.ext ?? 0) + n; daoSave(mode, sv); }
export const daoSpent = (sv) => Object.values(sv.lv).reduce((s, n) => s + lvCost(n), 0);
// ghi nhận mốc lần đầu -> true nếu được điểm mới
export function daoGain(mode, kind, key) {
  const sv = daoLoad(mode);
  if (kind === "sub") { if (key <= sv.sub) return false; sv.sub = key; }
  else { const a = sv[kind]; if (a.includes(key)) return false; a.push(key); }
  daoSave(mode, sv); return true;
}
export function daoMods(sv) {
  const L = (k) => sv.lv[k] ?? 0, luc = L("luc"), than = L("than"), thuc = L("thuc"), ho = L("ho");
  const m = { dmg: {}, cd: {}, rng: {}, tier: {}, br: {}, luc, than, thuc, ho };
  for (const t in TRACKS) {
    const n = L(t), T = tierOf(n);
    m.dmg[t] = (1 + 0.08 * n) * (1 + 0.02 * luc);
    m.cd[t] = Math.pow(0.97, n) * (t === "N" ? 1 : 1 - 0.016 * thuc);
    m.rng[t] = 1 + (T >= 2 ? 0.1 : 0) + (T >= 5 ? 0.1 : 0);
    m.tier[t] = T; m.br[t] = n >= BRANCH_LV ? sv.br[t] ?? null : null;
  }
  m.crit = 0.04 * odd(luc); m.maxHp = 1 + 0.08 * even(luc);
  m.taken = Math.pow(0.95, odd(than)); m.speed = (1 + 0.015 * than) * (1 + 0.04 * even(than)); m.atkSpd = 1 + 0.02 * than; m.dashCd = 1 - 0.02 * than;
  m.fm = 1 + 0.1 * odd(thuc); m.reroll = even(thuc);
  m.stele = 1 + 0.02 * ho; m.dawn = 0.04 * odd(ho); m.stone = 10 * even(ho);
  return m;
}

const CSS = `
#dao{display:none;background:#000c;z-index:102}#dao.show{display:flex}
#dao .win{position:relative;width:min(1080px,95vw);max-height:90vh;overflow-y:auto;box-sizing:border-box;padding:16px 24px 20px;background:linear-gradient(#1a1410,#0c0908);text-align:left;font:13px/1.5 "Segoe UI",sans-serif;color:#d8ccb4}
#dao h2{font:700 24px serif;color:#f0d8a8;letter-spacing:4px;margin:0 0 4px;text-align:center}
#dao .x{position:absolute;right:12px;top:10px;font-size:13px;padding:4px 10px}
#dao .pts{text-align:center;margin-bottom:10px;color:#bfae98}#dao .pts b{font:700 22px serif;color:#ffd98a;margin:0 4px}
#dao .tabs{display:flex;justify-content:center;gap:8px;margin-bottom:10px}#dao .tabs button{font-size:13px;padding:4px 14px;opacity:.5}#dao .tabs button.on{opacity:1}
#dao .grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
#dao .win{overflow-x:hidden}#dao .body button{min-width:0;letter-spacing:0;font-family:"Segoe UI",sans-serif;text-transform:none}
#dao .tr{min-width:0;border:1px solid #4a3a28;border-radius:6px;background:#120e0b;padding:8px 10px;display:flex;flex-direction:column;gap:4px}
#dao .tr h4{margin:0;font:700 15px serif;color:#e8d2a0;display:flex;justify-content:space-between;align-items:center}#dao .tr h4 small{font:12px "Segoe UI";color:#8a7a60}
#dao .tier{font:700 12px serif;letter-spacing:1px}
#dao .bar{display:flex;gap:1px;width:100%;height:8px;overflow:hidden}#dao .bar i{flex:1 1 0;min-width:0;background:#2a2018;border-radius:1px}#dao .bar i.on{background:var(--c)}#dao .bar i:nth-child(5n){box-shadow:1px 0 0 #0b0809}
#dao .row{display:flex;gap:6px;align-items:center}#dao .row button{flex:1;font-size:13px;padding:3px 0}
#dao .row button:disabled{opacity:.35;cursor:default}
#dao .ds{font-size:12px;color:#a8987e}#dao .ds b{color:#d6b56d}#dao .ds .lock{opacity:.5}
#dao .brs{display:flex;gap:6px}#dao .brs button{flex:1;font-size:11.5px;line-height:1.3;padding:5px 4px;text-align:left;white-space:normal}#dao .brs button.on{outline:2px solid #7dffa8;background:#16301e}
#dao .sec{font:700 14px serif;color:#d6b56d;margin:14px 0 6px;letter-spacing:2px}
#dao .foot{display:flex;justify-content:space-between;align-items:center;margin-top:12px;color:#8a7a60;font-size:12px}
#dao .foot button{font-size:12px;padding:4px 12px}
.sk .dao{position:absolute;left:3px;top:2px;font:700 9px sans-serif;letter-spacing:-1px;pointer-events:none}
`;

export function initDao({ mode, inRun, onChange = () => {} }) {
  if (!document.getElementById("dao-css")) { const s = document.createElement("style"); s.id = "dao-css"; s.textContent = CSS; document.head.appendChild(s); }
  const box = document.createElement("div"); box.className = "ov"; box.id = "dao";
  box.innerHTML = `<div class="win frame"><button class="x">Đóng <span class="k">K</span></button><h2>ĐẠO ĐIỂM · QUỶ CƠ</h2><div class="tabs"></div><div class="pts"></div><div class="body"></div></div>`;
  document.body.appendChild(box);
  let open = false, cur = "tudo";
  const $b = box.querySelector(".body");
  box.querySelector(".x").onclick = () => api.close();
  const bar = (n, col) => `<div class="bar" style="--c:${col}">${Array.from({ length: 25 }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div>`;
  function render() {
    const sv = daoLoad(cur), left = daoPoints(sv) - daoSpent(sv), run = inRun();
    box.querySelector(".tabs").innerHTML = run ? "" : ["truyen", "tudo"].map((k) => `<button data-m="${k}" class="${k === cur ? "on" : ""}">${k === "truyen" ? "📜 Truyện" : "⚔ Tự do"}</button>`).join("");
    box.querySelectorAll(".tabs button").forEach((b) => (b.onclick = () => { cur = b.dataset.m; render(); }));
    box.querySelector(".pts").innerHTML = `Còn<b>${left}</b>điểm · đã dùng ${daoSpent(sv)} / ${daoPoints(sv)} <small>(${run ? (cur === "truyen" ? "Truyện" : "Tự do") + " · " : ""}mỗi tiểu cảnh trong ván +1 · mỗi đợt vô tận +1 · chương thắng / trùm hạ lần đầu)</small>`;
    const card = (k, info, isStat) => {
      const n = sv.lv[k] ?? 0, T = tierOf(n), col = isStat ? "#d6b56d" : BIG_COLOR[Math.max(0, T - 1)], max = isStat ? STAT_MAX : TRACK_MAX;
      const c = n < max ? costOf(n + 1) : 0, can = n < max && left >= c;
      let h = `<div class="tr"><h4><span>${info.icon} ${isStat ? info.vi : (T >= 5 ? "Thần · " : "") + info.vi}</span><small>${isStat ? "" : info.key + " · "}${n} / ${max}</small></h4>`;
      h += isStat ? `<div class="tier" style="color:#d6b56d">Mốc ${mile(n)} / 5</div>` : `<div class="tier" style="color:${T ? col : "#6a5a48"}">${T ? BIG[T - 1] : "Chưa tu luyện"}</div>`;
      h += bar(n, col);
      h += `<div class="row"><button data-k="${k}" data-d="1" ${can ? "" : "disabled"}>+ 1 tầng ${c ? `(${c} điểm)` : "(tối đa)"}</button></div>`;
      if (isStat) h += `<div class="ds">${info.d}<br>${info.m}</div>`;
      else {
        const nb = T < 5 ? `Tầng lớn kế (${T * 5 + 1}): <b>${BIG[T]}</b> - ${BIG_DESC[T]}` : "Đã viên mãn";
        h += `<div class="ds">Hiện: <b>+${Math.round(8 * n)} %</b> sát thương${k !== "N" ? `, hồi chiêu <b>-${Math.round((1 - Math.pow(0.97, n)) * 100)} %</b>` : ""}<br>`
          + `<span class="${T >= 2 ? "" : "lock"}">✦ Tiểu Thành: ${info.fx}</span><br>${nb}</div>`;
        h += `<div class="brs">${["A", "B"].map((b) => `<button data-br="${k}:${b}" class="${sv.br[k] === b ? "on" : ""}" ${n >= BRANCH_LV ? "" : "disabled"} title="${info[b].d}"><b>${b} · ${info[b].vi}</b><br>${info[b].d}</button>`).join("")}</div>`;
      }
      return h + "</div>";
    };
    $b.innerHTML = `<div class="sec">CHIÊU THỨC</div><div class="grid">${Object.entries(TRACKS).map(([k, v]) => card(k, v, false)).join("")}</div>`
      + `<div class="sec">CHỈ SỐ GỐC</div><div class="grid">${Object.entries(STATS).map(([k, v]) => card(k, v, true)).join("")}</div>`
      + `<div class="foot"><span>Đại Thành (tầng 11) mở chọn nhánh - đổi nhánh miễn phí. Thẻ Ngộ Đạo trong ván vẫn cộng thêm.</span>${run ? "<span>Tẩy điểm: ra menu</span>" : `<button class="reset">↺ Tẩy điểm (miễn phí)</button>`}</div>`;
    $b.querySelectorAll("button[data-k]").forEach((b) => (b.onclick = () => {
      const s = daoLoad(cur), k = b.dataset.k, n = s.lv[k] ?? 0; if (daoPoints(s) - daoSpent(s) < costOf(n + 1)) return;
      s.lv[k] = n + 1; if (s.lv[k] === BRANCH_LV && TRACKS[k] && !s.br[k]) s.br[k] = "A";
      daoSave(cur, s); render(); onChange(cur);
    }));
    $b.querySelectorAll("button[data-br]").forEach((b) => (b.onclick = () => { const [k, v] = b.dataset.br.split(":"), s = daoLoad(cur); s.br[k] = v; daoSave(cur, s); render(); onChange(cur); }));
    const r = $b.querySelector(".reset"); if (r) r.onclick = () => { const s = daoLoad(cur); s.lv = {}; s.br = {}; daoSave(cur, s); render(); onChange(cur); };
  }
  const api = {
    get isOpen() { return open; },
    open(m) { cur = m ?? mode() ?? cur; open = true; box.classList.add("show"); render(); },
    close() { open = false; box.classList.remove("show"); },
    toggle(m) { open ? api.close() : api.open(m); },
    // chấm tầng lớn trên 4 ô chiêu HUD (gọi khi đổi điểm)
    hud() {
      const sv = daoLoad(mode() ?? cur), id = { Q: "sk_q", E: "sk_e", R: "sk_r" };
      for (const [k, el] of Object.entries(id)) {
        const e = document.getElementById(el); if (!e) continue; let d = e.querySelector(".dao"); if (!d) { d = document.createElement("span"); d.className = "dao"; e.appendChild(d); }
        const T = tierOf(sv.lv[k] ?? 0); d.textContent = T ? "◆".repeat(T) : "";
        const nb = e.querySelector("b"); if (nb) { nb.dataset.vi ??= nb.textContent; nb.textContent = nb.dataset.vi; nb.style.color = T >= 5 ? "#ffd166" : nb.dataset.col ?? ""; nb.style.textShadow = T >= 5 ? "0 0 6px #ffb020" : ""; } d.style.color = T ? BIG_COLOR[T - 1] : ""; d.title = T ? `Đạo Điểm: ${BIG[T - 1]}` : "";
      }
    },
  };
  return api;
}

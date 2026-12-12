// VÙNG CHẾ ĐỘ TỰ DO (kế hoạch mục 11, bước 1 - 12/12): đầu ván chọn vùng (hoặc ngẫu nhiên), vào vô tận cứ 5 đợt sang vùng kế.
//   Mỗi vùng: cảnh riêng (THEMES ở map.js) + bộ quái riêng (thay một phần quái gốc của Làng bằng quái vùng) + trùm riêng (đợt 5, 10, 15...).
//   regionAt(start, n) -> vùng của đợt n (0 = đợt 1) · regionWaves(waves, R) -> bộ quái đã thay · buildRegionMenu(el, onPick)

export const ORDER = ["lang", "coc", "hem", "hai", "thiet", "dai", "long"];
// sub: quái gốc -> [[quái mới, tỉ lệ thay, hệ số số lượng]] (quái mới to hơn thì ra ít con hơn) · boss: trùm thay Cổ Thụ ở đợt trùm
export const REGIONS = {
  lang: { vi: "Làng Thanh Thạch", icon: "🏚", theme: "lang", quai: "xác sống, Warrok, Heo Nanh, Thiết Ma Giáp", boss: ["boss"], trum: "Cổ Thụ Yêu Vương", sub: {} },
  coc: { vi: "Tử Vân Cốc", icon: "🔮", theme: "coc", quai: "Oán Hồn bay (tháp đất không với tới), Phá Trận Ma phá công trình", boss: ["langchu", "hanphong"], trum: "Lý Trưởng Hoá Thi + Hàn Phong phản đồ",
    sub: { zombie: [["zombie", 0.65], ["ghost", 0.35]], runner: [["runner", 0.55], ["ghost", 0.45]], warrok: [["warrok", 0.5], ["phatran", 0.5]] } },
  hem: { vi: "Hẻm Nanh Heo", icon: "🐗", theme: "hem", quai: "Heo Nanh húc thẳng, Heo Phá Trận, nhiều Bạo Thi", boss: ["vuaheo"], trum: "Vua Heo Nanh",
    sub: { runner: [["runner", 0.8], ["heonanh", 0.2, 0.4]], warrok: [["warrok", 0.4], ["heophatran", 0.6]], spitter: [["spitter", 0.5], ["bomber", 0.5]], thietma: [["heonanh", 1, 1.5]] } },
  hai: { vi: "Biển Tinh Hải", icon: "🌊", theme: "hai", quai: "Thủy Ma chạy nhanh, Độc Thi phun độc dày", boss: ["hailong"], trum: "Hải Long Ma (lặn, trồi dưới chân, phun cột nước)",
    sub: { zombie: [["zombie", 0.7], ["thuyma", 0.3, 0.7]], runner: [["runner", 0.6], ["thuyma", 0.4]], heonanh: [["thuyma", 1, 1.2]], bomber: [["bomber", 0.5], ["spitter", 0.5]] } },
  thiet: { vi: "Thiết Vương quốc", icon: "⚙", theme: "thiet", quai: "Thiết Binh, Nỏ Thiết bắn xa, Thiết Ma Giáp - quân máy đánh nhau với xác sống", boss: ["thiettuong"], trum: "Thiết Tướng Quân (gọi pháo)", factions: true,
    sub: { zombie: [["zombie", 0.7], ["thietbinh", 0.3, 0.4]], spitter: [["thietno", 1]], heonanh: [["thietbinh", 1, 1.3]], warrok: [["warrok", 0.5], ["thietma", 0.5, 0.6]] } },
  dai: { vi: "Phi Thăng Đài", icon: "⛩", theme: "dai", quai: "Ảnh Sứ bóng đen, sét trời đánh xuống bãi", boss: ["huyetsu"], trum: "Huyết Nguyệt Sứ (dịch chuyển, trăng máu)", storm: true,
    sub: { runner: [["runner", 0.8], ["anhsu", 0.2, 0.35]], heonanh: [["anhsu", 1, 0.6]], warrok: [["warrok", 0.7], ["anhsu", 0.3, 1.2]] } },
  // 12/12: vùng rồng - Hoả Long Con bay phun lửa, Băng Long bổ nhào, trùm Hắc Viêm Ma Long (phun lửa theo vệt, gọi rồng con)
  long: { vi: "Long Uyên", icon: "🐉", theme: "long", quai: "Hoả Long Con bay phun lửa, Băng Long bổ nhào (lính kiếm không với tới - cần tháp cung)", boss: ["rongquy"], trum: "Hắc Viêm Ma Long (phun lửa, gọi rồng con)",
    sub: { runner: [["runner", 0.75], ["rongcon", 0.25, 0.5]], spitter: [["spitter", 0.4], ["rongcon", 0.6, 0.8]], warrok: [["warrok", 0.6], ["rongxanh", 0.4, 0.35]], heonanh: [["heonanh", 0.6], ["rongcon", 0.4, 0.6]] } },
};
export const regionAt = (start, n) => REGIONS[ORDER[(ORDER.indexOf(start) + Math.floor(Math.max(0, n) / 5)) % ORDER.length]];
export const regionId = (R) => ORDER.find((k) => REGIONS[k] === R) ?? "lang";

// thay quái gốc bằng quái vùng; trùm "boss" (Cổ Thụ) đổi thành trùm vùng
export function regionWaves(waves, R) {
  const out = new Map(), add = (t, c) => { if (c > 0) out.set(t, (out.get(t) ?? 0) + c); };
  for (const [t, c] of waves) {
    if (t === "boss") { for (const b of R.boss) add(b, 1); continue; }
    const rule = R.sub[t]; if (!rule) { add(t, c); continue; }
    for (const [nt, sh, k = 1] of rule) add(nt, Math.round(c * sh * k));
  }
  return [...out];
}

// HUYẾT KHẾ (bước 4): luật khó tự chọn đầu ván Tự do - mỗi 5 đợt trụ được cộng thêm Đạo Điểm = tổng điểm khế đã bật
export const KHE = {
  huyetthe: { vi: "Huyết Thể", ic: "🩸", d: 2, txt: "quái +35 % máu" },
  baono: { vi: "Bạo Nộ", ic: "💢", d: 1, txt: "quái đánh đau +30 %" },
  vohoi: { vi: "Vô Hồi", ic: "🥀", d: 1, txt: "giữa đợt không hồi máu tướng, bia hồi một nửa" },
  banhan: { vi: "Bần Hàn", ic: "💰", d: 1, txt: "xây / nâng công trình đắt hơn 35 %" },
  longhanh: { vi: "Tinh Anh Lộng Hành", ic: "★", d: 2, txt: "tinh anh ra gấp đôi, thêm ấn" },
  quanthan: { vi: "Tâm Ma Quấn Thân", ic: "☯", d: 2, txt: "Tâm Ma săn tướng ngay từ đợt đầu, thêm 1 con" },
};
const KHE_KEY = "hn_huyet_khe";
export const kheLoad = () => { try { return (JSON.parse(localStorage.getItem(KHE_KEY) || "[]")).filter((k) => KHE[k]); } catch { return []; } };
const kheSave = (a) => { try { localStorage.setItem(KHE_KEY, JSON.stringify(a)); } catch { /* bỏ qua */ } };
export const kheHeat = (a) => a.reduce((s, k) => s + (KHE[k]?.d ?? 0), 0);
// áp luật khế vào st (gọi lại được: chỉ đặt giá trị, không nhân dồn)
export function applyKhe(st, list) {
  const on = (k) => list.includes(k);
  st.kheHp = on("huyetthe") ? 1.35 : 1; st.kheDmg = on("baono") ? 1.3 : 1; st.kheNoHeal = on("vohoi"); st.ctCost = on("banhan") ? 1.35 : 1;
  st.kheElite = on("longhanh") ? 2 : 1; st.kheTam = on("quanthan"); st.kheHeat = kheHeat(list);
}
const KCSS = `#storyList .khe{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:2px 0 6px}#storyList .khe button{display:flex;flex-direction:column;align-items:flex-start;padding:6px 10px;text-align:left;font:700 13px 'Segoe UI',sans-serif;letter-spacing:0;background:rgba(40,16,18,.8);border:1px solid #6a3a30;opacity:.75}
#storyList .khe button small{font:400 11.5px 'Segoe UI',sans-serif;color:#d8b8a8}#storyList .khe button.on{opacity:1;background:linear-gradient(#7a1a14,#4a0e0c);border-color:#ffb060;box-shadow:0 0 10px #ff604066}
#storyList .kh{font:13px 'Segoe UI',sans-serif;color:#e8c8a0;text-align:center}#storyList .kh b{color:#7dffa8}`;
export function buildRegionMenu(el, onPick) {
  if (!document.getElementById("kheCss")) { const c = document.createElement("style"); c.id = "kheCss"; c.textContent = KCSS; document.head.appendChild(c); }
  let sel = kheLoad();
  const kheH = () => `<div class="kh">🩸 <b style="color:#ffb090">Huyết Khế</b> - bật luật khó, mỗi 5 đợt trụ được thêm <b>+${kheHeat(sel)} Đạo Điểm</b></div><div class="khe">`
    + Object.entries(KHE).map(([k, K]) => `<button data-khe="${k}" class="${sel.includes(k) ? "on" : ""}">${K.ic} ${K.vi} · ${K.d}☯<small>${K.txt}</small></button>`).join("") + `</div>`;
  el.innerHTML = `<div class="cg">Chọn vùng trấn thủ <small>(vào vô tận: cứ 5 đợt sang vùng kế, công trình giữ nguyên)</small></div><div class="khewrap">${kheH()}</div>`
    + ORDER.map((k) => { const R = REGIONS[k]; return `<button class="ch" data-id="${k}"><b>${R.icon} ${R.vi}</b><small>${R.quai} · trùm: ${R.trum}</small></button>`; }).join("")
    + `<button class="ch" data-id="ngau"><b>🎲 Ngẫu nhiên</b><small>bốc thăm 1 vùng</small></button><button class="back">‹ Quay lại</button>`;
  for (const b of el.querySelectorAll(".ch[data-id]")) b.onclick = () => onPick(b.dataset.id === "ngau" ? ORDER[Math.floor(Math.random() * ORDER.length)] : b.dataset.id);
  const W = el.querySelector(".khewrap");
  W.onclick = (e) => { const b = e.target.closest("button[data-khe]"); if (!b) return; const k = b.dataset.khe; sel = sel.includes(k) ? sel.filter((q) => q !== k) : [...sel, k]; kheSave(sel); W.innerHTML = kheH(); };
  return el;
}

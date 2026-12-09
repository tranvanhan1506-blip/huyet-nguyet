// HÉ LỘ TẦNG TIẾP THEO (Ngộ Đạo bước 6):
//   - nhãn "➔ cảnh giới kế" cạnh tên + tooltip 3 dòng · chấm cấp + tooltip "Hiện tại / Ngộ Đạo / Bậc sau / Cảnh giới sau" trên 4 ô chiêu
//   - bảng THIÊN THƯ (phím C hoặc bấm tên cảnh giới): thẻ "Cảnh Giới" (5 mốc, chọn mốc xem quyền lợi, mốc xa mờ dần) + thẻ "Đồ Giám Công Pháp" (3 cột, thẻ chưa ngộ hé nửa, thẻ Địa bí ẩn)
//   initThienThu({ st, hero, REALMS, SUBS, ACTS, HERO }) -> { open(tab), close(), isOpen, hud() } (hud() gọi mỗi 0,1 s để cập nhật chấm cấp / nhãn)
import { NGO, BRANCH, RAR, ngoLv } from "./ngodao.js";

// quyền lợi từng đại cảnh giới (đúng với game.js: realmUp + bước 5)
const PERKS = [
  { seal: null, aura: "Chưa có hào quang", tease: "Đang rèn nền tảng: nắm nhịp chém, gom Linh Khí, dựng trận." },
  { seal: "築基固本", aura: "Hào quang tím", tease: "Vòng ấn ký thứ nhất sáng lên quanh bãi." },
  { seal: "金丹凝元", aura: "Hào quang vàng, hạt kim quang bốc lên", tease: "Kim đan kết thành: chiêu thức sinh kim quang." },
  { seal: "元嬰出竅", aura: "Hào quang huyết hồng", tease: "Nguyên anh xuất khiếu: uy áp đỏ rực." },
  { seal: "化神通玄", aura: "Pháp tướng hiện sau lưng", tease: "Pháp tướng hiện thân, trời đất đổi sắc." },
  { seal: "煉虛合道", aura: "Pháp tướng hoá lam hư không", tease: "Thân hoá hư không: pháp tướng to hơn, ánh lam lạnh." },
  { seal: "天人合一", aura: "Pháp tướng ngọc bích", tease: "Thiên nhân hợp nhất: pháp tướng ngọc bích sừng sững." },
  { seal: "大乘金身", aura: "Kim thân + pháp tướng vàng khổng lồ", tease: "Đại Thừa kim thân bất hoại - đỉnh tu hành." },
];
// thẻ liên quan mỗi ô chiêu
const SKILL_CARDS = { q: ["song_kiem", "van_kiem", "hoi_phong"], e: ["doat_hon", "phan_chan"], r: ["huyet_te", "thien_ma", "cuong_huyet"], dash: ["ngu_phong", "anh_bo"] };
const SKILL_VI = { q: "Phi Trảm (nhảy chém)", e: "Huyết Nguyệt", r: "Giáng Thế", dash: "Lướt" };
const strip = (h) => h.replace(/<br>/g, " · ");

export function initThienThu({ st, hero, REALMS, SUBS, ACTS, HERO, TH }) {
  const $ = (id) => document.getElementById(id), box = $("thienthu"), tip = $("tip");
  let open = false, tab = "canh", sel = 1;
  // ---- tooltip chung ----
  const showTip = (el, html) => { tip.innerHTML = html; tip.style.display = "block"; const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px"; tip.style.top = Math.max(8, r.top - h - 10) + "px"; };
  const hideTip = () => { tip.style.display = "none"; };
  const nextName = () => REALMS[st.realm + 1]?.vi;
  const realmTip = () => {
    const n = nextName(), need = REALMS[st.realm].subs;
    if (!n) return `<b>${REALMS[st.realm].vi}</b><br>Đỉnh tu hành.`;
    const left = need.slice(st.sub).reduce((a, b) => a + b, 0) - Math.floor(st.xp ?? 0);
    return `<b>➔ ${n}</b><br>Cần: qua ${SUBS.slice(st.sub).join(", ")} (còn ~${Math.max(0, left)} tu vi) rồi Độ Kiếp (G) hoặc chờ bình minh<br>`
      + `Quyền lợi: +máu, +sát thương, chiêu rộng hơn, ngọc giản Huyền / Địa dễ ra hơn<br><i>${PERKS[st.realm + 1].tease}</i><br><small>Bấm C: mở Thiên Thư</small>`;
  };
  const skillTip = (k) => {
    const cd = HERO.cd[k], a = ACTS[k], cards = SKILL_CARDS[k].map((id) => NGO.find((c) => c.id === id));
    let h = `<b>${SKILL_VI[k]}</b><br>Hiện tại: ${a ? `sát thương ${a.dmg} · tầm ${(a.range * (1 + 0.06 * st.realm)).toFixed(1)} m · ` : ""}hồi ${cd} s`;
    const tk = { q: "Q", e: "E", r: "R" }[k], evo = tk && TH?.name(tk);
    if (evo) h += `<div class="tsec">Lột Xác · tiến hoá</div>⟡ ${evo}: ${TH.desc(tk)}`;
    const own = cards.filter((c) => ngoLv(st, c.id));
    if (own.length) h += `<div class="tsec">Ngộ Đạo đang có</div>` + own.map((c) => `${c.icon} ${c.vi} <span class="lv">cấp ${ngoLv(st, c.id)}</span>`).join("<br>");
    const nxt = cards.filter((c) => ngoLv(st, c.id) < c.max);
    if (nxt.length) h += `<div class="tsec">Bậc sau</div>` + nxt.slice(0, 2).map((c) => {
      const br = NGO.filter((x) => x.br === c.br && x.rar !== "dia" && ngoLv(st, x.id)).length;
      return c.rar === "dia" && br < 2 ? `<span class="lock">🔒 ${c.vi}: cần 2 thẻ ${BRANCH[c.br].vi}</span>` : `${c.icon} ${c.vi}: ${strip(c.d(ngoLv(st, c.id) + 1))}`; }).join("<br>");
    if (nextName()) h += `<div class="tsec">Cảnh giới sau · ${nextName()}</div><span class="lock">chiêu rộng hơn 6% · rung mạnh hơn · ${PERKS[st.realm + 1].aura.toLowerCase()}</span>`;
    return h;
  };
  // gắn sự kiện
  const nameEl = $("name");
  nameEl.style.pointerEvents = "auto"; nameEl.style.cursor = "pointer";
  nameEl.onmouseenter = () => showTip(nameEl, realmTip()); nameEl.onmouseleave = hideTip; nameEl.onclick = () => api.open("canh");
  for (const k of ["q", "e", "r", "dash"]) { const el = $("sk_" + k); el.style.pointerEvents = "auto"; el.onmouseenter = () => showTip(el, skillTip(k)); el.onmouseleave = hideTip; }

  // ---- bảng Thiên Thư ----
  const renderCanh = () => {
    const nodes = REALMS.map((R, i) => { const s = i < st.realm ? "qua" : i === st.realm ? "nay" : i === st.realm + 1 ? "toi" : i === REALMS.length - 1 ? "dich" : "khoa";
      const ic = { qua: "✓", nay: "●", toi: "◎", khoa: "🔒", dich: "✦" }[s];
      return `<div class="node ${s}${i === sel ? " sel" : ""}" data-i="${i}"><i>${ic}</i><b>${R.vi}</b><small>${{ qua: "đã qua", nay: "hiện tại", toi: "sắp tới", khoa: "chưa mở", dich: "đích cuối" }[s]}</small></div>`; }).join('<span class="arr">➔</span>');
    const i = sel, R = REALMS[i], P = PERKS[i], far = i > st.realm + 1, dia = NGO.filter((c) => c.rar === "dia");
    let d = `<h4>${R.vi}${i === st.realm ? " · " + SUBS[st.sub] : ""}</h4>`;
    if (i < st.realm) d += `<p>Đã vượt qua. ${P.aura}.</p>`;
    else {
      d += `<p><b>Điều kiện:</b> ${i === 0 ? "khởi đầu" : `Viên Mãn ${REALMS[i - 1].vi} (tu vi ${REALMS[i - 1].subs.filter(isFinite).join(" + ")}) rồi Độ Kiếp`}</p>`;
      d += `<p><b>Tiểu cảnh:</b> ${SUBS.map((s, j) => `${s} ${isFinite(R.subs[j]) ? R.subs[j] : "∞"}`).join(" ➔ ")} · mỗi lần lên tiểu cảnh = 1 lần Ngộ Đạo</p>`;
      if (i > 0) d += `<p><b>Quyền lợi:</b> +70 máu và +25% sát thương (Độ Kiếp) / +35 máu +12% (bình minh) · chiêu rộng hơn ${6 * i}% · ${P.aura}${P.seal ? ` · vòng ấn ký <span class="seal">${P.seal}</span> sáng lên` : ""}</p>`;
      d += far ? `<p class="blur">Ngọc giản bậc cao: ${dia.map((c) => c.vi).join(" · ")}<br>Biến hoá chiêu thức ở tầng này còn bị thiên cơ che khuất…</p>` : `<p><b>Ngọc giản:</b> Huyền ${Math.round(30 * (1 + i * 0.35))}% · Địa mở khi có 2 thẻ cùng nhánh</p>`;
      d += `<p class="tease">${P.tease}</p>`;
    }
    return `<div class="road">${nodes}</div><div class="detail">${d}</div>`;
  };
  const renderDoGiam = () => Object.entries(BRANCH).map(([br, B]) => `<div class="col"><h4 style="color:${B.col}">${B.vi}</h4>` + NGO.filter((c) => c.br === br).map((c) => {
    const l = ngoLv(st, c.id), own = NGO.filter((x) => x.br === br && x.rar !== "dia" && ngoLv(st, x.id)).length, R = RAR[c.rar];
    if (l) return `<div class="cd own" style="--rc:${R.col}"><span class="ic">${c.icon}</span><div><b>${c.vi}</b> <em>${R.vi} · cấp ${l}/${c.max}</em><p>${c.d(l)}</p></div></div>`;
    if (c.rar === "dia" && own < 2) return `<div class="cd myst" style="--rc:${R.col}"><span class="ic">❖</span><div><b>${c.vi}</b> <em>${R.vi} · tuyệt kỹ</em><p>🔒 Cần 2 thẻ ${B.vi} (có ${own})</p></div></div>`;
    return `<div class="cd" style="--rc:${R.col}"><span class="ic">${c.icon}</span><div><b>${c.vi}</b> <em>${R.vi} · chưa ngộ</em><p class="half">${c.d(1)}</p></div></div>`;
  }).join("") + `</div>`).join("");
  const render = () => {
    box.querySelector(".tabs").innerHTML = `<button data-t="canh" class="${tab === "canh" ? "on" : ""}">Thiên Thư Cảnh Giới</button><button data-t="giam" class="${tab === "giam" ? "on" : ""}">Đồ Giám Công Pháp</button>`;
    box.querySelector(".body").innerHTML = tab === "canh" ? renderCanh() : `<div class="giam">${renderDoGiam()}</div>`;
    box.querySelectorAll(".tabs button").forEach((b) => (b.onclick = () => { tab = b.dataset.t; render(); }));
    box.querySelectorAll(".node").forEach((n) => (n.onclick = () => { sel = +n.dataset.i; render(); }));
  };
  const onKey = (e) => { if (!open) return; if (e.code === "Escape" || e.code === "KeyC") { e.preventDefault(); e.stopPropagation(); api.close(); }
    else if (e.code === "ArrowRight" || e.code === "ArrowLeft") { e.preventDefault(); e.stopPropagation(); if (tab === "canh") { sel = Math.max(0, Math.min(REALMS.length - 1, sel + (e.code === "ArrowRight" ? 1 : -1))); render(); } }
    else if (e.code === "Tab") { e.preventDefault(); e.stopPropagation(); tab = tab === "canh" ? "giam" : "canh"; render(); } };
  addEventListener("keydown", onKey, true);
  box.querySelector(".x").onclick = () => api.close();
  const api = {
    get isOpen() { return open; },
    open(t = "canh") { if (open || st.choosing || st.phase === "menu") return; open = true; tab = t; sel = Math.min(REALMS.length - 1, st.realm + 1); st.choosing = true; st.ttOpen = true; hideTip(); render(); box.classList.add("show"); },
    close() { if (!open) return; open = false; st.choosing = false; st.ttOpen = false; box.classList.remove("show"); },
    hud() {
      $("nextR").textContent = nextName() ? "➔ " + nextName() : "";
      for (const k of ["q", "e", "r", "dash"]) {
        // mỗi thẻ Ngộ Đạo liên quan = 1 chấm: mờ (chưa ngộ) / vàng (đã có) / sáng trắng (đủ cấp)
        const cs = SKILL_CARDS[k].map((id) => NGO.find((c) => c.id === id)), cls = cs.map((c) => { const l = ngoLv(st, c.id); return l >= c.max ? "on full" : l ? "on" : ""; });
        const el = $("sk_" + k).querySelector(".pips"), key = cls.join(",");
        if (el.dataset.k !== key) { el.dataset.k = key; el.innerHTML = cls.map((c) => `<u class="${c}"></u>`).join(""); }
      }
    },
  };
  return api;
}

// NGỘ ĐẠO: mỗi lần lên tiểu cảnh (Sơ -> Trung -> Hậu kỳ) hoặc đột phá đại cảnh giới -> chọn 1 trong 3 ngọc giản.
//   15 thẻ, 3 nhánh x 5 (Linh / Huyền / Địa), mỗi thẻ nhiều cấp. game.js đọc cấp bằng ngoLv(st, id) (0 = chưa có) và tự làm hiệu ứng.
//   Luật bốc: thẻ Địa chỉ ra khi đã có >= 2 thẻ cùng nhánh · lần đầu: 2 Linh + 1 Huyền · cảnh giới càng cao Huyền / Địa càng hay ra.
//   showNgo(st, title, onDone) -> bảng 3 ngọc giản (phím 1 2 3, R = Đổi Quẻ tốn 15 máu, 2 lượt / ván); trả hàm chọn cho bot.
export const BRANCH = {
  kiem: { vi: "Kiếm Ý · Thân Pháp", col: "#8fd4ff" },
  huyet: { vi: "Huyết Đạo · Quỷ Lực", col: "#ff6a58" },
  tran: { vi: "Trận Sư · Hộ Thành", col: "#e8c868" },
};
export const RAR = { linh: { vi: "Linh", col: "#6fd0a0", w: 60 }, huyen: { vi: "Huyền", col: "#b88aff", w: 30 }, dia: { vi: "Địa", col: "#ffb030", w: 45 } };
const B = (a) => a.map((v) => `<b>${v}</b>`);
// d(l) -> mô tả cấp l (1..max): số tô màu
export const NGO = [
  // --- Kiếm Ý & Thân Pháp: Phi Trảm (Q, nhảy chém) + Lướt
  { id: "song_kiem", br: "kiem", rar: "linh", max: 3, icon: "⚔", vi: "Song Kiếm Phi Trảm",
    d: (l) => `Phi Trảm đáp đất toả ${B([2, 3, 4])[l - 1]} tia kiếm khí<br>mỗi tia ${B(["70%", "70%", "85%"])[l - 1]} sát thương` },
  { id: "ngu_phong", br: "kiem", rar: "linh", max: 3, icon: "💨", vi: "Ngự Phong Lướt",
    d: (l) => `Lướt hồi nhanh hơn ${B(["15%", "25%", "35%"])[l - 1]}<br>sau lướt chạy nhanh ${B(["+15%", "+25%", "+35%"])[l - 1]} trong 1,5 s` },
  { id: "anh_bo", br: "kiem", rar: "huyen", max: 3, icon: "👤", vi: "Ảnh Bộ Tàn Kiếm",
    d: (l) => `Lướt xong phóng ${B([1, 2, 2])[l - 1]} tia kiếm khí vào quái gần nhất<br>${B(["60%", "75%", "90%"])[l - 1]} sát thương · hồi <b>2,5 s</b>` },
  { id: "hoi_phong", br: "kiem", rar: "huyen", max: 2, icon: "🌀", vi: "Hồi Phong Kiếm Quyết",
    d: (l) => `Mỗi ${B([12, 8])[l - 1]} quái chết bởi Phi Trảm / kiếm khí<br>Huyết Nguyệt và Giáng Thế hồi nhanh <b>1 s</b>` },
  { id: "van_kiem", br: "kiem", rar: "dia", max: 1, icon: "✴", vi: "Vạn Kiếm Quy Tông",
    d: () => `Mỗi lần Phi Trảm thứ <b>3</b>: vòng kiếm khí quét <b>360°</b><br><b>120%</b> sát thương + đẩy lùi` },
  // --- Huyết Đạo & Quỷ Lực: Huyết Nguyệt (E), Giáng Thế (R), máu
  { id: "doat_hon", br: "huyet", rar: "linh", max: 3, icon: "🩸", vi: "Huyết Nguyệt Đoạt Hồn",
    d: (l) => `Trúng Huyết Nguyệt: mang Huyết Ấn <b>4 s</b><br>chết khi mang ấn hồi ${B([4, 7, 10])[l - 1]} máu` },
  { id: "cuong_huyet", br: "huyet", rar: "linh", max: 3, icon: "🔥", vi: "Cuồng Huyết Dẫn Lực",
    d: (l) => `Máu dưới <b>50%</b>:<br>Phi Trảm, Huyết Nguyệt, Giáng Thế ${B(["+15%", "+25%", "+35%"])[l - 1]} sát thương` },
  { id: "huyet_te", br: "huyet", rar: "huyen", max: 2, icon: "🗡", vi: "Huyết Tế Tụ Lực",
    d: (l) => `Giáng Thế hiến <b>10%</b> máu hiện có (ít nhất 15)<br>${B(["+25%", "+40%"])[l - 1]} sát thương · ${B(["+20%", "+35%"])[l - 1]} bán kính` },
  { id: "phan_chan", br: "huyet", rar: "huyen", max: 2, icon: "🪞", vi: "Huyết Nguyệt Phản Chấn",
    d: (l) => `<b>2 s</b> sau Huyết Nguyệt: nhận ít hơn ${B(["25%", "40%"])[l - 1]} sát thương<br>phản ${B(["40%", "65%"])[l - 1]} vào kẻ đánh` },
  { id: "thien_ma", br: "huyet", rar: "dia", max: 1, icon: "👹", vi: "Thiên Ma Giáng Thế",
    d: () => `Giáng Thế hút quái vào tâm <b>0,6 s</b> rồi giáng<br><b>+50%</b> sát thương lên quái mang Huyết Ấn` },
  // --- Trận Sư & Hộ Thành: trận pháp (F) + Trấn Thành Bia
  { id: "tu_linh", br: "tran", rar: "linh", max: 3, icon: "✡", vi: "Tụ Linh Hộ Trận",
    d: (l) => `Đứng trong vùng trận:<br>Phi Trảm, Huyết Nguyệt, Giáng Thế hồi nhanh ${B(["15%", "25%", "35%"])[l - 1]}` },
  { id: "dia_mach", br: "tran", rar: "linh", max: 3, icon: "🗿", vi: "Địa Mạch Củng Cố",
    d: (l) => `Qua mỗi đêm hoặc khép kín 1 vùng trận:<br>Trấn Thành Bia hồi ${B([25, 45, 70])[l - 1]}` },
  { id: "tran_hon", br: "tran", rar: "huyen", max: 2, icon: "⚡", vi: "Trấn Hồn Lôi Văn",
    d: (l) => `Dựng xong 1 đường trận: tia linh lực đánh ${B([5, 8])[l - 1]} quái gần<br>choáng ${B(["1 s", "1,5 s"])[l - 1]}` },
  { id: "ho_thanh", br: "tran", rar: "huyen", max: 2, icon: "🛡", vi: "Hộ Thành Nghịch Chuyển",
    d: (l) => `Trấn Thành Bia dưới <b>50%</b>:<br>${B(["+20%", "+35%"])[l - 1]} sát thương · ${B(["+100", "+180"])[l - 1]} máu tối đa` },
  { id: "cuu_cung", br: "tran", rar: "dia", max: 1, icon: "☯", vi: "Cửu Cung Trấn Ma Trận",
    d: () => `Vùng trận tự phóng kiếm khí mỗi <b>1,2 s</b> vào quái bên trong<br>quái trong vùng chậm <b>30%</b>` },
];
export const ngoLv = (st, id) => st.ngo?.[id] ?? 0;
const owned = (st, br) => NGO.filter((c) => c.br === br && c.rar !== "dia" && ngoLv(st, c.id) > 0).length;

// bốc 3 thẻ (khác nhau). ready: tập id đã làm hiệu ứng (bước 1-4 mở dần)
export function drawNgo(st, ready, major = false) {
  const pool = NGO.filter((c) => (!ready || ready.has(c.id)) && ngoLv(st, c.id) < c.max && (c.rar !== "dia" || owned(st, c.br) >= 2));
  const out = [], take = (f) => { const p = pool.filter((c) => !out.includes(c) && f(c)); if (p.length) out.push(p[Math.floor(Math.random() * p.length)]); };
  if (!(st.ngoN > 0)) { take((c) => c.rar === "linh"); take((c) => c.rar === "linh"); take((c) => c.rar === "huyen"); }
  else {
    if (major) take((c) => c.rar !== "linh");          // đột phá đại cảnh giới: chắc chắn có 1 thẻ Huyền / Địa
    while (out.length < 3) {
      const p = pool.filter((c) => !out.includes(c)); if (!p.length) break;
      const w = p.map((c) => RAR[c.rar].w * (c.rar === "linh" ? 1 : 1 + (st.realm ?? 0) * 0.35) * (ngoLv(st, c.id) ? 1.3 : 1));   // thẻ đang có: hơi ưu tiên lên cấp
      let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while ((r -= w[i]) > 0) i++;
      out.push(p[Math.min(i, p.length - 1)]);
    }
  }
  while (out.length < 3) { const p = pool.filter((c) => !out.includes(c)); if (!p.length) break; out.push(p[Math.floor(Math.random() * p.length)]); }
  return out;
}

export function showNgo(st, hero, ready, { title, sub, major }, onDone) {
  const box = document.getElementById("ngodao"), row = box.querySelector(".slips");
  box.querySelector("h2").textContent = title; box.querySelector("h3").textContent = sub;
  let done = false, cur = drawNgo(st, ready, major);
  const rr = box.querySelector(".reroll");
  const render = () => {
    row.innerHTML = "";
    if (!cur.length) { finish(null); return; }
    cur.forEach((c, i) => {
      const l = ngoLv(st, c.id) + 1, R = RAR[c.rar], Br = BRANCH[c.br], el = document.createElement("div");
      el.className = "slip r_" + c.rar; el.style.setProperty("--rc", R.col); el.style.setProperty("--bc", Br.col);
      el.innerHTML = `<span class="k">${i + 1}</span><div class="rar">${R.vi}</div><div class="ic">${c.icon}</div><b class="nm">${c.vi}</b>
        <div class="pips">${Array.from({ length: c.max }, (_, j) => `<i class="${j < l - 1 ? "on" : j === l - 1 ? "new" : ""}"></i>`).join("")}</div>
        <p>${c.d(l)}</p><div class="br">${Br.vi}</div>`;
      el.onclick = () => pick(i); row.appendChild(el);
    });
    rr.innerHTML = `<span class="k">R</span> Đổi Quẻ (${st.reroll ?? 0}) · <small>tốn 15 máu</small>`; rr.disabled = !(st.reroll > 0) || hero.hp <= 16;
  };
  const finish = (c) => { if (done) return; done = true; box.classList.remove("show"); removeEventListener("keydown", onKey, true); onDone(c); };
  const pick = (i) => { const c = cur[i]; if (!c || done) return; st.ngo ??= {}; st.ngo[c.id] = ngoLv(st, c.id) + 1; st.ngoN = (st.ngoN ?? 0) + 1; finish(c); };
  const reroll = () => { if (done || !(st.reroll > 0) || hero.hp <= 16) return; st.reroll--; hero.hp -= 15; cur = drawNgo(st, ready, major); render(); };
  rr.onclick = reroll;
  const onKey = (e) => { const n = ["Digit1", "Digit2", "Digit3"].indexOf(e.code); if (n >= 0) { e.preventDefault(); e.stopPropagation(); pick(n); } else if (e.code === "KeyR") { e.preventDefault(); e.stopPropagation(); reroll(); } };
  addEventListener("keydown", onKey, true);
  render(); if (!done) box.classList.add("show");
  return (i) => pick(i);
}

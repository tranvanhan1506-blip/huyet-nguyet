// THẺ THIÊN PHÚ (bước 4): mỗi bình minh chọn 1 trong 3 thẻ ngẫu nhiên (chưa có). Thẻ chỉ đổi các hệ số trong st / hero mà game.js đọc:
//   st.power (nhân sát thương) · st.atkSpd · st.moveSpd · st.dashCd · st.eCd · st.rCd · st.rRange · st.moons (số trăng E) · st.killHeal · st.hitHeal
//   st.loiAn (tỉ lệ đòn chém gọi sét) · st.fireDash · st.fmCost (bớt giá đường trận) · st.fmPow (vùng trận mạnh hơn) · st.dawnStone · st.magnet
//   st.critC (+tỉ lệ chí mạng) · st.critM (nhân chí mạng)
//   showCards(st, hero, onDone) -> hiện bảng chọn (bấm thẻ hoặc phím 1 / 2 / 3)
export const CARDS = [
  { id: "huyet_dao", icon: "🗡", vi: "Huyết Đao Tâm", txt: "+20% sát thương mọi đòn", fn: (s) => (s.power = (s.power ?? 1) * 1.2) },
  { id: "phong_bo", icon: "💨", vi: "Phong Bộ", txt: "+15% tốc chạy · lướt hồi nhanh hơn 30%", fn: (s) => { s.moveSpd = (s.moveSpd ?? 1) * 1.15; s.dashCd = (s.dashCd ?? 1) * 0.7; } },
  { id: "lien_tram", icon: "⚔", vi: "Liên Trảm", txt: "+22% tốc độ chém", fn: (s) => (s.atkSpd = (s.atkSpd ?? 1) * 1.22) },
  { id: "thiet_cot", icon: "🛡", vi: "Thiết Cốt", txt: "+90 máu tối đa", fn: (s, h) => { h.maxHp += 90; h.hp += 90; } },
  { id: "hap_huyet", icon: "🩸", vi: "Hấp Huyết", txt: "Mỗi quái bị giết hồi 3 máu", fn: (s) => (s.killHeal = (s.killHeal ?? 0) + 3) },
  { id: "nguyet_anh", icon: "☾", vi: "Nguyệt Ảnh", txt: "Huyết Nguyệt (E) phóng 3 trăng toả quạt", fn: (s) => (s.moons = 3) },
  { id: "song_nguyet", icon: "🌗", vi: "Song Nguyệt", txt: "Huyết Nguyệt (E) hồi nhanh hơn 35%", fn: (s) => (s.eCd = (s.eCd ?? 1) * 0.65) },
  { id: "loi_an", icon: "⚡", vi: "Lôi Ấn", txt: "Đòn chém trúng: 20% gọi sét đánh xuống (30 sát thương)", fn: (s) => (s.loiAn = (s.loiAn ?? 0) + 0.2) },
  { id: "hoa_nguc", icon: "🔥", vi: "Hoả Ngục Bộ", txt: "Lướt qua quái làm chúng bốc cháy", fn: (s) => (s.fireDash = true) },
  { id: "tran_tam", icon: "✡", vi: "Trận Tâm", txt: "Đường trận rẻ hơn 1 linh thạch · vùng trận mạnh hơn 30%", fn: (s) => { s.fmCost = (s.fmCost ?? 0) - 1; s.fmPow = (s.fmPow ?? 1) * 1.3; } },
  { id: "linh_mach", icon: "💎", vi: "Linh Mạch", txt: "Mỗi bình minh thêm 6 linh thạch · hút linh thạch xa gấp đôi", fn: (s) => { s.dawnStone = (s.dawnStone ?? 0) + 6; s.magnet = 2; } },
  { id: "giang_the_chan", icon: "✸", vi: "Giáng Thế Chấn", txt: "Giáng Thế (R) hồi nhanh hơn 30%, rộng hơn 30%", fn: (s) => { s.rCd = (s.rCd ?? 1) * 0.7; s.rRange = (s.rRange ?? 1) * 1.3; } },
  { id: "bia_linh", icon: "🗿", vi: "Bia Linh", txt: "Trấn Thành Bia +300 máu tối đa và hồi đầy", fn: (s) => { s.steleMax += 300; s.stele = s.steleMax; } },
  { id: "huyet_khe", icon: "🔗", vi: "Huyết Khế", txt: "Mỗi quái trúng đòn chém hồi 1 máu", fn: (s) => (s.hitHeal = (s.hitHeal ?? 0) + 1) },
  { id: "sat_khi", icon: "☠", vi: "Sát Khí", txt: "+12% tỉ lệ chí mạng · chí mạng x2,3", fn: (s) => { s.critC = (s.critC ?? 0) + 0.12; s.critM = 2.3; } },
];

export function showCards(st, hero, onDone) {
  const own = st.cards ??= [];
  const pool = CARDS.filter((c) => !own.includes(c.id)).sort(() => Math.random() - 0.5).slice(0, 3);
  if (!pool.length) { onDone(null); return; }
  const box = document.getElementById("cards"), row = box.querySelector(".row");
  row.innerHTML = "";
  let done = false;
  const pick = (c) => {
    if (done) return; done = true;
    own.push(c.id); c.fn(st, hero);
    box.classList.remove("show"); removeEventListener("keydown", onKey, true);
    onDone(c);
  };
  pool.forEach((c, i) => {
    const el = document.createElement("div"); el.className = "card";
    el.innerHTML = `<span class="k">${i + 1}</span><div class="ic">${c.icon}</div><b>${c.vi}</b><p>${c.txt}</p>`;
    el.onclick = () => pick(c); row.appendChild(el);
  });
  const onKey = (e) => { const n = ["Digit1", "Digit2", "Digit3"].indexOf(e.code); if (n >= 0 && pool[n]) { e.stopPropagation(); e.preventDefault(); pick(pool[n]); } };
  addEventListener("keydown", onKey, true);
  box.classList.add("show");
  return (i) => pool[i] && pick(pool[i]);       // cho bot chọn
}

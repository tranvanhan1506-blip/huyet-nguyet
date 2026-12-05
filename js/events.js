// ĐÊM ĐẶC BIỆT + SỰ KIỆN BAN NGÀY (bước 4b)
//   NIGHT_SPECIALS: đêm 2-4 có thể đổi luật (game.js đọc st.special.id): suong (sương mù che tầm nhìn) · hon (oán hồn bay, trận pháp không chạm được)
//     · cong (Phá Trận Ma nhắm trận nhãn, phá xong cắt hết đường trận nối vào) · thuong (Thương Nhân Ma chạy ngang bãi, hạ được rơi thẻ hiếm)
//   DAY_EVENTS: bình minh có thể gặp 1 sự kiện, chọn 1 trong 2 (đánh đổi). opt.can(st, hero) -> đủ điều kiện không · opt.fn(st, hero, ctx) áp dụng
//     ctx: { grantCard() -> thẻ ngẫu nhiên chưa có (đã áp dụng) }
//   showEvent(ev, st, hero, ctx, onDone) -> hiện bảng (phím 1 / 2), trả hàm chọn cho bot
export const NIGHT_SPECIALS = [
  { id: "suong", icon: "🌫", vi: "Đêm Sương Mù", txt: "Sương dày che tầm nhìn - chỉ thấy quanh mình và quanh ánh nến" },
  { id: "hon", icon: "👻", vi: "Đêm Oán Hồn", txt: "Oán hồn bay lượn - trận pháp không chạm được, phải tự tay chém" },
  { id: "cong", icon: "🏯", vi: "Đêm Công Thành", txt: "Phá Trận Ma nhắm thẳng trận nhãn - giữ lấy đường trận!" },
  { id: "thuong", icon: "💰", vi: "Thương Nhân Ma", txt: "Một thương nhân ma sẽ chạy ngang bãi - hạ được thì rơi thẻ hiếm" },
];

export const DAY_EVENTS = [
  { id: "hien_te", icon: "🩸", vi: "Huyết Tế Đàn", txt: "Một tế đàn cổ rỉ máu, thì thầm đòi hiến tế.",
    opts: [{ vi: "Hiến 60 máu tối đa · +25% sát thương", can: (s, h) => h.maxHp > 120, fn: (s, h) => { h.maxHp -= 60; h.hp = Math.min(h.hp, h.maxHp); s.power = (s.power ?? 1) * 1.25; } },
           { vi: "Bỏ đi", fn: () => {} }] },
  { id: "lu_khach", icon: "🧳", vi: "Lữ Khách Bị Thương", txt: "Một lữ khách thoi thóp bên đường, túi đồ còn nặng.",
    opts: [{ vi: "Cứu: mất 8 linh thạch · bia +100 máu tối đa và hồi 250", can: (s) => s.stone >= 8, fn: (s) => { s.stone -= 8; s.steleMax += 100; s.stele = Math.min(s.steleMax, s.stele + 250); } },
           { vi: "Lấy túi đồ: +12 linh thạch · đêm tới quái đông hơn 15%", fn: (s) => { s.stone += 12; s.nextMob = (s.nextMob ?? 1) * 1.15; } }] },
  { id: "ruong", icon: "📦", vi: "Rương Cổ Phong Ấn", txt: "Rương sắt khắc phù ấn, bên trong có tiếng gầm khẽ.",
    opts: [{ vi: "Phá ấn: +20 linh thạch · đêm tới thêm 1 Warrok", fn: (s) => { s.stone += 20; s.nextWarrok = (s.nextWarrok ?? 0) + 1; } },
           { vi: "Để yên", fn: () => {} }] },
  { id: "ma_the", icon: "🃏", vi: "Ma Thẻ", txt: "Lá thẻ đen bay lơ lửng, toả ra ma khí.",
    opts: [{ vi: "Nhận 1 thẻ ngẫu nhiên · Trấn Thành Bia mất 25% máu", fn: (s, h, c) => { s.stele = Math.max(1, s.stele - s.steleMax * 0.25); c.grantCard(); } },
           { vi: "Đốt thẻ: +6 linh thạch", fn: (s) => { s.stone += 6; } }] },
  { id: "linh_tuyen", icon: "⛲", vi: "Linh Tuyền", txt: "Mạch nước linh khí phun lên giữa đá nứt.",
    opts: [{ vi: "Uống: mất 6 linh thạch · hồi đầy máu, +40 máu tối đa", can: (s) => s.stone >= 6, fn: (s, h) => { s.stone -= 6; h.maxHp += 40; h.hp = h.maxHp; } },
           { vi: "Dẫn về bia: Trấn Thành Bia hồi 30%", fn: (s) => { s.stele = Math.min(s.steleMax, s.stele + s.steleMax * 0.3); } }] },
];

export function showEvent(ev, st, hero, ctx, onDone) {
  const box = document.getElementById("event");
  box.querySelector(".ic").textContent = ev.icon; box.querySelector("h1").textContent = ev.vi; box.querySelector("h3").textContent = ev.txt;
  const row = box.querySelector(".opts"); row.innerHTML = "";
  let done = false;
  const pick = (i) => { const o = ev.opts[i]; if (done || !o || (o.can && !o.can(st, hero))) return; done = true; o.fn(st, hero, ctx); box.classList.remove("show"); removeEventListener("keydown", onKey, true); onDone(o); };
  ev.opts.forEach((o, i) => { const b = document.createElement("button"); b.innerHTML = `<span class="k">${i + 1}</span> ${o.vi}`; b.disabled = !!(o.can && !o.can(st, hero)); b.onclick = () => pick(i); row.appendChild(b); });
  const onKey = (e) => { const n = ["Digit1", "Digit2"].indexOf(e.code); if (n >= 0) { e.preventDefault(); e.stopPropagation(); pick(n); } };
  addEventListener("keydown", onKey, true);
  box.classList.add("show");
  return (i) => { pick(i); if (!done) pick(1); };
}

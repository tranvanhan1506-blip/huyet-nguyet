// THIÊN TƯỢNG (bước 4a): đầu mỗi ván bốc 1 luật lạ cho cả ván -> mỗi ván một khác. Thiên Tượng chỉ đặt hệ số trong st mà game.js đọc:
//   st.mobRegen (quái hồi % máu tối đa mỗi giây) · st.fmMul (nhân sát thương trận pháp) · st.nightMul (nhân độ dài đêm) · st.mobCount (nhân số quái)
//   st.dropMul (nhân linh thạch rơi) · st.xpMul (nhân tu vi) · st.mobSpd (nhân tốc quái) · st.hitHeal · st.stone · st.dawnStone · ctx.breakNodes(n)
//   pickOmen(id?) -> 1 Thiên Tượng (ngẫu nhiên, hoặc đúng id để thử) · showOmen(o, onDone) -> hiện bảng, bấm "Thuận thiên" / Enter / Space thì áp dụng
export const OMENS = [
  { id: "huyetvu", icon: "🩸", vi: "Huyết Vũ", sub: "Mưa máu rơi suốt đêm",
    good: "Trận pháp gây sát thương x2", bad: "Quái hồi 1,5% máu mỗi giây",
    apply: (s) => { s.mobRegen = 0.015; s.fmMul = 2; } },
  { id: "kep", icon: "🌑", vi: "Nguyệt Thực Kép", sub: "Hai vầng trăng đen che trời",
    good: "Linh thạch rơi x2", bad: "Đêm dài hơn 35%, quái đông hơn 20%",
    apply: (s) => { s.dropMul = 2; s.nightMul = 1.35; s.mobCount = 1.2; } },
  { id: "dut", icon: "💔", vi: "Linh Mạch Đứt", sub: "Địa mạch nứt, trận nhãn sụp đổ",
    good: "+14 linh thạch ngay, mỗi bình minh +4", bad: "Mất 2 trận nhãn vòng ngoài",
    apply: (s, c) => { s.stone += 14; s.dawnStone = (s.dawnStone ?? 0) + 4; c.breakNodes(2); } },
  { id: "cuong", icon: "🐺", vi: "Huyết Nguyệt Cuồng", sub: "Trăng máu làm yêu vật phát cuồng",
    good: "Mỗi quái trúng đòn chém hồi 1 máu", bad: "Quái chạy nhanh hơn 20%",
    apply: (s) => { s.mobSpd = 1.2; s.hitHeal = (s.hitHeal ?? 0) + 1; } },
  { id: "amkhi", icon: "☠", vi: "Âm Khí Dày Đặc", sub: "Oán khí tụ thành mây đen",
    good: "Tu vi nhận được x1,5", bad: "Quái đông hơn 25%",
    apply: (s) => { s.xpMul = 1.5; s.mobCount = (s.mobCount ?? 1) * 1.25; } },
];

export function pickOmen(id) { return OMENS.find((o) => o.id === id) ?? OMENS[Math.floor(Math.random() * OMENS.length)]; }

export function showOmen(o, onDone) {
  const box = document.getElementById("omen");
  box.querySelector(".ic").textContent = o.icon; box.querySelector("h1").textContent = o.vi; box.querySelector("h3").textContent = o.sub;
  box.querySelector(".good").textContent = "✦ " + o.good; box.querySelector(".bad").textContent = "✖ " + o.bad;
  let done = false;
  const ok = () => { if (done) return; done = true; box.classList.remove("show"); removeEventListener("keydown", onKey, true); onDone(); };
  const onKey = (e) => { if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); e.stopPropagation(); ok(); } };
  box.querySelector("button").onclick = ok; addEventListener("keydown", onKey, true);
  box.classList.add("show");
  return ok;
}

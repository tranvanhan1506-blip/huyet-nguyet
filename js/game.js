// HUYẾT NGUYỆT: TRẤN THÀNH - bản chơi thử (bước 2 lõi chiến đấu + bước 3 trận pháp)
//   Canvas 2D, góc chéo 3/4: mặt đất (x, z mét) -> màn hình x = x·k, y = z·k·GY; độ cao h mét -> lên h·k·HY (GY = sin 40°, HY = cos 40°, như lúc chụp ảnh)
//   Ván: ngày (vẽ trận pháp, hồi sức) -> đêm nhật thực (quái từ khe trời tràn vào, giữ Trấn Thành Bia) x 3 đêm.
//   #bot=1 tự chơi (thử ngầm, in PROBE) · #fast=1 đêm ngắn · #night=2 bắt đầu từ đêm 2
//   #xem=1 PHÒNG XEM CHIÊU (/xem-chieu): quái bia đứng yên + tự hồi, không hồi chiêu, bảng nút lặp từng đòn, chạy chậm · &do=r tự lặp 1 chiêu · &cham=0.25
import { loadChar, drawChar, frameAt, dirOf, DIR_VEC, tipOf } from "./sprites.js";
import { createFx } from "./fx.js";
import { createMap, drawStele, X_MIN, X_MAX, HALF_H, LANE_Z, THEMES } from "./map.js";
import { createFormation, ELEMS } from "./formation.js";
import { initThanhTri, TOWERS } from "./thanhtri.js";
import { isTouchDevice, initTouch } from "./touch.js";
import { NGO, ngoLv, showNgo } from "./ngodao.js";
import { initThienThu } from "./thienthu.js";
let TT = null;   // bảng Thiên Thư (phím C)
import { NIGHT_SPECIALS, DAY_EVENTS, showEvent } from "./events.js";
import { REGIONS, regionAt, regionWaves, buildRegionMenu, KHE, kheLoad, applyKhe } from "./vung.js";
import { initTinhAnh } from "./tinhanh.js";
import { pickOmen, showOmen } from "./omens.js";
import { CHAPTERS, loadSave, saveRun, showTalk, buildStoryMenu } from "./story.js";
import { daoLoad, daoMods, daoGain, daoAdd, initDao } from "./daodiem.js";
import { initLotXac, FORMS } from "./lotxac.js";
import { initTienHoa } from "./tienhoa.js";
let STORY = null;   // chương đang chơi (chế độ Truyện) - null = Tự do
let REG0 = "lang", REG = REGIONS.lang;   // Tự do (mục 11): vùng chọn đầu ván · vùng đang đứng (vô tận: 5 đợt đổi 1 lần)
// ĐẠO ĐIỂM (daodiem.js): cộng điểm giữ qua ván, phím K · DM = hệ số đang áp (đọc lại khi cộng điểm giữa trận)
let DAO = null, DM = daoMods(daoLoad("tudo"));
const daoMode = () => (STORY ? "truyen" : "tudo");
const TRK = { chem1: "N", chem2: "N", chem3: "N", q: "Q", kk: "Q", e: "E", moon: "E", r: "R" };   // đòn -> chiêu Đạo Điểm
const dmK = (kind) => DM.dmg[TRK[kind]] ?? 1;
import { createBattleSound } from "./lib/battle_sound.js";
import { loadCanh, drawAtmo } from "./canh.js";   // 12/12: đồ vật 3D chụp sẵn, cảnh xa, thời tiết, ánh sáng chung

const HASH = location.hash, flag = (k, d = null) => new RegExp("[#&]" + k + "(?:=([\\w.]+))?").exec(HASH) ? (new RegExp("[#&]" + k + "=([\\w.]+)").exec(HASH)?.[1] ?? "1") : d;
const BOT = flag("bot") === "1", FAST = flag("fast") === "1", XEM = flag("xem") === "1";
const log = (...a) => console.log("PROBE", ...a);
window.addEventListener("error", (e) => log("LỖI", e.message, e.filename?.split("/").pop(), e.lineno));
window.addEventListener("unhandledrejection", (e) => log("LỖI hứa", e.reason?.message ?? e.reason));

const GY = Math.sin(40 * Math.PI / 180), HY = Math.cos(40 * Math.PI / 180), PPM = 72;
const cv = document.getElementById("cv"), ctx = cv.getContext("2d", { alpha: false });
let W = 0, H = 0;
const V = { k: 60, gy: GY, hy: HY, camX: 0, camZ: 0, zoom: 1,
  ts(x, z, h = 0) { return [(x - V.camX) * V.k + W / 2 + fx.sx, ((z - V.camZ) * GY - h * HY) * V.k + H / 2 + fx.sy]; },
  tw(sx, sy) { return [(sx - W / 2) / V.k + V.camX, (sy - H / 2) / (V.k * GY) + V.camZ]; } };
// tỉ lệ px / m: máy tính theo bề ngang; ĐIỆN THOẠI (FIT) = vừa khít trọn chiều sâu bãi (z -11..11 + lề 4 m) trong 1 màn, không phóng to / thu nhỏ
const FIT_SPAN = 26, FIT_CZ = -1.5;   // m chiều sâu hiện trên màn · tâm máy quay theo z (lệch lên để thấy ngọn tháp hàng sau)
let FIT = false;
const baseK = () => FIT ? H / (FIT_SPAN * GY) : Math.max(50, Math.min(96, W / 19));
function resize() { W = cv.width = innerWidth; H = cv.height = innerHeight; V.k = baseK() * V.zoom;
  if (document.body.classList.contains("touch")) document.body.style.setProperty("--uz", Math.min(1, innerHeight / 620).toFixed(3)); }
addEventListener("resize", resize); resize();

// ---------- dữ liệu cân bằng ----------
const HERO = { hp: 300, speed: 5.4, dash: 4.2, dashT: 0.17, cd: { q: 6, e: 4.5, r: 12, dash: 1.0, f: 12 } };   // f: Huyết Phệ (09/12)
const WEAPONS = { dao: { vi: "Huyết Đao", dmg: 1, spd: 1 }, kiem: { vi: "Kiếm Huyết Nguyệt", dmg: 0.8, spd: 1.25 } };
// đòn của Quỷ Cơ: hits = các khung gây sát thương · speed = nhân tốc độ phát · arc độ · range m
const ACTS = {
  chem1: { anim: "chem1", speed: 1.7, hits: [9], range: 2.7, arc: 150, dmg: 22, kb: 3, shake: 5 },
  chem2: { anim: "chem2", speed: 2.3, hits: [2, 5, 10, 13], range: 2.8, arc: 170, dmg: 12, kb: 1.5, shake: 3 },
  chem3: { anim: "chem3", speed: 1.6, hits: [10], range: 3.3, arc: 360, dmg: 36, kb: 7, shake: 9, heavy: true },
  q: { anim: "nhay_chem", speed: 1.5, hits: [11], range: 3.2, arc: 360, dmg: 60, kb: 6, shake: 13, heavy: true, leap: 7.5 },
  e: { anim: "nguyet_thuc", speed: 1.9, hits: [2, 4, 6, 8, 10], range: 2.6, arc: 360, dmg: 9, kb: 1, shake: 2, release: 13 },
  r: { anim: "giang_the", speed: 1.6, hits: [9], range: 4.8, arc: 360, dmg: 90, kb: 9, shake: 22, heavy: true, stun: 1.4 },
};
const COMBO = ["chem1", "chem2", "chem3"];
// quái: sprite · máu · tốc độ · sát thương · tầm đánh · bán kính · chống khựng (sát thương ít hơn thì không khựng)
const MOBS = {
  zombie: { sprite: "zombiegirl", hp: 34, speed: 1.35, run: false, dmg: 7, range: 1.0, r: 0.38, poise: 0, stone: 0.25, xp: 1, k: 1 },
  runner: { sprite: "zombiegirl", hp: 26, speed: 3.3, run: true, dmg: 6, range: 1.0, r: 0.36, poise: 0, stone: 0.35, xp: 1, k: 0.95, tint: "#ff3030" },
  warrok: { sprite: "warrok", hp: 320, speed: 1.55, run: false, dmg: 24, range: 1.9, r: 0.75, poise: 40, stone: 6, xp: 10, k: 1, slam: true, slamR: 2.8 },
  ghost: { sprite: "zombiegirl", vi: "Oán Hồn", hp: 30, speed: 2.7, run: true, dmg: 6, range: 1.0, r: 0.34, poise: 0, stone: 0.4, xp: 1, k: 0.95, tint: "#8a70ff", tintA: 0.7, fly: true, alpha: 0.7 },
  phatran: { sprite: "warrok", vi: "Phá Trận Ma", hp: 300, speed: 1.75, run: false, dmg: 22, range: 1.9, r: 0.75, poise: 40, stone: 5, xp: 8, k: 0.95, tint: "#4a1890", siege: true },
  merchant: { sprite: "zombiegirl", vi: "Thương Nhân Ma", hp: 420, speed: 3.9, run: true, dmg: 0, range: 0, r: 0.4, poise: 999, stone: 25, xp: 6, k: 1.08, tint: "#e8b030", passive: true },
  // trùm đêm cuối (bước 4c): Người cây cổ thụ - đập đất, quật tay, Gai Rễ (hàng gai trồi lên lao về phía tướng), Gọi Cây Non (cây non nối dây hồi máu cho trùm)
  boss: { sprite: "treeman", vi: "Cổ Thụ Yêu Vương", hp: 3800, speed: 1.3, run: false, dmg: 44, range: 2.8, r: 1.2, poise: 999, stone: 30, xp: 90, k: 1.3, slam: true, slamR: 4.6, slamCd: 7, tint: "#2a5010", boss: true, tree: true },
  // bước 7: quái nguy hiểm hơn, có báo trước để né
  spitter: { sprite: "zombiegirl", vi: "Độc Thi", hp: 40, speed: 1.6, run: false, dmg: 13, range: 6, r: 0.38, poise: 0, stone: 0.6, xp: 2, k: 1, tint: "#5ac030", tintA: 0.55, ranged: true },   // đứng xa 6 m, ngắm (vạch đỏ) rồi phun cục độc
  bomber: { sprite: "zombiegirl", vi: "Bạo Thi", hp: 24, speed: 3.7, run: true, dmg: 34, range: 1.2, r: 0.38, poise: 0, stone: 0.6, xp: 2, k: 1.05, tint: "#ff8a20", tintA: 0.6, bomb: true, bombR: 2.4 },   // lao tới, phồng lên 0,9 s (vòng cam) rồi nổ
  // chế độ Truyện: trùm chương 1 (gào gọi xác sống) · Hàn Phong phản bội chương 2 (phá trận nhãn, dùng ảnh động Quỷ Cơ nhuộm đỏ)
  langchu: { sprite: "zombiegirl", vi: "Lý Trưởng Hoá Thi", hp: 2200, speed: 1.45, run: false, dmg: 30, range: 1.5, r: 0.7, poise: 999, stone: 25, xp: 60, k: 1.75, tint: "#8a1010", tintA: 0.45, boss: true, howl: true },
  hanphong: { sprite: "oni", vi: "Hàn Phong (phản đồ)", hp: 1100, speed: 3.1, run: true, dmg: 26, range: 1.8, r: 0.45, poise: 999, stone: 15, xp: 30, k: 1, tint: "#ff2030", tintA: 0.4, siege: true, weapon: "kiem" },
  // chương 3 Hẻm Nanh Heo: heo nanh húc (vạch đỏ 0,65 s rồi lao thẳng 11 m/s) · heo phá trận (nhắm trận nhãn) · trùm Vua Heo Nanh (đập, húc, gầm gọi heo)
  heonanh: { sprite: "warrok", vi: "Heo Nanh", hp: 150, speed: 2.3, run: true, dmg: 20, range: 1.4, r: 0.55, poise: 25, stone: 1.5, xp: 4, k: 0.68, tint: "#9a5a30", tintA: 0.5, charge: true },
  heophatran: { sprite: "warrok", vi: "Heo Phá Trận", hp: 300, speed: 1.9, run: false, dmg: 24, range: 1.9, r: 0.7, poise: 40, stone: 4, xp: 8, k: 0.85, tint: "#7a2a18", tintA: 0.5, siege: true },
  vuaheo: { sprite: "warrok", vi: "Vua Heo Nanh", hp: 7000, speed: 1.6, run: false, dmg: 42, range: 2.4, r: 1.15, poise: 999, stone: 35, xp: 100, k: 1.75, tint: "#5a2008", tintA: 0.45, boss: true, slam: true, slamR: 4.2, slamCd: 7, charge: true, chargeCd: 6, howl: true, howlMob: "heonanh", howlN: 3 },
  // chương 4 Biển Tinh Hải: Thủy Ma (lội nước nhanh hơn thay vì chậm) · trùm Hải Long Ma (rồng biển vẽ bằng code: lặn - trồi lên dưới chân - phun cột nước)
  thuyma: { sprite: "zombiegirl", vi: "Thủy Ma", hp: 60, speed: 2.2, run: true, dmg: 12, range: 1.0, r: 0.38, poise: 0, stone: 0.6, xp: 2, k: 1, tint: "#2aa0b0", tintA: 0.55, swim: true },
  hailong: { sprite: "zombiegirl", vi: "Hải Long Ma", hp: 6500, speed: 0, run: false, dmg: 46, range: 0, r: 1.3, poise: 999, stone: 40, xp: 120, k: 1, boss: true, serpent: true },
  // chương 5 Thiết Vương quốc: quân máy (phe "may") đánh nhau với xác sống (phe "thi") khi gặp nhau - dụ 2 phe vào nhau
  thietbinh: { sprite: "linhden", vi: "Thiết Binh", hp: 110, speed: 2.0, run: false, dmg: 16, range: 1.6, r: 0.42, poise: 20, stone: 1, xp: 3, k: 1, tint: "#6a78a0", tintA: 0.18, faction: "may" },   // 12/12: Paladin giáp đen (trước: Quỷ Cơ nhuộm)
  thietno: { sprite: "cungthu", vi: "Nỏ Thiết", hp: 70, speed: 1.8, run: false, dmg: 15, range: 7, r: 0.4, poise: 0, stone: 1, xp: 3, k: 1, tint: "#3a4a70", tintA: 0.4, ranged: true, faction: "may" },   // cung thủ Vương quốc nhuộm sắt
  thietma: { sprite: "warrok", vi: "Thiết Ma Giáp", hp: 600, speed: 1.4, run: false, dmg: 30, range: 2.0, r: 0.8, poise: 60, stone: 8, xp: 12, k: 1.05, tint: "#6a7488", tintA: 0.6, slam: true, slamR: 3, faction: "may" },
  thiettuong: { sprite: "warrok", vi: "Thiết Tướng Quân", hp: 7500, speed: 1.5, run: false, dmg: 46, range: 2.6, r: 1.2, poise: 999, stone: 40, xp: 130, k: 1.8, tint: "#4a5470", tintA: 0.55, boss: true, slam: true, slamR: 4.4, slamCd: 7, howl: true, howlMob: "thietbinh", howlN: 4, artillery: true, faction: "may" },
  // chương 6 Phi Thăng Đài: trùm Huyết Nguyệt Sứ (dịch chuyển ra sau lưng chém, phóng 3 trăng máu, dưới nửa máu gọi Ảnh Sứ) · Ảnh Sứ (bóng đen nhanh)
  huyetsu: { sprite: "oni", vi: "Huyết Nguyệt Sứ", hp: 8000, speed: 3.2, run: true, dmg: 40, range: 1.9, r: 0.55, poise: 999, stone: 50, xp: 150, k: 1.2, tint: "#7a0010", tintA: 0.5, weapon: "dao", boss: true, blink: true },
  anhsu: { sprite: "oni", vi: "Ảnh Sứ", hp: 380, speed: 3.6, run: true, dmg: 20, range: 1.7, r: 0.42, poise: 30, stone: 3, xp: 6, k: 1, tint: "#100818", tintA: 0.75, weapon: "dao", alpha: 0.85 },
  // 12/12 Tự do (mục 11 bước 3): TÂM MA - bóng tối của Quỷ Cơ, từ Kim Đan mỗi đợt kéo tới săn tướng (bỏ qua bia / công trình), lao chém có vạch báo
  tamma: { sprite: "oni", vi: "Tâm Ma", hp: 260, speed: 3.3, run: true, dmg: 20, range: 1.8, r: 0.45, poise: 60, stone: 8, xp: 25, k: 1.05, tint: "#14061e", tintA: 0.72, weapon: "dao", hunter: true, charge: true, chargeCd: 3.2, alpha: 0.92 },
  // 12/12: RỒNG (ảnh chụp từ mô hình CC-BY) - bay (lính kiếm / trận pháp / vùng lửa không với tới; tháp, cung thủ, tướng đánh được)
  rongcon: { sprite: "rongcon", vi: "Hoả Long Con", hp: 70, speed: 2.5, run: false, dmg: 11, range: 5.5, r: 0.45, poise: 0, stone: 1.2, xp: 3, k: 1, fly: true, flyH: 1.3, ranged: true, shotCol: "fire" },
  rongxanh: { sprite: "rongxanh", vi: "Băng Long", hp: 900, speed: 2.3, run: false, dmg: 26, range: 1.9, r: 0.9, poise: 80, stone: 10, xp: 18, k: 0.85, fly: true, flyH: 1.6, charge: true, chargeCd: 5.5 },
  rongquy: { sprite: "rongquy", vi: "Hắc Viêm Ma Long", hp: 9000, speed: 2.1, run: false, dmg: 40, range: 2.6, r: 1.6, poise: 999, stone: 50, xp: 150, k: 0.62, fly: true, flyH: 1.8, boss: true, breath: true, charge: true, chargeCd: 8, howl: true, howlMob: "rongcon", howlN: 3 },
  sapling: { sprite: "treeman", vi: "Cây Non Yêu", hp: 150, speed: 1.9, run: false, dmg: 9, range: 1.1, r: 0.45, poise: 30, stone: 1, xp: 2, k: 0.42, tint: "#6ab020", sap: true },
};
const NIGHTS = [   // 05/12: máu quái không tăng theo đêm - đêm sau thêm nhiều quái to (Warrok, Heo Nanh, Thiết Ma Giáp)
  { dur: 70, rifts: [0], waves: [["zombie", 48], ["runner", 8], ["warrok", 1]] },
  { dur: 80, rifts: [0, 1, 2], waves: [["zombie", 70], ["runner", 22], ["warrok", 5], ["spitter", 6], ["heonanh", 3]] },
  { dur: 90, rifts: [0, 1, 2, 3], waves: [["zombie", 85], ["runner", 30], ["warrok", 10], ["spitter", 12], ["bomber", 10], ["heonanh", 8], ["thietma", 2]] },
  { dur: 95, rifts: [0, 1, 2, 3], waves: [["zombie", 105], ["runner", 42], ["warrok", 16], ["spitter", 18], ["bomber", 16], ["heonanh", 14], ["thietma", 6]] },
  { dur: 110, rifts: [0, 1, 2, 3], waves: [["zombie", 95], ["runner", 44], ["warrok", 14], ["spitter", 14], ["bomber", 14], ["heonanh", 12], ["thietma", 8], ["boss", 1]], boss: true },
];
// LƯU VÁN (05/12): tự lưu mỗi bình minh -> menu có nút "Tiếp tục" · KỶ LỤC: số ván, thắng, trụ lâu nhất (vô tận), diệt nhiều nhất, cảnh giới cao nhất
const SAVE_KEY = "hn_van_luu", REC_KEY = "hn_ky_luc";
const SAVE_SKIP = new Set(["phase", "spawnQ", "paused", "over", "talking", "choosing", "ngoOpen", "ttOpen", "btQ", "btT", "hitstop", "slowmo", "special", "fog", "boss", "omen", "nightT", "phaseT", "merchantT", "trumT", "steleFlash", "sealFlash", "cardDone", "kiep"]);
let RESUME = null;
const loadVan = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch { return null; } };
const clearVan = () => { try { localStorage.removeItem(SAVE_KEY); } catch { /* bỏ qua */ } };
function saveVan() {
  if (BOT || XEM || st.over) return;
  const o = {}; for (const [k, v] of Object.entries(st)) if (!SAVE_SKIP.has(k) && ["number", "boolean", "string"].includes(typeof v)) o[k] = v;
  const sv = { v: 1, at: Date.now(), ch: STORY?.id ?? 0, st: o, ngo: { ...st.ngo }, omen: st.omen?.id ?? null, hero: { maxHp: hero.maxHp, weapon: hero.weapon, htB: hero.htB ?? 0 }, ct: CT.save() };
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(sv)); log("LƯU VÁN đêm", st.night + 1); } catch { /* chế độ riêng tư */ }
}
const loadRec = () => { try { return { runs: 0, wins: 0, bestNight: 0, bestKills: 0, bestRealm: 0, ...JSON.parse(localStorage.getItem(REC_KEY) || "{}") }; } catch { return { runs: 0, wins: 0, bestNight: 0, bestKills: 0, bestRealm: 0 }; } };
function saveRec(won) {
  if (BOT || XEM) return null; const r = loadRec(), nb = { night: st.night > r.bestNight && !STORY, kills: st.kills > r.bestKills };
  r.runs++; if (won) r.wins++; if (!STORY) r.bestNight = Math.max(r.bestNight, st.night); r.bestKills = Math.max(r.bestKills, st.kills); r.bestRealm = Math.max(r.bestRealm, st.realm);
  try { localStorage.setItem(REC_KEY, JSON.stringify(r)); localStorage.setItem("hn_votan_ky_luc", r.bestNight); } catch { /* bỏ qua */ } return { r, nb };
}
function menuSaveUI() {   // nút Tiếp tục + dòng kỷ lục ở menu
  const sv = loadVan(), r = loadRec(), md = $("modes");
  let b = $("resume"); if (!b) { b = document.createElement("button"); b.id = "resume"; md.prepend(b); }
  const ch = sv?.ch ? CHAPTERS.find((c) => c.id === sv.ch) : null;
  b.style.display = sv ? "" : "none"; if (sv) b.innerHTML = `▶ Tiếp tục <small style="font-size:12px;opacity:.75;letter-spacing:0">${ch ? ch.vi : "Tự do"} · đợt ${(sv.st.night ?? 0) + 1}</small>`;
  let k = $("kyluc"); if (!k) { k = document.createElement("div"); k.id = "kyluc"; k.style.cssText = "margin-top:10px;font:13px 'Segoe UI',sans-serif;color:#c9b08a;text-align:center"; md.after(k); }
  k.innerHTML = r.runs ? `🏆 Kỷ lục · trụ <b>${r.bestNight}</b> đợt · diệt <b>${r.bestKills}</b> quái · cảnh giới <b>${REALMS[r.bestRealm].vi}</b> · thắng <b>${r.wins}</b>/${r.runs} ván` : "";
  return b;
}
// VÔ TẬN (Tự do, 05/12): qua đêm 5 vẫn chơi tiếp - mỗi đêm thêm 20 % quái thường, 35 % quái to (tối đa x3 / x4), cứ 5 đêm 1 trùm (lần lượt 4 trùm)
const ENDLESS = () => !STORY;
const ENDLESS_BOSS = ["boss", "vuaheo", "thiettuong", "huyetsu"];
function nightSpec(n) {   // Tự do: bộ quái đổi theo vùng của đợt n
  const N = nightBase(n); return STORY ? N : { ...N, waves: regionWaves(N.waves, regionAt(REG0, n)) };
}
function nightBase(n) {
  if (n < NIGHTS.length || !ENDLESS()) return NIGHTS[Math.min(n, NIGHTS.length - 1)];
  const B = NIGHTS[3], k = n - 3, big = (t) => t === "warrok" || t === "heonanh" || t === "thietma";
  const waves = B.waves.map(([t, c]) => [t, Math.round(c * Math.min(big(t) ? 4 : 3, 1 + (big(t) ? 0.35 : 0.2) * k))]);
  const boss = (n + 1) % 5 === 0; if (boss) waves.push(["boss", 1]);   // 12/12: trùm của vùng đang đứng (regionWaves đổi "boss" thành trùm vùng)   // đêm 10: Vua Heo, 15: Thiết Tướng, 20: Huyết Nguyệt Sứ, 25: Cổ Thụ...
  return { dur: Math.min(140, 95 + 5 * k), rifts: B.rifts, waves, boss };
}
// cảnh giới: tu vi (diệt quái) đầy -> Độ Kiếp (G, 9 đạo sét giữa trận, mạnh vọt) hoặc chờ bình minh đột phá an toàn (mạnh ít hơn)
// cảnh giới: 5 đại cảnh giới x 3 tiểu cảnh (Sơ / Trung / Hậu kỳ). Đầy tu vi tiểu cảnh -> lên tiểu cảnh + Ngộ Đạo; Hậu kỳ đầy = Viên Mãn -> Độ Kiếp (G) / đột phá lúc bình minh
// 09/12: thêm Luyện Hư / Hợp Thể / Đại Thừa (trước Hoá Thần là hết). subs = tu vi Tự do (chậm hơn ~1,8 lần) · sx = tu vi chế độ Truyện (giữ như cũ, mỗi chương có trần cảnh giới riêng)
const REALMS = [{ vi: "Luyện Khí", subs: [80, 120, 160], sx: [50, 70, 90] }, { vi: "Trúc Cơ", subs: [190, 240, 290], sx: [100, 125, 150] }, { vi: "Kim Đan", subs: [330, 390, 450], sx: [170, 200, 230] },
  { vi: "Nguyên Anh", subs: [510, 590, 670], sx: [260, 300, 340] }, { vi: "Hóa Thần", subs: [750, 850, 950], sx: [380, 440, Infinity] }, { vi: "Luyện Hư", subs: [1060, 1190, 1320] },
  { vi: "Hợp Thể", subs: [1460, 1620, 1780] }, { vi: "Đại Thừa", subs: [1950, 2150, Infinity] }];
const SUBS = ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"];
const needXp = () => REALMS[st.realm].subs[st.sub ?? 0];
// thẻ Ngộ Đạo đã làm hiệu ứng (mở dần theo bước)
const READY = new Set(["ngu_phong", "cuong_huyet", "tu_linh", "dia_mach", "ho_thanh", "song_kiem", "anh_bo", "hoi_phong", "van_kiem", "doat_hon", "huyet_te", "phan_chan", "thien_ma", "tran_hon", "cuu_cung"]);
const SKILLK = new Set(["q", "e", "r", "moon", "kk"]);
const lvArr = (id, arr) => { const l = ngoLv(st, id); return l ? arr[Math.min(l, arr.length) - 1] : 0; };
// nhân sát thương theo thẻ Ngộ Đạo (kind: q / e / r / moon / kk kiếm khí / chem...)
function ngMul(kind) {
  let k = 1;
  if (SKILLK.has(kind) && hero.hp < hero.maxHp * 0.5) k *= 1 + lvArr("cuong_huyet", [0.15, 0.25, 0.35]);
  if (st.stele < st.steleMax * 0.5) k *= 1 + lvArr("ho_thanh", [0.2, 0.35]);
  if (kind === "r" && hero.act?.htMul) k *= hero.act.htMul;
  return k;
}
const MARKS = () => ngoLv(st, "doat_hon") || ngoLv(st, "thien_ma");   // E đánh dấu Huyết Ấn
const headH = (m) => (m.def.flyH ? m.def.flyH + m.def.r * 0.9 : m.def.sprite === "treeman" ? 3.3 : m.def.sprite === "warrok" ? 2.7 : 1.95) * (m.def.sprite === "warrok" && !m.def.boss && m.def.k >= 0.9 ? 1 : m.def.k);
function markMob(m) { if (!m.dead && MARKS()) { if (!(m.mark > 0)) fx.sparks(m.x, m.z, 0.8, 5, "#ff2040", 3); m.mark = 4; } }
const DAY = FAST ? 6 : 28, NIGHT_K = FAST ? 0.35 : 1;

// ---------- trạng thái ----------
let S_LK, S_LD, S_CT, S_RC, S_RX, S_RQ, S_MOB = {}, CANH = {};
const DUST = { lang: "rgba(225,232,242,", hai: "rgba(200,180,130,", long: "rgba(70,40,30,", coc: "rgba(120,96,160,", dai: "rgba(230,224,210,", thiet: "rgba(90,92,100,", hem: "rgba(130,70,45," };   // màu bụi chân theo vùng   // 12/12: lính trại (Paladin, cung thủ), quân máy giáp đen, 3 rồng
let S_ONI, S_ZOM, S_WAR, S_TREE, S_ONI_MOB, map, fx, Fm, CT, sfx, LX, TH, EL;   // EL: quái tinh anh (tinhanh.js)   // CT: công trình đặt ô (thanhtri.js)   // TH: chiêu tiến hoá (tienhoa.js)
const ROOTS = [];   // gai rễ của trùm: { x, z, t (âm = đang báo), hit }
const st = { phase: "menu", realm: 0, sub: 0, ngo: {}, ngoN: 0, reroll: 2, btQ: [], btT: 0, xp: 0, night: 0, t: 0, phaseT: 0, stele: 1000, steleMax: 1000, steleFlash: 0, stone: 14, kills: 0, paused: false, hitstop: 0, spawnQ: [], over: false, time: 0, slowmo: 1 };
const hero = { x: 0, z: 3.2, dir: 0, face: [0, 1], hp: HERO.hp, maxHp: HERO.hp, anim: "dung", at: 0, act: null, combo: 0, comboT: 0, queued: null,
  cd: { q: 0, e: 0, r: 0, dash: 0, f: 0 }, inv: 0, hurt: 0, dead: false, respawn: 0, weapon: "dao", trail: [], dashT: 0, dashV: [0, 0], ghosts: [], buff: null, moving: false };
const mobs = [], stones = [], shots = [], orbs = [], mshots = [];   // mshots: cục độc quái phun
const mobDmg = () => (1 + Math.max(0, st.night - 1) * 0.25) * (STORY?.dmgMul ?? st.kheDmg ?? 1);   // quái đánh đau dần theo đêm   // orbs: hạt Linh Khí (tu vi) phải gom
const keys = new Set(); const mouse = { x: 0, y: 0, wx: 0, wz: 0, down: false };
// ĐIỆN THOẠI (05/12): cảm ứng -> cần gạt + nút (touch.js), tự ngắm quái gần nhất, nhẹ hơn (ít quái cùng lúc, bỏ bóng dài của quái, nhìn rộng hơn)
const TOUCH = isTouchDevice(); let TC = null; if (TOUCH) { document.body.classList.add("touch"); FIT = true; V.zoom = 1; resize(); }
function autoAim() {
  let b = null, bd = 10; for (const m of mobs) { if (m.dead || m.def.passive || m.under) continue; const d = Math.hypot(m.x - hero.x, m.z - hero.z); if (d < bd) { bd = d; b = m; } }
  if (b) { mouse.wx = b.x; mouse.wz = b.z; } else if (TC?.move && (TC.move[0] || TC.move[1])) { mouse.wx = hero.x + TC.move[0] * 3; mouse.wz = hero.z + TC.move[1] * 3; }
  else { mouse.wx = hero.x + hero.face[0] * 3; mouse.wz = hero.z + hero.face[1] * 3; }
}

// ---------- lưới tìm quái gần (2 m) ----------
const CELL = 2, grid = new Map();
const gk = (cx, cz) => cx * 4096 + cz;
function rebuildGrid() { grid.clear(); for (const m of mobs) { if (m.dead) continue; const k = gk(Math.floor(m.x / CELL), Math.floor(m.z / CELL)); let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(m); } }
function near(x, z, r, out = []) {
  out.length = 0; const c0 = Math.floor((x - r) / CELL), c1 = Math.floor((x + r) / CELL), d0 = Math.floor((z - r) / CELL), d1 = Math.floor((z + r) / CELL);
  for (let cx = c0; cx <= c1; cx++) for (let cz = d0; cz <= d1; cz++) { const a = grid.get(gk(cx, cz)); if (a) for (const m of a) if (!m.dead && !m.under && (m.x - x) ** 2 + (m.z - z) ** 2 <= (r + m.r) ** 2) out.push(m); }
  return out;
}
const _near = [];

// ---------- sát thương ----------
function damage(m, amt, o = {}) {
  if (m.dead) return 0;
  st.dbgDmg = (st.dbgDmg ?? 0) + 1;
  const crit = o.crit ?? (o.canCrit !== false && Math.random() < 0.14 + (st.critC ?? 0) + DM.crit);
  const v = Math.round(amt * (crit ? st.critM ?? 1.8 : 1) * (m.frozen > 0 ? 1.25 : 1) * (m.chill > 0 ? 1.2 : 1) * (TH?.vuln(m) ?? 1) * (EL?.dmgMul(m) ?? 1));   // chill: Trận Đài Băng tầng 7 Phá Giáp
  m.hp -= v; m.flash = 1;
  if (o.kb) { const dx = m.x - (o.fromX ?? hero.x), dz = m.z - (o.fromZ ?? hero.z), d = Math.hypot(dx, dz) || 1, kb = o.kb / (m.def.poise ? 2.5 : 1); m.kbx += dx / d * kb; m.kbz += dz / d * kb; }
  if (o.stun) m.stun = Math.max(m.stun, o.stun);
  if (v >= m.def.poise && m.state !== "atk-heavy" && !o.noFlinch) { m.state = "hurt"; m.anim = "trung_don"; m.at = 0; }
  const col = o.elem ? ELEMS[o.elem].col : crit ? "#ffd84a" : "#fff";
  if (!o.quiet) fx.num(m.x, m.z, v, col, crit || v >= 50, m.def.sprite === "warrok" ? 2.9 : 2.1);
  if (o.blood !== false) { const dx = m.x - hero.x, dz = m.z - hero.z, d = Math.hypot(dx, dz) || 1; fx.blood(m.x, m.z, crit ? 14 : 7, dx / d * 0.5, dz / d * 0.5); }
  if (m.hp <= 0) kill(m, o);
  return v;
}
function kill(m, o) {
  m.dead = true; m.state = "dead"; m.anim = "chet"; m.at = 0; m.deadT = 0;
  st.kills++;
  { const v = m.def.xp * (st.xpMul ?? 1) * XPX, n = Math.min(6, Math.max(1, Math.round(m.def.xp)));
    for (let i = 0; i < n; i++) orbs.push({ x: m.x + (Math.random() - 0.5) * 0.6, z: m.z + (Math.random() - 0.5) * 0.6, v: v / n, t: 0, h: 0.5, vh: 2.5 + Math.random() * 2, ph: Math.random() * 6 }); }
  if (st.killHeal && !hero.dead) hero.hp = Math.min(hero.maxHp, hero.hp + st.killHeal);
  fx.blood(m.x, m.z, 18); fx.decalPool(m.x, m.z, m.def.r * 2);
  sfx?.play(m.def.sprite === "warrok" ? "dieBeast" : "die", { x: m.x, z: m.z });
  if (o?.src === "ct") st.ctKills = (st.ctKills ?? 0) + 1;
  if (o?.src === "ct") st.stone += Math.floor(m.def.stone * (st.dropMul ?? 1) + Math.random());
  else for (let i = 0; i < Math.floor(m.def.stone * (st.dropMul ?? 1) + Math.random()); i++) stones.push({ x: m.x + (Math.random() - 0.5) * 0.8, z: m.z + (Math.random() - 0.5) * 0.8, v: 1, t: 0, h: 0.6, vh: 2 + Math.random() * 2 });
  Fm?.onKill?.(m); CT?.onKill?.(m); EL?.onKill(m);
  if (DM.br.E === "B" && (o?.src === "e" || o?.src === "moon")) {   // Đạo Điểm nhánh Huyết Bạo: nổ máu quanh 2 m
    fx.ring(m.x, m.z, 2, "rgba(255,40,60,", 0.35, 5); fx.blood(m.x, m.z, 14);
    for (const q of near(m.x, m.z, 2, [])) if (q !== m && !q.dead) damage(q, 34 * 0.4 * dmK("e") * (st.power ?? 1), { canCrit: false, src: "hbao", fromX: m.x, fromZ: m.z, kb: 2 });
  }
  if (m.def.boss) daoPoint("boss", `${STORY?.id ?? 0}:${m.type}`, "hạ " + m.def.vi);
  if (m.mark > 0 && ngoLv(st, "doat_hon") && !hero.dead) { const v = lvArr("doat_hon", [4, 7, 10]); hero.hp = Math.min(hero.maxHp, hero.hp + v); fx.num(hero.x, hero.z, "+" + v, "#ff6a80", false, 2.4);
    fx.bolt(m.x, m.z, 1, hero.x, hero.z, 1, "#ff3050", 0.2, 2); fx.sparks(m.x, m.z, 0.9, 8, "#ff2040", 4); }
  if ((o?.src === "q" || o?.src === "kk") && ngoLv(st, "hoi_phong")) {
    st.hpK = (st.hpK ?? 0) + 1;
    if (st.hpK >= lvArr("hoi_phong", [12, 8])) { st.hpK = 0; hero.cd.e = Math.max(0, hero.cd.e - 1); hero.cd.r = Math.max(0, hero.cd.r - 1); fx.num(hero.x, hero.z, "Hồi Phong -1s", "#8fd4ff", true, 2.6); fx.ring(hero.x, hero.z, 1.4, "rgba(143,212,255,", 0.35, 3); }
  }
  if (m.def.passive) { const c = grantCard(); banner("Hạ Thương Nhân Ma!", c ? `${c.icon} ${c.vi}: ${c.txt}` : "+25 linh thạch", 3); sfx?.play("levelUp"); log("THƯƠNG NHÂN bị hạ", c?.vi); }
}
// thẻ ngẫu nhiên chưa có (áp dụng ngay) - dùng cho Thương Nhân Ma, Ma Thẻ
function grantCard() {
  const pool = NGO.filter((c) => READY.has(c.id) && ngoLv(st, c.id) < c.max && c.rar !== "dia"); if (!pool.length) return null;
  const c = pool[Math.floor(Math.random() * pool.length)]; st.ngo[c.id] = ngoLv(st, c.id) + 1;
  return { icon: c.icon, vi: `${c.vi} cấp ${st.ngo[c.id]}`, txt: c.d(st.ngo[c.id]).replace(/<[^>]+>/g, " ") };
}
// Phá Trận Ma: nhắm trận nhãn gần nhất còn đường trận nối vào
function siegeNode(m) {   // quái phá trận: bãi ngang không còn trận nhãn -> nhắm công trình gần nhất
  if (CT.list.length) { if (m.node && CT.list.includes(m.node)) return m.node; let b = null, bd = 1e9; for (const tw of CT.list) { const d = Math.hypot(tw.x - m.x, tw.z - m.z); if (d < bd) { bd = d; b = tw; } } return (m.node = b); }
  if (m.node && Fm.lines.some((L) => L.a === m.node || L.b === m.node)) return m.node;
  let best = null, bd = 1e9; for (const L of Fm.lines) for (const n of [L.a, L.b]) { const d = Math.hypot(n.x - m.x, n.z - m.z); if (d < bd) { bd = d; best = n; } }
  return (m.node = best);
}
function hurtHero(v, fromX, fromZ) {
  if (hero.dead || hero.inv > 0 || hero.dashT > 0 || XEM || LX?.busy) return;
  if (hero.pcT > 0) { const l = ngoLv(st, "phan_chan"), back = v * [0.4, 0.65][l - 1]; v *= 1 - [0.25, 0.4][l - 1];
    const src = near(fromX, fromZ, 3, []).filter((m) => !m.dead).sort((a, b) => Math.hypot(a.x - fromX, a.z - fromZ) - Math.hypot(b.x - fromX, b.z - fromZ))[0];
    if (src) { damage(src, back, { canCrit: false, src: "pc", elem: undefined }); fx.bolt(hero.x, hero.z, 1, src.x, src.z, 1, "#ff4060", 0.2, 3); } }
  v = Math.round(v * DM.taken * (TH?.taken() ?? 1));
  hero.hp -= v; hero.hurt = 1; hero.inv = 0.35;
  fx.num(hero.x, hero.z, v, "#ff5a5a", false, 2.3); fx.blood(hero.x, hero.z, 6); fx.shake(4); fx.flash("#a00010", 0.18);
  const dx = hero.x - fromX, dz = hero.z - fromZ, d = Math.hypot(dx, dz) || 1; hero.x += dx / d * 0.25; hero.z += dz / d * 0.25;
  sfx?.play("hit", { x: hero.x, z: hero.z });
  if (hero.hp <= 0) { hero.hp = 0; hero.dead = true; hero.respawn = 6; hero.act = null; fx.flash("#300", 0.5); fx.blood(hero.x, hero.z, 30); banner("Quỷ Cơ ngã xuống", "hồi sinh sau 6 giây tại Trấn Thành Bia", 2.5); }
}
function hurtStele(v) {
  if (XEM) return;
  st.stele = Math.max(0, st.stele - v); st.steleFlash = 1;
  if (BOT) { const k = curMob?.type ?? "khác"; (st.steleBy ??= {})[k] = Math.round((st.steleBy[k] ?? 0) + v); }   // thử: ai đánh bia
  if (st.stele <= 0 && st.phase !== "lose") lose();
}

// đòn vung: quét mọi quái trong cung trước mặt
function swing(a, power = 1) {
  st.dbgSwing = (st.dbgSwing ?? 0) + 1;
  const wpn = WEAPONS[hero.weapon], [fx0, fz0] = hero.face, cosA = Math.cos((a.arc / 2) * Math.PI / 180);
  const list = near(hero.x, hero.z, a.range, _near); let n = 0;
  for (const m of list) {
    const dx = m.x - hero.x, dz = m.z - hero.z, d = Math.hypot(dx, dz) || 0.01;
    if (a.arc < 360 && (dx * fx0 + dz * fz0) / d < cosA && d > m.r + 0.4) continue;
    const buff = Fm?.heroBuff?.();
    const tm = hero.act?.kind === "r" && ngoLv(st, "thien_ma") && m.mark > 0 ? 1.5 : 1;   // Thiên Ma: +50% lên quái mang Huyết Ấn
    if (hero.act?.kind === "e") markMob(m);
    const dv = damage(m, a.dmg * wpn.dmg * power * (st.power ?? 1) * ngMul(hero.act?.kind) * dmK(hero.act?.kind) * tm, { kb: a.kb, stun: a.stun, elem: buff ?? undefined, src: hero.act?.kind });
    daoOnHit(m, hero.act?.kind, dv); TH?.onHit(m, hero.act?.kind, dv);
    fx.hit(m.x - dx / d * m.r * 0.5, m.z - dz / d * m.r * 0.5, m.def.sprite === "warrok" ? 1.5 * m.def.k : 1.05, dx / d, dz / d, buff ? ELEMS[buff].glow : BLADE[hero.weapon].mid, a.heavy);
    if (buff) Fm.applyElem(m, buff, 0.5);
    if (st.loiAn && !m.dead && Math.random() < st.loiAn) { fx.bolt(m.x + 0.3, m.z - 1, 8, m.x, m.z, 0, "#efe4ff", 0.22, 3); damage(m, 30 * (st.power ?? 1), { canCrit: false, elem: "loi", stun: 0.3, blood: false }); }
    n++;
  }
  if (n && st.hitHeal && !hero.dead) hero.hp = Math.min(hero.maxHp, hero.hp + st.hitHeal * n);
  if (n) { st.hitstop = Math.max(st.hitstop, a.heavy ? 0.1 : 0.055); fx.shake(a.shake); sfx?.play(a.heavy ? "thud" : "sword", { x: hero.x, z: hero.z }); }
  else sfx?.play("swish", { x: hero.x, z: hero.z });
  return n;
}

// ---------- hành động của tướng ----------
function startAct(kind) {
  if (hero.dead || st.phase === "menu" || st.over) return false;
  if (kind === "e" && hero.act?.kind === "q" && hero.act.hitI < hero.act.a.hits.length && !(hero.cd.e > 0)) { hero.queued = "e"; return true; }   // bấm E lúc Q còn bay: chờ đáp đất rồi ra combo Q -> E
  let a = kind === "r" && st.rRange ? { ...ACTS.r, range: ACTS.r.range * st.rRange } : ACTS[kind]; if (!a) return false;
  if (st.realm > 0) a = { ...a, range: a.range * (1 + 0.06 * st.realm), shake: a.shake * (1 + 0.12 * st.realm) };
  if (DM.rng[TRK[kind]] > 1) a = { ...a, range: a.range * DM.rng[TRK[kind]] };   // Đạo Điểm: Tiểu Thành +10 %, Viên Mãn +20 % tầm
  if (kind === "q" && DM.br.Q === "B") a = { ...a, range: a.range * 1.6, stun: 0.8 };   // nhánh Địa Chấn
  if (kind === "r" && DM.tier.R >= 2) a = { ...a, stun: (a.stun ?? 0) + 0.6 };          // Lôi Phạt: choáng lâu hơn   // mỗi đại cảnh giới: chiêu rộng hơn 6%, rung mạnh hơn
  if (TH) a = TH.actMod(kind, a);   // Lột Xác: chiêu tiến hoá theo hình thái
  if (kind in hero.cd && hero.cd[kind] > 0) { sfx?.play("deny"); return false; }
  let htMul = 0;
  if (kind === "r" && ngoLv(st, "huyet_te")) { const c = Math.max(15, hero.hp * 0.1); if (hero.hp > c + 1) { hero.hp -= c; htMul = 1 + lvArr("huyet_te", [0.25, 0.4]); a = { ...a, range: a.range * (1 + lvArr("huyet_te", [0.2, 0.35])) };
    fx.num(hero.x, hero.z, "-" + Math.round(c), "#ff3040", false, 2.3); fx.blood(hero.x, hero.z, 16); fx.flash("#600008", 0.2); } }
  if (kind === "e" && ngoLv(st, "phan_chan")) hero.pcT = 2;
  const aim = [mouse.wx - hero.x, mouse.wz - hero.z], d = Math.hypot(...aim) || 1;
  hero.face = [aim[0] / d, aim[1] / d]; hero.dir = dirOf(...hero.face);
  const A = S_ONI.anims[a.anim];
  if (kind === "r" && DM.br.R === "B") htMul = (htMul || 1) * 1.25;   // nhánh Hắc Động: hút quái + 25 %
  const er = kind === "r" && st.time - (hero.eAt ?? -9) < 2.2;   // combo E -> R
  if (er) { a = { ...a, range: a.range * 1.2 }; htMul = (htMul || 1) * 1.35; }
  hero.act = { kind, a, A, t: 0, hitI: 0, released: false, from: [hero.x, hero.z], to: null, lastRoot: 0, htMul, er, pull: kind === "r" && (ngoLv(st, "thien_ma") || DM.br.R === "B") ? 0.6 : 0 };
  if (kind === "e") { hero.eAt = st.time; if (st.time - (hero.qLandAt ?? -9) < 0.9) { hero.qLandAt = -9; nguyetDia(hero.x, hero.z); } }   // combo Q -> E
  if (er) { hero.eAt = -9; comboText("Huyết Nguyệt Giáng Thế", "#ff4060"); }
  TH?.onStart(kind);
  if (a.leap) { const L = Math.min(a.leap, d); hero.act.to = [hero.x + hero.face[0] * L, hero.z + hero.face[1] * L]; }
  if (kind in hero.cd) hero.cd[kind] = HERO.cd[kind] * (kind === "e" ? st.eCd ?? 1 : kind === "r" ? st.rCd ?? 1 : 1) * (DM.cd[TRK[kind]] ?? 1);
  hero.anim = a.anim; hero.at = 0;
  if (kind === "r") {
    const tHit = a.hits[0] / A.fps / (a.speed * WEAPONS[hero.weapon].spd * (st.atkSpd ?? 1));
    fx.rune(hero.x, hero.z, a.range * 0.85, "255,56,48", tHit + 0.7); fx.flash("#000", 0.45); sfx?.play("whirl", { x: hero.x, z: hero.z });
  }
  return true;
}
function attackPress() {
  if (hero.act) {
    const ak = hero.act.kind;
    if (COMBO.includes(ak)) { const fr = hero.act.t * hero.act.A.fps; if (fr >= hero.act.a.hits[hero.act.a.hits.length - 1] - 3) hero.queued = COMBO[(COMBO.indexOf(ak) + 1) % 3]; }
    return;
  }
  if (st.time - (hero.dashAt ?? -9) < 0.5 && !(hero.cbX > st.time) && xuyenTam()) return;   // combo Lướt + Chém
  const next = hero.comboT > 0 ? COMBO[hero.combo % 3] : "chem1";
  if (startAct(next)) hero.combo = COMBO.indexOf(next) + 1;
}
// ===== 09/12: HUYẾT PHỆ (F, hút máu) + 3 COMBO (bấm nối nhau) =====
//   Lướt -> Chém (0,5 s): Xuyên Tâm Trảm - đâm xuyên 1 hàng quái 4,5 m, lao tới 3 m (hồi riêng 2,5 s)
//   Q đáp đất -> E (0,9 s): Nguyệt Địa Trảm - 8 lưỡi kiếm khí toả vòng từ chỗ đáp
//   E -> R (2,2 s từ lúc bấm E): Huyết Nguyệt Giáng Thế - R rộng +20 %, mạnh +35 %, hút máu theo số quái trúng
const comboText = (t, col) => { fx.num(hero.x, hero.z, t, col, true, 3.4); log("COMBO", t); };
function aimDir() { const ax = mouse.wx - hero.x, az = mouse.wz - hero.z, d = Math.hypot(ax, az); return d > 0.05 ? [ax / d, az / d] : [...hero.face]; }
function xuyenTam() {
  if (hero.dead || st.phase === "menu" || st.over) return false;
  const [fx0, fz0] = aimDir(), x0 = hero.x, z0 = hero.z, L = 4.5; hero.cbX = st.time + 2.5;
  let n = 0;
  for (const m of near(x0 + fx0 * L / 2, z0 + fz0 * L / 2, L / 2 + 1.5, [])) {
    if (m.dead || m.def.passive) continue; const px = m.x - x0, pz = m.z - z0, t = px * fx0 + pz * fz0, side = Math.abs(px * fz0 - pz * fx0);
    if (t < -0.3 || t > L + 0.5 || side > 1.0 + m.r) continue;
    const dv = damage(m, 55 * WEAPONS[hero.weapon].dmg * (st.power ?? 1) * dmK("chem3"), { kb: 5, stun: 0.5, src: "chem3", fromX: x0, fromZ: z0 }); daoOnHit(m, "chem3", dv); n++;
    fx.hit(m.x, m.z, 1.1, fx0, fz0, BLADE[hero.weapon].mid, true);
  }
  for (let i = 1; i <= 4; i++) hero.ghosts.push({ x: x0 + fx0 * 0.8 * i, z: z0 + fz0 * 0.8 * i, dir: dirOf(fx0, fz0), anim: "chay", f: 0, life: 0.18 + i * 0.05 });
  hero.x += fx0 * 3.2; hero.z += fz0 * 3.2; clampPos(hero, 0.4); hero.face = [fx0, fz0]; hero.dir = dirOf(fx0, fz0); hero.inv = Math.max(hero.inv, 0.25);
  kiemKhi(x0, z0, fx0, fz0, 0, true, { vis: true, max: 5, sp: 30, quiet: true });
  for (let i = 0; i < 6; i++) fx.sparks(x0 + fx0 * i * 0.8, z0 + fz0 * i * 0.8, 0.6, 3, "#ffc090", 6);
  fx.shake(n ? 9 : 4); if (n) st.hitstop = Math.max(st.hitstop, 0.08); sfx?.play(n ? "thud" : "swish", { x: hero.x, z: hero.z });
  comboText("Xuyên Tâm Trảm", "#ffb070");
  if (startAct("chem3")) hero.combo = 3;
  return true;
}
function nguyetDia(x, z) {
  for (let i = 0; i < 8; i++) { const q = i / 8 * Math.PI * 2; kiemKhi(x, z, Math.cos(q), Math.sin(q), 0.8, true, { max: 7, quiet: i > 0 }); }
  fx.wave(x, z, 3.5, "190,120,255", 0.35, 0.5); fx.ring(x, z, 3, "rgba(210,170,255,", 0.4, 5); fx.flash("#d0b0ff", 0.12);
  comboText("Nguyệt Địa Trảm", "#c8a0ff");
}
function huyetPhe() {
  if (hero.dead || st.phase === "menu" || st.over || LX?.busy) return;
  if ((hero.cd.f ?? 0) > 0) { sfx?.play("deny"); return; }
  hero.cd.f = HERO.cd.f * (DM.cd.R ?? 1); hero.hpT = 2.4; hero.hpTick = 0;
  fx.ring(hero.x, hero.z, 4.2, "rgba(255,40,70,", 0.5, 6); fx.wave(hero.x, hero.z, 4.2, "200,20,50", 0.4, 0.6); fx.flash("#500010", 0.15); sfx?.play("charge", { x: hero.x, z: hero.z });
  comboText("🩸 Huyết Phệ", "#ff5070");
}
// 2,4 s: mỗi 0,3 s rút máu tối đa 10 quái quanh 4,2 m, hồi 40 % sát thương (mỗi nhịp tối đa 5 % máu tối đa)
function updateHuyetPhe(dt) {
  hero.cd.f ??= 0;
  if (!(hero.hpT > 0)) return; hero.hpT -= dt;
  if (hero.dead) { hero.hpT = 0; return; }
  if (Math.random() < dt * 18) { const a = Math.random() * 6.28, r = 1 + Math.random() * 3; fx.embers(hero.x + Math.cos(a) * r, hero.z + Math.sin(a) * r * 0.7, 1, "#ff2848", 0.5); }
  if ((hero.hpTick -= dt) > 0) return; hero.hpTick = 0.3;
  const tg = near(hero.x, hero.z, 4.2, []).filter((m) => !m.dead && !m.def.passive).slice(0, 10); let sum = 0;
  for (const m of tg) { sum += damage(m, 9 * (st.power ?? 1), { canCrit: false, src: "hp", noFlinch: true, quiet: tg.length > 4, blood: false }); fx.bolt(m.x, m.z, 1, hero.x, hero.z, 1, "#ff3050", 0.18, 2); fx.blood(m.x, m.z, 2); }
  const h = Math.min(hero.maxHp * 0.05, sum * 0.4);
  if (h >= 1) { hero.hp = Math.min(hero.maxHp, hero.hp + h); fx.num(hero.x, hero.z, "+" + Math.round(h), "#5aff8a", false, 2.5); }
}
function dash() {
  if (hero.dead || hero.cd.dash > 0 || st.phase === "menu" || st.over) return;
  let [mx, mz] = moveVec(); if (!mx && !mz) [mx, mz] = hero.face;
  const d = Math.hypot(mx, mz) || 1; hero.dashV = [mx / d, mz / d]; hero.dashT = HERO.dashT; hero.cd.dash = HERO.cd.dash * (st.dashCd ?? 1) * DM.dashCd * (1 - lvArr("ngu_phong", [0.15, 0.25, 0.35]));
  if (ngoLv(st, "ngu_phong")) hero.fastT = 1.5;
  if (ngoLv(st, "anh_bo") && !(hero.abCd > 0)) { hero.abPend = true; hero.abCd = 2.5; }
  hero.act = null; hero.queued = null; hero.dir = dirOf(mx, mz); hero.face = [...hero.dashV]; hero.dashAt = st.time;
  sfx?.play("swish", { x: hero.x, z: hero.z }); fx.dust(hero.x, hero.z, 6, 0.6);
}
function moveVec() {
  if (BOT) return bot.move;
  if (TC?.move) return TC.move;
  let x = 0, z = 0;
  if (keys.has("KeyW") || keys.has("ArrowUp")) z -= 1; if (keys.has("KeyS") || keys.has("ArrowDown")) z += 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) x -= 1; if (keys.has("KeyD") || keys.has("ArrowRight")) x += 1;
  return [x, z];
}

function updateHero(dt) {
  const cdK = Fm.inZone(hero.x, hero.z) ? 1 + lvArr("tu_linh", [0.15, 0.25, 0.35]) : 1;
  for (const k in hero.cd) hero.cd[k] = XEM ? 0 : Math.max(0, hero.cd[k] - dt * (k === "dash" ? 1 : cdK));
  hero.pcT = Math.max(0, (hero.pcT ?? 0) - dt);
  updateHuyetPhe(dt);
  if (hero.act?.pull > 0) {   // Thiên Ma Giáng Thế: hút quái vào tâm trước khi giáng
    hero.act.pull -= dt; const R = hero.act.a.range * 1.35;
    for (const m of near(hero.x, hero.z, R, [])) { if (m.dead || m.def.boss) continue; const dx = hero.x - m.x, dz = hero.z - m.z, d = Math.hypot(dx, dz) || 1; if (d < 1.1) continue; const sp = Math.min(d - 1, 9 * dt); m.x += dx / d * sp; m.z += dz / d * sp; if (Math.random() < dt * 6) fx.embers(m.x, m.z, 1, "#ff3040", 0.5); }
  }
  hero.fastT = Math.max(0, (hero.fastT ?? 0) - dt); hero.abCd = Math.max(0, (hero.abCd ?? 0) - dt);
  if (hero.abPend && hero.dashT <= 0 && !hero.dead) {   // Ảnh Bộ Tàn Kiếm: lướt xong phóng kiếm khí vào quái gần nhất
    hero.abPend = false; const l = ngoLv(st, "anh_bo"), n = [1, 2, 2][l - 1], pct = [0.6, 0.75, 0.9][l - 1];
    const tg = near(hero.x, hero.z, 9, []).filter((m) => !m.dead && !m.def.passive).sort((a, b) => Math.hypot(a.x - hero.x, a.z - hero.z) - Math.hypot(b.x - hero.x, b.z - hero.z));
    for (let i = 0; i < n; i++) { const m = tg[i % Math.max(1, tg.length)]; let dx = m ? m.x - hero.x : hero.face[0], dz = m ? m.z - hero.z : hero.face[1]; const d = Math.hypot(dx, dz) || 1; const q = Math.atan2(dz, dx) + (n > 1 && tg.length < 2 ? (i ? 0.25 : -0.25) : 0);
      kiemKhi(hero.x, hero.z, Math.cos(q), Math.sin(q), pct, false); }
  }
  { const tb = st.stele < st.steleMax * 0.5 ? lvArr("ho_thanh", [100, 180]) : 0, ob = hero.htB ?? 0;
    if (tb !== ob) { hero.maxHp += tb - ob; if (tb > ob) hero.hp += tb - ob; hero.hp = Math.min(hero.hp, hero.maxHp); hero.htB = tb; if (tb > ob) banner("🛡 Hộ Thành Nghịch Chuyển", `bia nguy cấp: +${tb} máu tối đa, sát thương tăng`, 2); } }
  hero.inv = Math.max(0, hero.inv - dt); hero.hurt = Math.max(0, hero.hurt - dt * 4); hero.comboT = Math.max(0, hero.comboT - dt);
  if (hero.dead) {
    hero.respawn -= dt;
    if (hero.respawn <= 0) { hero.dead = false; hero.hp = hero.maxHp; hero.x = 0; hero.z = 2.6; hero.inv = 2; fx.ring(0, 2.6, 3, "rgba(255,220,140,", 0.6, 6); sfx?.play("revive"); }
    return;
  }
  // lướt
  if (hero.dashT > 0) {
    hero.dashT -= dt; const sp = HERO.dash / HERO.dashT;
    hero.x += hero.dashV[0] * sp * dt; hero.z += hero.dashV[1] * sp * dt;
    hero.ghosts.push({ x: hero.x, z: hero.z, dir: hero.dir, anim: "chay", f: frameAt(S_ONI.anims.chay, hero.at), life: 0.25 + st.realm * 0.07 });
    hero.anim = "chay"; hero.at += dt;
    if (st.fireDash) { for (const m of near(hero.x, hero.z, 1.2, _near)) { m.burn = Math.max(m.burn, 14); m.burnT = Math.max(m.burnT, 3); } fx.embers(hero.x, hero.z, 2, "#ff7a2a", 0.1); }
    clampPos(hero, 0.4); return;
  }
  const [mx, mz] = moveVec(), moving = !!(mx || mz);
  const act = hero.act;
  if (act) {
    const { a, A } = act, spd = a.speed * WEAPONS[hero.weapon].spd * (st.atkSpd ?? 1) * (TRK[act.kind] === "N" ? DM.atkSpd * (DM.br.N === "B" ? 1.25 : 1) : 1);
    act.t += dt * spd; hero.at = act.t;
    const fr = Math.floor(act.t * A.fps);
    // nhảy chém: bay tới chỗ chuột trước khung chém
    if (a.leap && act.to) { const f = Math.min(1, act.t * A.fps / a.hits[0]); const e = 1 - (1 - f) * (1 - f); hero.x = act.from[0] + (act.to[0] - act.from[0]) * e; hero.z = act.from[1] + (act.to[1] - act.from[1]) * e;
      const lg = hero.ghosts[hero.ghosts.length - 1];
      if (f < 1 && f > 0.05 && (!lg || Math.hypot(lg.x - hero.x, lg.z - hero.z) > 0.45)) hero.ghosts.push({ x: hero.x, z: hero.z, dir: hero.dir, anim: hero.anim, f: frameAt(A, act.t), life: 0.22 }); }
    // đòn thường: theo bước tới của động tác (root)
    else if (A.root && COMBO.includes(act.kind)) { const r = A.root[Math.min(A.frames - 1, fr)] ?? 0, dr = r - act.lastRoot; act.lastRoot = r; hero.x += hero.face[0] * dr * 1.2; hero.z += hero.face[1] * dr * 1.2; }
    // vệt chém
    const f = frameAt(A, act.t), tp = tipOf(S_ONI, a.anim, hero.dir, f);
    if (tp && (!hero.trail.length || hero.trail[hero.trail.length - 1].f !== f || hero.trail[hero.trail.length - 1].act !== act)) hero.trail.push({ x: hero.x, z: hero.z, ...tp, life: TRAIL_L, f, act });
    while (act.hitI < a.hits.length && fr >= a.hits[act.hitI]) {
      act.hitI++;
      const n = swing(a);
      onActHit(act, n); daoAct(act, n); TH?.onAct(act, n);
    }
    if (a.release && !act.released && fr >= a.release) { act.released = true; launchCrescent(); }
    const lastHit = a.hits[a.hits.length - 1], cancel = fr >= Math.max(lastHit, a.release ?? 0) + 2;
    if (hero.queued && fr >= lastHit + 1) { const q = hero.queued; hero.queued = null; hero.act = null; if (startAct(q)) hero.combo = COMBO.indexOf(q) + 1; return; }
    if (act.t >= A.dur || (cancel && moving)) { hero.act = null; if (COMBO.includes(act.kind)) hero.comboT = 0.7; }
    clampPos(hero, 0.4);
    return;
  }
  // đi / chạy
  const d = Math.hypot(mx, mz);
  hero.moving = moving;
  if (moving) {
    const wet = map.pools.length && map.inWater(hero.x, hero.z);
    const sp = HERO.speed * (st.moveSpd ?? 1) * DM.speed * (hero.fastT > 0 ? 1 + lvArr("ngu_phong", [0.15, 0.25, 0.35]) : 1) * (wet ? 0.75 : 1);
    if (wet && Math.random() < dt * 5) fx.ring(hero.x, hero.z, 0.7, "rgba(180,230,240,", 0.25, 2);
    hero.x += mx / d * sp * dt; hero.z += mz / d * sp * dt;
    hero.dir = dirOf(mx, mz); hero.face = [mx / d, mz / d];
    if (hero.anim !== "chay") { hero.anim = "chay"; hero.at = 0; } hero.at += dt * 1.15;
  } else { if (hero.anim !== "dung") { hero.anim = "dung"; hero.at = 0; } hero.at += dt; }
  if (mouse.down && !Fm.mode && !BOT) attackPress();
  clampPos(hero, 0.4);
}
function onActHit(act, n) {
  const a = act.a, x = hero.x, z = hero.z, fx0 = hero.face[0], fz0 = hero.face[1];
  const C = BLADE[hero.weapon] ?? BLADE.dao;
  if (act.kind === "q") {   // Phi Trảm đáp xuống: sóng đất 2 lớp + đá vụn + nứt
    fx.wave(x, z, a.range + 0.4, C.mid, 0.45, 0.6); fx.wave(x, z, a.range * 0.6, C.core, 0.25, 0.3);
    fx.rocks(x, z, 14, 1); fx.dust(x, z, 16, 1.3); fx.decalCrack(x, z, 2.2); fx.sparks(x, z, 0.3, 14, `rgb(${C.mid})`, 8); fx.flash(`rgb(${C.mid})`, 0.1);
    sfx?.play("rock", { x, z }); Fm.onSkill("q", x, z);
    const sk = ngoLv(st, "song_kiem");
    if (sk) { const n = [2, 3, 4][sk - 1], a0 = Math.atan2(fz0, fx0); for (let i = 0; i < n; i++) { const q = a0 + (i / n) * Math.PI * 2 + (n === 2 ? Math.PI / 2 : 0); kiemKhi(x, z, Math.cos(q), Math.sin(q), [0.7, 0.7, 0.85][sk - 1], sk >= 3); } }
    st.qN = (st.qN ?? 0) + 1; hero.qLandAt = st.time;
    if (ngoLv(st, "van_kiem") && st.qN % 3 === 0) vanKiem(x, z);
  } else if (act.kind === "r") {   // Giáng Thế: cột sáng giáng xuống + sóng xung kích 2 lớp + đá vụn văng xa
    fx.beam(x, z, "255,56,48", 0.6, 1.5 * (1 + 0.15 * st.realm)); if (st.realm >= 2) fx.rune(x, z, a.range, `${AURA[st.realm].col}`, 0.6); fx.wave(x, z, a.range + 0.6, "255,50,40", 0.7, 1.2); fx.wave(x, z, a.range * 0.7, "255,210,150", 0.35, 0.5);
    fx.rocks(x, z, 26, 1.5); fx.dust(x, z, 26, 2); fx.decalCrack(x, z, 4.5); fx.decalScorch(x, z, 3);
    fx.flash("#ff3020", 0.3); sfx?.play("explosion", { x, z }); Fm.onSkill("r", x, z);
    for (let i = 0; i < 12; i++) { const ang = i / 12 * Math.PI * 2; fx.sparks(x + Math.cos(ang) * 1.5, z + Math.sin(ang) * 1.5, 0.3, 3, "#ffb080", 9); }
    if (act.er && n && !hero.dead) {   // combo E -> R: hút máu
      const h = Math.min(hero.maxHp * 0.2, n * 6 * (st.power ?? 1)); hero.hp = Math.min(hero.maxHp, hero.hp + h); fx.num(hero.x, hero.z, "+" + Math.round(h), "#5aff8a", true, 2.6);
      for (const m of near(x, z, a.range, []).slice(0, 8)) fx.bolt(m.x, m.z, 1, x, z, 1, "#ff2848", 0.3, 3);
    }
  } else if (act.kind === "e") {   // Huyết Nguyệt: xoay người, mỗi nhát một lưỡi quét quanh
    shots.push({ kind: "arc", style: "chem3", n: act.hitI, spin: act.hitI % 2 ? 1 : -1, wpn: hero.weapon, x, z, dx: fx0, dz: fz0, r: a.range * 0.85, arc: 360, life: 0.18, max: 0.18 });
  }
  else { // vệt sáng hình cung tại khung chém
    const tr = hero.trail.filter((p) => p.act === act), p1 = tr[tr.length - 1], p0 = tr[tr.length - 3] ?? tr[0];
    const spin = p1 && p0 ? Math.sign(Math.atan2(p1.ty / GY, p1.tx) - Math.atan2(p0.ty / GY, p0.tx)) || 1 : 1;   // mũi đao quay xuôi / ngược chiều kim đồng hồ
    const L = act.kind === "chem3" ? 0.32 : act.kind === "chem2" ? 0.17 : 0.22;
    shots.push({ kind: "arc", style: act.kind, n: act.hitI, spin, wpn: hero.weapon, x: x + fx0 * 0.35, z: z + fz0 * 0.35, dx: fx0, dz: fz0, r: a.range * 0.92, arc: Math.min(a.arc, 200), life: L, max: L, big: a.heavy });
    if (a.arc >= 360) fx.ring(x, z, a.range, "rgba(255,90,90,", 0.3, 6);
  }
}
// ===== ĐẠO ĐIỂM bước 3: hiệu ứng tầng lớn + nhánh (daodiem.js) =====
const LATER = [], PATCH = [];   // hẹn giờ (theo thời gian trận) · vùng lửa Hoả Ngân
const later = (s, f) => LATER.push({ t: s, f });
// mỗi đòn trúng 1 quái (swing / kiếm khí / trăng)
function daoOnHit(m, kind, v) {
  const tk = TRK[kind]; if (!tk || !v) return;
  if (tk === "N" && DM.tier.N >= 2 && !m.dead) m.bleed = { t: 3, tick: 0.5, d: Math.max(1, v * 0.08) };          // Chảy máu
  if ((tk === "E" && DM.tier.E >= 2) || (tk === "N" && DM.br.N === "B")) { if (!hero.dead) hero.hp = Math.min(hero.maxHp, hero.hp + 1); }   // Hút Huyết / Cuồng Đao
  if (DM.tier[tk] >= 4) later(0.3, () => {                                                                         // Hoá Cảnh: dư chấn 50 %
    if (m.dead) return; damage(m, v * 0.5, { canCrit: false, src: "du", blood: false, noFlinch: true });
    fx.sparks(m.x, m.z, 1, 6, "#fff0b0", 4); fx.ring(m.x, m.z, 0.8, "rgba(255,236,170,", 0.2, 2);
  });
}
// bóng ảnh (Viên Mãn) / Liên Trảm: đòn 360° tại chỗ, không kích hiệu ứng khác
function ghostSwing(a, kind, power, x, z, col = "200,160,255") {
  for (const m of near(x, z, a.range, [])) if (!m.dead) damage(m, a.dmg * WEAPONS[hero.weapon].dmg * power * (st.power ?? 1) * dmK(kind), { kb: a.kb, stun: a.stun ? a.stun * 0.5 : 0, src: "ghost", fromX: x, fromZ: z });
  fx.wave(x, z, a.range, col, 0.3, 0.4); fx.ring(x, z, a.range, `rgba(${col},`, 0.35, 4); sfx?.play("whirl", { x, z });
}
// sau mỗi khung chém của chiêu
function daoAct(act, n) {
  const a = act.a, tk = TRK[act.kind], x = hero.x, z = hero.z, last = act.hitI >= a.hits.length;
  if (!tk) return;
  if (act.kind === "q") {
    if (DM.tier.Q >= 2) { PATCH.push({ x, z, r: a.range * 0.75, t: 2, tick: 0, d: ACTS.q.dmg * 0.12 * dmK("q") * (st.power ?? 1) }); fx.decalScorch(x, z, a.range * 0.7); }   // Hoả Ngân
    if (DM.br.Q === "A") later(0.35, () => {                                                                        // Liên Trảm: nhảy chém thêm 1 lần
      if (hero.dead) return; const tg = near(hero.x, hero.z, 7, []).filter((m) => !m.dead && !m.def.passive).sort((p, q) => Math.hypot(p.x - hero.x, p.z - hero.z) - Math.hypot(q.x - hero.x, q.z - hero.z))[0];
      if (!tg) return; const dx = tg.x - hero.x, dz = tg.z - hero.z, d = Math.hypot(dx, dz) || 1;
      hero.ghosts.push({ x: hero.x, z: hero.z, dir: hero.dir, anim: hero.anim, f: 0, life: 0.25 });
      hero.x = tg.x - dx / d * 0.9; hero.z = tg.z - dz / d * 0.9; clampPos(hero, 0.4); hero.face = [dx / d, dz / d]; hero.dir = dirOf(dx / d, dz / d);
      ghostSwing({ ...ACTS.q, range: 2.6 }, "q", 0.6, hero.x, hero.z, "255,150,90"); fx.rocks(hero.x, hero.z, 8, 0.8);
    });
  }
  if (act.kind === "r") {
    if (DM.tier.R >= 2) {                                                                                           // Lôi Phạt: sét lan 3 quái
      const tg = near(x, z, a.range + 2.5, []).filter((m) => !m.dead).slice(0, 3);
      for (const m of tg) { fx.bolt(x, z, 1.2, m.x, m.z, 1, "#d8ccff", 0.22, 3); damage(m, a.dmg * 0.3 * dmK("r") * (st.power ?? 1), { canCrit: false, elem: "loi", stun: 0.4, src: "set", blood: false }); }
    }
    if (DM.br.R === "A") {                                                                                          // Thiên Lôi: 6 đạo sét
      const tg = near(x, z, 7, []).filter((m) => !m.dead).sort(() => Math.random() - 0.5).slice(0, 6);
      tg.forEach((m, i) => later(0.08 * i, () => { if (m.dead) return; fx.bolt(m.x + 0.3, m.z - 1, 8, m.x, m.z, 0, "#efe4ff", 0.25, 4); fx.ring(m.x, m.z, 1, "rgba(220,210,255,", 0.25, 3);
        damage(m, ACTS.r.dmg * 0.45 * dmK("r") * (st.power ?? 1), { canCrit: false, elem: "loi", stun: 0.5, src: "set", blood: false }); sfx?.play("thunder", { x: m.x, z: m.z }); }));
    }
  }
  if (act.kind === "chem3" && DM.br.N === "A") {                                                                    // Kiếm Khí Tung Hoành
    const a0 = Math.atan2(hero.face[1], hero.face[0]); for (let i = -1; i <= 1; i++) kiemKhi(x, z, Math.cos(a0 + i * 0.35), Math.sin(a0 + i * 0.35), 0.5, false, { quiet: i !== 0 });
  }
  if (last && DM.tier[tk] >= 5 && (act.kind === "q" || act.kind === "e" || act.kind === "r" || act.kind === "chem3")) {   // Viên Mãn: bóng ảnh lặp đòn 60 %
    const ax = x, az = z, k = act.kind;
    later(0.6, () => { hero.ghosts.push({ x: ax, z: az, dir: hero.dir, anim: hero.anim, f: 0, life: 0.5 }); ghostSwing(a, k, 0.6, ax, az); if (k === "e") launchCrescent(); });
  }
}
// mỗi khung: hẹn giờ, vùng lửa, chảy máu
function daoTick(dt) {
  for (let i = LATER.length - 1; i >= 0; i--) if ((LATER[i].t -= dt) <= 0) { const f = LATER[i].f; LATER.splice(i, 1); f(); }
  for (let i = PATCH.length - 1; i >= 0; i--) {
    const P = PATCH[i]; P.t -= dt; if (P.t <= 0) { PATCH.splice(i, 1); continue; }
    if (Math.random() < dt * 14) fx.embers(P.x + (Math.random() - 0.5) * P.r * 1.4, P.z + (Math.random() - 0.5) * P.r * 1.4, 1, "#ff8a30", 0.7);
    if ((P.tick -= dt) <= 0) { P.tick = 0.4; for (const m of near(P.x, P.z, P.r, [])) if (!m.dead && !m.def.fly) damage(m, P.d, { canCrit: false, elem: "hoa", src: "fire", quiet: false, blood: false, noFlinch: true }); }
  }
  for (const m of mobs) if (m.bleed && !m.dead) {
    const B = m.bleed; B.t -= dt; B.tick -= dt;
    if (B.tick <= 0) { B.tick = 0.5; damage(m, B.d, { canCrit: false, src: "bleed", noFlinch: true, blood: false }); fx.blood(m.x, m.z, 2); }
    if (B.t <= 0) m.bleed = null;
  }
}
// phe: quân máy <-> xác sống; mỗi 0,4 s tìm kẻ khác phe gần nhất trong 4,5 m
function foeOf(m, dt) {
  if ((m.foeT = (m.foeT ?? Math.random() * 0.4) - dt) <= 0) { m.foeT = 0.4; const my = m.def.faction ?? "thi"; let best = null, bd = 4.5;
    for (const o of near(m.x, m.z, 4.5, [])) { if (o === m || o.def.passive || (o.def.faction ?? "thi") === my) continue; const d = Math.hypot(o.x - m.x, o.z - m.z); if (d < bd) { bd = d; best = o; } }
    m.foe = best; }
  if (m.foe?.dead) m.foe = null; return m.foe;
}
// Thiết Tướng Quân: pháo kích - 5 vòng đỏ quanh tướng, 1,2 s sau nổ
const SHELLS = [];
function updateShells(dt) {
  if ((STORY ?? REG)?.storm && st.phase === "night" && !hero.dead && (st.stormT = (st.stormT ?? 3) - dt) <= 0) { st.stormT = Math.max(1.2, 2.6 - st.night * 0.2);
    const a = Math.random() * 6.28, r = 1.5 + Math.random() * 6; SHELLS.push({ x: hero.x + Math.cos(a) * r, z: hero.z + Math.sin(a) * r, t: 1, t0: 1, dmg: 30, set: true }); }
  // 10/12: pháo chỉ bắn khi tướng trong 18 m quanh trùm (trước: bắn tới mọi nơi), không quả nào rơi ngay chân, lướt né tránh được, nhẹ hơn (0,8 -> 0,55)
  for (const b of mobs) if (b.def.artillery && !b.dead && b.state !== "spawn" && (b.artT = (b.artT ?? 4) - dt) <= 0) {
    if (hero.dead || Math.hypot(hero.x - b.x, hero.z - b.z) > 18) { b.artT = 0.5; continue; }
    b.artT = 6.5;
    for (let i = 0; i < 5; i++) { const a = Math.random() * 6.28, r = 1.5 + Math.random() * 3.5; SHELLS.push({ x: hero.x + Math.cos(a) * r, z: hero.z + Math.sin(a) * r, t: 1.2 + i * 0.15, dmg: b.def.dmg * 0.55, dodge: true }); }
    sfx?.play("horn", { x: b.x, z: b.z }); }
  for (const b of mobs) if (b.def.breath && !b.dead && b.state !== "spawn" && (b.brT = (b.brT ?? 5) - dt) <= 0) {
    const dx = hero.x - b.x, dz = hero.z - b.z, d = Math.hypot(dx, dz) || 1;
    if (hero.dead || d > 14) { b.brT = 0.5; continue; }
    b.brT = 7.5; b.dir = dirOf(dx, dz);
    for (let i = 0; i < 7; i++) { const s = 1.4 + i * 1.6; SHELLS.push({ x: b.x + dx / d * s, z: b.z + dz / d * s, t: 0.95 + i * 0.09, t0: 0.95 + i * 0.09, dmg: b.def.dmg * 0.5, dodge: true, fire: true, R: 1.3 }); }
    banner("Hắc Viêm Ma Long phun lửa!", "lướt ngang khỏi vệt đỏ", 1.4); sfx?.play("horn", { x: b.x, z: b.z }); }
  for (let i = SHELLS.length - 1; i >= 0; i--) { const q = SHELLS[i]; if ((q.t -= dt) > 0) continue; SHELLS.splice(i, 1);
    if (q.fire) { fx.ring(q.x, q.z, q.R, "rgba(255,120,30,", 0.45, 6); fx.embers(q.x, q.z, 10, "#ff8a30", 1.2); fx.decalScorch(q.x, q.z, q.R * 0.8); fx.sparks(q.x, q.z, 0.4, 8, "#ffd070", 6); fx.shake(3); sfx?.play("fire", { x: q.x, z: q.z });
      if (!hero.dead && !(hero.dashT > 0) && Math.hypot(hero.x - q.x, hero.z - q.z) < q.R + 0.3) hurtHero(q.dmg * mobDmg(), q.x, q.z);
      if (Math.hypot(q.x, q.z) < q.R + 1.3) hurtStele(q.dmg); CT.hurtArea(q.x, q.z, q.R, q.dmg * mobDmg()); continue; }
    if (q.set) { fx.bolt(q.x + 0.5, q.z - 2, 14, q.x, q.z, 0, "#f2ecff", 0.35, 6); fx.ring(q.x, q.z, 1.8, "rgba(200,180,255,", 0.4, 6); fx.decalScorch(q.x, q.z, 1.2); fx.flash("#d8ccff", 0.12); sfx?.play("thunder", { x: q.x, z: q.z });
      if (!hero.dead && hero.dashT <= 0 && Math.hypot(hero.x - q.x, hero.z - q.z) < 1.8) hurtHero(q.dmg * mobDmg(), q.x, q.z);
      for (const m of near(q.x, q.z, 1.8, [])) if (!m.def.boss) damage(m, 160, { canCrit: false, elem: "loi", stun: 0.5, fromX: q.x, fromZ: q.z, kb: 2 }); continue; }
    fx.ring(q.x, q.z, 1.8, "rgba(255,150,60,", 0.4, 6); fx.dust(q.x, q.z, 10, 1); fx.decalScorch(q.x, q.z, 1.2); fx.sparks(q.x, q.z, 0.3, 12, "#ffb060", 7); fx.shake(5); sfx?.play("explosion", { x: q.x, z: q.z });
    if (!hero.dead && !(q.dodge && hero.dashT > 0) && Math.hypot(hero.x - q.x, hero.z - q.z) < 1.8) hurtHero(q.dmg * mobDmg(), q.x, q.z);
    for (const m of near(q.x, q.z, 1.8, [])) if (!m.def.boss) damage(m, 40, { canCrit: false, quiet: true, src: "foe", fromX: q.x, fromZ: q.z, kb: 3 }); }
}
// HẢI LONG MA: lặn (không đánh được) -> báo vòng sóng dưới chân tướng 1 s -> trồi lên cắn (vòng 3 m) -> nổi 5,5 s, mỗi 1,7 s phun cột nước (vạch 0,8 s, trúng trận nhãn thì phá) -> lặn lại
//   dưới nửa máu: mỗi lần trồi gọi 4 Thủy Ma · chỗ trồi: điểm trong vũng nước gần tướng nhất (không có nước: cách tướng 1 m)
function serpentSpot() {
  let best = null, bd = 1e9;
  for (const q of map.pools) { if (q.ring) continue; const dx = hero.x - q.x, dz = hero.z - q.z, d = Math.hypot(dx, dz) || 1, rr = Math.min(d, q.r - 1.4), px = q.x + dx / d * Math.max(0, rr), pz = q.z + dz / d * Math.max(0, rr), dd = Math.hypot(hero.x - px, hero.z - pz); if (dd < bd) { bd = dd; best = [px, pz]; } }
  if (best) return best;   // luôn trồi ở vũng nước gần tướng nhất (đứng giữa quảng trường thì nó chỉ phun nước từ xa)
  const a = Math.random() * 6.28; return [hero.x + Math.cos(a) * 1, hero.z + Math.sin(a) * 1];
}
function updateSerpent(m, dt) {
  const def = m.def; m.sv ??= { ph: "dive", t: 0.8, rise: 0, beam: null, bt: 1.2 }; const S = m.sv;
  m.stun = 0; m.frozen = 0; m.kbx = m.kbz = 0; S.t -= dt;
  if (S.ph === "dive") { m.under = true; S.rise = Math.max(0, S.rise - dt * 2.5);
    if (S.t <= 0) { const [x, z] = serpentSpot(); m.x = x; m.z = z; S.ph = "warn"; S.t = 1.05; sfx?.play("whirl", { x, z }); } return; }
  if (S.ph === "warn") { if (Math.random() < dt * 10) fx.ring(m.x, m.z, 1 + Math.random() * 2, "rgba(170,230,245,", 0.3, 2);
    if (S.t <= 0) { S.ph = "up"; S.t = 5.5; S.bt = 1.0; m.under = false; S.rise = 0.01;
      fx.wave(m.x, m.z, 3.2, "150,220,240", 0.45, 0.7); fx.sparks(m.x, m.z, 0.5, 30, "#bfefff", 9); fx.shake(12); sfx?.play("explosion", { x: m.x, z: m.z });
      if (!hero.dead && Math.hypot(hero.x - m.x, hero.z - m.z) < 3.2) hurtHero(def.dmg * 1.4 * mobDmg(), m.x, m.z);
      if (Math.hypot(m.x, m.z) < 4.5) hurtStele(def.dmg * 1.5);
      if (m.hp < m.maxHp * 0.5) for (let j = 0; j < 4; j++) { const a = j * 1.57 + Math.random(), z = makeMob("thuyma", m.x + Math.cos(a) * 2.2, m.z + Math.sin(a) * 1.8); mobs.push(z); }
      log("HẢI LONG trồi lên", Math.round(m.hp)); }
    return; }
  // nổi: quay về tướng, phun cột nước
  S.rise = Math.min(1, S.rise + dt * 3); m.dir = dirOf(hero.x - m.x, hero.z - m.z);
  if (S.beam) { S.beam.t -= dt;
    if (S.beam.t <= 0) { const B = S.beam; S.beam = null; fx.shake(7); sfx?.play("whirl", { x: m.x, z: m.z });
      for (let i = 1; i <= 12; i++) fx.sparks(m.x + B.dx * i, m.z + B.dz * i, 0.6, 3, "#bfefff", 5);
      const segD = (px, pz) => { const t2 = Math.max(0, Math.min(14, (px - m.x) * B.dx + (pz - m.z) * B.dz)); return Math.hypot(px - m.x - B.dx * t2, pz - m.z - B.dz * t2); };
      if (!hero.dead && segD(hero.x, hero.z) < 1.0) hurtHero(def.dmg * mobDmg(), m.x, m.z);
      for (const n of [...Fm.nodes]) if (segD(n.x, n.z) < 0.9) hitNode(n, 80, null);
      for (const tw of [...CT.list]) if (segD(tw.x, tw.z) < 1.2) CT.hitTower(tw, 90);   // cột nước trúng công trình
      if (segD(0, 0) < 1.5) hurtStele(def.dmg); } }
  else if ((S.bt -= dt) <= 0 && S.t > 0.9) { const dx = hero.x - m.x, dz = hero.z - m.z, d = Math.hypot(dx, dz) || 1; S.beam = { dx: dx / d, dz: dz / d, t: 0.8 }; S.bt = 1.7; }
  if (S.t <= 0 && !S.beam) { S.ph = "dive"; S.t = 1.6; fx.wave(m.x, m.z, 2.5, "150,220,240", 0.35, 0.5); }
}
// vẽ rồng biển: cổ cong nhô lên khỏi nước (8 đốt), đầu có sừng + mắt đỏ, vòng sóng ở chân; rise 0..1
function drawSerpent(m, t) {
  const S = m.sv ?? { rise: 0, ph: "dive" }, k = V.k, [bx, by] = V.ts(m.x, m.z, 0);
  if (S.ph === "warn") { const f = 1 - S.t / 1.05, R = 3.2 * k; ctx.strokeStyle = "rgba(160,230,250,0.85)"; ctx.fillStyle = `rgba(80,170,220,${0.12 + f * 0.25})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(bx, by, R, R * GY, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(bx, by, R * f, R * GY * f, 0, 0, 7); ctx.fill(); }
  const r = m.dead ? Math.max(0, 1 - m.deadT / 1.5) : S.rise; if (r <= 0.01) return;
  const [fx0, fz0] = DIR_VEC[m.dir] ?? [0, 1], side = fx0 >= 0 ? 1 : -1, H = 4.2 * r, N = 9, sway = Math.sin(t * 1.6) * 0.25;
  ctx.save(); ctx.fillStyle = "rgba(20,60,80,0.5)"; ctx.beginPath(); ctx.ellipse(bx, by, 1.7 * k, 1.7 * k * GY, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(200,240,255,0.55)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(bx, by, (1.5 + Math.sin(t * 4) * 0.1) * k, (1.5 + Math.sin(t * 4) * 0.1) * k * GY, 0, 0, 7); ctx.stroke();
  const pts = []; for (let i = 0; i <= N; i++) { const u = i / N, x = m.x - side * 0.9 * Math.sin(u * Math.PI) * (1 - u * 0.3) + fx0 * u * 1.2 + sway * u, z = m.z + fz0 * u * 0.8, h = H * Math.sin(u * Math.PI * 0.55) / Math.sin(Math.PI * 0.55); pts.push([x, z, h, 0.62 - u * 0.3]); }
  for (let i = 0; i < pts.length; i++) { const [x, z, h, w] = pts[i], [sx, sy] = V.ts(x, z, h), R = w * k;
    const g = ctx.createRadialGradient(sx - R * 0.3, sy - R * 0.4, R * 0.1, sx, sy, R); g.addColorStop(0, m.flash > 0 ? "#ffffff" : "#4a8aa0"); g.addColorStop(0.55, "#1d4a62"); g.addColorStop(1, "#0a1c2a");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, R, 0, 7); ctx.fill();
    if (i % 2 === 0 && i < N) { ctx.fillStyle = "#6a1a3a"; ctx.beginPath(); ctx.moveTo(sx - R * 0.3, sy - R * 0.8); ctx.lineTo(sx, sy - R * 1.5); ctx.lineTo(sx + R * 0.3, sy - R * 0.8); ctx.fill(); } }   // vây lưng
  const [hx, hz, hh] = pts[N], [sx, sy] = V.ts(hx + fx0 * 0.4, hz + fz0 * 0.3, hh + 0.1), R = 0.55 * k;
  ctx.fillStyle = "#183c50"; ctx.beginPath(); ctx.ellipse(sx, sy, R * 1.25, R * 0.8, Math.atan2(fz0 * GY, fx0) * 0.4, 0, 7); ctx.fill();   // đầu
  ctx.strokeStyle = "#c8b890"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx - R * 0.4, sy - R * 0.5); ctx.lineTo(sx - R * 0.9, sy - R * 1.6); ctx.moveTo(sx + R * 0.3, sy - R * 0.5); ctx.lineTo(sx + R * 0.6, sy - R * 1.7); ctx.stroke();   // sừng
  ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "#ff3030"; ctx.shadowColor = "#ff2020"; ctx.shadowBlur = 10; for (const e of [-0.35, 0.35]) { ctx.beginPath(); ctx.arc(sx + R * e + fx0 * R * 0.5, sy - R * 0.15, R * 0.14, 0, 7); ctx.fill(); }
  ctx.shadowBlur = 0;
  if (S.beam) { const B = S.beam, f = 1 - B.t / 0.8, [ax, ay] = V.ts(m.x, m.z, 0), [ex, ey] = V.ts(m.x + B.dx * 14, m.z + B.dz * 14, 0);   // vạch cột nước sắp phun
    ctx.globalCompositeOperation = "source-over"; ctx.strokeStyle = `rgba(150,220,255,${0.3 + f * 0.5})`; ctx.lineWidth = (1 + f) * k * 0.9 * GY; ctx.setLineDash([12, 8]); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]); }
  ctx.restore();
}
// tia kiếm khí (Ngộ Đạo nhánh Kiếm Ý): lưỡi sáng mảnh bay thẳng 8 m, xuyên quái, mỗi con trúng 1 lần
function kiemKhi(x, z, dx, dz, pct, big, opt = {}) {
  shots.push({ kind: "kk", x: x + dx * 0.6, z: z + dz * 0.6, dx, dz, sp: opt.sp ?? 18, dist: 0, max: opt.max ?? 8, hit: new Set(), pct, big, vis: opt.vis, wpn: hero.weapon });
  if (!opt.quiet) sfx?.play("swish", { x, z });
}
// Vạn Kiếm Quy Tông: vòng kiếm khí quét 360° (sát thương tức thì 120% Phi Trảm + đẩy lùi), 16 lưỡi bay ra cho thấy
function vanKiem(x, z) {
  const C = BLADE[hero.weapon] ?? BLADE.dao;
  for (const m of near(x, z, 5.5, [])) damage(m, ACTS.q.dmg * 1.2 * WEAPONS[hero.weapon].dmg * (st.power ?? 1) * ngMul("kk") * dmK("kk"), { kb: 7, fromX: x, fromZ: z, src: "kk" });
  for (let i = 0; i < 16; i++) { const q = i / 16 * Math.PI * 2; kiemKhi(x, z, Math.cos(q), Math.sin(q), 0, true, { vis: true, max: 6, sp: 22, quiet: true }); }
  fx.wave(x, z, 5.5, C.core, 0.35, 0.5); fx.ring(x, z, 5.5, "rgba(200,235,255,", 0.4, 5); fx.flash("#d8f0ff", 0.18); fx.shake(10); sfx?.play("whirl", { x, z });
  banner("✴ Vạn Kiếm Quy Tông", "", 1);
}
// trăng lưỡi liềm (chiêu E): bay thẳng, xuyên quái; bay qua đường trận thì nhiễm hệ của trận
function launchCrescent() {
  const n = (st.moons ?? 1) + (DM.br.E === "A" ? 1 : 0), a0 = Math.atan2(hero.face[1], hero.face[0]);   // Đạo Điểm nhánh Song Nguyệt: +1 trăng
  for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.32, dx = Math.cos(a), dz = Math.sin(a);
    shots.push({ kind: "moon", x: hero.x + dx * 0.8, z: hero.z + dz * 0.8, dx, dz, sp: 17, dist: 0, max: 15, hit: new Set(), elem: null, life: 2 }); }
  sfx?.play("whirl", { x: hero.x, z: hero.z }); fx.shake(4);
}
// cục độc Độc Thi: bay 9 m/s, trúng tướng / nút trận / bia
function updateMShots(dt) {
  for (let i = mshots.length - 1; i >= 0; i--) { const s = mshots[i], sp = 9 * dt; s.x += s.dx * sp; s.z += s.dz * sp; s.dist += sp;
    let hit = false;
    if (!hero.dead && Math.hypot(hero.x - s.x, hero.z - s.z) < 0.6) { hurtHero(s.dmg, s.x - s.dx, s.z - s.dz); hit = true; }
    else if (s.node && Math.hypot(s.node.x - s.x, s.node.z - s.z) < 0.6) { hitNode(s.node, s.dmg * 1.5, null); hit = true; }
    else if (Math.hypot(s.x, s.z) < 1.4) { hurtStele(s.dmg * 0.5); hit = true; }
    if (hit) { fx.sparks(s.x, s.z, 0.8, 8, "#80e040", 3); fx.blood(s.x, s.z, 6); }
    if (hit || s.dist > s.max) mshots.splice(i, 1); }
}
function updateShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i];
    if (s.kind === "arc") { if ((s.life -= dt) <= 0) shots.splice(i, 1); continue; }
    if (s.kind === "kk") {
      s.x += s.dx * s.sp * dt; s.z += s.dz * s.sp * dt; s.dist += s.sp * dt;
      if (!s.vis) for (const m of near(s.x, s.z, 0.95, _near)) if (!s.hit.has(m) && !m.dead) { s.hit.add(m);
        daoOnHit(m, "kk", damage(m, ACTS.q.dmg * s.pct * WEAPONS[s.wpn].dmg * (st.power ?? 1) * ngMul("kk") * dmK("kk"), { kb: 2.5, fromX: s.x - s.dx, fromZ: s.z - s.dz, src: "kk" }));
        fx.hit(m.x, m.z, 1.05, s.dx, s.dz, BLADE[s.wpn].mid, false); }
      if (s.dist >= s.max || s.x < X_MIN || s.x > X_MAX || Math.abs(s.z) > HALF_H) shots.splice(i, 1);
      continue;
    }
    if (s.kind === "moon") {
      const ox = s.x, oz = s.z; s.x += s.dx * s.sp * dt; s.z += s.dz * s.sp * dt; s.dist += s.sp * dt;
      const el = Fm.lineCross(ox, oz, s.x, s.z);
      if (el && s.elem !== el) { s.elem = el; fx.sparks(s.x, s.z, 0.9, 14, ELEMS[el].col, 7); sfx?.play(el === "loi" ? "thunder" : el === "hoa" ? "fire" : "snare", { x: s.x, z: s.z }); fx.num(s.x, s.z, ELEMS[el].moon, ELEMS[el].col, true, 1.8); st.reactions = (st.reactions ?? 0) + 1; }
      for (const m of near(s.x, s.z, 1.3, _near)) if (!s.hit.has(m)) { s.hit.add(m); markMob(m); daoOnHit(m, "moon", damage(m, 34 * WEAPONS[hero.weapon].dmg * (st.power ?? 1) * ngMul("moon") * dmK("moon"), { src: "moon", kb: 3, fromX: s.x - s.dx, fromZ: s.z - s.dz, elem: s.elem ?? undefined })); if (s.elem) Fm.moonReact(s.elem, m, s); }
      fx.embers(s.x, s.z, 1, s.elem ? ELEMS[s.elem].col : "#ff4060", 0.8);
      if (s.dist >= s.max || s.x < X_MIN || s.x > X_MAX || Math.abs(s.z) > HALF_H) shots.splice(i, 1);
    }
  }
}

// ---------- quái ----------
let mobId = 0, curMob = null;
const def0 = (t) => MOBS[t] ?? {};
function spawnMob(type, rift) {
  const r = map.rifts[rift], m = makeMob(type, r.x + (Math.random() - 0.5) * 3, r.z + (Math.random() - 0.5) * 2);
  if (def0(type).hunter) { const R = st.realm ?? 0; m.hp = m.maxHp = m.hp * (1 + 0.7 * R); m.def = { ...m.def, dmg: m.def.dmg * (1 + 0.15 * R) }; m.noElite = true;
    if (!st.tammaSeen) { st.tammaSeen = true; banner("☯ Tâm Ma tìm tới", "bóng tối của chính ngươi - nó chỉ săn tướng, lao chém theo vạch đỏ", 3.5); sfx?.play("horn"); } }
  EL?.roll(m); mobs.push(m);
  if (m.ea && !st.eliteSeen) { st.eliteSeen = true; banner("★ Quái tinh anh xuất hiện", "vòng màu dưới chân = ấn đặc biệt · hạ được rơi nhiều linh thạch + tu vi", 3.5); } fx.sparks(m.x, m.z, 0.5, 6, "#ff3030", 3);
  if (m.def.boss) { st.boss = m; $("boss").querySelector("b").textContent = m.def.vi; banner(m.def.vi + " giáng lâm", `trùm đợt ${st.night + 1} - né vòng đập đỏ!`, 3); sfx?.play("horn"); fx.shake(12); }
  return m;
}
function makeMob(type, x, z) {
  const def = MOBS[type], S = { warrok: S_WAR, treeman: S_TREE, oni: S_ONI_MOB, ...S_MOB }[def.sprite] ?? S_ZOM;
  const m = { id: ++mobId, type, def, S, r: def.r, x, z, hp: def.hp * (STORY ? (def.boss ? 1 : 1 + st.night * 0.12) : 1) * (STORY?.hpMul ?? st.kheHp ?? 1), maxHp: 0, state: "spawn", anim: "dung", at: Math.random(), dir: 0,
    flash: 0, kbx: 0, kbz: 0, stun: 0, slow: 0, slowT: 0, burn: 0, burnT: 0, frozen: 0, atkCd: 0.5 + Math.random(), dead: false, deadT: 0, spawnT: 0, slamCd: 6 + Math.random() * 4, tele: null, wob: Math.random() * 6 };
  m.maxHp = m.hp;
  return m;
}
function updateMobs(dt) {
  EL?.update(dt);
  for (let i = mobs.length - 1; i >= 0; i--) {
    const m = mobs[i], def = m.def; curMob = m;
    m.flash = Math.max(0, m.flash - dt * 6);
    if (m.dead) { m.deadT += dt; m.at += dt; if (m.deadT > m.S.anims.chet.dur + (m.home ? 0.8 : 2.5)) { mobs.splice(i, 1); if (m.home) xemDummy(m.type, ...m.home); } continue; }
    // trạng thái hệ (trận pháp)
    if (m.burnT > 0) { m.burnT -= dt; m.burnAcc = (m.burnAcc ?? 0) + m.burn * dt; if (m.burnAcc >= 4) { damage(m, m.burnAcc, { canCrit: false, noFlinch: true, blood: false, elem: "hoa", quiet: m.burnAcc < 6 }); m.burnAcc = 0; } if (Math.random() < dt * 6) fx.embers(m.x, m.z, 1); if (m.dead) continue; }
    m.slowT = Math.max(0, m.slowT - dt); if (m.slowT <= 0) m.slow = 0;
    m.frozen = Math.max(0, m.frozen - dt); m.stun = Math.max(0, m.stun - dt); if (m.mark > 0) m.mark -= dt; if (m.chill > 0) m.chill -= dt;
    // đẩy lùi
    if (m.kbx || m.kbz) { m.x += m.kbx * dt * 6; m.z += m.kbz * dt * 6; const d = Math.exp(-10 * dt); m.kbx *= d; m.kbz *= d; if (Math.abs(m.kbx) + Math.abs(m.kbz) < 0.05) m.kbx = m.kbz = 0; }
    if (m.state === "spawn") { m.spawnT += dt; m.at += dt; if (m.spawnT > 0.6) m.state = "move"; continue; }
    if (def.serpent) { updateSerpent(m, dt); continue; }
    if (m.frozen > 0 || m.stun > 0) { if (m.state === "atk") { m.state = "move"; m.tele = null; m.aim = null; } clampPos(m, m.r); continue; }
    if (m.state === "hurt") { m.at += dt * 1.5; if (m.at >= m.S.anims.trung_don.dur * 0.75) { m.state = "move"; m.anim = "di"; m.at = 0; } continue; }
    const tm = (1 - m.slow) * (st.mobSpd ?? 1) * (map.pools.length && !def.fly && map.inWater(m.x, m.z) ? def.swim ? 1.4 : 0.55 : 1);   // Tinh Hải: lội nước chậm 45%
    if (st.mobRegen && !def.boss && m.hp < m.maxHp && m.burnT <= 0) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * st.mobRegen * dt);
    if (m.home) { const hx = m.home[0] - m.x, hz = m.home[1] - m.z, hd = Math.hypot(hx, hz);   // quái bia: bị đẩy thì đi về chỗ cũ, không đánh
      if (hd > 0.3) { m.x += hx / hd * 1.6 * dt; m.z += hz / hd * 1.6 * dt; m.dir = dirOf(hx, hz); if (m.anim !== "di") { m.anim = "di"; m.at = 0; } }
      else { m.dir = dirOf(hero.x - m.x, hero.z - m.z); if (m.anim !== "dung") { m.anim = "dung"; m.at = 0; } }
      m.at += dt; continue; }
    // mục tiêu: tướng nếu gần (7 m), không thì Trấn Thành Bia
    if (def.passive) {   // Thương Nhân Ma: chạy thẳng tới mép bên kia, tới nơi thì biến mất
      const gx = m.goal[0] - m.x, gz = m.goal[1] - m.z, gd = Math.hypot(gx, gz);
      if (gd < 0.8) { mobs.splice(i, 1); banner("Thương Nhân Ma đã biến mất", "lần sau nhớ chặn đường hắn", 2); continue; }
      m.x += gx / gd * def.speed * tm * dt; m.z += gz / gd * def.speed * tm * dt; m.dir = dirOf(gx, gz); if (m.anim !== "chay") { m.anim = "chay"; m.at = 0; } m.at += dt * tm;
      if (!def.fly && Math.random() < dt * (def.boss ? 6 : def.k > 1.2 ? 3 : 0.8) && onScr(m.x, m.z)) fx.dust(m.x, m.z, def.boss ? 3 : 1, 0.25 + 0.15 * (def.k ?? 1));   // 12/12: bụi chân khi quái chạy
      if (Math.random() < dt * 8) fx.embers(m.x, m.z, 1, "#ffd060", 0.6); continue;
    }
    const node = def.siege ? siegeNode(m) : null;
    const dh = Math.hypot(hero.x - m.x, hero.z - m.z), toHero = !node && !hero.dead && (def.hunter || dh < (def.slam ? 9 : def.siege ? 13 : 7));   // phá trận hết trận để phá thì quay sang đánh người
    const foe = (STORY ?? REG)?.factions && !node && !toHero && !def.boss && !def.ranged ? foeOf(m, dt) : null;   // chương 5: gặp phe kia thì đánh nhau
    const sol = !node && !toHero && !foe && !def.ranged && !def.fly ? CT.blocker(m) : null;   // lính trại kiếm ra chặn: đứng lại đánh lính
    const tx = node ? node.x : toHero ? hero.x : foe ? foe.x : sol ? sol.x : 0, tz = node ? node.z : toHero ? hero.z : foe ? foe.z : sol ? sol.z : 0, tr = node ? 0.6 : toHero || foe || sol ? 0.4 : 1.3;
    const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz) || 0.01;
    m.atkCd -= dt; m.slamCd -= dt;
    if (m.state === "atk" || m.state === "atk-heavy") {
      const A = m.S.anims[m.anim]; m.at += dt * tm * (m.state === "atk-heavy" ? 1.15 : def.ranged ? 0.6 : 1.25);   // Độc Thi ngắm chậm = có thời gian né
      const fr = Math.floor(m.at * A.fps);
      if (!m.hitDone && fr >= (A.hit ?? 5)) {
        m.hitDone = true;
        if (m.skill) treeSkill(m);
        else if (m.state === "atk-heavy") { // Warrok / Người cây đập đất: vòng báo trước
          const sx = m.tele.x, sz = m.tele.z; m.tele = null;
          const SR = def.slamR; fx.ring(sx, sz, SR, "rgba(255,150,80,", 0.4, 7); fx.dust(sx, sz, 16, SR / 2.4); fx.decalCrack(sx, sz, SR * 0.8); fx.shake(def.boss ? 16 : 9); sfx?.play(def.boss ? "explosion" : "rock", { x: sx, z: sz });
          if (!hero.dead && Math.hypot(hero.x - sx, hero.z - sz) < SR + 0.4) hurtHero(def.dmg * 1.6 * mobDmg(), sx, sz);
          if (Math.hypot(sx, sz) < SR + 1.3) hurtStele(def.dmg * 2);
          CT.hurtArea(sx, sz, SR + 0.4, def.dmg * 1.6 * mobDmg());
        } else {
          const ddx = tx - m.x, ddz = tz - m.z, dd = Math.hypot(ddx, ddz);
          if (def.ranged && m.aim) { mshots.push({ x: m.x + m.aim[0] * 0.5, z: m.z + m.aim[1] * 0.5, dx: m.aim[0], dz: m.aim[1], dist: 0, max: 10, dmg: def.dmg * mobDmg(), col: def.shotCol }); m.aim = null; sfx?.play("swish", { x: m.x, z: m.z }); }
          else if (dd <= def.range + tr + 0.5) { if (node) hitNode(node, def.dmg * 2, m); else if (toHero) hurtHero(def.dmg * mobDmg(), m.x, m.z); else if (foe) { damage(foe, def.dmg * 1.6, { canCrit: false, quiet: true, src: "foe", fromX: m.x, fromZ: m.z, kb: 1 }); st.foeHits = (st.foeHits ?? 0) + 1; } else if (sol) CT.hurtUnit(sol, def.dmg * mobDmg()); else { hurtStele(def.dmg * (def.charge ? 0.5 : 1)); sfx?.play("thud", { x: m.x, z: m.z }); } }
        }
      }
      if (m.at >= A.dur) { m.skill = null; m.aim = null; m.state = "move"; m.anim = "di"; m.at = 0; m.atkCd = def.slam ? 1.4 : def.ranged ? 2.6 + Math.random() : 0.9 + Math.random() * 0.5; }
      continue;
    }
    // Người cây: Gai Rễ / Gọi Cây Non theo nhịp
    if (def.tree && (m.skCd = (m.skCd ?? 4) - dt) <= 0 && !hero.dead && dh < 16) {
      m.skill = (m.skN = (m.skN ?? 0) + 1) % 3 === 2 ? "goi" : "re"; m.skCd = m.skill === "goi" ? 8 : 6.5;
      m.state = "atk"; m.anim = m.skill === "goi" ? "gam" : "cam_re"; m.at = 0; m.hitDone = false; m.dir = dirOf(hero.x - m.x, hero.z - m.z);
      continue;
    }
    // Lý Trưởng Hoá Thi: gào (vòng đỏ báo 0,8 s) -> sóng đẩy + gọi 4 xác sống quanh mình
    if (def.howl) { m.skCd = (m.skCd ?? 7) - dt;
      if (m.skCd <= 0 && m.howlT == null) { m.howlT = 0.8; sfx?.play("horn", { x: m.x, z: m.z }); }
      if (m.howlT != null) { m.howlT -= dt; m.tele = null; if (m.howlT <= 0) { m.howlT = null; m.skCd = 8 + Math.random() * 3;
        fx.ring(m.x, m.z, 3.4, "rgba(255,60,40,", 0.5, 7); fx.shake(9); fx.dust(m.x, m.z, 14, 1.4);
        if (!hero.dead && Math.hypot(hero.x - m.x, hero.z - m.z) < 3.6) hurtHero(22 * mobDmg(), m.x, m.z);
        for (let j = 0; j < (def.howlN ?? 4); j++) { const a = Math.random() * 6.28, z = makeMob(def.howlMob ?? "zombie", m.x + Math.cos(a) * 1.8, m.z + Math.sin(a) * 1.4); mobs.push(z); fx.sparks(z.x, z.z, 0.5, 6, "#ff3030", 3); }
        log("TRÙM gào gọi quân", def.howlMob ?? "zombie"); }
        m.at += dt; continue; } }
    // cây non: nối dây hồi máu cho trùm (0,1% máu tối đa / giây mỗi cây, trong 9 m; tối đa 4 cây -> 0,4%/s) - 07/12 giảm vì cũ 8 cây x 0,25% hồi nhanh hơn tướng Kim Đan chém
    if (def.sap && st.boss && !st.boss.dead && Math.hypot(st.boss.x - m.x, st.boss.z - m.z) < 9) { const B = st.boss; B.hp = Math.min(B.maxHp, B.hp + B.maxHp * 0.001 * dt); m.tether = true; } else m.tether = false;
    // Huyết Nguyệt Sứ: mỗi 6 s biến mất -> vòng đỏ sau lưng tướng 0,7 s -> hiện ra chém vòng 2,6 m · mỗi 4,5 s phóng 3 trăng máu · dưới 50% máu gọi 3 Ảnh Sứ (1 lần)
    if (def.blink) {
      if (m.bl) { m.bl.t -= dt; m.under = true; if (m.bl.t <= 0) { m.under = false; m.x = m.bl.x; m.z = m.bl.z; m.bl = null; fx.ring(m.x, m.z, 2.6, "rgba(255,40,60,", 0.5, 7); fx.sparks(m.x, m.z, 0.9, 20, "#ff3050", 8); fx.shake(8); sfx?.play("whirl", { x: m.x, z: m.z });
          if (!hero.dead && Math.hypot(hero.x - m.x, hero.z - m.z) < 2.6) hurtHero(def.dmg * 1.3 * mobDmg(), m.x, m.z); m.state = "atk"; m.anim = "danh"; m.at = 0; m.hitDone = true; }
        continue; }
      if ((m.blT = (m.blT ?? 4) - dt) <= 0 && !hero.dead) { m.blT = 6; m.bl = { t: 0.7, x: hero.x - hero.face[0] * 1.6, z: hero.z - hero.face[1] * 1.6 }; clampPos(m.bl, 0.5); fx.sparks(m.x, m.z, 0.9, 16, "#30000a", 6); continue; }
      if ((m.msT = (m.msT ?? 2.5) - dt) <= 0 && !hero.dead) { m.msT = 4.5; const a0 = Math.atan2(hero.z - m.z, hero.x - m.x);
        for (const da of [-0.3, 0, 0.3]) mshots.push({ x: m.x, z: m.z, dx: Math.cos(a0 + da), dz: Math.sin(a0 + da), dist: 0, max: 14, dmg: def.dmg * 0.6 * mobDmg(), col: "moon" });
        sfx?.play("whirl", { x: m.x, z: m.z }); }
      if (!m.split && m.hp < m.maxHp * 0.5) { m.split = true; for (let j = 0; j < 3; j++) { const a = j * 2.1, z = makeMob("anhsu", m.x + Math.cos(a) * 2, m.z + Math.sin(a) * 1.6); mobs.push(z); fx.sparks(z.x, z.z, 0.8, 10, "#40102a", 5); }
        banner("Huyết Nguyệt Sứ phân thân!", "3 Ảnh Sứ lao ra từ bóng của hắn", 2); }
    }
    // húc (Heo Nanh, Vua Heo): vạch đỏ 0,65 s (khoá hướng) rồi lao thẳng; trúng tướng đau + văng, tới bia thì đâm bia
    if (def.charge && (m.chg || (m.chgCd = (m.chgCd ?? 1.5 + Math.random() * 3) - dt) <= 0)) {
      if (!m.chg) { if (toHero && d > 3.2 && d < 11 && !(m.state === "atk" || m.state === "atk-heavy")) { m.chg = { aim: 0.65, t: 0.75, dx: dx / d, dz: dz / d, hit: false }; m.dir = dirOf(dx, dz); m.anim = "dung"; m.at = 0; sfx?.play("deny", { x: m.x, z: m.z }); continue; } m.chgCd = 0.5; }
      else {
        const C = m.chg;
        if (C.aim > 0) { C.aim -= dt * tm; m.at += dt; m.wob += dt * 30; continue; }
        const sp = 11 * Math.max(0.4, tm) * dt; m.x += C.dx * sp; m.z += C.dz * sp; C.t -= dt;
        if (m.anim !== "chay") { m.anim = "chay"; m.at = 0; } m.at += dt * 2.2; if (Math.random() < dt * 20) fx.dust(m.x, m.z, 2, 0.4);
        if (!C.hit && !hero.dead && Math.hypot(hero.x - m.x, hero.z - m.z) < m.r + 0.55) { C.hit = true; hurtHero(def.dmg * 1.3 * mobDmg(), m.x - C.dx, m.z - C.dz); hero.x += C.dx * 1.2; hero.z += C.dz * 1.2; fx.shake(8); }
        for (const a of allies) if (!a.down && Math.hypot(a.x - m.x, a.z - m.z) < m.r + 0.5) { a.hp -= def.dmg * mobDmg() * 0.5; a.hurt = 1; }
        if (Math.hypot(m.x, m.z) < 1.4 + m.r) { hurtStele(def.dmg); C.t = 0; fx.shake(6); sfx?.play("thud", { x: m.x, z: m.z }); }
        if (C.t <= 0) { m.chg = null; m.chgCd = (def.chargeCd ?? 4.5) + Math.random() * 2.5; m.anim = "di"; m.at = 0; }
        clampPos(m, m.r); continue;
      }
    }
    // Bạo Thi: tới gần thì phồng lên (vòng cam lớn dần) rồi nổ - giết trước khi nổ thì không sao
    if (def.bomb && m.fuse != null) {
      m.fuse -= dt * tm; m.flash = 0.5 + 0.5 * Math.sin(m.fuse * 30); m.at += dt;
      if (m.fuse <= 0) { const R = def.bombR; m.fuse = null;
        fx.ring(m.x, m.z, R, "rgba(255,140,40,", 0.5, 7); fx.dust(m.x, m.z, 14, R / 2); fx.blood(m.x, m.z, 30); fx.shake(8); fx.flash("#401000", 0.15); sfx?.play("explosion", { x: m.x, z: m.z });
        if (!hero.dead && Math.hypot(hero.x - m.x, hero.z - m.z) < R + 0.3) hurtHero(def.dmg * mobDmg(), m.x, m.z);
        if (Math.hypot(m.x, m.z) < R + 1.3) hurtStele(def.dmg);
        CT.hurtArea(m.x, m.z, R + 0.3, def.dmg * mobDmg());
        for (const o of near(m.x, m.z, R, [])) if (o !== m && !o.dead && !o.def.boss) damage(o, 18, { canCrit: false, src: "bomb", fromX: m.x, fromZ: m.z, kb: 3 });
        damage(m, m.hp + 1, { canCrit: false, src: "bomb" }); }
      continue;
    }
    if (d <= def.range + tr && m.atkCd <= 0) {
      if (def.bomb) { m.fuse = 0.9; m.anim = "dung"; m.at = 0; sfx?.play("deny", { x: m.x, z: m.z }); continue; }
      m.dir = dirOf(dx, dz); m.hitDone = false; m.at = 0;
      if (def.ranged) m.aim = [dx / d, dz / d];   // khoá hướng lúc bắt đầu ngắm
      if (def.slam && m.slamCd <= 0) { m.state = "atk-heavy"; m.anim = "dap"; m.slamCd = def.slamCd ?? 9; m.tele = { x: m.x + dx / d * 1.6, z: m.z + dz / d * 1.6, t: 0 }; }
      else { m.state = "atk"; m.anim = def.slam && m.S.anims.dam && Math.random() < 0.4 ? "dam" : "danh"; }
      continue;
    }
    // đi tới
    const sp = def.speed * tm * (d > def.range + tr ? 1 : 0);
    m.x += dx / d * sp * dt; m.z += dz / d * sp * dt;
    m.dir = dirOf(dx, dz);
    const run = def.run, an = run ? "chay" : "di";
    if (m.anim !== an) { m.anim = an; m.at = 0; }
    m.at += dt * tm * (run ? def.speed / 3.4 : def.speed / 1.3);
    clampPos(m, m.r);
  }
  curMob = null;
  // tách nhau (không chồng lên nhau) + tránh bia, tướng
  rebuildGrid();
  for (const m of mobs) {
    if (m.dead) continue;
    for (const o of near(m.x, m.z, m.r + 0.8, _near)) {
      if (o === m) continue; const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz), mn = m.r + o.r;
      if (d < mn && d > 1e-4) { const p = (mn - d) * 0.5, wm = o.def.r / (m.def.r + o.def.r); m.x += dx / d * p * wm * 1.6; m.z += dz / d * p * wm * 1.6; }
    }
    const ds = Math.hypot(m.x, m.z); if (ds < 1.3 + m.r) { m.x *= (1.3 + m.r) / ds; m.z *= (1.3 + m.r) / ds; }
  }
  // tướng không đi xuyên quái
  if (!hero.dead) for (const o of near(hero.x, hero.z, 1.2, _near)) { const dx = hero.x - o.x, dz = hero.z - o.z, d = Math.hypot(dx, dz), mn = 0.4 + o.r; if (d < mn && d > 1e-4) { const p = mn - d; hero.x += dx / d * p * 0.5; hero.z += dz / d * p * 0.5; o.x -= dx / d * p * 0.5; o.z -= dz / d * p * 0.5; } }
}
function clampPos(e, r) {
  e.x = Math.max(X_MIN + 1, Math.min(X_MAX - 1, e.x)); e.z = Math.max(-HALF_H + 1, Math.min(HALF_H - 1, e.z));
  for (const d of map.decor) { const dx = e.x - d.x, dz = e.z - d.z, dd = Math.hypot(dx, dz), mn = d.r + r; if (dd < mn && dd > 1e-4) { e.x = d.x + dx / dd * mn; e.z = d.z + dz / dd * mn; } }
  if (e === hero) { const ds = Math.hypot(e.x, e.z); if (ds < 1.25 + r) { e.x *= (1.25 + r) / ds; e.z *= (1.25 + r) / ds; } }
}
function updateStones(dt) {
  for (let i = stones.length - 1; i >= 0; i--) {
    const s = stones[i]; s.t += dt;
    if (s.h > 0 || s.vh > 0) { s.h += s.vh * dt; s.vh -= 12 * dt; if (s.h < 0) { s.h = 0; s.vh = 0; } }
    const dx = hero.x - s.x, dz = hero.z - s.z, d = Math.hypot(dx, dz);
    const mg = 3.6 * (st.magnet ?? 1); if (!hero.dead && d < mg && s.t > 0.3) { const sp = 6 + (mg - d) * 5; s.x += dx / d * sp * dt; s.z += dz / d * sp * dt; }
    if (d < 0.5 && !hero.dead) { st.stone += s.v; stones.splice(i, 1); if (Math.random() < 0.3) sfx?.play("click"); continue; }
    if (s.t > 40) stones.splice(i, 1);
  }
}

// ---------- ngày / đêm ----------
function banner(t1, t2 = "", dur = 2.2) {
  const b = document.getElementById("banner"); b.querySelector("b").textContent = t1; b.querySelector("i").textContent = t2;
  b.classList.remove("show"); void b.offsetWidth; b.classList.add("show"); clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.remove("show"), dur * 1000);
}
// đổi vùng giữa ván (ban ngày, bãi trống quái): dựng lại tấm đất + đồ trang trí, GIỮ ô xây + công trình; fx vẽ vết máu lên tấm đất mới
function setRegion(R) {
  if (!R || R === REG) return; REG = R;
  const nm = createMap(V, 7 + ORDER_SEED(R) * 13, THEMES[R.theme] ?? THEMES.lang, CANH), g0 = map.ground, slots = map.slots;
  Object.assign(g0, nm.ground); Object.assign(map, nm, { ground: g0, slots }); fx.dustCol = DUST[map.key] ?? fx.dustCol;
  fx.flash("#fff", 0.6); fx.shake?.(4); sfx?.play("horn");
  const bs = R.boss.map((b) => MOBS[b]?.vi ?? b).join(" + ");
  banner(`${R.icon} Tiến vào ${R.vi}`, `${R.quai} · trùm đợt ${st.night + 5}: ${bs}`, 5);
  regLine();
  log("ĐỔI VÙNG", R.vi, "đợt", st.night + 1);
}
// dòng dưới thanh bia (Tự do): vùng · Thiên Tượng · Huyết Khế đang bật
function regLine() { const om = st.omen, ks = (st.khe ?? "").split(".").filter((k) => KHE[k]);
  $("omenB").innerHTML = `${REG.icon} <b>${REG.vi}</b> <small>${om ? om.icon + " " + om.vi + " · " + om.good : ""}</small>${ks.length ? ` <small style="color:#ffb090">· 🩸 ${ks.map((k) => KHE[k].vi).join(", ")}</small>` : ""}`; }
const ORDER_SEED = (R) => Object.values(REGIONS).indexOf(R);
function startDay(first = false) {
  bot.built = 0; CT?.newDay?.();
  st.phase = "day"; st.phaseT = first ? (FAST ? 4 : 35) : DAY;
  if (!first && !STORY && st.night % 5 === 0 && regionAt(REG0, st.night) !== REG) setTimeout(() => setRegion(regionAt(REG0, st.night)), 3200);   // vô tận: hết 5 đợt -> sang vùng kế
  if (!first) { const g = 8 + (st.dawnStone ?? 0); st.stone += g; if (!st.kheNoHeal) hero.hp = hero.maxHp; st.stele = Math.min(st.steleMax, st.stele + st.steleMax * ((STORY?.steleHeal ?? 0.1) + DM.dawn) * (st.kheNoHeal ? 0.5 : 1)); banner("Nghỉ giữa đợt", `+${g} linh thạch · Đợt ${st.night + 1} sắp tới - xây / nâng công trình`, 3); sfx?.play("levelUp");
    if (xpFull() && !st.kiep) realmUp(false); }
  else banner("Huyết Nguyệt: Trấn Thành", "Ban ngày: bấm ô đá ven đường để xây tháp, bấm tháp để nâng tầng · Enter để gọi đợt quái sớm", 4.5);
  st.cardDone = false;
  if (STORY) { const nm = STORY.nodes?.[st.night]; if (nm) setNodes(nm); if (!first) reviveAllies(); }
  const ev = !first && (flag("sukien") || Math.random() < 0.55) ? DAY_EVENTS.find((e) => e.id === flag("sukien")) ?? DAY_EVENTS[Math.floor(Math.random() * DAY_EVENTS.length)] : null;
  const runEv = () => { if (ev) setTimeout(() => { st.choosing = true; bot.pick = showEvent(ev, st, hero, { grantCard }, (o) => { st.choosing = false; bot.pick = null; st.cardDone = true; log("SỰ KIỆN", ev.vi, "->", o.vi); banner(ev.icon + " " + ev.vi, o.vi, 2.2); }); }, 700);
  else st.cardDone = true; };
  if (STORY) storyTalk(first ? STORY.talk.start : STORY.talk.day?.[st.night], runEv); else runEv();
  if (!first) { for (const o of orbs) o.pull = true; healStele(lvArr("dia_mach", [25, 45, 70]), "qua đêm"); }
}
// chế độ Truyện: mỗi chương chỉ đột phá tới cảnh giới kế của chương (chương 1 tối đa Trúc Cơ, chương 2 Kim Đan...), chặn cảnh giới tăng quá nhanh khi giữ qua ván
const realmCap = () => Math.min(REALMS.length - 1, STORY ? STORY.maxRealm ?? STORY.minRealm + 1 : 99);
const capped = () => st.realm >= realmCap() && st.realm < REALMS.length - 1 && st.sub === 2 && (st.xp ?? 0) >= needXp();
const xpFull = () => st.realm < realmCap() && st.sub === 2 && (st.xp ?? 0) >= needXp();
function addXp(v) {
  st.xp = Math.min((st.xp ?? 0) + v, st.sub === 2 ? needXp() : Infinity);
  if (st.sub < 2 && st.xp >= needXp()) { st.xp -= needXp(); st.sub++; ngoBreak(false, `${REALMS[st.realm].vi} · ${SUBS[st.sub]}`); daoPoint("sub", st.realm * 3 + st.sub, "đạt " + SUBS[st.sub]); }
}
// khoảnh khắc đột phá: chậm thời gian 0,5 s + sóng đẩy lùi quái sát người -> bảng Ngộ Đạo (xếp hàng nếu nhiều lần liền)
function ngoBreak(major, name) {
  st.btQ.push({ major, name });
  if (st.btT <= 0 && !st.ngoOpen) beginBreak();
}
function beginBreak() {
  const q = st.btQ[0]; st.btT = 0.5; st.slowmo = 0.25;
  for (const m of near(hero.x, hero.z, 4.5, [])) { const dx = m.x - hero.x, dz = m.z - hero.z, d = Math.hypot(dx, dz) || 1; m.kbx += dx / d * 9 / (m.def.poise ? 2.5 : 1); m.kbz += dz / d * 9 / (m.def.poise ? 2.5 : 1); m.stun = Math.max(m.stun, 0.8); }
  fx.wave(hero.x, hero.z, 4.5, "220,190,255", 0.5, 0.7); fx.ring(hero.x, hero.z, 3, "rgba(255,235,180,", 0.5, 6); fx.flash("#e8d8ff", 0.25); fx.sparks(hero.x, hero.z, 1.2, 24, "#e8dcff", 9);
  sfx?.play("levelUp"); banner(q.major ? "ĐỘT PHÁ" : "NGỘ ĐẠO", q.name, 1.4); log("NGỘ ĐẠO", q.name);
}
function openNgo() {
  if (st.ttOpen) TT?.close();   // đang xem Thiên Thư thì đóng lại để chọn ngọc giản
  st.slowmo = 1; const q = st.btQ.shift(); st.ngoOpen = true; st.choosing = true;
  bot.pick = showNgo(st, hero, READY, { title: q.major ? `Đột phá · ${q.name}` : `Ngộ Đạo · ${q.name}`, sub: "Chọn 1 ngọc giản công pháp", major: q.major }, (c) => {
    st.choosing = false; st.ngoOpen = false; bot.pick = null;
    if (c) { banner(c.icon + " " + c.vi, `cấp ${ngoLv(st, c.id)}`, 1.6); log("chọn Ngộ Đạo", c.id, ngoLv(st, c.id)); }
    if (st.btQ.length) beginBreak();
  });
}
// hạt Linh Khí: tự bay về khi tướng tới gần (lướt: hút xa gấp đôi), hạt nằm trong vùng trận trôi dần về tướng; bình minh hút hết
function updateOrbs(dt) {
  for (let i = orbs.length - 1; i >= 0; i--) {
    const o = orbs[i]; o.t += dt;
    if (o.h > 0 || o.vh > 0) { o.h += o.vh * dt; o.vh -= 10 * dt; if (o.h < 0) { o.h = 0; o.vh = 0; } }
    const dx = hero.x - o.x, dz = hero.z - o.z, d = Math.hypot(dx, dz) || 0.01;
    if (hero.dead) continue;
    const R = 1.7 * (hero.dashT > 0 ? 2 : 1) * (st.magnet ?? 1);
    if (o.pull || (d < R && o.t > 0.25)) { const sp = o.pull ? 14 : 7 + (R - d) * 6; o.pull = o.pull || d < R; o.x += dx / d * sp * dt; o.z += dz / d * sp * dt; }
    else if (o.t > 0.4 && Fm.inZone(o.x, o.z) && d < 30) { o.x += dx / d * 2.6 * dt; o.z += dz / d * 2.6 * dt; }
    if (d < 0.45) { orbs.splice(i, 1); addXp(o.v); if (Math.random() < 0.25) sfx?.play("click"); continue; }
    if (o.t > 35 && !o.pull) orbs.splice(i, 1);
  }
}
// Địa Mạch Củng Cố: hồi bia
function healStele(v, why) { if (!v) return; st.stele = Math.min(st.steleMax, st.stele + v); fx.ring(0, 0, 2.5, "rgba(232,200,104,", 0.6, 5); fx.num(0, 0, "+" + v, "#e8c868", true, 3); log("bia hồi", v, why); }
// đột phá: full = Độ Kiếp thành công (mạnh vọt) · không full = đột phá an toàn lúc bình minh
function realmUp(full) {
  if (st.realm >= REALMS.length - 1) return;   // chặn vượt Hóa Thần (Độ Kiếp xong cùng lúc bình minh từng cộng 2 lần)
  st.realm++; st.xp = 0; st.sub = 0; st.sealFlash = 1.2; TRAIL_L = 0.2 * (1 + 0.12 * st.realm);
  hero.maxHp += full ? 70 : 35; hero.hp = hero.maxHp; st.power = (st.power ?? 1) * (full ? 1.25 : 1.12);
  const R = REALMS[st.realm].vi;
  const bn = () => banner(full ? `Độ Kiếp thành công · ${R}` : `Đột phá an toàn · ${R}`, full ? "+25% sát thương · +70 máu" : "+12% sát thương · +35 máu (Độ Kiếp giữa trận mạnh gấp đôi)", 3);
  setTimeout(bn, 3500);   // sau thẻ tên Lột Xác
  TH?.sync(); const ev = TH?.announce(); if (ev) setTimeout(() => banner("⟡ Chiêu tiến hoá", ev, 3.2), 6800);
  fx.ring(hero.x, hero.z, 5, "rgba(255,230,160,", 0.8, 8); fx.flash("#fff0c0", 0.4); sfx?.play("levelUp");
  log("ĐỘT PHÁ", R, full ? "Độ Kiếp" : "an toàn");
  ngoBreak(true, `${R} · ${SUBS[0]}`);
  daoPoint("sub", st.realm * 3, "đạt " + R);
  LX?.start(st.realm);   // Lột Xác: phá kén, đổi hình thái
}
function startKiep() {
  if (st.kiep || !xpFull() || hero.dead || st.over || st.phase === "menu") { if (!xpFull()) sfx?.play("deny"); return; }
  st.kiep = { n: 0, t: 0, marks: [], hurt: 0 };
  banner("THIÊN KIẾP", "9 đạo sét giáng xuống chỗ ngươi đứng - né, hoặc dụ sét vào bầy quái!", 2.6);
  fx.flash("#8060ff", 0.3); sfx?.play("thunder"); log("ĐỘ KIẾP bắt đầu");
}
function updateKiep(dt) {
  const K = st.kiep; if (!K) return;
  K.t += dt;
  if (K.n < 9 && K.t >= 0.8) { K.t = 0; K.n++; const [mx, mz] = moveVec(), d = Math.hypot(mx, mz) || 1, lead = mx || mz ? 0.6 : 0;
    K.marks.push({ x: hero.x + (mx / d) * lead, z: hero.z + (mz / d) * lead, t: 0 }); }
  for (let i = K.marks.length - 1; i >= 0; i--) {
    const k = K.marks[i]; k.t += dt; if (k.t < 0.9) continue;
    K.marks.splice(i, 1);
    fx.bolt(k.x + 0.5, k.z - 2, 14, k.x, k.z, 0, "#f2ecff", 0.35, 6); fx.bolt(k.x - 0.4, k.z - 2, 14, k.x, k.z, 0, "#b9a0ff", 0.3, 3);
    fx.ring(k.x, k.z, 2.2, "rgba(200,180,255,", 0.4, 6); fx.sparks(k.x, k.z, 0.2, 14, "#e0d4ff", 7); fx.decalScorch(k.x, k.z, 1.6); fx.shake(10); fx.flash("#d8ccff", 0.25);
    sfx?.play("thunder", { x: k.x, z: k.z });
    if (!hero.dead && hero.dashT <= 0 && Math.hypot(hero.x - k.x, hero.z - k.z) < 1.8 + 0.3) { K.hurt++; hero.inv = 0; hurtHero(32, k.x, k.z + 0.01); }
    for (const m of near(k.x, k.z, 1.8, [])) damage(m, 120, { canCrit: false, elem: "loi", stun: 0.6, kb: 3, fromX: k.x, fromZ: k.z });
  }
  if (K.n >= 9 && !K.marks.length) { st.kiep = null; if (!hero.dead && st.realm < realmCap()) realmUp(true); else banner("Độ Kiếp thất bại", "tu vi còn nguyên - thử lại khi hồi sinh", 2.5); }
}
function startNight() {
  const N = nightSpec(st.night); st.phase = "night"; st.phaseT = N.dur * NIGHT_K * (st.nightMul ?? 1);
  st.spawnQ = [];
  const total = N.waves.reduce((s, w) => s + (MOBS[w[0]]?.boss ? w[1] : Math.round(w[1] * (st.mobCount ?? 1))), 0), span = st.phaseT * 0.85;
  for (const [type, n0] of N.waves) for (let i = 0, n = MOBS[type]?.boss ? n0 : Math.round(n0 * (st.mobCount ?? 1)); i < n; i++) {
    const wave = Math.floor(Math.random() * 6), t = (wave / 6) * span + Math.random() * (span / 6) * (type === "warrok" ? 0.3 : 1);
    st.spawnQ.push({ t: MOBS[type]?.boss ? span * 0.2 : type === "warrok" ? span * (0.35 + 0.6 * i / Math.max(1, n)) : t, type, rift: N.rifts[Math.floor(Math.random() * N.rifts.length)] });
  }
  const rift = () => N.rifts[Math.floor(Math.random() * N.rifts.length)];
  for (let i = 0; i < (st.nextWarrok ?? 0); i++) st.spawnQ.push({ t: span * (0.3 + Math.random() * 0.4), type: "warrok", rift: rift() });
  if (st.nextMob > 1) for (const q of st.spawnQ.filter((q) => q.type === "zombie" || q.type === "runner")) if (Math.random() < st.nextMob - 1) st.spawnQ.push({ ...q, t: q.t + Math.random() * 3 });
  st.nextWarrok = 0; st.nextMob = 1;
  if (!STORY && ((st.realm ?? 0) >= 2 || st.kheTam)) for (let i = 0, n = Math.min(6, Math.max(0, st.realm - 1) + (st.kheTam ? 1 : 0)); i < n; i++) st.spawnQ.push({ t: span * (0.15 + 0.7 * (i + Math.random() * 0.5) / n), type: "tamma", rift: rift() });   // Kim Đan 1 con, Nguyên Anh 2... tối đa 5
  if (flag("trum") && !st.trumT) { st.trumT = 1; st.spawnQ.push({ t: 0.2, type: MOBS[flag("trum")]?.boss ? flag("trum") : "boss", rift: 0 }); }   // thử: trùm ra ngay đêm đầu (#trum=hailong chọn trùm)
  // đêm đặc biệt: đêm 2-4, 60% (hoặc #dacbiet=id để thử)
  const force = flag("dacbiet"), sp = force ? NIGHT_SPECIALS.find((q) => q.id === force) : !N.siege && !N.boss && !(STORY?.id >= 3) && st.night >= 1 && (st.night <= 3 || (ENDLESS() && st.night >= NIGHTS.length)) && Math.random() < 0.6 ? NIGHT_SPECIALS[Math.floor(Math.random() * NIGHT_SPECIALS.length)] : null;
  st.special = sp; st.fog = sp?.id === "suong";
  if (sp?.id === "hon") for (let i = 0; i < 12 + st.night * 6; i++) st.spawnQ.push({ t: Math.random() * span, type: "ghost", rift: rift() });
  if (sp?.id === "cong") for (let i = 0; i < 2 + st.night; i++) st.spawnQ.push({ t: span * (0.15 + 0.7 * i / (2 + st.night)), type: "phatran", rift: rift() });
  if (sp?.id === "thuong") st.merchantT = span * (0.3 + Math.random() * 0.3);
  st.spawnQ.sort((a, b) => a.t - b.t); st.nightT = 0; st.nightTotal = total + st.spawnQ.length - total;
  if (sp) banner(`Đợt ${st.night + 1} · ${sp.icon} ${sp.vi.replace("Đêm ", "Đợt ")}`, sp.txt, 3.5);
  else if (N.siege) banner(`Đợt ${st.night + 1} · 🪓 Công thành`, "Heo Phá Trận kéo tới cả đàn - giữ trận nhãn!", 3.5);
  else banner(`Đợt ${st.night + 1} · Quái kéo tới`, `${st.spawnQ.length} quái từ ${N.rifts.length} khe trời - giữ Trấn Thành Bia!`, 3);
  if (sp) log("ĐÊM ĐẶC BIỆT", sp.vi);
  sfx?.play("alarm"); fx.flash("#600", 0.4);
  if (STORY) { const T = STORY.traitor;
    storyTalk(STORY.talk.night?.[st.night], () => {
      if (T && T.night === st.night) { const i = allies.findIndex((a) => a.id === T.ally); if (i >= 0) { const a = allies.splice(i, 1)[0], m = makeMob("hanphong", a.x, a.z);
        mobs.push(m); st.boss = m; $("boss").querySelector("b").textContent = m.def.vi; fx.flash("#600010", 0.5); fx.ring(a.x, a.z, 3, "rgba(255,40,60,", 0.6, 7); fx.shake(12); sfx?.play("horn");
        banner("Hàn Phong phản bội!", "hắn nhắm vào trận nhãn - hạ hắn trước khi trận vỡ hết", 3); log("PHẢN BỘI", a.vi); } }
    }); }
}
function updatePhase(dt) {
  if (st.phase === "day") { if (st.cardDone === false) return; st.phaseT -= dt; if (st.phaseT <= 0) startNight(); return; }
  if (st.phase !== "night") return;
  st.nightT += dt; st.phaseT = Math.max(0, st.phaseT - dt);
  let alive = 0; for (const m of mobs) if (!m.dead) alive++;   // tối đa 260 quái trên bãi cùng lúc (đêm vô tận) - còn lại chờ ở khe trời
  while (st.spawnQ.length && st.spawnQ[0].t <= st.nightT && (alive < (TOUCH ? 150 : 260) || MOBS[st.spawnQ[0].type]?.boss)) { const q = st.spawnQ.shift(); spawnMob(q.type, q.rift); alive++; }
  if (st.merchantT != null && st.nightT >= st.merchantT) {   // Thương Nhân Ma chạy ngang từ mép này sang mép kia
    st.merchantT = null; const L = Math.random() < 0.5, x = Math.max(8, Math.min(X_MAX - 10, hero.x + 6 + Math.random() * 8)), m = makeMob("merchant", x, L ? -HALF_H + 1.5 : HALF_H - 1.5);
    m.goal = [x - 4 - Math.random() * 6, L ? HALF_H - 1.5 : -HALF_H + 1.5]; m.state = "move"; mobs.push(m); banner("💰 Thương Nhân Ma xuất hiện!", "chặn hắn lại trước khi hắn chạy mất", 2.5); sfx?.play("horn"); log("THƯƠNG NHÂN xuất hiện");
  }
  if (st.phaseT <= 0 && !st.spawnQ.length && !mobs.some((m) => !m.dead)) {
    if (BOT) { log("BIA bị đánh", JSON.stringify(st.steleBy ?? {}), "| 2 phe đánh nhau", st.foeHits ?? 0); st.steleBy = {}; }
    st.night++; st.special = null; st.fog = false;
    if (ENDLESS() && st.night > NIGHTS.length) daoPoint("wave", st.night, `trụ qua đợt ${st.night}`);
    if (!STORY && st.kheHeat && st.night % 5 === 0) setTimeout(() => daoPoint("wave", "khe" + st.night, `🩸 Huyết Khế qua đợt ${st.night}`, st.kheHeat), 2600);
    if (st.night >= NIGHTS.length && !ENDLESS()) win();
    else { if (ENDLESS() && st.night === NIGHTS.length) { daoPoint("win", 0, "vượt 5 đêm Tự do", 3); banner("Vượt 5 đợt - VÔ TẬN", "quái kéo tới không dứt, trụ được bao nhiêu đợt?", 3.5); }
      startDay(); saveVan(); }
  }
}
function win() { st.phase = "win"; st.over = true; sfx?.play("levelUp"); daoPoint("win", STORY?.id ?? 0, STORY ? "thắng " + STORY.vi : "thắng ván Tự do", 3); if (STORY) { saveRun(st, STORY, true); storyTalk(STORY.talk.win, () => showEnd(true)); } else showEnd(true); }
function lose() { if (BOT) log("BIA bị đánh", JSON.stringify(st.steleBy ?? {})); st.phase = "lose"; st.over = true; fx.flash("#400", 0.6); if (STORY) { saveRun(st, STORY, false); storyTalk(STORY.talk.lose, () => showEnd(false)); } else showEnd(false); }
// chơi lại: Truyện -> nạp lại trang với #truyen=N (vào thẳng chương), Tự do -> nạp lại
function restart(ch) { location.hash = ch ? "truyen=" + ch : "tudo=" + REG0; location.reload(); }
function showEnd(ok) {
  clearVan(); const RC = saveRec(ok);
  const el = document.getElementById("end"); el.classList.add("show");
  el.querySelector("h1").textContent = STORY ? (ok ? `${STORY.vi} · hoàn thành` : "Trấn Thành Bia đã vỡ") : ok ? "Trấn Thành đứng vững" : "Trấn Thành Bia đã vỡ";
  const nx = STORY && ok && CHAPTERS.find((c) => c.id === STORY.id + 1); $("nextCh").style.display = nx ? "" : "none"; if (nx) $("nextCh").onclick = () => restart(nx.id);
  $("again").onclick = () => restart(STORY?.id); $("toMenu").onclick = () => { location.hash = ""; location.reload(); };
  let rec = ""; if (ENDLESS() && RC) rec = RC.nb.night ? " · 🏆 KỶ LỤC MỚI" : ` · kỷ lục ${RC.r.bestNight} đợt`;
  el.querySelector("p").innerHTML = (ENDLESS() ? `Trụ được ${st.night} đợt${rec} · ` : `Qua ${st.night} / ${NIGHTS.length} đợt · `) + `${REALMS[st.realm].vi} · Diệt ${st.kills} quái · Phản ứng trận pháp ${st.reactions ?? 0} lần · ${(st.cards ?? []).length} thẻ`;
  log("KẾT THÚC", ok ? "THẮNG" : "THUA", "đêm", st.night, "diệt", st.kills, "trận", Fm.lines.length, "cảnh giới", REALMS[st.realm].vi, SUBS[st.sub], "ngộ đạo", JSON.stringify(st.ngo));
}

// ---------- vẽ ----------
const nightCv = document.createElement("canvas"), nctx = nightCv.getContext("2d");
let dark = 0;
function drawNight(t) {
  const want = XEM && st.xemNight ? 1 : 0;   // 09/12: LUÔN LÀ NGÀY (người dùng: đêm tối không thấy quái) - chỉ phòng xem chiêu còn bật đêm
  dark += (want - dark) * Math.min(1, 0.02 * 60 * 0.016 * 3);
  if (dark < 0.02) return;
  const s = 0.5, w = nightCv.width = Math.ceil(W * s), h = nightCv.height = Math.ceil(H * s);
  nctx.fillStyle = `rgba(${map.theme?.night ?? "14,16,26"},${0.45 * dark})`; nctx.fillRect(0, 0, w, h);   // đêm xanh đen lạnh (trước là đỏ đen 62%)
  nctx.globalCompositeOperation = "destination-out";
  const hole = (x, z, r, a = 1) => { const [sx, sy] = V.ts(x, z, 0.5); const R = r * V.k * s; const g = nctx.createRadialGradient(sx * s, sy * s, 0, sx * s, sy * s, R); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.35, `rgba(0,0,0,${a * 0.7})`); g.addColorStop(0.7, `rgba(0,0,0,${a * 0.25})`); g.addColorStop(1, "rgba(0,0,0,0)"); nctx.fillStyle = g; nctx.beginPath(); nctx.ellipse(sx * s, sy * s, R, R * 0.8, 0, 0, 7); nctx.fill(); };
  if (!hero.dead) hole(hero.x, hero.z, 7.5);
  hole(0, 0, 5.5 + Math.sin(t * 2) * 0.3, 0.85);
  for (const d of map.decor) if (d.light) hole(d.x, d.z, 4.5, 0.75);
  for (const n of Fm.nodes) hole(n.x, n.z, 3.4, 0.5);
  for (const L of Fm.lines) { hole((L.a.x + L.b.x) / 2, (L.a.z + L.b.z) / 2, Math.hypot(L.a.x - L.b.x, L.a.z - L.b.z) * 0.45, 0.5); }
  for (const s2 of shots) if (s2.kind === "moon") hole(s2.x, s2.z, 3, 0.8);
  nctx.globalCompositeOperation = "source-over";
  ctx.drawImage(nightCv, 0, 0, W, H);
  if (st.fog) drawFog(t);
  // đỏ máu chỉ còn ở mép màn hình (vùng xa) - giữa màn hình sạch để thấy rõ quái
  const R0 = Math.min(W, H) * 0.42, R1 = Math.hypot(W, H) * 0.58, vg = ctx.createRadialGradient(W / 2, H / 2, R0, W / 2, H / 2, R1);
  vg.addColorStop(0, "rgba(84,39,43,0)"); vg.addColorStop(0.6, `rgba(84,39,43,${0.28 * dark})`); vg.addColorStop(1, `rgba(40,12,16,${0.7 * dark})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}
// Đêm Sương Mù: lớp sương xám xanh dày trôi chậm, chỉ trong suốt quanh tướng (5 m), quanh nến / đèn, bia
const fogCv = document.createElement("canvas"), fctx = fogCv.getContext("2d");
function drawFog(t) {
  const s = 0.5, w = fogCv.width = Math.ceil(W * s), h = fogCv.height = Math.ceil(H * s);
  fctx.fillStyle = "rgba(64,70,86,0.66)"; fctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) { const x = ((i * 0.37 + t * 0.012 * (1 + i % 3)) % 1.3 - 0.15) * w, y = (0.15 + (i * 0.29) % 0.8) * h, r = w * 0.22, g = fctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(96,102,120,0.3)"); g.addColorStop(1, "rgba(96,102,120,0)"); fctx.fillStyle = g; fctx.fillRect(x - r, y - r, r * 2, r * 2); }
  fctx.globalCompositeOperation = "destination-out";
  const hole = (x, z, r, a) => { const [sx, sy] = V.ts(x, z, 0.5), R = r * V.k * s, g = fctx.createRadialGradient(sx * s, sy * s, 0, sx * s, sy * s, R);
    g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.3, `rgba(0,0,0,${a * 0.85})`); g.addColorStop(0.65, `rgba(0,0,0,${a * 0.4})`); g.addColorStop(1, "rgba(0,0,0,0)"); fctx.fillStyle = g; fctx.beginPath(); fctx.ellipse(sx * s, sy * s, R, R * 0.8, 0, 0, 7); fctx.fill(); };
  if (!hero.dead) hole(hero.x, hero.z, 6.5, 1);
  hole(0, 0, 4, 0.8); for (const n of Fm.nodes) hole(n.x, n.z, 2.2, 0.6); for (const d of map.decor) if (d.light) hole(d.x, d.z, 2.6, 0.6);
  fctx.globalCompositeOperation = "source-over";
  ctx.drawImage(fogCv, 0, 0, W, H);
}
// quái nổi khỏi nền: quầng đỏ cam phía sau (ánh sáng ngược) + viền sáng xám lạnh mỏng; vẽ trước thân quái
const RIM = [[-1.6, 0], [1.6, 0], [0, -1.6], [0, 1.2]];
function drawRim(S, anim, dir, f, sx, sy, kk, alpha, rim, glow, bodyH, ra = 0.6, ga = 0.3) {
  const cy = sy - bodyH * HY * V.k;   // giữa thân
  ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = ga * alpha;
  ctx.translate(sx, cy); ctx.scale(1.1, 1.06); ctx.translate(-sx, -cy);
  drawChar(ctx, S, anim, dir, f, sx, sy, kk, { tint: glow }); ctx.restore();
  ctx.globalAlpha = ra * alpha;
  for (const [ox, oy] of RIM) drawChar(ctx, S, anim, dir, f, sx + ox, sy + oy, kk, { tint: rim });
  ctx.globalAlpha = 1;
}
const drawMobRim = (m, f, sx, sy, kk, alpha) => drawRim(m.S, m.anim, m.dir, f, sx, sy, kk, alpha, "#8a8e96", "#d65a36", (m.def.sprite === "warrok" ? 1.2 : 0.85) * m.def.k, 0.32, 0.18);
function drawShadow(x, z, r) { const [sx, sy] = V.ts(x, z, 0); ctx.beginPath(); ctx.ellipse(sx, sy, r * V.k, r * V.k * GY * 0.9, 0, 0, 7); ctx.fill(); }
// tia kiếm khí: lưỡi cong mảnh màu vũ khí, đuôi 4 bóng mờ, lõi trắng; mờ dần cuối đường
function drawKK(s) {
  const C = BLADE[s.wpn] ?? BLADE.dao, ang = Math.atan2(s.dz * GY, s.dx), R = (s.big ? 0.95 : 0.75) * V.k, fade = Math.min(1, (s.max - s.dist) / 2);
  const shape = (Ro, off, Ri) => { ctx.beginPath(); ctx.arc(0, 0, Ro, -1.2, 1.2); ctx.arc(-off, 0, Ri, 1.1, -1.1, true); ctx.fill(); };
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (let i = 4; i >= 0; i--) {
    const back = Math.min(i * 0.3, s.dist), [sx, sy] = V.ts(s.x - s.dx * back, s.z - s.dz * back, 0.8), sc = 1 - i * 0.1;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang); ctx.scale(sc, 0.7 * sc);
    if (i) { ctx.fillStyle = `rgba(${C.mid},${0.28 * (1 - i / 5) * fade})`; shape(R * 0.8, R * 0.3, R * 0.65); }
    else { ctx.fillStyle = `rgba(${C.glow},${0.35 * fade})`; shape(R * 1.05, R * 0.45, R * 0.72); ctx.fillStyle = `rgba(${C.mid},${0.9 * fade})`; shape(R * 0.8, R * 0.3, R * 0.65);
      ctx.fillStyle = `rgba(${C.core},${fade})`; shape(R * 0.8, R * 0.08, R * 0.74); }
    ctx.restore();
  }
  ctx.restore();
}
function drawMoon(s) { // trăng lưỡi liềm bay sát đất: đuôi bóng mờ, quầng, thân, lõi trắng
  const col = s.elem ? ELEMS[s.elem].glow : "255,48,72", ang = Math.atan2(s.dz * GY, s.dx), R = 1.35 * V.k;
  const shape = (Ro, off, Ri) => { ctx.beginPath(); ctx.arc(0, 0, Ro, -1.25, 1.25); ctx.arc(-off, 0, Ri, 1.15, -1.15, true); ctx.fill(); };
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (let i = 5; i >= 0; i--) {
    const back = Math.min(i * 0.34, s.dist), [sx, sy] = V.ts(s.x - s.dx * back, s.z - s.dz * back, 0.9), sc = 1 - i * 0.07;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang); ctx.scale(sc, 0.75 * sc);
    if (i) { ctx.fillStyle = `rgba(${col},${0.3 * (1 - i / 6)})`; shape(R * 0.8, R * 0.35, R * 0.62); }
    else {
      ctx.fillStyle = `rgba(${col},0.18)`; shape(R * 1.12, R * 0.5, R * 0.74);
      ctx.fillStyle = `rgba(${col},0.4)`; shape(R * 0.98, R * 0.42, R * 0.72);
      ctx.fillStyle = `rgba(${col},0.9)`; shape(R * 0.8, R * 0.35, R * 0.62);
      ctx.fillStyle = "rgba(255,246,240,0.95)"; shape(R * 0.8, R * 0.1, R * 0.72);
    }
    ctx.restore();
  }
  ctx.restore();
}
// ---------- LƯỠI CHÉM (bước 2 làm đẹp chiêu) ----------
//   màu theo vũ khí: lõi trắng nóng · thân · quầng ngoài (cộng sáng "lighter")
const BLADE = { dao: { core: "255,246,232", mid: "255,92,44", glow: "176,22,14" }, kiem: { core: "252,236,255", mid: "255,58,132", glow: "122,40,214" } };
let TRAIL_L = 0.2;   // vệt chém dài dần theo cảnh giới
// hào quang theo cảnh giới: màu quầng dưới chân, viền nhân vật, hạt bốc lên
const AURA = [{}, { col: "150,110,255", glow: "#8a64ff" }, { col: "255,200,90", glow: "#e0b040", rim: "#f0d080", mote: "#ffd870" },
  { col: "255,96,60", glow: "#ff5a3a", rim: "#ffc070", mote: "#ff8a50" }, { col: "255,236,190", glow: "#fff0c0", rim: "#fff4d8", mote: "#fff0c8" },
  { col: "130,200,255", glow: "#7fd0ff", rim: "#d8f2ff", mote: "#c0ecff" }, { col: "120,255,190", glow: "#7dffc0", rim: "#dcffee", mote: "#c8ffe0" }, { col: "255,220,120", glow: "#ffd870", rim: "#fff6d0", mote: "#fff2b0" }];
// lưỡi trăng khuyết: từ đuôi a0 tới đầu a1 (rad), bán kính R, dày w ở đầu, mảnh dần về đuôi; vẽ 3 lớp
function crescent(R, a0, a1, w, C, al) {
  const N = 28, band = (Ro, ww, col, A) => {
    ctx.fillStyle = `rgba(${col},${A})`; ctx.beginPath();
    for (let i = 0; i <= N; i++) { const u = i / N, a = a0 + (a1 - a0) * u; ctx.lineTo(Math.cos(a) * Ro, Math.sin(a) * Ro); }
    for (let i = N; i >= 0; i--) { const u = i / N, a = a0 + (a1 - a0) * u, th = ww * Math.pow(u, 0.75) * (u > 0.88 ? 0.35 + 0.65 * (1 - u) / 0.12 : 1); ctx.lineTo(Math.cos(a) * (Ro - th), Math.sin(a) * (Ro - th)); }
    ctx.fill();
  };
  band(R + w * 0.3, w * 2.0, C.glow, 0.36 * al);
  ctx.shadowColor = `rgba(${C.mid},${0.9 * al})`; ctx.shadowBlur = 14; band(R, w, C.mid, 0.82 * al);
  ctx.shadowBlur = 0; band(R, w * 0.34, C.core, al);
}
// đốm loé ở đầu lưỡi
function glint(x, y, r, C, al) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${C.core},${al})`); g.addColorStop(0.35, `rgba(${C.mid},${al * 0.55})`); g.addColorStop(1, `rgba(${C.glow},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.fillStyle = `rgba(${C.core},${al * 0.9})`; ctx.beginPath(); ctx.moveTo(x - r * 1.3, y); ctx.lineTo(x, y - r * 0.12); ctx.lineTo(x + r * 1.3, y); ctx.lineTo(x, y + r * 0.12); ctx.fill();
}
function drawArc(s) {
  const f = 1 - s.life / s.max, C = BLADE[s.wpn] ?? BLADE.dao;
  const rev = 1 - Math.pow(1 - Math.min(1, f / 0.38), 2);              // lưỡi quét ra trong 38% đầu
  const al = f < 0.38 ? 1 : Math.pow(1 - (f - 0.38) / 0.62, 1.6);      // rồi tan dần
  const face = Math.atan2(s.dz, s.dx), sp = s.spin || 1;
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  if (s.style === "chem2") {   // chém 2: 4 nhát chéo đứng, đổi chiều mỗi nhát -> chữ X
    const [sx, sy] = V.ts(s.x + s.dx * 0.55, s.z + s.dz * 0.55, 0.95), R = s.r * V.k * 0.8, half = 62 * Math.PI / 180, tilt = (s.n % 2 ? 1 : -1) * 0.75;
    const scr = Math.atan2(s.dz * GY, s.dx);
    ctx.translate(sx, sy); ctx.rotate(scr + tilt * (Math.cos(scr) >= 0 ? 1 : -1)); ctx.scale(1, 0.42);
    const d = s.n % 2 ? 1 : -1, a0 = -half * d, a1 = a0 + 2 * half * d * rev;
    crescent(R, a0, a1, R * 0.2, C, al);
    if (f < 0.5) glint(Math.cos(a1) * R * 0.92, Math.sin(a1) * R * 0.92, R * 0.28, C, (1 - f * 2));
  } else {                     // nằm trên mặt đất, ngang hông
    const [sx, sy] = V.ts(s.x, s.z, 0.75), R = s.r * V.k * (0.96 + f * 0.08);
    ctx.translate(sx, sy); ctx.scale(1, GY); ctx.rotate(face);
    if (s.style === "chem3") { // chém 3: xoay tròn 1 vòng rưỡi, đuôi dài 270°, thêm vòng sóng mờ
      const head = -Math.PI * sp + 3 * Math.PI * sp * rev, tail = head - 4.7 * sp;
      crescent(R, tail, head, R * 0.24, C, al);
      crescent(R * 0.72, tail + 1.2 * sp, head - 0.3 * sp, R * 0.1, C, al * 0.55);
      ctx.strokeStyle = `rgba(${C.mid},${0.35 * al})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, R * (1.05 + f * 0.35), 0, 7); ctx.stroke();
      if (f < 0.55) glint(Math.cos(head) * R * 0.9, Math.sin(head) * R * 0.9, R * 0.22, C, 1 - f / 0.55);
    } else {                   // chém 1 (và mặc định): một lưỡi ngang lớn quét theo chiều vung
      const half = (s.arc / 2) * Math.PI / 180, a0 = -half * sp, a1 = a0 + 2 * half * sp * rev;
      crescent(R, a0, a1, R * (s.big ? 0.3 : 0.24), C, al);
      if (f < 0.5) glint(Math.cos(a1) * R * 0.9, Math.sin(a1) * R * 0.9, R * 0.26, C, 1 - f * 2);
    }
  }
  ctx.restore();
}
// vệt theo mũi vũ khí: nối các khung bằng đường cong Catmull-Rom, dải dày ở đầu (mới) mảnh + mờ ở đuôi
const _tr = [];
function drawTrail() {
  const k = V.k / PPM, dt = st.gdt ?? 1 / 60;
  for (let i = hero.trail.length - 1; i >= 0; i--) if ((hero.trail[i].life -= dt) <= 0) hero.trail.splice(i, 1);
  if (hero.trail.length < 2) return;
  const C = BLADE[hero.weapon] ?? BLADE.dao;
  ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "round";
  let g0 = 0;
  for (let i = 1; i <= hero.trail.length; i++) {          // tách nhóm: khác đòn / mũi nhảy xa thì không nối
    const a = hero.trail[i - 1], b = hero.trail[i];
    if (b && b.act === a.act && Math.hypot(a.tx - b.tx, a.ty - b.ty) < 120 && Math.hypot(a.x - b.x, a.z - b.z) < 0.8) continue;
    if (i - g0 >= 3) ribbon(g0, i, k, C);   // nhóm 2 điểm = mảnh lạc, bỏ
    g0 = i;
  }
  ctx.restore();
}
function ribbon(i0, i1, k, C) {
  const P = [];
  for (let i = i0; i < i1; i++) { const p = hero.trail[i], [ox, oy] = V.ts(p.x, p.z, 0);
    P.push({ tx: ox + p.tx * k, ty: oy + p.ty * k, bx: ox + (p.gx + (p.tx - p.gx) * 0.28) * k, by: oy + (p.gy + (p.ty - p.gy) * 0.28) * k, a: p.life / TRAIL_L }); }
  const cr = (p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); };
  _tr.length = 0;
  const SUB = 6;
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    for (let j = 0; j < SUB; j++) { const t = j / SUB;
      _tr.push({ tx: cr(p0.tx, p1.tx, p2.tx, p3.tx, t), ty: cr(p0.ty, p1.ty, p2.ty, p3.ty, t), bx: cr(p0.bx, p1.bx, p2.bx, p3.bx, t), by: cr(p0.by, p1.by, p2.by, p3.by, t), a: p1.a + (p2.a - p1.a) * t }); }
  }
  _tr.push(P[P.length - 1]);
  const n = _tr.length, H = _tr[n - 1], T0 = _tr[0], aH = Math.max(0, H.a);
  if (aH <= 0.02) return;
  // dải liền 1 hình mỗi lớp (không sọc): mép ngoài = mũi, mép trong tiến dần ra mũi về phía đuôi -> mảnh dần; màu chuyển từ trong suốt (đuôi) tới đậm (đầu)
  const e = (P, t) => [P.bx + (P.tx - P.bx) * t, P.by + (P.ty - P.by) * t];
  for (const [inner, ext, col, A, blur] of [[0.05, 0.1, C.glow, 0.5, 0], [0.22, 0, C.mid, 0.85, 10], [0.82, 0, C.core, 1, 0]]) {
    ctx.beginPath();
    for (let j = 0; j < n; j++) { const [x, y] = e(_tr[j], 1 + ext); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    for (let j = n - 1; j >= 0; j--) { const u = j / (n - 1), th = inner + (1 - inner) * Math.pow(1 - u, 1.4) * 0.85; const [x, y] = e(_tr[j], th); ctx.lineTo(x, y); }
    const g = ctx.createLinearGradient(T0.tx, T0.ty, H.tx, H.ty);
    g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.55, `rgba(${col},${(A * aH * 0.45).toFixed(3)})`); g.addColorStop(1, `rgba(${col},${(A * aH).toFixed(3)})`);
    ctx.fillStyle = g; ctx.shadowBlur = blur; ctx.shadowColor = `rgba(${C.mid},${(0.8 * aH).toFixed(3)})`; ctx.fill();
  }
  ctx.shadowBlur = 0;
}
// ---------- ÁNH SÁNG CỤC BỘ (bước B): nguồn sáng -> quầng mềm trên đất + bóng dài ngược hướng nguồn gần nhất ----------
const LIGHTS = [];
// ngoài màn hình (thêm lề mg mét) thì không vẽ - đêm vô tận hàng trăm quái
const onScr = (x, z, mg = 4) => Math.abs(x - V.camX) * V.k < W / 2 + mg * V.k && Math.abs(z - V.camZ) * GY * V.k < H / 2 + mg * V.k;
function gatherLights(t) {
  LIGHTS.length = 0;
  const nodeCol = new Map(); for (const L of Fm.lines) { nodeCol.set(L.a, ELEMS[L.elem].glow); nodeCol.set(L.b, ELEMS[L.elem].glow); }
  for (const n of Fm.nodes) LIGHTS.push({ x: n.x, z: n.z, col: nodeCol.get(n) ?? "216,196,154", r: 4.2, a: 0.2 + Math.sin(t * 7 + n.id * 3) * 0.015, h: 1.3 });
  for (const d of map.decor) if (d.light && onScr(d.x, d.z, 7)) LIGHTS.push({ x: d.x, z: d.z, col: "255,160,70", r: 4.6, a: 0.24 + Math.sin(t * 9 + d.x) * 0.02, h: 1.0 });
  LIGHTS.push({ x: 0, z: 0, col: "214,150,110", r: 6.5, a: 0.12 + Math.sin(t * 2) * 0.015, h: 2.4 });   // Trấn Thành Bia
  for (const s2 of shots) if (s2.kind === "moon") LIGHTS.push({ x: s2.x, z: s2.z, col: s2.elem ? ELEMS[s2.elem].glow : "255,48,72", r: 3.5, a: 0.3, h: 0.9, noShadow: true });
}
// quầng: giảm dần nhiều nấc (gần đúng tắt dần theo bình phương) -> vùng chuyển sáng tối mềm
function drawLightPools() {
  const kNight = 0.45 + dark * 0.75;
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (const L of LIGHTS) {
    const [x, y] = V.ts(L.x, L.z, 0), R = L.r * V.k; if (x < -R || x > W + R || y < -R || y > H + R) continue;
    const a = L.a * kNight, g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, `rgba(${L.col},${a})`); g.addColorStop(0.22, `rgba(${L.col},${a * 0.62})`); g.addColorStop(0.5, `rgba(${L.col},${a * 0.26})`); g.addColorStop(0.78, `rgba(${L.col},${a * 0.08})`); g.addColorStop(1, `rgba(${L.col},0)`);
    ctx.fillStyle = g; ctx.save(); ctx.translate(x, y); ctx.scale(1, GY); ctx.translate(-x, -y); ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}
// ảnh bóng vẽ sẵn: đậm ở chân (bên trái), mờ dần về đuôi (bên phải)
const SHADOW_IMG = (() => { const c = document.createElement("canvas"); c.width = 128; c.height = 48; const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.35, "rgba(0,0,0,0.6)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.beginPath(); g.ellipse(64, 24, 62, 20, 0, 0, 7); g.fill(); return c; })();
// bóng dài của 1 vật (chân x, z; cao h m; rộng r m) theo nguồn sáng gần nhất trong 7 m
function longShadow(x, z, h, r) {
  let best = null, bd = 7; for (const L of LIGHTS) { if (L.noShadow) continue; const d = Math.hypot(x - L.x, z - L.z); if (d < bd && d > 0.3) { bd = d; best = L; } }
  if (!best) return;
  const dx = x - best.x, dz = z - best.z, a = Math.atan2(dz * GY, dx), len = Math.min(3.2, h * bd / Math.max(0.6, best.h)) * V.k, wid = r * 2.2 * V.k * 0.5;
  const alpha = 0.42 * (1 - bd / 7) * (0.6 + dark * 0.5); if (alpha < 0.02) return;
  const [sx, sy] = V.ts(x, z, 0); ctx.save(); ctx.globalAlpha = Math.min(0.55, alpha); ctx.translate(sx, sy); ctx.rotate(a);
  ctx.drawImage(SHADOW_IMG, -wid * 0.35, -wid / 2, len + wid * 0.35, wid); ctx.restore();
}
const drawList = [];
function render(t) {
  ctx.fillStyle = "#070203"; ctx.fillRect(0, 0, W, H);
  map.drawGround(ctx, t);
  map.drawRuneGlow(ctx, t, dark); map.drawSeals(ctx, t, st.realm, st.sealFlash ?? 0);
  gatherLights(t); drawLightPools();
  Fm.drawGround(ctx, t);
  CT.drawGround(ctx, t);
  fx.drawGround(ctx);
  map.drawRift?.(ctx, t);
  // vòng báo trước đòn đập của Warrok
  for (const m of mobs) if (m.tele) { const [sx, sy] = V.ts(m.tele.x, m.tele.z, 0), A = m.S.anims.dap, f = Math.min(1, m.at * A.fps / (A.hit ?? 5));
    ctx.strokeStyle = "rgba(255,90,40,0.9)"; ctx.fillStyle = `rgba(255,60,20,${0.12 + f * 0.25})`; ctx.lineWidth = 2; const SR = m.def.slamR; ctx.beginPath(); ctx.ellipse(sx, sy, SR * V.k, SR * V.k * GY, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(sx, sy, SR * V.k * f, SR * V.k * GY * f, 0, 0, 7); ctx.fill(); }
  for (const m of mobs) if (m.howlT != null && !m.dead) { const [sx, sy] = V.ts(m.x, m.z, 0), f = 1 - m.howlT / 0.8, R = 3.4 * V.k;
    ctx.strokeStyle = "rgba(255,70,40,0.9)"; ctx.fillStyle = `rgba(255,40,20,${0.1 + f * 0.22})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx, sy, R, R * GY, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(sx, sy, R * f, R * GY * f, 0, 0, 7); ctx.fill(); }
  for (const m of mobs) if (m.bl && !m.dead) { const [sx, sy] = V.ts(m.bl.x, m.bl.z, 0), f = 1 - m.bl.t / 0.7, R = 2.6 * V.k;
    ctx.strokeStyle = "rgba(255,40,70,0.9)"; ctx.fillStyle = `rgba(200,0,40,${0.1 + f * 0.25})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx, sy, R, R * GY, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(sx, sy, R * f, R * GY * f, 0, 0, 7); ctx.fill(); }
  for (const q of SHELLS) { const [sx, sy] = V.ts(q.x, q.z, 0), f = Math.max(0, 1 - q.t / (q.t0 ?? 1.2)), R = (q.R ?? 1.8) * V.k;
    ctx.strokeStyle = q.set ? "rgba(200,170,255,0.9)" : "rgba(255,120,40,0.85)"; ctx.fillStyle = q.set ? `rgba(150,110,255,${0.08 + f * 0.25})` : `rgba(255,90,20,${0.08 + f * 0.25})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(sx, sy, R, R * GY, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(sx, sy, R * f, R * GY * f, 0, 0, 7); ctx.fill(); }
  // Độc Thi ngắm: vạch đỏ theo hướng sẽ phun · Bạo Thi phồng: vòng cam lớn dần
  for (const m of mobs) { if (m.dead || !onScr(m.x, m.z, 12)) continue;
    if (m.chg?.aim > 0) { const L = 11 * 0.75, w = (m.r + 0.4) * V.k, [ax, ay] = V.ts(m.x, m.z, 0), [bx, by] = V.ts(m.x + m.chg.dx * L, m.z + m.chg.dz * L, 0), f = 1 - m.chg.aim / 0.65, an = Math.atan2(by - ay, bx - ax), len = Math.hypot(bx - ax, by - ay);
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(an); ctx.fillStyle = `rgba(255,50,30,${0.12 + f * 0.25})`; ctx.fillRect(0, -w * GY, len, w * 2 * GY); ctx.fillStyle = `rgba(255,90,60,${0.3 + f * 0.4})`; ctx.fillRect(0, -w * GY, len * f, w * 2 * GY);
      ctx.strokeStyle = "rgba(255,80,50,0.8)"; ctx.lineWidth = 1.5; ctx.strokeRect(0, -w * GY, len, w * 2 * GY); ctx.restore(); }
    if (m.aim && m.state === "atk" && !m.hitDone) { const [ax, ay] = V.ts(m.x, m.z, 0), [bx, by] = V.ts(m.x + m.aim[0] * 9, m.z + m.aim[1] * 9, 0), A = m.S.anims[m.anim], f = Math.min(1, m.at * A.fps / (A.hit ?? 5));
      ctx.strokeStyle = `rgba(255,60,40,${0.25 + f * 0.5})`; ctx.lineWidth = 2 + f * 5; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]); }
    if (m.fuse != null) { const [sx, sy] = V.ts(m.x, m.z, 0), R = m.def.bombR * V.k, f = 1 - m.fuse / 0.9;
      ctx.strokeStyle = "rgba(255,150,40,0.9)"; ctx.fillStyle = `rgba(255,110,20,${0.1 + f * 0.25})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx, sy, R, R * GY, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(sx, sy, R * f, R * GY * f, 0, 0, 7); ctx.fill(); } }
  // báo gai rễ: vết nứt sẫm + quầng đỏ lớn dần
  for (const r of ROOTS) if (r.t < 0) { const [sx, sy] = V.ts(r.x, r.z, 0), f = Math.max(0, 1 + r.t / 0.7), R = 0.8 * V.k;
    ctx.fillStyle = `rgba(255,70,30,${0.12 + f * 0.3})`; ctx.beginPath(); ctx.ellipse(sx, sy, R * (0.4 + f * 0.6), R * GY * (0.4 + f * 0.6), 0, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(40,15,5,${0.5 + f * 0.4})`; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 4; i++) { const q = i * 1.57 + r.s * 3; ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(q) * R * f, sy + Math.sin(q) * R * GY * f); } ctx.stroke(); }
  // dây hồi máu cây non -> trùm
  if (st.boss && !st.boss.dead) { const [bx, by] = V.ts(st.boss.x, st.boss.z, 2.2); ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -t * 30;
    for (const m of mobs) if (m.tether && !m.dead) { const [x, y] = V.ts(m.x, m.z, 0.8); ctx.strokeStyle = "rgba(110,230,90,0.45)"; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo((x + bx) / 2, Math.min(y, by) - 40, bx, by); ctx.stroke(); }
    ctx.setLineDash([]); ctx.restore(); }
  // vòng báo Thiên Kiếp
  if (st.kiep) for (const k of st.kiep.marks) { const [sx, sy] = V.ts(k.x, k.z, 0), f = Math.min(1, k.t / 0.9);
    ctx.strokeStyle = "rgba(210,190,255,0.95)"; ctx.fillStyle = `rgba(170,140,255,${0.1 + f * 0.3})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(sx, sy, 1.8 * V.k, 1.8 * V.k * GY, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(sx, sy, 1.8 * V.k * f, 1.8 * V.k * GY * f, 0, 0, 7); ctx.fill(); }
  // bóng dài theo nguồn sáng (tướng, quái, cột, cây, mộ)
  if (!TOUCH) for (const m of mobs) if (!m.dead && onScr(m.x, m.z)) longShadow(m.x, m.z, m.def.sprite === "warrok" ? 2.2 * m.def.k : m.def.sprite === "treeman" ? 3.2 * m.def.k : 1.7, m.def.r);
  if (!hero.dead) longShadow(hero.x, hero.z, 1.8, 0.45);
  for (const d of map.decor) if (!d.light && !d.prop && onScr(d.x, d.z, 6)) longShadow(d.x, d.z, d.img.height / (d.res ?? 1) / PPM * (d.big ?? 1) * 0.8, d.r);
  // bóng
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  for (const m of mobs) if ((!m.dead || m.deadT < 1) && onScr(m.x, m.z, 2)) drawShadow(m.x, m.z, m.def.r * 1.1);
  if (!hero.dead) drawShadow(hero.x, hero.z, 0.5);
  // linh thạch
  for (const s of stones) { if (!onScr(s.x, s.z, 1)) continue; const [sx, sy] = V.ts(s.x, s.z, s.h + 0.25 + Math.sin(s.t * 4 + s.x) * 0.06), r = 0.13 * V.k;
    ctx.fillStyle = "rgba(120,230,255,0.25)"; ctx.beginPath(); ctx.arc(sx, sy, r * 2, 0, 7); ctx.fill();
    ctx.fillStyle = "#8ff0ff"; ctx.beginPath(); ctx.moveTo(sx, sy - r * 1.4); ctx.lineTo(sx + r, sy); ctx.lineTo(sx, sy + r * 1.4); ctx.lineTo(sx - r, sy); ctx.fill(); }
  // hạt Linh Khí: đốm tím trắng lơ lửng, cộng sáng
  if (orbs.length) { ctx.save(); ctx.globalCompositeOperation = "lighter"; const r = 0.34 * V.k;
    for (const o of orbs) { const [sx, sy] = V.ts(o.x, o.z, o.h + 0.35 + Math.sin(t * 3 + o.ph) * 0.07); if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
      ctx.globalAlpha = o.t > 30 && !o.pull ? Math.max(0, (35 - o.t) / 5) : 1; ctx.drawImage(ORB_IMG, sx - r, sy - r, r * 2, r * 2); }
    ctx.restore(); }
  // vật đứng theo chiều sâu
  drawList.length = 0;
  for (const m of mobs) if (!m.bl && (m.def.boss || onScr(m.x, m.z, 3))) drawList.push({ z: m.z - (m.dead ? 0.5 : 0), m });
  if (!hero.dead) drawList.push({ z: hero.z, hero: true });
  for (const d of map.decor) if (onScr(d.x, d.z, d.prop ? 14 : 6)) drawList.push({ z: d.z, d });
  EL?.drawBlasts(ctx, t);
  drawList.push({ z: 0, stele: true });
  for (const r of ROOTS) if (r.t >= 0) drawList.push({ z: r.z, fn: () => drawRoot(r) });
  for (const n of Fm.drawables()) drawList.push(n);
  for (const n of CT.drawables()) drawList.push(n);
  if (allies.length) for (const n of allyDrawables()) drawList.push(n);
  drawList.sort((a, b) => a.z - b.z);
  const k = V.k / PPM;
  for (const it of drawList) {
    if (it.fn) { it.fn(); continue; }
    if (it.m?.def.serpent) { drawSerpent(it.m, t); continue; }
    if (it.m) {
      const m = it.m, A = m.S.anims[m.anim], f = frameAt(A, m.at), [sx, sy] = V.ts(m.x, m.z, m.def.fly ? (m.def.flyH ?? 0.45) * (m.dead ? Math.max(0, 1 - m.deadT * 1.6) : 1) + Math.sin(t * 3 + m.id) * (m.def.flyH ? 0.22 : 0.12) : 0);
      if (m.def.flyH) { const [gx, gy] = V.ts(m.x, m.z, 0), R = m.def.r * 1.5 * V.k; ctx.fillStyle = `rgba(0,0,0,${0.28 * (m.dead ? Math.max(0, 1 - m.deadT) : 1)})`; ctx.beginPath(); ctx.ellipse(gx, gy, R, R * GY * 0.7, 0, 0, 7); ctx.fill(); }   // bóng rồng dưới đất
      if (sx < -150 || sx > W + 150 || sy < -250 || sy > H + 100) continue;
      const alpha = (m.state === "spawn" ? Math.min(1, m.spawnT / 0.6) : m.dead ? Math.max(0, 1 - Math.max(0, m.deadT - A.dur - 1) / 1.5) : 1) * (m.def.alpha ?? 1);
      if (m.ea) EL.drawUnder(ctx, m, sx, sy, t);
      if (!m.dead && m.frozen <= 0) drawMobRim(m, f, sx, sy, k * m.def.k, alpha);
      drawChar(ctx, m.S, m.anim, m.dir, f, sx, sy, k * m.def.k, { white: m.flash, alpha, tint: m.frozen > 0 ? "#9fdcff" : undefined, weapon: m.def.weapon });
      if (m.def.tint && !m.dead && m.frozen <= 0) { ctx.globalAlpha = (m.def.tintA ?? 0.25) * alpha; drawChar(ctx, m.S, m.anim, m.dir, f, sx, sy, k * m.def.k, { tint: m.def.tint }); ctx.globalAlpha = 1; }
      if (m.burnT > 0 && !m.dead) { ctx.globalAlpha = 0.3; drawChar(ctx, m.S, m.anim, m.dir, f, sx, sy, k * m.def.k, { tint: "#ff5a10" }); ctx.globalAlpha = 1; }
      if (m.mark > 0 && !m.dead) { const my = sy - (headH(m) + 0.35) * HY * V.k, r = 7 + Math.sin(t * 9) * 1.2; ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = Math.min(1, m.mark);
        ctx.strokeStyle = "#ff2a40"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, my, r, 0, 7); ctx.stroke(); ctx.fillStyle = "#ff5a6a"; ctx.beginPath(); ctx.moveTo(sx, my - r * 0.75); ctx.lineTo(sx + r * 0.45, my); ctx.lineTo(sx, my + r * 0.75); ctx.lineTo(sx - r * 0.45, my); ctx.fill(); ctx.restore(); }
      if (!m.dead && m.hp < m.maxHp) { const bw = m.def.r * 2.2 * V.k, hy = headH(m) * HY * V.k;
        ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(sx - bw / 2, sy - hy, bw, 4); ctx.fillStyle = m.def.elite ? "#ffc840" : m.def.slam ? "#ff9030" : "#e02030"; ctx.fillRect(sx - bw / 2, sy - hy, bw * Math.max(0, m.hp / m.maxHp), 4); }
      if (m.ea || m.def.hunter) EL.drawOver(ctx, m, sx, sy, t);
    } else if (it.hero) {
      for (const g of hero.ghosts) { const [gx, gy2] = V.ts(g.x, g.z, 0); drawChar(ctx, S_ONI, g.anim, g.dir, g.f, gx, gy2, k, { tint: "#ff2040", alpha: g.life * 2 }); }
      const A = S_ONI.anims[hero.anim], f = frameAt(A, hero.at), [sx, sy] = V.ts(hero.x, hero.z, 0);
      const buff = Fm.heroBuff?.();
      if (buff) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = ELEMS[buff].col; ctx.globalAlpha = 0.25 + Math.sin(t * 8) * 0.08; ctx.beginPath(); ctx.ellipse(sx, sy, 0.8 * V.k, 0.8 * V.k * GY, 0, 0, 7); ctx.fill(); ctx.restore(); }
      const AU = AURA[st.realm];
      if (AU.col) { ctx.save(); ctx.globalCompositeOperation = "lighter"; const R = (0.8 + st.realm * 0.28) * V.k * (1 + 0.06 * Math.sin(t * 2.6)), g = ctx.createRadialGradient(sx, sy, 0, sx, sy, R);
        g.addColorStop(0, `rgba(${AU.col},${0.16 + st.realm * 0.05})`); g.addColorStop(0.6, `rgba(${AU.col},${0.06 + st.realm * 0.02})`); g.addColorStop(1, `rgba(${AU.col},0)`); ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(sx, sy, R, R * GY, 0, 0, 7); ctx.fill();
        ctx.restore(); }
      if (hero.pcT > 0) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = Math.min(1, hero.pcT) * 0.55; ctx.strokeStyle = "#ff3050"; ctx.lineWidth = 3;
        for (let i = 0; i < 3; i++) { const q = t * 3 + i * 2.09; ctx.beginPath(); ctx.ellipse(sx, sy - 0.9 * HY * V.k, 0.9 * V.k, 1.2 * V.k * HY, 0, q, q + 1.4); ctx.stroke(); } ctx.restore(); }
      const SH = LX.S(S_ONI); LX.drawBack(ctx, SH, f, sx, sy, k, t);   // Lột Xác: pháp tướng / nguyên anh phía sau
      drawRim(S_ONI, hero.anim, hero.dir, f, sx, sy, k, 1, AURA[st.realm].rim ?? "#d6b56d", AURA[st.realm].glow ?? "#8064c9", 0.85, 0.9 + st.realm * 0.08);   // tướng: viền vàng cổ + quầng tím, sáng hơn quái
      drawChar(ctx, SH, hero.anim, hero.dir, f, sx, sy, k, { weapon: hero.weapon, white: hero.hurt > 0 ? hero.hurt * 0.8 : 0, alpha: hero.inv > 0 && !hero.act && Math.floor(t * 20) % 2 ? 0.55 : 1 });
      LX.drawFront(ctx, SH, f, sx, sy, k, t);
      drawTrail();
    } else if (it.d) {
      const d = it.d, [sx, sy] = V.ts(d.x, d.z, 0), sc = k * (d.big ?? 1);
      const q = sc / (d.res ?? 1); if (sx + d.img.width * q < -20 || sx - d.img.width * q > W + 20) continue;
      if (d.prop) map.drawProp(ctx, d, sx, sy, q, t); else ctx.drawImage(d.img, sx - d.ax * q, sy - d.ay * q, d.img.width * q, d.img.height * q);
      if (d.light) { ctx.save(); ctx.globalCompositeOperation = "lighter"; const g = ctx.createRadialGradient(sx, sy - 55 * sc, 0, sx, sy - 55 * sc, 40 * sc); g.addColorStop(0, "rgba(255,170,70,0.5)"); g.addColorStop(1, "rgba(255,120,40,0)"); ctx.fillStyle = g; ctx.fillRect(sx - 40 * sc, sy - 95 * sc, 80 * sc, 80 * sc); ctx.restore(); }
    } else if (it.stele) { const [sx, sy] = V.ts(0, 0, 0); drawStele(ctx, sx, sy, V.k, st.stele / st.steleMax, st.steleFlash, t); }
    else if (it.draw) it.draw(ctx, t);
  }
  for (const s of shots) s.kind === "moon" ? drawMoon(s) : s.kind === "kk" ? drawKK(s) : drawArc(s);
  for (const s of mshots) { const [sx, sy] = V.ts(s.x, s.z, 0.9), R = 0.22 * V.k, g = ctx.createRadialGradient(sx, sy, 0, sx, sy, R * 2.2);
    if (s.col === "moon") { g.addColorStop(0, "rgba(255,220,220,1)"); g.addColorStop(0.35, "rgba(255,30,60,0.9)"); g.addColorStop(1, "rgba(120,0,20,0)"); }
    else if (s.col === "fire") { g.addColorStop(0, "rgba(255,250,210,1)"); g.addColorStop(0.35, "rgba(255,130,30,0.95)"); g.addColorStop(1, "rgba(160,30,0,0)"); }
    else { g.addColorStop(0, "rgba(230,255,170,1)"); g.addColorStop(0.35, "rgba(110,220,40,0.9)"); g.addColorStop(1, "rgba(40,120,0,0)"); } ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, R * 2.2, 0, 7); ctx.fill(); }
  fx.drawAir(ctx);
  CT.drawAir(ctx, t);
  Fm.drawTop(ctx, t);
  map.drawSnow(ctx, t, W, H); map.weather?.draw(ctx, t, W, H);
  drawNight(t);
  drawAtmo(ctx, t, W, H, map.key, !!(st.boss && !st.boss.dead));
  if (st.phase !== "menu") drawMinimap(t);
  // con trỏ ngắm
  if (st.phase !== "menu") drawCursor(t);
  fx.drawScreen(ctx, W, H);
  LX.drawScreen(ctx, W, H);
}

// BẢN ĐỒ NHỎ (bãi ngang): dải dài trên cùng - bia trái, khe trời phải, ô xây, quái (đỏ), tướng (vàng), khung đang nhìn
function drawMinimap(t) {
  const w = TOUCH ? W * 0.34 : Math.min(560, W * 0.4), h = TOUCH ? 16 : 30, x0 = (W - w) / 2, y0 = TOUCH ? Math.round(84 * Math.min(1, H / 620)) : 80;   // điện thoại: nhỏ, sát dưới chữ đêm
  const mx = (x) => x0 + (x - X_MIN) / (X_MAX - X_MIN) * w, my = (z) => y0 + (z + HALF_H) / (HALF_H * 2) * h;
  ctx.save();
  ctx.fillStyle = "rgba(12,16,26,0.72)"; ctx.fillRect(x0 - 3, y0 - 3, w + 6, h + 6);
  ctx.fillStyle = "rgba(200,212,230,0.22)"; ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = "rgba(120,136,164,0.55)"; ctx.fillRect(mx(2.5), my(-LANE_Z), mx(X_MAX - 4) - mx(2.5), my(LANE_Z) - my(-LANE_Z));   // đường
  for (const s of map.slots) { ctx.fillStyle = s.tw ? TOWERS[s.tw.type].col : "rgba(60,66,80,0.9)"; const r = s.tw ? 2.5 : 1.5; ctx.fillRect(mx(s.x) - r, my(s.z) - r, r * 2, r * 2); }   // ô xây (màu = loại tháp)
  ctx.fillStyle = "#ff3a2a"; ctx.fillRect(mx(X_MAX - 3) - 1.5, y0, 3, h);   // khe trời
  ctx.fillStyle = "#e8c868"; ctx.fillRect(mx(0) - 3, my(0) - 4, 6, 8);   // bia
  ctx.fillStyle = "#ff5040"; for (const m of mobs) if (!m.dead && !m.def.passive) { const r = m.def.boss ? 3 : 1.4; ctx.fillRect(mx(m.x) - r, my(m.z) - r, r * 2, r * 2); }
  ctx.fillStyle = "#ffd860"; for (const m of mobs) if (!m.dead && m.def.passive) ctx.fillRect(mx(m.x) - 2, my(m.z) - 2, 4, 4);
  if (!hero.dead) { ctx.fillStyle = "#fff6c0"; ctx.beginPath(); ctx.arc(mx(hero.x), my(hero.z), 3.2, 0, 7); ctx.fill(); ctx.strokeStyle = "#000"; ctx.lineWidth = 1; ctx.stroke(); }
  const hw = W / 2 / V.k; ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 1; ctx.strokeRect(mx(V.camX - hw), y0 - 1, mx(V.camX + hw) - mx(V.camX - hw), h + 2);   // khung đang nhìn
  ctx.restore();
}

// con trỏ: ngoài trận = tâm ngắm đỏ; chế độ trận pháp = vòng màu hệ, rê trúng trận nhãn thì vòng hút sáng quanh cột đá
function drawCursor(t) {
  if (TOUCH) return;
  const x = mouse.x, y = mouse.y, cross = (col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7);
    ctx.moveTo(x - 15, y); ctx.lineTo(x - 5, y); ctx.moveTo(x + 5, y); ctx.lineTo(x + 15, y); ctx.moveTo(x, y - 15); ctx.lineTo(x, y - 5); ctx.moveTo(x, y + 5); ctx.lineTo(x, y + 15); ctx.stroke(); };
  if (!Fm.mode) { cross("rgba(0,0,0,0.8)", 4); cross("#ff5a4a", 2); ctx.fillStyle = "#ffd0c8"; ctx.fillRect(x - 1, y - 1, 2, 2); return; }
  const col = Fm.elemCol, n = Fm.hoverNode;
  if (n) { const [nx, ny] = V.ts(n.x, n.z), r = 26 + Math.sin(t * 8) * 3; ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(nx, ny, r, r * 0.55, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(nx, ny, r, r * 0.55, 0, 0, 7); ctx.stroke(); }
  ctx.strokeStyle = "rgba(0,0,0,0.85)"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 7); ctx.fill();
}

// ---------- giao diện ----------
const $ = (id) => document.getElementById(id);
let hudT = 0;
function updateHud(dt) {
  if ((hudT -= dt) > 0) return; hudT = 0.1;
  $("hp").style.width = (hero.hp / hero.maxHp * 100) + "%"; $("hpT").textContent = `${Math.ceil(hero.hp)} / ${hero.maxHp}`;
  $("bia").style.width = (st.stele / st.steleMax * 100) + "%"; $("biaT").textContent = `Trấn Thành Bia ${Math.ceil(st.stele)}`;
  $("stone").textContent = st.stone; $("kills").textContent = st.kills;
  const left = st.phase === "night" ? mobs.filter((m) => !m.dead).length + st.spawnQ.length : 0;
  $("phase").innerHTML = st.phase === "day" ? `☀ Nghỉ · đợt ${st.night + 1} sau <b>${Math.ceil(st.phaseT)}s</b> <small>(Enter: gọi sớm)</small>` : st.phase === "night" ? `⚔ Đợt ${st.night + 1}${ENDLESS() ? (st.night >= NIGHTS.length ? " · Vô tận" : " / " + NIGHTS.length) : " / " + NIGHTS.length} · <b>${Math.ceil(st.phaseT)}s</b> · còn ${left} quái` : "";
  TC?.update({ cd: { q: hero.cd.q / HERO.cd.q, e: hero.cd.e / HERO.cd.e, r: hero.cd.r / HERO.cd.r, f: (hero.cd.f ?? 0) / HERO.cd.f, dash: hero.cd.dash / HERO.cd.dash }, day: st.phase === "day" && !st.over, kiep: xpFull() && !st.kiep, playing: st.phase !== "menu" && !st.over && !st.choosing && !st.talking && !DAO?.isOpen && !document.querySelector(".ov.show") });
  for (const k of ["q", "e", "r", "f", "dash"]) { const el = $("sk_" + k); const f = (hero.cd[k] ?? 0) / HERO.cd[k]; el.style.setProperty("--cd", (f * 360) + "deg"); el.classList.toggle("ready", f <= 0); el.querySelector("i").textContent = f > 0 ? hero.cd[k].toFixed(1) : ""; }
  $("wpn").textContent = WEAPONS[hero.weapon].vi;
  $("name").firstChild.nodeValue = (st.realm ? FORMS[st.realm].vi + " " : "") + "Quỷ Cơ ";   // tên theo hình thái Lột Xác
  const need = needXp(), xp = Math.floor(st.xp ?? 0);
  $("realm").textContent = "· " + REALMS[st.realm].vi + " " + (need !== Infinity && st.sub === 2 && xp >= need ? "Viên Mãn" : SUBS[st.sub]);
  $("xp").style.width = (need === Infinity ? 100 : Math.min(100, xp / need * 100)) + "%";
  $("kiep").innerHTML = st.kiep ? `⚡ Thiên Kiếp ${st.kiep.n} / 9` : need === Infinity ? "Cảnh giới cao nhất của bản thử" : capped() ? `Viên Mãn · <small>bình cảnh: chương sau mới đột phá được ${REALMS[st.realm + 1].vi}</small>` : xpFull() ? `<b>⚡ Tu vi đầy · <span class="k">G</span> Độ Kiếp ngay</b> <small>hoặc chờ bình minh đột phá an toàn</small>` : `Tu vi ${xp} / ${need}`;
  const B = st.boss && !st.boss.dead ? st.boss : null; $("boss").style.display = B ? "block" : "none";
  if (B) $("bossHp").style.width = (B.hp / B.maxHp * 100) + "%";
  $("fmode").classList.toggle("on", Fm.mode);
  $("fhud").innerHTML = Fm.hudHtml();
  TT?.hud();
  if (perf.show) $("fps").textContent = `${perf.fps | 0} FPS · ${mobs.length} quái · ${fx.count} hạt`;
}

// ---------- vào trận ----------
// bảng Đạo Điểm: mở thì tạm dừng trận (Esc / K đóng)
function daoToggle() {
  if (DAO.isOpen) { DAO.close(); if (st.daoPause) { st.paused = false; st.daoPause = false; } return; }
  if (st.phase !== "menu" && !st.over && !st.paused) { st.paused = true; st.daoPause = true; keys.clear(); }
  DAO.open();
}
const perf = { show: false, fps: 60, acc: 0, n: 0 };
function input() {
  addEventListener("keydown", (e) => {
    if (e.repeat && !["KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) return;
    if (LX?.active || (LX?.busy && e.code === "Escape")) { LX.skip(); return; }
    if (DAO?.isOpen) { if (e.code === "KeyK" || e.code === "Escape") daoToggle(); return; }
    if (st.choosing || st.talking) return;
    if (e.code === "KeyK") { daoToggle(); return; }
    keys.add(e.code);
    if (e.code === "Space") { e.preventDefault(); dash(); }
    else if (e.code === "KeyQ") startAct("q");
    else if (e.code === "KeyE") startAct("e");
    else if (e.code === "KeyR") startAct("r");
    else if (e.code === "KeyF") huyetPhe();
    else if (e.code === "Tab") e.preventDefault();
    else if (e.code === "Digit1" || e.code === "Digit2" || e.code === "Digit3") Fm.pick(["hoa", "loi", "bang"][+e.code.slice(-1) - 1]);
    else if (e.code === "KeyG") startKiep();
    else if (e.code === "KeyC") TT?.open("canh");
    else if (e.code === "KeyT") { hero.weapon = hero.weapon === "dao" ? "kiem" : "dao"; banner(WEAPONS[hero.weapon].vi, hero.weapon === "dao" ? "chém nặng" : "chém nhanh, nhẹ hơn", 1.2); }
    else if (e.code === "Escape") { if (CT.isOpen()) CT.close(); else if (Fm.mode) Fm.toggle(); else if (st.phase !== "menu" && !st.over) { st.paused = !st.paused; $("pause").classList.toggle("show", st.paused); } }
    else if (e.code === "F3") { e.preventDefault(); perf.show = !perf.show; $("fps").style.display = perf.show ? "block" : "none"; }
    else if (e.code === "Enter") { if (st.phase === "day") st.phaseT = 0.01; else if (st.over && !st.talking) restart(STORY?.id); }
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  addEventListener("blur", () => keys.clear());
  cv.addEventListener("mousemove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; const w = V.tw(mouse.x, mouse.y); Fm.move(...w); if (st.phase !== "menu") CT.hover(mouse.x, mouse.y, ...w); });
  cv.addEventListener("mousedown", (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY; const [wx, wz] = V.tw(mouse.x, mouse.y); mouse.wx = wx; mouse.wz = wz;
    if (e.button === 0 && st.phase !== "menu" && !st.over && CT.click(mouse.x, mouse.y, wx, wz)) return;   // bấm ô xây / tháp -> bảng công trình
    if (Fm.mode) { Fm.down(wx, wz, e.button); return; }
    if (e.button === 0) { mouse.down = true; attackPress(); } else if (e.button === 2) startAct("e");
  });
  addEventListener("mouseup", (e) => { if (e.button === 0) mouse.down = false; if (Fm.mode) Fm.up(...V.tw(e.clientX, e.clientY)); });
  cv.addEventListener("contextmenu", (e) => e.preventDefault());
  if (TOUCH) {
    TC = initTouch({ tap: (x, y) => { if (st.phase === "menu" || st.over) return false; const [wx, wz] = V.tw(x, y); return CT.click(x, y, wx, wz); },   // chạm nhanh vào ô đá / tháp trong vùng cần gạt
      attack: (d) => { if (st.phase === "menu" || st.over || st.choosing || st.talking) return; mouse.down = d; if (d) { autoAim(); attackPress(); } },
      key: (code) => { if (code !== "Escape" && code !== "KeyK" && code !== "KeyC") autoAim(); dispatchEvent(new KeyboardEvent("keydown", { code })); setTimeout(() => dispatchEvent(new KeyboardEvent("keyup", { code })), 60); } });
    $("pause").addEventListener("click", () => dispatchEvent(new KeyboardEvent("keydown", { code: "Escape" })));   // chạm màn tạm dừng = chơi tiếp
    $("pause").querySelector("p").textContent = "Chạm để chơi tiếp";
  }
  if (!FIT) cv.addEventListener("wheel", (e) => { V.zoom = Math.max(0.65, Math.min(1.35, V.zoom * (e.deltaY > 0 ? 0.92 : 1.08))); resize(); }, { passive: true });
}

// Người cây: chiêu ra đúng khung trúng của động tác
function treeSkill(m) {
  log("TRÙM chiêu", m.skill);
  if (m.skill === "re") {   // hàng gai rễ lao về phía tướng + 3 gai quanh chỗ tướng đứng
    const ax = hero.x - m.x, az = hero.z - m.z, a = Math.hypot(ax, az) || 1, ux = ax / a, uz = az / a, L = Math.min(14, Math.max(8, a + 2));
    for (let i = 0, n = Math.round(L / 1.25); i < n; i++) ROOTS.push({ x: m.x + ux * (1.6 + i * 1.25), z: m.z + uz * (1.6 + i * 1.25), t: -0.55 - i * 0.07, hit: false, s: 0.8 + Math.random() * 0.4 });
    for (let i = 0; i < 3; i++) { const q = i * 2.1 + Math.random(); ROOTS.push({ x: hero.x + Math.cos(q) * 1.5, z: hero.z + Math.sin(q) * 1.5, t: -0.95, hit: false, s: 1 + Math.random() * 0.3 }); }
    fx.dust(m.x, m.z, 10, 1.6); fx.shake(6); sfx?.play("rock", { x: m.x, z: m.z });
  } else {                  // gọi cây non (tối đa 4 cây sống)
    const alive = mobs.filter((o) => o.def.sap && !o.dead).length, n = Math.min(2 + (st.night >= 4 ? 1 : 0), 4 - alive);
    for (let i = 0; i < n; i++) { const q = Math.random() * 6.28, r = 2.5 + Math.random() * 1.5, s = makeMob("sapling", m.x + Math.cos(q) * r, m.z + Math.sin(q) * r * 0.8);
      mobs.push(s); fx.rocks(s.x, s.z, 6, 0.4); fx.dust(s.x, s.z, 6, 0.6); }
    if (n) { fx.shake(8); sfx?.play("horn"); if (!st.sapTip) { st.sapTip = true; banner("Cổ Thụ gọi cây non!", "cây non nối dây hồi máu cho trùm - chém chúng trước", 2.6); } }
  }
}
function updateRoots(dt) {
  for (let i = ROOTS.length - 1; i >= 0; i--) {
    const r = ROOTS[i]; r.t += dt;
    if (r.t >= 0 && !r.hit) { r.hit = true; fx.rocks(r.x, r.z, 4, 0.35); fx.dust(r.x, r.z, 4, 0.5); fx.decalCrack(r.x, r.z, 0.9);
      if (!hero.dead && Math.hypot(hero.x - r.x, hero.z - r.z) < 0.95) hurtHero(24, r.x, r.z);
      if (Math.hypot(r.x, r.z) < 1.7) hurtStele(25); }
    if (r.t > 1.5) ROOTS.splice(i, 1);
  }
}
// gai rễ đứng: 3 mũi gỗ cong, trồi nhanh, giữ, rồi lún xuống
function drawRoot(r) {
  const up = r.t < 0.12 ? r.t / 0.12 : r.t > 1.1 ? Math.max(0, 1 - (r.t - 1.1) / 0.4) : 1, [sx, sy] = V.ts(r.x, r.z, 0), k = V.k * r.s * up;
  if (up <= 0) return;
  for (const [ox, hh, lean, w] of [[-0.22, 0.95, -0.25, 0.16], [0.2, 0.8, 0.3, 0.14], [0, 1.35, 0.05, 0.2]]) {
    const bx = sx + ox * V.k * r.s, tx = bx + lean * k * 0.6, ty = sy - hh * k * HY;
    const g = ctx.createLinearGradient(bx, sy, tx, ty); g.addColorStop(0, "#2a1a10"); g.addColorStop(0.6, "#5a3a20"); g.addColorStop(1, "#c8a070");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(bx - w * V.k * r.s, sy); ctx.quadraticCurveTo(bx - w * V.k * 0.3 + lean * k * 0.2, sy - hh * k * HY * 0.5, tx, ty);
    ctx.quadraticCurveTo(bx + w * V.k * 0.3 + lean * k * 0.3, sy - hh * k * HY * 0.45, bx + w * V.k * r.s, sy); ctx.fill();
    ctx.strokeStyle = "rgba(10,5,2,0.7)"; ctx.lineWidth = 1; ctx.stroke();
  }
}

// trận nhãn bị Phá Trận Ma đánh: hết "máu" thì cắt mọi đường trận nối vào (không hoàn linh thạch), trận nhãn hồi lại để dựng tiếp
function hitNode(n, v, m) {
  if (n.type) { if (CT.hitTower(n, v) && m) m.node = null; return; }   // công trình
  n.hp = (n.hp ?? 120) - v; fx.sparks(n.x, n.z, 1.2, 8, "#c0a0ff", 5); fx.shake(3); sfx?.play("rock", { x: n.x, z: n.z });
  if (n.hp <= 0) { n.hp = 120; const c = Fm.breakLinesAt(n); fx.wave(n.x, n.z, 2.5, "160,90,255", 0.5, 0.6); fx.rocks(n.x, n.z, 10, 0.7); fx.decalCrack(n.x, n.z, 1.8);
    if (c) { banner("Trận nhãn bị phá!", `mất ${c} đường trận`, 2); log("PHÁ TRẬN", c, "đường"); } if (m) m.node = null; }
}
// Thiên Tượng Linh Mạch Đứt: gỡ n trận nhãn vòng ngoài (chưa có đường trận nào nên an toàn), để lại vết nứt + đá vụn
function breakNodes(n) {
  const outer = Fm.nodes.filter((q) => q.ring === 1).sort(() => Math.random() - 0.5).slice(0, n);
  for (const q of outer) { Fm.nodes.splice(Fm.nodes.indexOf(q), 1); fx.decalCrack(q.x, q.z, 2.4); fx.decalScorch(q.x, q.z, 1.4); fx.rocks(q.x, q.z, 10, 0.6); }
}

const ORB_IMG = (() => { const c = document.createElement("canvas"); c.width = c.height = 48; const g = c.getContext("2d"), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.15, "rgba(235,220,255,0.95)"); gr.addColorStop(0.4, "rgba(170,130,255,0.45)"); gr.addColorStop(1, "rgba(120,80,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 48, 48); return c; })();
const XPX = +flag("xpx", 1) || 1;   // thử: nhân tu vi
// thử: #ngo=song_kiem:3,van_kiem:1 -> gán sẵn thẻ Ngộ Đạo
for (const kv of (/[#&]ngo=([\w:,]+)/.exec(HASH)?.[1] ?? "").split(",").filter(Boolean)) { const [k, v] = kv.split(":"); st.ngo[k] = +v || 1; st.ngoN = 1; }
if (flag("canhgioi")) { st.realm = Math.min(4, +flag("canhgioi")); TRAIL_L = 0.2 * (1 + 0.12 * st.realm); }
// hook trận pháp cho Ngộ Đạo
st.onPoly = () => healStele(lvArr("dia_mach", [25, 45, 70]), "khép vùng trận");
// Trấn Hồn Lôi Văn: dựng xong đường trận -> tia linh lực đánh quái gần, choáng
st.onLine = (a, b) => {
  const l = ngoLv(st, "tran_hon"); if (!l) return;
  const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2, n = [5, 8][l - 1], stun = [1, 1.5][l - 1];
  const tg = near(cx, cz, 8, []).filter((m) => !m.dead && !m.def.passive).sort((p, q) => Math.hypot(p.x - cx, p.z - cz) - Math.hypot(q.x - cx, q.z - cz)).slice(0, n);
  for (const m of tg) { fx.bolt(cx, cz, 1.2, m.x, m.z, 0.8, "#e8dcff", 0.3, 3); damage(m, 30 * (st.power ?? 1), { canCrit: false, elem: "loi", stun, src: "tran" }); }
  fx.ring(cx, cz, 2, "rgba(220,200,255,", 0.4, 5); if (tg.length) { sfx?.play("thunder", { x: cx, z: cz }); fx.num(cx, cz, "Trấn Hồn", "#d8c8ff", true, 1.6); }
};
// Cửu Cung Trấn Ma Trận: mỗi 1,2 s mỗi vùng trận phóng kiếm khí vào quái bên trong; quái trong vùng chậm 30%
// ---------- CHẾ ĐỘ TRUYỆN ----------
// đồng môn đứng gác (chương 2): đứng ở chỗ gác, quái tới gần 4,5 m thì chạy ra chém; bị bầy quái vây thì mất máu, gục tới sáng hôm sau
const allies = [];
function makeAllies(list) { allies.length = 0; for (const a of list ?? []) allies.push({ ...a, px: a.x, pz: a.z, hp: 0, maxHp: 0, dir: 0, anim: "dung", at: 0, atk: 0, cd: 0, down: false, hurt: 0 }); reviveAllies(); }
function reviveAllies() { for (const a of allies) { a.maxHp = 260 + st.realm * 70; a.hp = a.maxHp; a.down = false; a.x = a.px; a.z = a.pz; } }
function updateAllies(dt) {
  for (const a of allies) {
    a.hurt = Math.max(0, a.hurt - dt * 4); if (a.down) continue;
    // bị quái sát người đánh (liên tục, nhẹ hơn đánh tướng)
    for (const m of near(a.x, a.z, 1.15, [])) if (!m.dead && m.state !== "spawn" && !m.def.passive) { a.hp -= m.def.dmg * 0.5 * mobDmg() * dt; a.hurt = 1; }
    if (a.hp <= 0) { a.down = true; a.hp = 0; a.anim = "dung"; banner(`${a.vi} gục ngã!`, "sáng mai mới đứng dậy được", 1.8); fx.blood(a.x, a.z, 20); log("ĐỒNG MÔN gục", a.vi); continue; }
    let best = null, bd = 4.5; for (const m of near(a.px, a.pz, 4.5, [])) { if (m.dead || m.def.fly || m.def.passive) continue; const d = Math.hypot(m.x - a.x, m.z - a.z); if (d < bd) { bd = d; best = m; } }
    a.cd -= dt;
    if (a.atk > 0) { a.atk -= dt; a.at += dt * 1.7; if (!a.hitDone && a.atk < a.atk0 * 0.55) { a.hitDone = true; const [fx0, fz0] = DIR_VEC[a.dir];
        for (const m of near(a.x + fx0 * 0.9, a.z + fz0 * 0.9, 1.6, [])) if (!m.dead) damage(m, 16 * (1 + 0.3 * st.realm), { canCrit: false, kb: 2, fromX: a.x, fromZ: a.z, src: "ally" });
        sfx?.play("swish", { x: a.x, z: a.z }); } continue; }
    if (best && bd > 1.5) { const dx = best.x - a.x, dz = best.z - a.z; a.x += dx / bd * 3.6 * dt; a.z += dz / bd * 3.6 * dt; a.dir = dirOf(dx, dz); if (a.anim !== "chay") { a.anim = "chay"; a.at = 0; } a.at += dt; }
    else if (best && a.cd <= 0) { a.dir = dirOf(best.x - a.x, best.z - a.z); a.anim = "chem1"; a.at = 0; a.atk = a.atk0 = S_ONI.anims.chem1.dur / 1.7; a.hitDone = false; a.cd = 1.1; }
    else if (!best) { const hx = a.px - a.x, hz = a.pz - a.z, hd = Math.hypot(hx, hz);
      if (hd > 0.3) { a.x += hx / hd * 3 * dt; a.z += hz / hd * 3 * dt; a.dir = dirOf(hx, hz); if (a.anim !== "chay") { a.anim = "chay"; a.at = 0; } a.at += dt; }
      else { if (a.anim !== "dung") { a.anim = "dung"; a.at = 0; } a.dir = 0; a.at += dt; a.hp = Math.min(a.maxHp, a.hp + 4 * dt); } }
    else { if (a.anim !== "dung") { a.anim = "dung"; a.at = 0; } a.at += dt; }
  }
}
function allyDrawables() {
  const k = V.k / PPM;
  return allies.map((a) => ({ z: a.z, draw: (ctx) => {
    const A = S_ONI.anims[a.anim], f = frameAt(A, a.at), [sx, sy] = V.ts(a.x, a.z, 0), al = a.down ? 0.45 : 1;
    drawChar(ctx, S_ONI, a.anim, a.dir, f, sx, sy, k * 0.92, { alpha: al, weapon: "kiem", white: a.hurt * 0.4 });
    ctx.globalAlpha = 0.42 * al; drawChar(ctx, S_ONI, a.anim, a.dir, f, sx, sy, k * 0.92, { tint: a.down ? "#404040" : a.tint }); ctx.globalAlpha = 1;
    const hy = 2.0 * HY * V.k, bw = 0.9 * V.k;
    ctx.font = "bold 11px serif"; ctx.textAlign = "center"; ctx.fillStyle = a.down ? "#8a8a8a" : a.tint; ctx.fillText(a.vi, sx, sy - hy - 6);
    if (!a.down) { ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(sx - bw / 2, sy - hy, bw, 4); ctx.fillStyle = "#50d070"; ctx.fillRect(sx - bw / 2, sy - hy, bw * a.hp / a.maxHp, 4); }
  } }));
}
// trận nhãn mở dần (chương 1): "3" = 3 trận nhãn trong, "6" = cả vòng trong, "all" = cả 14
const hiddenNodes = [];
function setNodes(mode) {
  const keep = (n) => mode === "all" || (n.ring === 0 && (mode === "6" || n.id % 2 === 0));
  for (const n of [...hiddenNodes]) if (keep(n)) { hiddenNodes.splice(hiddenNodes.indexOf(n), 1); Fm.nodes.push(n); fx.ring(n.x, n.z, 1.6, "rgba(255,230,160,", 0.6, 5); fx.sparks(n.x, n.z, 0.6, 10, "#ffe0a0", 4); }
  for (const n of [...Fm.nodes]) if (!keep(n)) { Fm.nodes.splice(Fm.nodes.indexOf(n), 1); hiddenNodes.push(n); }
  Fm.nodes.sort((a, b) => a.id - b.id);
}
// cảnh giới giữ qua ván: vào chương với cảnh giới đã đạt (ít nhất minRealm của chương), mỗi cảnh giới kế thừa cho chọn 1 ngọc giản
// Đạo Điểm: mốc lần đầu -> báo "+N Đạo Điểm (K)" · áp chỉ số gốc (máu tướng, máu bia) theo chênh lệch để cộng điểm giữa trận cũng ăn ngay
function daoPoint(kind, key, why, n = 1) {
  if (BOT && !flag("daobot")) return;
  // 09/12: tiểu cảnh + đợt vô tận cho điểm MỖI VÁN (không chỉ lần đầu); chương thắng / trùm vẫn chỉ lần đầu
  const first = kind !== "wave" && daoGain(daoMode(), kind, key);
  if (!first) { if (kind !== "sub" && kind !== "wave") return; daoAdd(daoMode(), n); }
  fx.num(hero.x, hero.z, `+${n} Đạo Điểm`, "#7dffa8", true, 3);
  setTimeout(() => banner(`☯ +${n} Đạo Điểm`, `${why}${first ? " lần đầu" : ""} · bấm K để cộng`, 2.2), LX?.busy ? 6200 : 900);   // đang Lột Xác: báo sau thẻ tên
  log("ĐẠO ĐIỂM +", n, kind, key);
}
const daoApplied = { hp: 1, stele: 1 };
function applyDao(first = false) {
  DM = daoMods(daoLoad(daoMode()));
  const kh = DM.maxHp / daoApplied.hp, ks = DM.stele / daoApplied.stele;
  if (kh !== 1) { hero.maxHp = Math.round(hero.maxHp * kh); hero.hp = Math.min(hero.maxHp, Math.round(hero.hp * kh)); daoApplied.hp = DM.maxHp; }
  if (ks !== 1) { st.steleMax = Math.round(st.steleMax * ks); st.stele = Math.min(st.steleMax, Math.round(st.stele * ks)); daoApplied.stele = DM.stele; }
  if (first) { st.stone += DM.stone; st.reroll += DM.reroll; }
  DAO?.hud();
}
function applyRealm(R, sub) {
  st.realm = R; st.sub = sub; st.xp = 0; TRAIL_L = 0.2 * (1 + 0.12 * R);
  hero.maxHp += 35 * R; hero.hp = hero.maxHp; st.power = Math.pow(1.12, R);
  for (let i = 1; i <= R; i++) ngoBreak(true, `Kế thừa · ${REALMS[i].vi}`);
  TH?.sync();
}
// lời thoại của chương: chờ đọc xong mới chạy tiếp (game đứng yên)
function storyTalk(lines, then = () => {}) {
  if (!STORY || !lines?.length) { then(); return; }
  st.talking = true; bot.talk = showTalk(lines, () => { st.talking = false; bot.talk = null; then(); });
}
function updateCuuCung(dt) {
  if (!ngoLv(st, "cuu_cung") || !Fm.polys.length || st.phase !== "night") return;
  st.ccT = (st.ccT ?? 0) - dt; st.ccS = (st.ccS ?? 0) - dt;
  if (st.ccS <= 0) { st.ccS = 0.2; for (const m of mobs) if (!m.dead && Fm.inZone(m.x, m.z)) { m.slow = Math.max(m.slow, 0.3); m.slowT = Math.max(m.slowT, 0.3); } }
  if (st.ccT > 0) return; st.ccT = 1.2;
  for (const P of Fm.polys.slice(0, 8)) {
    const ins = near(P.cx, P.cz, P.R + 0.5, []).filter((m) => !m.dead && Fm.zoneOf(m.x, m.z) === P).slice(0, 3);
    for (const m of ins) { const dx = m.x - P.cx, dz = m.z - P.cz, d = Math.hypot(dx, dz) || 1; kiemKhi(P.cx - dx / d * 0.6, P.cz - dz / d * 0.6, dx / d, dz / d, 0.55, false, { quiet: true, max: d + 3 }); }
    if (ins.length) { fx.ring(P.cx, P.cz, 1.2, "rgba(255,226,150,", 0.35, 4); }
  }
}

// ---------- PHÒNG XEM CHIÊU (#xem=1) ----------
//   tướng đứng ở XHOME, quái bia xếp phía trước (hướng +x); mỗi lần bấm nút: tướng về chỗ cũ, quay về bầy quái rồi ra đòn
const XHOME = [-5, 5.5], XAIM = [-1.2, 5.5];
const xem = { rep: flag("do"), wait: 0, combo: 0, last: null, n: 0, fr: 0, fps: 30 };
function xemDummy(type, x, z) { const m = makeMob(type, x, z); m.home = [x, z]; m.hp = m.maxHp = type === "warrok" ? 600 : 120; m.state = "move"; mobs.push(m); return m; }
function xemReset() {
  mobs.length = 0; shots.length = 0; hero.act = null; hero.queued = null; hero.x = XHOME[0]; hero.z = XHOME[1];
  for (const [dx, dz] of [[2.6, -1.3], [2.9, 0], [2.6, 1.3], [4.2, -2.1], [4.4, 0.8], [4.0, 2.2], [5.6, -0.9], [5.8, 1.5]]) xemDummy("zombie", XHOME[0] + dx, XHOME[1] + dz);
  xemDummy("warrok", XHOME[0] + 7.4, XHOME[1] + 0.2);
}
function xemDo(k) {
  if (hero.dead) return;
  hero.x = XHOME[0]; hero.z = XHOME[1]; hero.act = null; hero.queued = null; hero.comboT = 0; hero.trail.length = 0;
  const [sx, sy] = V.ts(XAIM[0], XAIM[1], 0); mouse.x = sx - fx.sx; mouse.y = sy - fx.sy; mouse.wx = XAIM[0]; mouse.wz = XAIM[1];
  if (k === "combo") { xem.combo = 1; attackPress(); }
  else if (k === "dash") { xem.combo = 0; hero.face = [1, 0]; dash(); }
  else { xem.combo = 0; startAct(k); }
  xem.last = k; xem.n++; xem.fr = 0;
}
function updateXem(dt) {
  if (hero.act) xem.fps = hero.act.A.fps * hero.act.a.speed * WEAPONS[hero.weapon].spd * (st.atkSpd ?? 1);
  xem.fr += dt * xem.fps;   // khung tính từ lúc ra đòn (giống khung của động tác)
  if (xem.combo) { if (hero.act?.kind === "chem3") xem.combo = 2; if (!hero.act && xem.combo === 2) xem.combo = 0; else if (xem.combo) attackPress(); }
  if (xem.rep && !hero.act && !xem.combo && hero.dashT <= 0) { if ((xem.wait -= dt) <= 0) { xem.wait = 0.9; xemDo(xem.rep); } }
}
function startXem() {
  $("menu").classList.add("hide"); st.phase = "xem"; st.xemNight = flag("dem") === "1"; st.slowmo = +flag("cham", 1) || 1; V.zoom = +flag("zoom", 1.25) || 1.25; resize(); xemReset();
  V.camX = XHOME[0] + 2.5; V.camZ = XHOME[1];
  const P = document.createElement("div"); P.id = "xemP";
  P.innerHTML = `<style>#xemP{position:fixed;right:12px;top:150px;z-index:50;width:214px;padding:10px;border:1px solid #3a3c42;border-radius:10px;background:#0d0e12e0;font-size:12px;color:#d8dde0;cursor:default}
#xemP b{display:block;margin:6px 0 4px;color:#d6b56d;font:700 12px sans-serif}#xemP button{font:600 12px sans-serif;letter-spacing:0;padding:5px 7px;margin:2px;border-radius:6px;border-color:#5a3a30;background:#2a1a18}
#xemP button.on{background:#d65a36;color:#140806;border-color:#ffb08a}#xemP small{display:block;margin-top:6px;opacity:.65;line-height:1.4}</style>
<div style="font:700 14px serif;color:#e8ecef">Phòng xem chiêu</div>
<b>Ra đòn (bấm lại lần nữa = tự lặp)</b><div id="xemK"></div>
<b>Tốc độ</b><div id="xemS"></div>
<b>Khác</b><div><button id="xemW">Đổi vũ khí</button><button id="xemN">Ngày / đêm</button><button id="xemR">Đặt lại quái</button><button id="xemF">Hình thái: Quỷ Cơ</button></div>
<small>Bấm 1 lần: ra đòn 1 lần. Bấm tiếp nút đó: tự lặp (nút sáng cam), bấm nữa thì thôi. Vẫn chơi được bằng chuột / phím như trong trận. Lăn chuột để phóng to.</small>`;
  document.body.appendChild(P);
  const K = [["chem1", "Chém 1"], ["chem2", "Chém 2"], ["chem3", "Chém 3"], ["combo", "Combo 3"], ["q", "Q Phi Trảm"], ["e", "E Huyết Nguyệt"], ["r", "R Giáng Thế"], ["dash", "Lướt"]];
  const kb = $("xemK"), sb = $("xemS"), mark = () => { for (const b of kb.children) b.classList.toggle("on", b.dataset.k === xem.rep); for (const b of sb.children) b.classList.toggle("on", +b.dataset.s === st.slowmo); };
  for (const [k, vi] of K) { const b = document.createElement("button"); b.textContent = vi; b.dataset.k = k; kb.appendChild(b);
    b.onclick = () => { if (xem.rep === k) xem.rep = null; else if (xem.last === k && !xem.rep) xem.rep = k; else { xem.rep = null; xemDo(k); } mark(); }; }
  for (const s of [1, 0.5, 0.25, 0.1]) { const b = document.createElement("button"); b.textContent = "×" + s; b.dataset.s = s; sb.appendChild(b); b.onclick = () => { st.slowmo = s; mark(); }; }
  $("xemW").onclick = () => { hero.weapon = hero.weapon === "dao" ? "kiem" : "dao"; banner(WEAPONS[hero.weapon].vi, "", 1); };
  $("xemN").onclick = () => { st.xemNight = !st.xemNight; };
  $("xemR").onclick = xemReset;
  $("xemF").onclick = () => { st.realm = ((st.realm ?? 0) + 1) % FORMS.length; TH.sync(); $("xemF").textContent = "Hình thái: " + FORMS[st.realm].vi; const ev = TH.announce(); banner(FORMS[st.realm].vi, ev, 2.5); };
  P.addEventListener("mousedown", (e) => e.stopPropagation());
  mark(); log("PHÒNG XEM CHIÊU", "lặp", xem.rep, "chậm", st.slowmo);
}

// ---------- tự chơi (thử ngầm) ----------
const bot = { move: [0, 0], t: 0, built: 0 };
function botThink(dt) {
  bot.t -= dt;
  // giữ quanh bia: ưu tiên quái trong 12 m quanh bia (bot cũ đuổi ra tận mép bãi, bỏ bia trống)
  let best = null, bd = 1e9; for (const m of mobs) if (!m.dead && !m.def.passive && !(flag("botgiu") && m.x > (+flag("hx") || 0) + 12)) { const d = Math.hypot(m.x - hero.x, m.z - hero.z) + (Math.hypot(m.x, m.z) > 12 ? 30 : 0); if (d < bd) { bd = d; best = m; } }
  if (best) bd = Math.hypot(best.x - hero.x, best.z - hero.z);
  if (st.phase === "day" && bot.built < 6) { if (bot.t <= 0) { bot.t = 0.4; bot.built += CT.botBuild() ? 1 : 3; } bot.move = [0, 0]; return; }
  if (st.phase === "day" && bot.t <= 0) { st.phaseT = 0.01; }
  if (!best) { const hx = +flag("hx") || 0, d = Math.hypot(hero.x - hx, hero.z - 3); bot.move = d > 1 ? [hx - hero.x, 3 - hero.z] : [0, 0]; return; }
  mouse.wx = best.x; mouse.wz = best.z;
  if (bd > 2.2) bot.move = [best.x - hero.x, best.z - hero.z]; else { bot.move = [0, 0]; attackPress(); }
  if (bd < 3 && hero.cd.r <= 0 && near(hero.x, hero.z, 4.5, _near).length >= 5) startAct("r");
  else if (bd < 8 && bd > 3 && hero.cd.q <= 0) startAct("q");
  else if (bd < 12 && hero.cd.e <= 0) startAct("e");
  if (hero.hp < hero.maxHp * 0.3 && hero.cd.dash <= 0) dash();
  if (hero.hp < hero.maxHp * 0.65 && !(hero.cd.f > 0) && near(hero.x, hero.z, 4, _near).length >= 3) huyetPhe();
  if (st.phase === "night" && xpFull() && hero.hp > hero.maxHp * 0.6) startKiep();
}

let last = performance.now(), probeT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  perf.acc += dt; perf.n++; if (perf.acc >= 0.5) { perf.fps = perf.n / perf.acc; perf.acc = 0; perf.n = 0; }
  st.time += dt;
  if (st.phase !== "menu" && !st.paused) {
    if (st.hitstop > 0) { st.hitstop -= dt; dt = 0; }
    const slow = Fm.mode && st.phase === "night" ? 0.3 : 1;
    if (LX.busy && !st.choosing && !st.talking) LX.update(dt);
    if (st.btT > 0 && !XEM && !st.talking && !LX.busy) { st.btT -= dt; if (st.btT <= 0) openNgo(); }
    const gdt = dt * slow * st.slowmo * LX.scale; st.gdt = gdt;
    if (st.talking) { if (BOT && bot.talk && (bot.tw = (bot.tw ?? 0) + dt) > 0.15) { bot.tw = 0; bot.talk(); } }
    else if (st.choosing) { if (BOT && bot.pick && (bot.cw = (bot.cw ?? 0) + dt) > (+flag("botcho", 0) || 0)) { bot.cw = 0; bot.pick(0); } }
    else if (!st.over) {
      if (BOT) botThink(gdt);
      const [wx, wz] = V.tw(mouse.x, mouse.y); if (!BOT) { if (TOUCH) autoAim(); else { mouse.wx = wx; mouse.wz = wz; } }
      if (XEM) updateXem(gdt);
      updateHero(gdt); daoTick(gdt); TH.tick(gdt); updateMobs(gdt); CT.update(gdt); updateShots(gdt); updateMShots(gdt); updateStones(gdt); Fm.update(gdt, st.special?.id === "hon" ? mobs.filter((m) => !m.def.fly) : mobs); updateKiep(gdt); updateRoots(gdt); updateOrbs(gdt); updateCuuCung(gdt); if (allies.length) updateAllies(gdt); updateShells(gdt);
      if (st.sealFlash > 0) st.sealFlash = Math.max(0, st.sealFlash - gdt * 0.5);
      if (AURA[st.realm].mote && !hero.dead && Math.random() < gdt * (2 + st.realm * 2)) fx.embers(hero.x + (Math.random() - 0.5) * 0.8, hero.z + (Math.random() - 0.5) * 0.5, 1, AURA[st.realm].mote, 0.6); updatePhase(gdt);
    } else updateMobs(gdt * 0.3);
    for (let i = hero.ghosts.length - 1; i >= 0; i--) if ((hero.ghosts[i].life -= gdt) <= 0) hero.ghosts.splice(i, 1);
    st.steleFlash = Math.max(0, st.steleFlash - dt * 5);
    fx.update(gdt);
    sfx?.update(dt, { battle: st.phase === "night" ? Math.min(1, mobs.length / 40) : 0 });
    // máy quay theo tướng
    const tx = flag("cam") ? +flag("cam") : hero.dead ? 0 : hero.x, tz = flag("cam") ? 0 : hero.dead ? 0 : hero.z;   // #cam=x: thử - ghim máy quay
    V.camX += (tx - V.camX) * Math.min(1, dt * 8); V.camZ += (tz - V.camZ) * Math.min(1, dt * 8);
    const hw = W / 2 / V.k, hh = H / 2 / (V.k * GY);
    V.camX = Math.max(X_MIN + hw - 2, Math.min(X_MAX - hw + 2, V.camX)); V.camZ = Math.max(-HALF_H + hh - 5, Math.min(HALF_H - hh + 3, V.camZ));
    if (hw * 2 > X_MAX - X_MIN + 4) V.camX = (X_MIN + X_MAX) / 2; if (hh * 2 > HALF_H * 2 + 8) V.camZ = 0;
    if (FIT && V.zoom === 1) V.camZ = FIT_CZ;   // điện thoại: cả chiều sâu bãi luôn trong màn, máy quay chỉ chạy ngang
    updateHud(dt);
    if (BOT && (probeT -= dt) <= 0) { probeT = 5; log("trận", st.phase, "đêm", st.night + 1, "fps", perf.fps.toFixed(0), "quái", mobs.filter((m) => !m.dead).length, "diệt", st.kills, "máu", Math.ceil(hero.hp), "bia", Math.ceil(st.stele), "linh thạch", st.stone, "đường trận", Fm.lines.length, "vùng", Fm.polys.length, "phản ứng", st.reactions ?? 0, "| act", hero.act?.kind, hero.act ? (hero.act.t * hero.act.A.fps).toFixed(1) : "", "swing", st.dbgSwing ?? 0, "dmg", st.dbgDmg ?? 0, "tháp", CT.list.length, "diệt nhờ tháp", st.ctKills ?? 0, "pos", hero.x.toFixed(1), hero.z.toFixed(1), "gần3m", near(hero.x, hero.z, 3, []).length, "grid", grid.size, "gần nhất", Math.min(...mobs.filter((m) => !m.dead).map((m) => Math.hypot(m.x - hero.x, m.z - hero.z))).toFixed(1)); }
  }
  if (st.phase !== "menu") render(st.time);
  // #shot=10,25,40: chụp màn hình lúc 10 s, 25 s... in ra console (thử ngầm)
  if (SHOTS.length && st.time >= SHOTS[0]) snap("shot_" + SHOTS.shift());
  // #xem=1&do=r&khung=8,9,11: chụp khi đòn đầu tiên tới khung 8, 9, 11 (đếm tiếp sau khi đòn xong để thấy hiệu ứng tan)
  if (XEM && SHOTF.length && xem.n === 1 && xem.fr >= SHOTF[0]) snap(`${xem.last}_${hero.weapon}_k${String(SHOTF.shift()).padStart(2, "0")}`);
}
const SHOTS = (/[#&]shot=([\d.,]+)/.exec(HASH)?.[1] ?? "").split(",").filter(Boolean).map(Number);
const SHOTF = (/[#&]khung=([\d.,]+)/.exec(HASH)?.[1] ?? "").split(",").filter(Boolean).map(Number);
function snap(name) { const d = cv.toDataURL("image/jpeg", 0.85).split(",")[1], n = Math.ceil(d.length / 30000); for (let i = 0; i < n; i++) console.log(`SNAP ${name}.jpg ${i} ${n} ${d.slice(i * 30000, (i + 1) * 30000)}`); log("CHỤP", name); }

async function boot() {
  const bar = $("loadbar"), prog = [0, 0, 0, 0], up = () => { const p = (prog[0] + prog[1] + prog[2] + prog[3]) / 4; bar.style.width = (p * 100) + "%"; $("loadT").textContent = `Đang tải ảnh động ${Math.round(p * 100)}%`; };
  [S_ONI, S_ZOM, S_WAR, S_TREE] = await Promise.all([loadChar("oni", (p) => { prog[0] = p; up(); }), loadChar("zombiegirl", (p) => { prog[1] = p; up(); }), loadChar("warrok", (p) => { prog[2] = p; up(); }), loadChar("treeman", (p) => { prog[3] = p; up(); })]);
  CANH = await loadCanh();
  [S_LK, S_LD, S_CT, S_RC, S_RX, S_RQ] = await Promise.all(["linhkiem", "linhden", "cungthu", "rongcon", "rongxanh", "rongquy"].map((n) => loadChar(n)));
  { // rồng: chỉ có ảnh bay (+ gầm) -> đánh / trúng đòn = 1 đoạn ngắn của vòng bay (không thì rồng con 3,3 s mới xong 1 đòn)
    const cut = (b, sec, hit) => { const n = Math.max(2, Math.min(b.frames, Math.round(sec * b.fps))); return { ...b, loop: false, frames: n, dur: (n - 1) / b.fps, hit: hit ? Math.floor(n * hit) : null }; };
    const fly = (S, atk) => { const b = S.anims.bay; return { ...S, anims: { ...S.anims, dung: b, di: b, chay: b, danh: S.anims[atk] ?? cut(b, 1, 0.55), trung_don: cut(b, 0.4), chet: b } }; };
    S_MOB = { linhden: { ...S_LD, anims: { ...S_LD.anims, danh: S_LD.anims.chem1 } }, cungthu: { ...S_CT, anims: { ...S_CT.anims, di: S_CT.anims.chay, danh: { ...S_CT.anims.ban, hit: 8 } } },
      rongcon: fly(S_RC), rongxanh: fly(S_RX, "gam"), rongquy: fly(S_RQ) }; }
  S_ONI_MOB = { ...S_ONI, anims: { ...S_ONI.anims, danh: S_ONI.anims.chem1, trung_don: S_ONI.anims.dung, chet: S_ONI.anims.dung } };   // Quỷ Cơ thiếu động tác trúng đòn / chết -> mượn
  const tCh = CHAPTERS.find((c) => c.id === +flag("truyen"));   // 05/12: Truyện mở lại trên bãi ngang
  const tiep = flag("tiep") && !tCh ? loadVan() : null;   // tiếp tục ván Tự do: trang tải lại với đúng vùng
  if (!tCh) { REG0 = REGIONS[tiep?.st?.reg0 ?? flag("tudo")] ? tiep?.st?.reg0 ?? flag("tudo") : "lang"; REG = regionAt(REG0, tiep ? tiep.st.night ?? 0 : (+flag("night", 1) || 1) - 1); }
  map = tCh || flag("vung") ? createMap(V, 7 + (tCh?.id ?? 0) * 11, THEMES[flag("vung") ?? tCh?.theme] ?? THEMES.lang, CANH) : REG === REGIONS.lang ? createMap(V, 7, THEMES.lang, CANH) : createMap(V, 7 + ORDER_SEED(REG) * 13, THEMES[REG.theme], CANH); fx = createFx(V, map.ground); fx.dustCol = DUST[map.key] ?? fx.dustCol;   // #vung=hem để xem cảnh riêng
  try { sfx = createBattleSound({ listener: () => ({ x: hero.x, z: hero.z, dist: 18, rx: 1, rz: 0 }) }); sfx.mount?.($("sound")); } catch (e) { log("không có âm thanh", e.message); sfx = null; }
  LX = initLotXac({ V, fx, sfx: { play: (...a) => sfx?.play(...a) }, st, hero, near, damage, log, getZoom: () => V.zoom, setZoom: (z) => { V.zoom = z; V.k = baseK() * V.zoom; } });
  TH = initTienHoa({ st, hero, fx, sfx: { play: (...a) => sfx?.play(...a) }, near, damage, ghostSwing, kiemKhi, later, ACTS, dmK, power: () => WEAPONS[hero.weapon].dmg * (st.power ?? 1) });
  Fm = createFormation({ V, fx, sfx: { play: (...a) => sfx?.play(...a) }, st, near, damage: (m, a, o) => m.def.fly ? 0 : damage(m, a * (st.fmMul ?? 1) * DM.fm, o), banner, hero, log });
  CT = initThanhTri({ V, map, st, mobs, near, damage, fx, sfx: { play: (...a) => sfx?.play(...a) }, banner, log, drawUnit: (ctx, u) => {   // 12/12: lính công trình = lính Vương quốc (Paladin kiếm khiên / cung thủ), thống lĩnh to hơn + ánh vàng
    const S = u.kind === "kiem" ? S_LK : S_CT, A = S.anims[u.anim] ?? S.anims.dung, f = frameAt(A, u.at), [sx, sy] = V.ts(u.x, u.z, 0), k = V.k / PPM * (u.lead ? 0.9 : 0.72);
    drawChar(ctx, S, A.key, u.dir, f, sx, sy, k, { white: u.hurt * 0.4 });
    if (u.lead || u.tw.t >= 5) { ctx.globalAlpha = u.lead ? 0.28 : 0.05 + 0.014 * u.tw.t; drawChar(ctx, S, A.key, u.dir, f, sx, sy, k, { tint: u.lead ? "#ffd070" : u.kind === "kiem" ? "#a8c8ff" : "#c8ff90" }); ctx.globalAlpha = 1; } } });
  EL = initTinhAnh({ st, mobs, near, makeMob, hurtHero, hurtStele, CT, fx, sfx: { play: (...a) => sfx?.play(...a) }, mobDmg, V, GY, HY, headH, hero, log, on: () => !STORY && !XEM });
  Fm.nodes.length = 0; $("fmode").style.display = "none"; $("fhud").style.display = "none";   // bãi ngang (mục 10): bỏ trận pháp vẽ tay F - bước 2 thay bằng công trình đặt ô
  input();
  TT = initThienThu({ st, hero, REALMS, SUBS, ACTS, HERO, TH });
  DAO = initDao({ mode: () => (st.phase === "menu" ? null : daoMode()), inRun: () => st.phase !== "menu" && !st.over, onChange: () => { if (st.phase !== "menu") applyDao(); } });
  $("daoBtn").onclick = () => DAO.open();
  $("loadT").textContent = "Sẵn sàng"; $("go").disabled = false; $("story").disabled = false;
  log("NẠP XONG", "oni", Object.keys(S_ONI.anims).length, "động tác");
  const go = (ch = null) => {
    if (ch) {   // chế độ Truyện: thay bộ đêm, cảnh giới đã đạt, đồng môn; không bốc Thiên Tượng
      STORY = ch; NIGHTS.splice(0, NIGHTS.length, ...ch.nights);
      for (const R of REALMS) if (R.sx) R.subs = R.sx;   // Truyện: tu vi như cũ (trang tải lại mỗi ván nên đổi thẳng)
      const sv = loadSave(), R0 = Math.max(ch.minRealm, sv.realm), S0 = R0 > sv.realm ? 0 : sv.sub;
      makeAllies(ch.allies); applyRealm(R0, S0);
      if (ch.steleMax) st.stele = st.steleMax = ch.steleMax;   // bia mạnh dần theo chương
      $("realm").textContent = "· " + REALMS[st.realm].vi; log("TRUYỆN", ch.vi, "cảnh giới", REALMS[R0].vi, SUBS[S0]);
    }
    if (!ch) { st.reg0 = REG0; if (!RESUME) st.khe = (BOT ? (flag("khe") ?? "").split(".") : kheLoad()).filter((k) => KHE[k]).join(".");
      log("VÙNG", REG.vi, "(bắt đầu", REGIONS[REG0].vi + ")"); }
    applyDao(true); log("ĐẠO ĐIỂM", daoMode(), JSON.stringify(daoLoad(daoMode()).lv));
    $("menu").classList.add("hide"); st.night = Math.min(ENDLESS() ? 99 : NIGHTS.length - 1, (+flag("night", 1) || 1) - 1);   // thử: #night=10 vào thẳng đêm vô tận
    const om = ch ? { id: "truyen", icon: "📜", vi: ch.vung, sub: ch.vi, good: ch.sub, bad: "", apply() {} } : pickOmen(RESUME && !ch ? RESUME.omen : flag("omen")); st.omen = om;
    const begin = () => {
      om.apply(st, { breakNodes });
      $("omenB").innerHTML = `${om.icon} <b>${om.vi}</b> <small>${om.good} · ${om.bad}</small>`; $("omenB").style.display = "block";
      if (RESUME) {   // tiếp tục ván đã lưu: chỉ số + Ngộ Đạo + công trình, vào ban ngày của đêm đã tới
        const R = RESUME; Object.assign(st, R.st); st.ngo = { ...R.ngo }; st.btQ = []; Object.assign(hero, R.hero); hero.hp = hero.maxHp; TRAIL_L = 0.2 * (1 + 0.12 * st.realm);
        TH?.sync(); if (!STORY) applyKhe(st, (st.khe ?? "").split(".").filter(Boolean)); CT.load(R.ct); $("realm").textContent = "· " + REALMS[st.realm].vi;
        st.phase = "day"; st.phaseT = 35; banner("Tiếp tục ván", `Đợt ${st.night + 1} · ${REALMS[st.realm].vi} ${SUBS[st.sub]} · ${CT.list.length} công trình`, 3); log("NẠP VÁN đêm", st.night + 1, "tháp", CT.list.length);
        if (STORY) reviveAllies();
      } else { if (!ch) applyKhe(st, (st.khe ?? "").split(".").filter(Boolean)); st.phase = "day"; startDay(true); } log("THIÊN TƯỢNG", om.vi, "| khế", st.khe ?? "");
      if (flag("hx")) { hero.x = +flag("hx"); V.camX = hero.x; }
      if (flag("ctthu")) setTimeout(() => {   // thử bấm thật: ô xây đầu -> bảng -> nút xây
        const s = map.slots[0], [x, y] = V.ts(s.x, s.z, 0), e0 = document.elementFromPoint(x, y);
        e0.dispatchEvent(new MouseEvent("mousedown", { clientX: x, clientY: y, button: 0, bubbles: true }));
        const M = $("ctMenu"), b = M.querySelector('[data-a="build"]'), r = b?.getBoundingClientRect(), hit = r && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        log("THỬ Ô trúng", e0?.id || e0?.tagName, "| bảng", M.style.display, "| nút xây trúng", hit?.closest?.("button") === b, "| linh thạch", st.stone); if (flag("ctthu") === "2") return; hit?.click();
        log("THỬ XÂY: số tháp", CT.list.length, "| linh thạch", st.stone); snap("ctthu");
      }, 900);   // thử: đặt tướng ở x
      if (flag("xay")) flag("xay").split(".").forEach((q, i) => CT.dev(i + (+flag("xayo") || 0), q.replace(/\d+/, ""), +q.replace(/\D+/, "") || 1));   // thử: #xay=cung5.phap10 dựng sẵn tháp ở các ô đầu
      if (flag("ctmo")) { if (flag("da")) st.stone = +flag("da"); CT.devOpen(+flag("ctmo"), flag("cthov") === "1"); }   // thử: #ctmo=1&cthov=1&da=500 mở bảng tháp ô 1
      if (flag("zoom")) { V.zoom = +flag("zoom"); resize(); }   // thử: thu / phóng khung nhìn
      if (flag("tipxem")) $(flag("tipxem") === "name" ? "name" : "sk_" + flag("tipxem")).dispatchEvent(new Event("mouseenter"));   // thử: hiện tooltip
      if (flag("thienthu")) TT.open(flag("thienthu") === "2" ? "giam" : "canh");
      if (flag("ngoxem")) { st.ngoN = 1; st.ngo = { tu_linh: 1, dia_mach: 1 }; st.btQ.push({ major: flag("ngoxem") === "2", name: "Luyện Khí · Trung Kỳ" }); openNgo(); }   // thử: mở bảng Ngộ Đạo ngay
      if (flag("tran") === "day") {   // thử: dựng sẵn ~25 đường trận dày đặc
        const N = Fm.nodes, sv = st.stone, els = ["loi", "hoa", "bang"]; st.stone = 9999;
        const pr = []; for (let i = 0; i < 6; i++) { pr.push([i, (i + 1) % 6], [i, (i + 2) % 6]); } for (let i = 0; i < 8; i++) pr.push([6 + i, 6 + (i + 1) % 8]); for (let i = 0; i < 6; i++) pr.push([i, 6 + Math.round(i * 8 / 6) % 8]);
        pr.forEach(([i, j], k) => { const a = N.find((q) => q.id === i), b = N.find((q) => q.id === j); if (!a || !b) return; Fm.pick(els[(k >> 2) % 3]); Fm.down(a.x, a.z, 0); Fm.up(b.x, b.z); });
        Fm.toggle(); st.stone = sv;
      }
    };
    if (ch) { begin(); $("omenB").innerHTML = `📜 <b>${ch.vi}</b> <small>${ch.vung}</small>`; }
    else if (RESUME) { begin(); regLine(); }   // tiếp tục ván: giữ Thiên Tượng cũ, không hiện bảng
    else { st.choosing = true;
      const ok = showOmen(om, () => { st.choosing = false; begin(); regLine(); });
      if (BOT) setTimeout(ok, 300); }
    if (BOT) { log("BẮT ĐẦU tự chơi"); }
  };
  $("go").onclick = () => { $("modes").style.display = "none"; $("menu").classList.add("picking"); const L = buildRegionMenu($("storyList"), (id) => { location.hash = "tudo=" + id; location.reload(); }); L.classList.add("show");   // Tự do: chọn vùng trước
    L.querySelector(".back").onclick = () => { L.classList.remove("show"); $("modes").style.display = ""; $("menu").classList.remove("picking"); }; };   // ván mới: ván cũ đã lưu bị thay ở bình minh đầu tiên của ván mới
  const rb = menuSaveUI(); rb.onclick = () => { const sv = loadVan(); if (!sv) return; const ch = sv.ch ? CHAPTERS.find((c) => c.id === sv.ch) : null;
    if (!ch) { location.hash = "tiep=1"; location.reload(); return; }   // Tự do: tải lại để dựng đúng cảnh vùng
    RESUME = sv; go(ch); };
  $("story").onclick = () => { $("modes").style.display = "none"; $("menu").classList.add("picking"); const L = buildStoryMenu($("storyList"), (c) => restart(c.id)); L.classList.add("show");
    L.querySelector(".back").onclick = () => { L.classList.remove("show"); $("modes").style.display = ""; $("menu").classList.remove("picking"); }; };
  if (tCh) go(tCh); else if (tiep) { RESUME = tiep; go(); } else if (flag("tudo") || BOT) go();
  if (XEM) startXem();
  if (flag("selftest") === "1") {   // thử bấm thật: điểm giữa nút / màn hình phải trúng đúng phần tử
    const r = $("go").getBoundingClientRect(), el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    log("TỰ THỬ nút Vào trận trúng", el?.id || el?.tagName);
    el?.click();
    setTimeout(() => {
      const e2 = document.elementFromPoint(W / 2, H / 2), e3 = document.elementFromPoint(W - 30, H - 30);
      log("TỰ THỬ sau khi vào: giữa màn hình trúng", e2?.id || e2?.tagName, "· góc dưới phải", e3?.id || e3?.tagName, "· pha", st.phase);
      const kd = (code) => dispatchEvent(new KeyboardEvent("keydown", { code })), ku = (code) => dispatchEvent(new KeyboardEvent("keyup", { code }));
      kd("KeyD"); setTimeout(() => { ku("KeyD"); log("TỰ THỬ giữ D 0,5 s: tướng x =", hero.x.toFixed(2));
        e2.dispatchEvent(new MouseEvent("mousedown", { clientX: W / 2 + 100, clientY: H / 2, button: 0, bubbles: true }));
        setTimeout(() => { dispatchEvent(new MouseEvent("mouseup", { button: 0 })); log("TỰ THỬ bấm chuột: đòn", hero.act?.kind ?? "(xong)", "combo", hero.combo);
          kd("KeyF"); ku("KeyF"); log("TỰ THỬ F: chế độ trận", Fm.mode); kd("KeyF"); ku("KeyF");
          kd("KeyQ"); ku("KeyQ"); log("TỰ THỬ Q: đòn", hero.act?.kind); log("TỰ THỬ XONG"); }, 200);
      }, 500);
    }, 600);
  }
  requestAnimationFrame(frame);
}
boot().catch((e) => { log("LỖI nạp", e.message); $("loadT").textContent = "Lỗi tải: " + e.message; });
window.HN = { st, hero, mobs, map: () => map, spawn: (type, x = hero.x + 4, z = hero.z) => { const m = makeMob(type, x, z); mobs.push(m); return m; }, Fm: () => Fm, CT: () => CT, LX: () => LX, TH: () => TH, realmUp, EL: () => EL, startNight: () => startNight(), setRegion: (id) => setRegion(REGIONS[id]), spec: (n) => nightSpec(n), reg: () => REG.vi };

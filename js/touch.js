// ĐIỀU KHIỂN CẢM ỨNG (điện thoại, 05/12): cần gạt ảo nửa trái · cụm nút bên phải (Chém giữ, Q, E, R, Lướt, Độ Kiếp) · hàng nút nhỏ trên cùng
//   const T = initTouch({ attack(down), key(code) }) -> T.move ([x, z] hoặc null), T.update({ cd: { q, e, r, dash } 0..1, day, kiep, night })
//   Ngắm tự động do game.js lo (quái gần nhất). Chạm thẳng vào bãi (ô đá, tháp, đường) vẫn đi qua canvas như chuột.
export function isTouchDevice() {
  return /[#&]dt=1/.test(location.hash) || matchMedia("(pointer: coarse)").matches;
}

export function initTouch({ attack, key, tap }) {
  const css = document.createElement("style"); css.textContent = `
#tc{position:fixed;inset:0;z-index:96;pointer-events:none;user-select:none;-webkit-user-select:none;touch-action:none}
#tc .joy{position:absolute;left:0;bottom:0;width:42%;height:62%;pointer-events:auto}
#tc .base{position:absolute;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;border:2px solid rgba(214,181,109,.45);background:radial-gradient(circle,rgba(20,14,12,.35),rgba(20,14,12,.15));display:none}
#tc .knob{position:absolute;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#f0d8a0,#a07a3a);box-shadow:0 2px 8px #000a;display:none}
#tc .hint{position:absolute;left:28px;bottom:28px;width:96px;height:96px;border-radius:50%;border:2px dashed rgba(214,181,109,.3);display:flex;align-items:center;justify-content:center;font:12px 'Segoe UI',sans-serif;color:rgba(240,220,180,.5)}
#tc .btn{position:absolute;pointer-events:auto;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-direction:column;color:#f4e2bc;font:700 13px 'Segoe UI',sans-serif;
  background:radial-gradient(circle at 50% 35%,rgba(70,40,34,.85),rgba(20,12,12,.85));border:2px solid #8a6a3a;box-shadow:0 3px 10px #000a;text-shadow:0 1px 2px #000;overflow:hidden}
#tc .btn small{font:600 8px 'Segoe UI',sans-serif;opacity:.8}
#tc .btn.on{border-color:#ffd870;transform:scale(.94);background:radial-gradient(circle at 50% 35%,rgba(140,60,40,.95),rgba(40,16,14,.95))}
#tc .btn .cd{position:absolute;inset:0;border-radius:50%;background:conic-gradient(rgba(0,0,0,.65) var(--cd,0deg),transparent 0)}
#tc .btn .ic{position:relative;font-size:18px;line-height:1}
/* 09/12: nút nhỏ lại (người dùng chê to) - chém 72 px ở góc, Q E R F 44 px xếp vòng cung bán kính 92 px quanh nút chém, lướt bên trái, Độ Kiếp phía trên */
#tc .atk{right:22px;bottom:20px;width:72px;height:72px;font-size:13px;border-color:#c04030}
#tc .atk .ic{font-size:26px}
#tc .q{right:128px;bottom:34px;width:44px;height:44px}#tc .e{right:116px;bottom:80px;width:44px;height:44px}#tc .r{right:82px;bottom:114px;width:44px;height:44px}
#tc .f{right:36px;bottom:126px;width:44px;height:44px;border-color:#c02848}
#tc .dash{right:189px;bottom:23px;width:50px;height:50px}
#tc .kiep{right:35px;bottom:185px;width:46px;height:46px;border-color:#a080ff;display:none}#tc .kiep.show{display:flex}
#tc .top{position:absolute;left:50%;transform:translateX(-50%);top:auto;bottom:6px;display:flex;gap:8px;pointer-events:none}
#tc .sm{position:static;pointer-events:auto;width:42px;height:42px;border-radius:10px;font-size:18px}
#tc .night{position:absolute;left:50%;transform:translateX(-50%);bottom:58px;pointer-events:auto;padding:8px 18px;border-radius:20px;font:700 14px 'Segoe UI',sans-serif;color:#f4e2bc;
  background:rgba(30,20,40,.85);border:2px solid #8a70d0;display:none}#tc .night.show{display:block}
#tc.off{display:none}
#rotate{position:fixed;inset:0;z-index:200;display:none;align-items:center;justify-content:center;flex-direction:column;background:#0b0204;color:#f0d8a8;font:600 18px 'Segoe UI',sans-serif;text-align:center;padding:20px}
#rotate b{font-size:54px;display:block;margin-bottom:12px}
#rotate button{margin-top:22px;padding:14px 26px;border-radius:26px;border:2px solid #ffd870;background:linear-gradient(#c0301e,#7a140c);color:#fff3d8;font:700 17px 'Segoe UI',sans-serif;box-shadow:0 4px 16px #000c}
#rotate small{display:block;margin-top:16px;max-width:320px;font:13px/1.5 'Segoe UI',sans-serif;color:#b8a090}
#rotate a{margin-top:18px;color:#d8b070;font:600 14px 'Segoe UI',sans-serif;text-decoration:underline}
@media (orientation:portrait){#rotate{display:flex}#rotate.skip{display:none}}`;
  document.head.appendChild(css);
  const el = document.createElement("div"); el.id = "tc";
  el.innerHTML = `<div class="joy"><div class="hint">chạy</div><div class="base"></div><div class="knob"></div></div>
<div class="btn atk" data-k="atk"><span class="ic">⚔</span><small>giữ: chém</small></div>
<div class="btn q" data-k="KeyQ"><div class="cd"></div><span class="ic">✦</span><small>Q</small></div>
<div class="btn e" data-k="KeyE"><div class="cd"></div><span class="ic">☾</span><small>E</small></div>
<div class="btn r" data-k="KeyR"><div class="cd"></div><span class="ic">✸</span><small>R</small></div>
<div class="btn f" data-k="KeyF"><div class="cd"></div><span class="ic">🩸</span><small>F</small></div>
<div class="btn dash" data-k="Space"><div class="cd"></div><span class="ic">»</span><small>lướt</small></div>
<div class="btn kiep" data-k="KeyG"><span class="ic">⚡</span><small>Độ Kiếp</small></div>
<div class="night" data-k="Enter">⚔ Gọi đợt ngay</div>
<div class="top"><div class="btn sm" data-k="Escape" title="Tạm dừng">⏸</div><div class="btn sm" data-k="KeyT" title="Đổi vũ khí">🗡</div><div class="btn sm" data-k="KeyC" title="Thiên Thư">📖</div><div class="btn sm" data-k="KeyK" title="Đạo Điểm">☯</div></div>`;
  document.body.appendChild(el);
  const rot = document.createElement("div"); rot.id = "rotate"; rot.innerHTML = `<b>⟳</b>Xoay ngang điện thoại để chơi<button type="button">▶ Bấm để chơi màn ngang</button>
<small>Xoay máy mà màn không đổi? Kéo thanh thông báo xuống, bật <b style="display:inline;font-size:13px;margin:0">Tự động xoay</b>.</small><a href="#" role="button">Chơi màn dọc</a>`;
  document.body.appendChild(rot);
  // nút: toàn màn hình + khoá ngang (Chrome Android được; iPhone không cho khoá -> vẫn phải xoay tay)
  const note = rot.querySelector("small");
  rot.querySelector("button").addEventListener("click", async () => {
    try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: "hide" }); } catch {}
    try { await screen.orientation.lock("landscape"); } catch { note.innerHTML = "Máy không cho tự khoá ngang: hãy bật <b style=\"display:inline;font-size:13px;margin:0\">Tự động xoay</b> rồi xoay ngang điện thoại."; }
  });
  rot.querySelector("a").addEventListener("click", (e) => { e.preventDefault(); rot.classList.add("skip"); dispatchEvent(new Event("resize")); });

  const T = { move: null, el };
  // cần gạt: đặt ngón ở đâu thì tâm ở đó, kéo tối đa 50 px
  const joy = el.querySelector(".joy"), base = joy.querySelector(".base"), knob = joy.querySelector(".knob"), hint = joy.querySelector(".hint");
  let jid = null, jx = 0, jy = 0, jt = 0, jmv = 0, cx0 = 0, cy0 = 0;
  const place = (e2, x, y) => { e2.style.left = x + "px"; e2.style.top = y + "px"; };
  joy.addEventListener("touchstart", (e) => { e.preventDefault(); if (jid != null) return; const t = e.changedTouches[0], r = joy.getBoundingClientRect();
    jt = performance.now(); jmv = 0; cx0 = t.clientX; cy0 = t.clientY;
    jid = t.identifier; jx = t.clientX - r.left; jy = t.clientY - r.top; place(base, jx, jy); place(knob, jx, jy); base.style.display = knob.style.display = "block"; hint.style.display = "none"; T.move = [0, 0]; }, { passive: false });
  joy.addEventListener("touchmove", (e) => { e.preventDefault(); for (const t of e.changedTouches) { if (t.identifier !== jid) continue; const r = joy.getBoundingClientRect();
    let dx = t.clientX - r.left - jx, dy = t.clientY - r.top - jy; const d = Math.hypot(dx, dy), M = 50; jmv = Math.max(jmv, d); if (d > M) { dx *= M / d; dy *= M / d; }
    place(knob, jx + dx, jy + dy); T.move = d < 8 ? [0, 0] : [dx / M, dy / M]; } }, { passive: false });
  const jend = (e) => { for (const t of e.changedTouches) if (t.identifier === jid) { if (e.type === "touchend" && jmv < 10 && performance.now() - jt < 280) tap?.(cx0, cy0);   // chạm nhanh không kéo = bấm như chuột
    jid = null; T.move = null; base.style.display = knob.style.display = "none"; hint.style.display = ""; } };
  joy.addEventListener("touchend", jend); joy.addEventListener("touchcancel", jend);

  // nút: Chém giữ = chém liên tục; nút khác = phát phím như bàn phím
  for (const b of el.querySelectorAll(".btn, .night")) {
    const k = b.dataset.k;
    b.addEventListener("touchstart", (e) => { e.preventDefault(); e.stopPropagation(); b.classList.add("on");
      if (k === "atk") attack(true); else key(k); }, { passive: false });
    const up = (e) => { e.preventDefault(); b.classList.remove("on"); if (k === "atk") attack(false); };
    b.addEventListener("touchend", up, { passive: false }); b.addEventListener("touchcancel", up, { passive: false });
    b.addEventListener("click", (e) => { if (e.pointerType === "mouse" || e.detail) { if (k === "atk") { attack(true); setTimeout(() => attack(false), 120); } else key(k); } });   // thử bằng chuột trên máy tính (#dt=1)
  }
  const btn = (c) => el.querySelector("." + c);
  T.update = ({ cd, day, kiep, playing }) => {
    el.classList.toggle("off", !playing);
    for (const k of ["q", "e", "r", "f", "dash"]) btn(k).querySelector(".cd").style.setProperty("--cd", Math.max(0, Math.min(1, cd[k] ?? 0)) * 360 + "deg");
    btn("night").classList.toggle("show", !!day); btn("kiep").classList.toggle("show", !!kiep);
  };
  return T;
}

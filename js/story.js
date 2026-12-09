// CHẾ ĐỘ TRUYỆN (bước 4d): chương 1-2 Nhân giới, hội thoại giữa các đêm, cảnh giới GIỮ QUA VÁN (localStorage "hn_truyen")
//   CHAPTERS[i] = { id, vi, vung, minRealm, nights (thay NIGHTS), nodes: (cũ, bãi tròn - bỏ qua trên bãi ngang), allies (đồng môn đứng gác),
//                  traitor: { night, ally } (đêm đó đồng môn phản bội), talk: { start, day: { [đêm]: lời } , night: { [đêm]: lời }, win, lose } }
//   loadSave() / saveRun(st, ch, won) · showTalk(lines, onDone) -> hàm "tiếp" (bot bấm) · buildStoryMenu(el, onPick)
//   Cốt truyện tự viết, chỉ lấy cảm hứng thể loại phàm nhân tu tiên (xem docs/ke_hoach_huyet_nguyet.md mục 2b).

const KEY = "hn_truyen";
export function loadSave() {
  try { return { unlocked: 1, realm: 0, sub: 0, done: [], ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return { unlocked: 1, realm: 0, sub: 0, done: [] }; }
}
export function saveRun(st, ch, won) {
  const s = loadSave();
  if (st.realm > s.realm || (st.realm === s.realm && st.sub > s.sub)) { s.realm = st.realm; s.sub = st.sub; }   // cảnh giới chỉ tăng, thua cũng giữ
  if (won) { if (!s.done.includes(ch.id)) s.done.push(ch.id); s.unlocked = Math.max(s.unlocked, ch.id + 1); }
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* chế độ riêng tư: bỏ qua */ }
  return s;
}

// người nói: màu tên + ký hiệu
const WHO = {
  tu: { vi: "Lão Từ", col: "#e8c868", ic: "翁" },
  diep: { vi: "Lâm Diệp", col: "#8ad8a0", ic: "葉" },
  phong: { vi: "Hàn Phong", col: "#9ab8e8", ic: "風" },
  phongma: { vi: "Hàn Phong", col: "#ff5a48", ic: "魔" },
  me: { vi: "Quỷ Cơ", col: "#d6b56d", ic: "鬼" },
  mac: { vi: "Mạc Thiết", col: "#d89a58", ic: "將" },
  heo: { vi: "Vua Heo Nanh", col: "#e0603a", ic: "豬" },
  ngu: { vi: "Ngư Bà", col: "#7ad0d8", ic: "漁" },
  long: { vi: "Hải Long Ma", col: "#6ab8ff", ic: "龍" },
  lan: { vi: "Thiết Lan", col: "#a8b8e0", ic: "蘭" },
  tuong: { vi: "Thiết Tướng Quân", col: "#8898c0", ic: "鐵" },
  su: { vi: "Huyết Nguyệt Sứ", col: "#ff3048", ic: "月" },
  ke: { vi: "", col: "#bfa9e0", ic: "☾" },   // lời kể
};

export const CHAPTERS = [
  {
    id: 1, vi: "Chương 1 · Đêm Máu Đầu Tiên", vung: "Làng Thanh Thạch", minRealm: 0, theme: "lang",
    sub: "Luyện Khí · 5 đêm · trùm Lý Trưởng Hoá Thi",
    nights: [
      { dur: 60, rifts: [0], waves: [["zombie", 30], ["runner", 4]] },
      { dur: 70, rifts: [0, 1], waves: [["zombie", 45], ["runner", 10]] },
      { dur: 80, rifts: [0, 1, 2], waves: [["zombie", 52], ["runner", 12], ["warrok", 1], ["spitter", 3]] },
      { dur: 90, rifts: [0, 1, 2, 3], waves: [["zombie", 62], ["runner", 18], ["warrok", 2], ["spitter", 5], ["bomber", 4]] },
      { dur: 100, rifts: [0, 1, 2, 3], waves: [["zombie", 50], ["runner", 14], ["warrok", 1], ["spitter", 4], ["bomber", 3], ["langchu", 1]], boss: true },
    ],
    nodes: { 0: "3", 2: "6", 3: "all" }, steleHeal: 0.3,   // chương dạy chơi: bia hồi 30% mỗi sáng
    talk: {
      start: [
        ["ke", "Làng Thanh Thạch, chân núi phía tây. Đêm nay mặt trăng đỏ như máu, rồi tắt hẳn."],
        ["tu", "Quỷ Cơ! Lại đây, nhanh lên. Tấm bia đá ngươi nhặt ở bờ suối... nó đang phát sáng."],
        ["me", "Chỉ là hòn đá vỡ thôi mà, Lão Từ."],
        ["tu", "Không. Đó là Trấn Thành Bia. Ba mươi năm trước ta từng thấy một tấm như vậy giữ cả một toà thành."],
        ["tu", "Trời vừa rách một vết. Thứ bò ra từ đó sẽ nhắm vào bia. Bia vỡ, làng mất."],
        ["tu", "Quái từ khe trời phía đông sẽ theo đường làng kéo về bia. Ban ngày: bấm vào ô đá ven đường để dựng tháp, bấm tháp để nâng tầng."],
        ["diep", "Ta sẽ giữ cổng làng với đám thợ săn. Ngươi giữ bia, Quỷ Cơ. Đừng có chết đấy."],
      ],
      day: {
        1: [["tu", "Sống qua một đêm rồi. Thấy mấy hạt sáng tím quái rơi ra chứ? Đó là Linh Khí - gom lấy, ngươi sẽ tu luyện nhanh hơn."],
            ["tu", "Đầy tu vi thì Ngộ Đạo: chọn 1 trong 3 ngọc giản. Kiếm Ý, Huyết Đạo, Trận Sư - đi đường nào là tuỳ ngươi."]],
        2: [["tu", "Linh thạch quái rơi ra - gom lấy. Tháp do ngươi dựng hạ quái thì linh thạch vào thẳng túi."],
            ["tu", "Tháp Cung bắn nhanh, Tháp Pháp nổ lan, Trận Đài Băng làm chậm, Trại Kiếm cho lính ra chặn đường. Xếp chúng thành từng cụm phòng tuyến."],
            ["diep", "Phía bắc có thứ phun độc từ xa. Nó ngắm lâu lắm - thấy vạch đỏ thì lướt (Space) sang bên."]],
        3: [["tu", "Lò Linh Thạch tự sinh linh thạch - dựng sớm thì về sau dư dả. Đêm nay sẽ dài."],
            ["diep", "Có con xác sống phình to như cái trống... nó lao tới rồi nổ. Thấy vòng cam thì chạy, hoặc chém chết trước khi nổ."],
            ["me", "Lão Từ, ông biết nhiều quá. Ông từng là tu sĩ?"],
            ["tu", "...Từng thôi. Ta chạy trốn khỏi một đêm như thế này. Lần này ta không chạy nữa."]],
        4: [["diep", "Quỷ Cơ... Lý trưởng không về. Người ta thấy ông ấy đi về phía khe trời từ chiều."],
            ["tu", "Huyết Nguyệt không chỉ gọi quái. Nó gọi cả người chết, người yếu lòng. Nếu gặp lại ông ấy - đừng nương tay."],
            ["tu", "Tu vi đầy mà chưa đột phá thì bấm G Độ Kiếp ngay giữa trận: 9 đạo sét, dụ sét vào bầy quái. Mạnh gấp đôi đột phá lúc bình minh."]],
      },
      night: { 4: [["ke", "Tiếng chuông làng vang lên một mình. Từ khe trời, một bóng to lớn mặc áo lý trưởng bước ra."]] },
      win: [
        ["ke", "Bình minh. Trăng máu tan. Trấn Thành Bia vẫn đứng."],
        ["tu", "Ngươi làm được rồi. Nhưng vết rách trên trời không khép lại... nó chỉ ngủ."],
        ["tu", "Cầm thư này lên Tử Vân Cốc. Tông chủ ở đó nợ ta một mạng. Họ sẽ dạy ngươi đường Trúc Cơ."],
        ["diep", "Ta đi cùng. Đừng có cãi."],
      ],
      lose: [["tu", "Bia nứt rồi... nhưng chưa vỡ hẳn. Đứng dậy, Quỷ Cơ. Đêm máu còn chờ ngươi."]],
    },
  },
  {
    id: 2, vi: "Chương 2 · Tử Vân Cốc", vung: "Tử Vân Cốc (tông môn)", minRealm: 1, theme: "coc",
    sub: "Trúc Cơ · 6 đêm · đồng môn đứng gác · trùm Cổ Thụ Yêu Vương",
    nights: [
      { dur: 70, rifts: [0, 1, 2], waves: [["zombie", 60], ["runner", 18], ["warrok", 2], ["spitter", 6]] },
      { dur: 80, rifts: [0, 1, 2, 3], waves: [["zombie", 75], ["runner", 26], ["warrok", 4], ["spitter", 10], ["bomber", 8]] },
      { dur: 90, rifts: [0, 1, 2, 3], waves: [["zombie", 90], ["runner", 34], ["warrok", 5], ["spitter", 14], ["bomber", 12]] },
      { dur: 90, rifts: [0, 1, 2, 3], waves: [["zombie", 80], ["runner", 30], ["warrok", 4], ["spitter", 10], ["bomber", 10]] },
      { dur: 95, rifts: [0, 1, 2, 3], waves: [["zombie", 105], ["runner", 42], ["warrok", 7], ["spitter", 16], ["bomber", 14]] },
      { dur: 110, rifts: [0, 1, 2, 3], waves: [["zombie", 95], ["runner", 44], ["warrok", 6], ["spitter", 14], ["bomber", 14], ["boss", 1]], boss: true },
    ],
    nodes: { 0: "all" },
    allies: [
      { id: "diep", vi: "Lâm Diệp", x: 7, z: 1.6, tint: "#5ad080" },
      { id: "phong", vi: "Hàn Phong", x: 12, z: -1.6, tint: "#6a90e0" },
      { id: "dt1", vi: "Đệ tử gác", x: 4, z: -2, tint: "#b0a080" },
      { id: "dt2", vi: "Đệ tử gác", x: 4, z: 2, tint: "#b0a080" },
    ],
    traitor: { night: 3, ally: "phong" },
    talk: {
      start: [
        ["ke", "Tử Vân Cốc. Sương tím phủ kín thung lũng, linh khí đặc như mật."],
        ["phong", "Ngươi là đứa nhóc mang Trấn Thành Bia? Hừ, tông chủ bế quan. Ta, Hàn Phong, đại sư huynh, sẽ trông chừng ngươi."],
        ["phong", "Khe trời đã mở trên cốc từ tuần trước. Đệ tử ngoại môn chết hết một nửa."],
        ["diep", "Bọn ta sẽ đứng gác quanh bia. Họ đánh được quái, nhưng bị bầy quái vây lâu sẽ gục - ngươi phải chạy tới cứu."],
        ["me", "Gục thì sao?"],
        ["diep", "Sáng hôm sau mới đứng dậy nổi. Nên đừng để bọn ta gục."],
      ],
      day: {
        1: [["phong", "Không tệ. Trận pháp của ngươi... ai dạy? Một lão già trong làng? Thú vị."]],
        2: [["diep", "Quỷ Cơ, đêm qua ta thấy Hàn Phong đứng một mình nhìn khe trời rất lâu. Hắn nói gì đó... như đang trả lời ai."],
            ["me", "Có thể hắn chỉ mệt."],
            ["diep", "Có thể. Nhưng mắt hắn đỏ. Như trăng."]],
        3: [["phong", "Tông chủ bế quan ba năm không ra. Tông môn mục rữa rồi. Ngươi có biết sức mạnh từ khe trời... thơm thế nào không?"],
            ["tu", "(thư của Lão Từ, giấu trong áo) ...nếu có ai trong cốc nói nghe thấy tiếng gọi từ trăng - đừng quay lưng về phía kẻ đó."]],
        4: [["diep", "Hắn đập sập mấy toà tháp trước khi gục... Ta không ngờ đại sư huynh..."],
            ["me", "Trước khi chết hắn nói: 'trên đó có người đang chờ ta'. Trên đó là đâu?"],
            ["diep", "Linh giới. Sách cổ nói khe trời nối tới đó. Có kẻ cố ý mở nó ra."]],
        5: [["diep", "Rễ cây dưới cốc đang chuyển động. Cổ thụ ngàn năm giữa cốc... nó thức rồi."],
            ["diep", "Nó gọi cây non nối dây hồi máu cho nó. Chặt cây non trước, rồi mới đánh gốc."]],
      },
      night: {
        3: [["phongma", "Đủ rồi. Ta chán làm chó canh cổng cho một tông môn đã chết."],
            ["phongma", "Huyết Nguyệt hứa cho ta Kim Đan trong một đêm. Giá chỉ là tấm bia của ngươi."],
            ["diep", "Hàn Phong! Ngươi điên rồi!"],
            ["ke", "Hàn Phong quay kiếm về phía các toà tháp. Hắn biết rõ chỗ yếu của phòng tuyến - hạ hắn trước khi tháp sập hết."]],
        5: [["ke", "Cả thung lũng rung chuyển. Cổ Thụ Yêu Vương nhổ rễ, bước về phía bia."]],
      },
      win: [
        ["ke", "Cổ thụ đổ xuống, sương tím tan. Lần đầu tiên sau nhiều tuần, Tử Vân Cốc thấy mặt trời."],
        ["diep", "Tông chủ vẫn chưa ra. Nhưng các đệ tử còn lại... họ nhìn ngươi như nhìn sư huynh mới."],
        ["me", "Hàn Phong nói có kẻ chờ ở trên đó. Ta muốn biết là ai."],
        ["diep", "Biên ải phía nam báo tin: tộc heo trên núi đỏ phát cuồng. Ta đi thôi."],
      ],
      lose: [["diep", "Đứng lên, Quỷ Cơ! Cốc này còn cần ngươi - và ta cũng vậy."]],
    },
  },
  {
    id: 3, vi: "Chương 3 · Hẻm Nanh Heo", vung: "Hẻm Nanh Heo (biên ải)", minRealm: 2, theme: "hem", hpMul: 1.35, dmgMul: 1.15, steleHeal: 0.2, steleMax: 1500,
    sub: "Kim Đan · 6 đêm · heo húc + phá công trình · đêm công thành · trùm Vua Heo Nanh",
    nights: [
      { dur: 80, rifts: [0, 1, 2], waves: [["zombie", 55], ["runner", 18], ["heonanh", 8], ["heophatran", 2], ["spitter", 6]] },
      { dur: 85, rifts: [0, 1, 2, 3], waves: [["zombie", 65], ["runner", 22], ["heonanh", 12], ["heophatran", 3], ["spitter", 8], ["bomber", 6], ["warrok", 2]] },
      { dur: 90, rifts: [0, 1, 2, 3], waves: [["zombie", 55], ["runner", 20], ["heonanh", 14], ["heophatran", 6], ["bomber", 8]], siege: true },
      { dur: 95, rifts: [0, 1, 2, 3], waves: [["zombie", 80], ["runner", 28], ["heonanh", 18], ["heophatran", 4], ["spitter", 12], ["bomber", 10], ["warrok", 3]] },
      { dur: 100, rifts: [0, 1, 2, 3], waves: [["zombie", 90], ["runner", 32], ["heonanh", 22], ["heophatran", 5], ["spitter", 14], ["bomber", 12], ["warrok", 4]] },
      { dur: 115, rifts: [0, 1, 2, 3], waves: [["zombie", 75], ["runner", 28], ["heonanh", 14], ["heophatran", 4], ["spitter", 10], ["bomber", 10], ["vuaheo", 1]], boss: true },
    ],
    nodes: { 0: "all" },
    allies: [
      { id: "diep", vi: "Lâm Diệp", x: 7, z: 1.6, tint: "#5ad080" },
      { id: "mac", vi: "Mạc Thiết", x: 12, z: -1.6, tint: "#d89a58" },
      { id: "lb1", vi: "Lính biên ải", x: 4, z: -2, tint: "#a08870" },
      { id: "lb2", vi: "Lính biên ải", x: 4, z: 2, tint: "#a08870" },
    ],
    talk: {
      start: [
        ["ke", "Hẻm Nanh Heo. Cửa ải cuối cùng giữa Nhân giới phía nam và vùng núi đỏ của tộc heo."],
        ["mac", "Ngươi là người của Tử Vân Cốc? Ta là Mạc Thiết, giữ ải này hai mươi năm. Chưa từng cầu viện ai."],
        ["mac", "Tộc heo vốn đổi muối lấy sắt với bọn ta. Ba đêm trước chúng kéo cả bầy tới, mắt đỏ như trăng."],
        ["diep", "Khe trời mở ngay trên hẻm. Huyết Nguyệt đang lấy cả tộc heo làm quân."],
        ["mac", "Cẩn thận lũ Heo Nanh: thấy vạch đỏ dưới chân chúng là sắp húc. Lướt ngang, đừng đứng thẳng hàng."],
        ["mac", "Còn lũ to con mang rìu - Heo Phá Trận - chúng không thèm đánh người, chỉ đập tháp. Giết chúng trước."],
      ],
      day: {
        1: [["mac", "Ngươi đánh như đã từng giữ thành. Nhưng ở đây tháp sẽ bị đập liên tục - bị đánh hết máu là tụt 2 tầng."],
            ["me", "Vậy đặt Trại Kiếm phía trước, để lính chặn bọn mang rìu trước khi chúng tới tháp."]],
        2: [["diep", "Lính trinh sát báo: bộ lạc heo đang dựng thang. Đêm nay chúng công thành."],
            ["mac", "Đêm công thành, Heo Phá Trận kéo tới cả đàn. Lùi phòng tuyến về gần bia - tháp xa sẽ không giữ nổi."]],
        3: [["mac", "Vẫn còn đứng đây. Tốt."],
            ["diep", "Quỷ Cơ, nhìn này. Trên trán mỗi con heo chết có một dấu ấn đỏ - không phải vết thương. Là ấn khắc."],
            ["me", "Như dấu trên kiếm Hàn Phong."],
            ["mac", "Có kẻ đóng dấu chúng như đóng dấu gia súc. Kẻ đó không ở dưới đất này."]],
        4: [["mac", "Hồi trẻ ta từng gặp vua tộc heo. Lão già hiền lành, thích uống rượu ngô. Đêm qua ta thấy lão đứng trên vách núi... to gấp ba."],
            ["diep", "Huyết Nguyệt nuôi lớn kẻ đứng đầu. Như cây cổ thụ trong cốc."]],
        5: [["mac", "Đêm cuối. Lão vua heo sẽ xuống. Lão húc như núi lở - né vạch đỏ, đừng đứng giữa lão và bia."],
            ["me", "Ông lo giữ cổng. Lão để ta."]],
      },
      night: {
        2: [["ke", "Tiếng tù và từ vách núi. Hàng loạt bóng lớn vác rìu tràn xuống - chúng nhắm thẳng vào các toà tháp."]],
        5: [["heo", "Người tu tiên... các ngươi lấy muối của ta, lấy sắt của ta, lấy cả núi của ta."],
            ["heo", "Sứ giả trên trời hứa trả lại tất cả. Chỉ cần đập vỡ hòn đá đó."],
            ["ke", "Vua Heo Nanh nhảy xuống từ vách đá. Mặt đất nứt toác."]],
      },
      win: [
        ["ke", "Vua Heo Nanh quỵ xuống. Dấu ấn đỏ trên trán lão tắt dần, đôi mắt trở lại màu nâu đục của một ông lão."],
        ["heo", "...Sứ giả mặc áo đỏ, đứng trên mặt trăng. Hắn nói biển Tinh Hải là nơi tiếp theo..."],
        ["mac", "Ta nợ ngươi cả cái ải này. Cầm lệnh bài - thuyền ở bến Tinh Hải sẽ chở ngươi ra đảo."],
        ["diep", "Sứ giả trên mặt trăng. Huyết Nguyệt Sứ. Cuối cùng cũng có một cái tên."],
      ],
      lose: [["mac", "Ải chưa mất khi người giữ ải còn đứng dậy được. Lại lần nữa!"]],
    },
  },
  {
    id: 4, vi: "Chương 4 · Biển Tinh Hải", vung: "Biển Tinh Hải (đảo ngoài khơi)", minRealm: 3, theme: "hai", hpMul: 1.6, dmgMul: 1.25, steleHeal: 0.2, steleMax: 1700,
    sub: "Nguyên Anh · 6 đêm · bãi biển, rồng phun nước phá tháp · Thủy Ma · trùm Hải Long Ma",
    nights: [
      { dur: 80, rifts: [0, 1, 2, 3], waves: [["zombie", 55], ["runner", 18], ["thuyma", 16], ["spitter", 8]] },
      { dur: 85, rifts: [0, 1, 2, 3], waves: [["zombie", 60], ["runner", 22], ["thuyma", 22], ["spitter", 10], ["bomber", 8], ["warrok", 2]] },
      { dur: 90, rifts: [0, 1, 2, 3], waves: [["zombie", 70], ["runner", 26], ["thuyma", 28], ["spitter", 12], ["bomber", 10], ["heonanh", 6], ["warrok", 3]] },
      { dur: 95, rifts: [0, 1, 2, 3], waves: [["zombie", 80], ["runner", 30], ["thuyma", 34], ["spitter", 14], ["bomber", 12], ["heonanh", 8], ["warrok", 4]] },
      { dur: 100, rifts: [0, 1, 2, 3], waves: [["zombie", 85], ["runner", 32], ["thuyma", 38], ["spitter", 16], ["bomber", 14], ["heonanh", 10], ["warrok", 4]] },
      { dur: 120, rifts: [0, 1, 2, 3], waves: [["zombie", 70], ["runner", 26], ["thuyma", 30], ["spitter", 10], ["bomber", 10], ["hailong", 1]], boss: true },
    ],
    nodes: { 0: "all" },
    allies: [
      { id: "diep", vi: "Lâm Diệp", x: 7, z: 1.6, tint: "#5ad080" },
      { id: "ngu", vi: "Ngư Bà", x: 12, z: -1.6, tint: "#7ad0d8" },
      { id: "nd1", vi: "Ngư dân", x: 4, z: -2, tint: "#6a90a0" },
      { id: "nd2", vi: "Ngư dân", x: 4, z: 2, tint: "#6a90a0" },
    ],
    talk: {
      start: [
        ["ke", "Biển Tinh Hải. Bảy hòn đảo nhỏ nối nhau bằng bãi cạn. Khi trăng máu lên, nước rút xuống để lộ những thứ không nên thấy."],
        ["ngu", "Lệnh bài của Mạc Thiết? Hừ, lão già ấy còn sống à. Ta là Ngư Bà, giữ ngọn đèn trên đảo này."],
        ["ngu", "Nước nông ngập tới gối. Lội qua thì chậm - người chậm, quái cũng chậm. Trừ lũ Thủy Ma: dưới nước chúng nhanh như cá."],
        ["ngu", "Bãi cát này là đường duy nhất từ biển vào làng chài. Dựng tháp dọc bãi, đừng dồn hết một chỗ."],
        ["diep", "Dụ quái xuống nước rồi chém. Đừng để Thủy Ma kéo mình xuống theo."],
      ],
      day: {
        1: [["ngu", "Đêm qua ngươi có nghe tiếng hát dưới nước không? Không phải người hát đâu."],
            ["me", "Ta tưởng là gió."]],
        2: [["ngu", "Ngày xưa biển này có Hải Long canh giữ. Rồng hiền, ngư dân thả hoa đăng cho nó mỗi rằm."],
            ["ngu", "Ba mươi năm trước có một người mặc áo đỏ đi thuyền ra giữa biển. Sáng hôm sau, biển đỏ ba ngày liền. Rồng không bao giờ lên nữa."]],
        3: [["diep", "Quỷ Cơ... Ngư Bà kể người áo đỏ ấy cầm một thanh đao cong. Giống đao của ngươi."],
            ["me", "Đao cong thì thiếu gì người dùng."],
            ["diep", "Ừ. Thiếu gì."]],
        4: [["ngu", "Sóng đổi chiều rồi. Nó đang tỉnh. Thứ dưới đáy biển không còn là Hải Long nữa."],
            ["ngu", "Khi nó lặn thì không đánh được. Thấy vòng sóng dưới chân thì chạy ra - nó sẽ trồi lên ngay chỗ đó."]],
        5: [["ngu", "Đêm cuối. Nó sẽ phun cột nước đủ vỡ đá. Đứng thẳng hàng với tháp là chết cả tháp lẫn người - đứng chếch sang bên."],
            ["diep", "Quỷ Cơ. Đánh xong đêm nay ta muốn hỏi ngươi một chuyện. Về thanh đao."]],
      },
      night: {
        5: [["ke", "Biển sôi lên. Một cái cổ dài phủ vảy đen nhô khỏi mặt nước, đôi mắt đỏ như trăng."],
            ["long", "...Lại... là... ngươi..."]],
      },
      win: [
        ["ke", "Hải Long Ma chìm xuống. Mặt biển lặng đi, và lần đầu sau ba mươi năm, nước trong trở lại."],
        ["long", "Ngươi... không phải hắn... nhưng mùi của ngươi... giống hệt..."],
        ["long", "Hắn đi về phía bắc... nơi sắt mọc thành rừng... Thiết Vương quốc..."],
        ["diep", "Rồng nói ngươi giống hắn. Ngư Bà nói hắn cầm đao giống ngươi."],
        ["me", "Ta không biết, Lâm Diệp. Thật đấy. Nhưng ta sẽ tìm ra."],
      ],
      lose: [["ngu", "Sóng đánh bao nhiêu lần đá cũng không vỡ. Đứng lên, đồ nhóc."]],
    },
  },
  {
    id: 5, vi: "Chương 5 · Thiết Vương quốc", vung: "Thiết Vương quốc (rừng sắt phương bắc)", minRealm: 4, maxRealm: 4, theme: "thiet", hpMul: 1.85, dmgMul: 1.3, steleHeal: 0.2, steleMax: 1900, factions: true,
    sub: "Hóa Thần · 6 đêm · quân máy và xác sống đánh lẫn nhau · pháo kích · trùm Thiết Tướng Quân",
    nights: [
      { dur: 85, rifts: [0, 1, 2, 3], waves: [["zombie", 55], ["runner", 16], ["thietbinh", 18], ["thietno", 6]] },
      { dur: 90, rifts: [0, 1, 2, 3], waves: [["zombie", 65], ["runner", 20], ["thietbinh", 24], ["thietno", 8], ["spitter", 8], ["thietma", 2]] },
      { dur: 95, rifts: [0, 1, 2, 3], waves: [["zombie", 75], ["runner", 26], ["thietbinh", 30], ["thietno", 10], ["bomber", 10], ["thietma", 3]] },
      { dur: 100, rifts: [0, 1, 2, 3], waves: [["zombie", 85], ["runner", 30], ["thietbinh", 34], ["thietno", 12], ["spitter", 12], ["bomber", 12], ["thietma", 4]] },
      { dur: 105, rifts: [0, 1, 2, 3], waves: [["zombie", 90], ["runner", 32], ["thietbinh", 38], ["thietno", 14], ["spitter", 14], ["bomber", 14], ["thietma", 5], ["warrok", 3]] },
      { dur: 120, rifts: [0, 1, 2, 3], waves: [["zombie", 70], ["runner", 24], ["thietbinh", 30], ["thietno", 10], ["bomber", 10], ["thietma", 3], ["thiettuong", 1]], boss: true },
    ],
    nodes: { 0: "all" },
    allies: [
      { id: "diep", vi: "Lâm Diệp", x: 7, z: 1.6, tint: "#5ad080" },
      { id: "lan", vi: "Thiết Lan", x: 12, z: -1.6, tint: "#a8b8e0" },
      { id: "vs1", vi: "Vệ sĩ", x: 4, z: -2, tint: "#8090a8" },
      { id: "vs2", vi: "Vệ sĩ", x: 4, z: 2, tint: "#8090a8" },
    ],
    talk: {
      start: [
        ["ke", "Thiết Vương quốc. Rừng cột sắt cao hơn cây cổ thụ, khói than che nửa bầu trời. Trăng máu treo ngay trên lò rèn lớn nhất."],
        ["lan", "Ta là Thiết Lan, con gái Thiết Vương. Cha ta chế ra đội quân máy để giữ nước. Giờ chúng không nghe ai nữa."],
        ["lan", "Có một điều may: máy và xác sống ghét nhau. Gặp nhau là đánh nhau. Dụ hai bên vào nhau, ngươi đỡ được nửa trận."],
        ["diep", "Lấy quái đánh quái. Lão Từ mà nghe chắc khen ngươi xảo quyệt."],
        ["lan", "Nỏ Thiết bắn từ xa - thấy vạch đỏ thì lướt. Còn Thiết Ma Giáp... đừng đứng gần khi nó giơ búa."],
      ],
      day: {
        1: [["lan", "Ngươi thấy không? Một con Thiết Binh vừa chém đôi ba xác sống. Ở nước ta, máy vẫn nhớ kẻ thù thật là ai."],
            ["me", "Vậy sao chúng đánh cả bia?"],
            ["lan", "Vì có kẻ ra lệnh. Lệnh khắc thẳng vào lõi máy - một dấu ấn đỏ."]],
        2: [["lan", "Thiết Tướng Quân là bộ máy đầu tiên cha ta làm. Nó đứng gác cổng thành năm mươi năm."],
            ["lan", "Đêm nhật thực đầu tiên, một người áo đỏ đi qua cổng. Nó cúi đầu chào hắn như chào vua."]],
        3: [["diep", "Quỷ Cơ. Ta hỏi lại chuyện hôm trước. Người áo đỏ, đao cong, rồng nhận ra mùi ngươi..."],
            ["me", "Ta mồ côi từ nhỏ. Lão Từ nhặt ta ở bờ suối, cùng chỗ với tấm bia. Ta không nhớ gì trước đó."],
            ["diep", "...Cùng chỗ với tấm bia?"]],
        4: [["lan", "Tướng quân sẽ bắn pháo từ xa. Thấy vòng cam dưới chân là pháo sắp rơi - ra khỏi vòng."],
            ["lan", "Pháo không phân biệt địch ta. Dụ xác sống đứng trong vòng thì càng tốt."]],
        5: [["lan", "Đêm cuối. Nếu hạ được tướng quân, lò rèn sẽ tắt và cả đội máy dừng lại."],
            ["lan", "Sau đó... phía bắc chỉ còn một nơi: Phi Thăng Đài. Nơi tu sĩ cổ bay lên trời. Nơi người áo đỏ đang chờ."]],
      },
      night: {
        5: [["tuong", "PHÁT HIỆN: KẺ MANG DẤU ẤN CHỦ NHÂN. ...LỖI. KHÔNG KHỚP. KẺ MẠO DANH."],
            ["tuong", "TIÊU DIỆT."]],
      },
      win: [
        ["ke", "Thiết Tướng Quân đổ xuống như một toà tháp. Từng lò rèn trong thành tắt dần. Đội quân máy đứng im giữa đường."],
        ["lan", "Nó gọi ngươi là kẻ mạo danh. Nó tưởng ngươi là chủ nhân của nó."],
        ["me", "Người áo đỏ."],
        ["diep", "Phi Thăng Đài. Đi thôi, Quỷ Cơ. Lần này ta muốn tận mắt nhìn mặt hắn."],
      ],
      lose: [["lan", "Máy hỏng thì sửa, người ngã thì đứng dậy. Lại nào!"]],
    },
  },
  {
    id: 6, vi: "Chương 6 · Phi Thăng Đài", vung: "Phi Thăng Đài (đỉnh trời Nhân giới)", minRealm: 4, maxRealm: 4, theme: "dai", hpMul: 1.9, dmgMul: 1.35, steleHeal: 0.25, steleMax: 2200, storm: true,
    sub: "Hóa Thần đỉnh · 7 đêm · bão sét phi thăng đánh cả người lẫn quái · trùm cuối Huyết Nguyệt Sứ",
    nights: [
      { dur: 85, rifts: [0, 1, 2, 3], waves: [["zombie", 60], ["runner", 20], ["spitter", 10], ["anhsu", 4]] },
      { dur: 90, rifts: [0, 1, 2, 3], waves: [["zombie", 65], ["runner", 24], ["heonanh", 10], ["thuyma", 14], ["bomber", 8], ["anhsu", 5]] },
      { dur: 95, rifts: [0, 1, 2, 3], waves: [["zombie", 70], ["runner", 26], ["thietbinh", 20], ["thietno", 8], ["spitter", 12], ["anhsu", 6]] },
      { dur: 95, rifts: [0, 1, 2, 3], waves: [["zombie", 75], ["runner", 28], ["heophatran", 6], ["heonanh", 12], ["bomber", 12], ["warrok", 3], ["anhsu", 6]], siege: true },
      { dur: 100, rifts: [0, 1, 2, 3], waves: [["zombie", 85], ["runner", 32], ["thuyma", 20], ["thietma", 3], ["spitter", 14], ["bomber", 14], ["anhsu", 8]] },
      { dur: 105, rifts: [0, 1, 2, 3], waves: [["zombie", 90], ["runner", 34], ["heonanh", 14], ["thietbinh", 24], ["spitter", 14], ["bomber", 14], ["warrok", 4], ["anhsu", 10]] },
      { dur: 130, rifts: [0, 1, 2, 3], waves: [["zombie", 70], ["runner", 26], ["spitter", 10], ["bomber", 10], ["anhsu", 8], ["huyetsu", 1]], boss: true },
    ],
    nodes: { 0: "all" },
    allies: [
      { id: "diep", vi: "Lâm Diệp", x: 7, z: 1.6, tint: "#5ad080" },
      { id: "tu", vi: "Lão Từ", x: 12, z: -1.6, tint: "#e8c868" },
    ],
    talk: {
      start: [
        ["ke", "Phi Thăng Đài. Bậc đá trắng nhô lên trên biển mây. Ở đây trời gần tới mức nghe được tiếng sấm thở."],
        ["tu", "Quỷ Cơ."],
        ["me", "Lão Từ?! Sao ông lên được tới đây?"],
        ["tu", "Ta đi theo ngươi từ Tử Vân Cốc. Có một chuyện ta giấu ba mươi năm. Đến lúc phải nói rồi."],
        ["tu", "Trên đài này, sét phi thăng đánh liên tục - nó không chọn ai, người hay quái đều trúng. Thấy vòng tím thì tránh, hoặc dụ quái vào."],
        ["diep", "Lão già, nói nhanh đi. Bọn ta sắp không còn thời gian."],
      ],
      day: {
        1: [["tu", "Ba mươi năm trước có một tu sĩ trẻ đứng ở đây độ phi thăng kiếp. Hắn sợ. Hắn bỏ chạy giữa kiếp."],
            ["tu", "Sét đánh nát đạo tâm hắn làm đôi. Một nửa rơi xuống bờ suối dưới chân núi, thành một đứa bé không có ký ức."]],
        2: [["me", "...Bờ suối. Cùng chỗ với tấm bia."],
            ["tu", "Nửa còn lại ở lại trên trời. Nó đói. Nó mở khe trời để nuốt trăng, nuốt linh khí, để tự mình thành tiên mà không cần qua kiếp."],
            ["tu", "Người ta gọi nó là Huyết Nguyệt Sứ."]],
        3: [["diep", "Vậy hắn... là ngươi?"],
            ["me", "Là nửa ta đã bỏ chạy."],
            ["tu", "Và ta là người đã dạy tu sĩ trẻ đó. Ta cũng bỏ chạy đêm ấy. Lần này ta không chạy nữa - ta đã nói rồi mà."]],
        4: [["tu", "Đêm nay quân của hắn kéo lên công đài. Giữ các toà tháp."]],
        5: [["diep", "Dù ngươi là ai, ngươi đã giữ làng, giữ cốc, giữ ải, giữ biển, giữ nước. Hắn không làm được việc nào cả."],
            ["me", "Cảm ơn, Lâm Diệp."]],
        6: [["tu", "Đêm cuối. Hắn sẽ tự xuống. Hắn biết mọi chiêu của ngươi - vì đó cũng là chiêu của hắn."],
            ["tu", "Hắn dịch chuyển ra sau lưng: thấy vòng đỏ ở phía sau thì lướt lên trước. Dưới nửa máu hắn tách bóng."],
            ["me", "Lão Từ. Nếu ta thắng, ta sẽ phải phi thăng, phải không?"],
            ["tu", "Phải. Và lần này, đừng chạy."]],
      },
      night: {
        6: [["su", "Cuối cùng cũng tới. Nửa yếu đuối của ta."],
            ["su", "Ngươi giữ một tấm bia đá và gọi đó là đạo. Ta nuốt cả mặt trăng. Ai mới là tu sĩ thật?"],
            ["me", "Người không bỏ chạy."],
            ["ke", "Trăng máu vỡ thành ngàn mảnh. Huyết Nguyệt Sứ bước xuống từ khe trời, mang khuôn mặt của Quỷ Cơ."]],
      },
      win: [
        ["ke", "Huyết Nguyệt Sứ khuỵu xuống. Áo đỏ tan thành tro, chỉ còn một bóng mờ giống hệt Quỷ Cơ."],
        ["su", "...Ngươi đứng yên trong kiếp. Ta thì không. Hoá ra chỉ khác nhau có vậy."],
        ["su", "Nhưng khe trời không do mình ta mở. Trên Linh giới có kẻ đã chỉ đường cho ta... Hắn vẫn đang chờ."],
        ["ke", "Bóng mờ tan vào người Quỷ Cơ. Đạo tâm khép lại. Sấm im bặt - rồi chín đạo sét trắng cùng giáng xuống Phi Thăng Đài."],
        ["tu", "Đi đi. Lần này đừng chạy."],
        ["diep", "Ta sẽ theo sau. Đừng có chết trước khi ta lên tới đó."],
        ["ke", "Hết Nhân giới. Quỷ Cơ phi thăng lên Linh giới. (Linh giới: sắp có)"],
      ],
      lose: [["tu", "Ngã xuống không phải là chạy trốn. Đứng dậy."]],
    },
  },
];

// hộp hội thoại: lines = [[người, câu], ...] -> bấm / Enter / Space để tiếp, Esc bỏ qua cả đoạn. Trả về hàm "tiếp" (cho bot).
export function showTalk(lines, onDone) {
  const box = document.getElementById("thoai");
  if (!lines?.length) { onDone(); return () => {}; }
  let i = -1, done = false;
  const show = () => {
    const [w, txt] = lines[i], P = WHO[w] ?? WHO.ke;
    box.querySelector(".ic").textContent = P.ic; box.querySelector(".ic").style.color = P.col; box.querySelector(".ic").style.borderColor = P.col;
    box.querySelector("b").textContent = P.vi; box.querySelector("b").style.color = P.col;
    box.querySelector("p").textContent = txt; box.querySelector("p").classList.toggle("ke", w === "ke");
    box.querySelector("small").textContent = `${i + 1} / ${lines.length} · bấm / Enter tiếp · Esc bỏ qua`;
  };
  const end = () => { if (done) return; done = true; box.classList.remove("show"); removeEventListener("keydown", onKey, true); box.onclick = null; onDone(); };
  const next = () => { if (done) return; if (++i >= lines.length) end(); else show(); };
  const onKey = (e) => { if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); e.stopPropagation(); next(); } else if (e.code === "Escape") { e.preventDefault(); e.stopPropagation(); end(); } };
  addEventListener("keydown", onKey, true); box.onclick = next;
  box.classList.add("show"); next();
  return next;
}

const SOON = [[7, "Linh giới · Yêu Vực"]];
// danh sách chương trong menu
export function buildStoryMenu(el, onPick) {
  const s = loadSave();
  el.innerHTML = `<div class="cg">Cảnh giới đã đạt: <b>${["Luyện Khí", "Trúc Cơ", "Kim Đan", "Nguyên Anh", "Hóa Thần", "Luyện Hư", "Hợp Thể", "Đại Thừa"][s.realm]}</b> <small>(giữ qua các chương)</small></div>` +
    CHAPTERS.map((c) => { const lock = c.id > s.unlocked, ok = s.done.includes(c.id);
      return `<button class="ch${lock ? " khoa" : ""}" data-id="${c.id}" ${lock ? "disabled" : ""}><b>${ok ? "✔ " : lock ? "🔒 " : ""}${c.vi}</b><small>${c.vung} · ${c.sub}</small></button>`; }).join("") +
    SOON.filter((c) => !CHAPTERS.some((q) => q.id === c[0])).slice(0, 1).map((c) => `<button class="ch khoa" disabled><b>🔒 Chương ${c[0]} · ${c[1]}</b><small>sắp có</small></button>`).join("") + `<button class="back">‹ Quay lại</button>`;
  for (const b of el.querySelectorAll(".ch[data-id]")) b.onclick = () => onPick(CHAPTERS.find((c) => c.id === +b.dataset.id));
  return el;
}

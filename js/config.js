/* ============================================================
   config.js — 请柬文字配置（改完刷新页面即可生效）

   ★ 背景音乐 / 微电影的路径不在这里，
     请在 index.html 里直接改 <audio id="bgm"> 与 <video id="wVideo"> 的 src。
     （这样音乐和视频都用「标签链接」，替换时一眼就能找到。）

   ★★★ 替换照片方式 ★★★
     1. 把新照片按「主题-序号」规则放进 assets/img/ 目录：
        初见-01~04.webp、相知-01~06.webp、热恋-01~06.webp、
        相守-01~06.webp、成礼-01~06.webp（原比例，不裁脸，建议 WebP）。
     2. 在下方 CONFIG.story[i].photos 数组里改文件名即可，
        数组顺序 = 页面显示顺序：第 1 张为主图，之后按版面分组依次排布。
     3. 保存后刷新页面生效；旧内嵌照片键名（p012-1 等）已不再使用。
     4. 如需新增/删除某张，直接增减数组项；每章 1~6 张都能自适应排版。
   ============================================================ */

const CONFIG = {
  // ★ 云服务（WorkBuddy 云服务 publicConfig）：祝福墙留言保存到云端，所有访客共享可见
  //   以下均为可公开的前端配置（浏览器里本来就能看到），不要在此放任何私钥
  cloud: {
    endpoint: "https://wedding-invitation-22860.app.workbuddy.host",
    oauthRelayBaseUrl: "https://www.workbuddy.cn/v2/as/genie-baas/oauth",
    publishableKey: "wbpk_mOxAIXTxM7643KJHyLtYCh_542XnuopWsu35hDrfyArMl91pxl9K4nq"
  },
  groom: "卫玉慧",                   // 新郎名字
  bride: "徐卫钰",                   // 新娘名字
  groomPhone: "15210011497",         // 新郎联系电话（仅弹框展示，页面不显示号码）
  bridePhone: "18767538540",         // 新娘联系电话（仅弹框展示，页面不显示号码）
  bgmRate: 1.4,                      // ★ 背景音乐倍速：1=原速，1.5=快 50%（约 5:06 → 3:24）；可填 0.5~2
  family: "卫府",                    // 主题府名
  date: "2027-01-31T00:00:00",       // 婚期（用于倒计时；具体开席时间待补充）
  dateText: "2027年01月31日（周日）",
  lunar: "农历 腊月二十四",
  hall: "卫府 · 喜宴",
  venue: "北杜坞村 · 卫府喜宴",
  address: "山西省运城市新绛县北杜坞村",
  lng: "", lat: "",                 // 尚未提供精确坐标，导航默认按地址搜索
  photos: [],                         // 保留供照片电影使用
  /* 故事章节：layout 对应「纱影叠光」五章版式；photos 填 assets/img/ 下的文件名 */
  story: [
    { date:"2021 · SPRING", title:"初 见", layout:"veil",
      text:"那年风软，你提裙自光里来，惊鸿一瞥，便入了眉眼。",
      sub:"— 轻纱半掩，一眼便许了余生",
      photos:["assets/img/初见-01.webp","assets/img/初见-02.webp","assets/img/初见-03.webp","assets/img/初见-04.webp"] },
    { date:"2023 · SUMMER", title:"相 知", layout:"white",
      text:"缓步相询，方知你眉目温良，心下有定，恰合我意。",
      sub:"— 一袭素纱，是两姓相许的第一份郑重",
      photos:["assets/img/相知-01.webp","assets/img/相知-02.webp","assets/img/相知-03.webp","assets/img/相知-04.webp","assets/img/相知-05.webp","assets/img/相知-06.webp"] },
    { date:"2024 · SUMMER", title:"热 恋", layout:"pink",
      text:"粉裙流转处，眼底笑意藏不住，连春风也替我们传话。",
      sub:"— 心悦君兮，风月皆知",
      photos:["assets/img/热恋-01.webp","assets/img/热恋-02.webp","assets/img/热恋-03.webp","assets/img/热恋-04.webp","assets/img/热恋-05.webp","assets/img/热恋-06.webp"] },
    { date:"2025 · AUTUMN", title:"相 守", layout:"stay",
      text:"自怦然至相许，愿朝暮并肩，共度四时烟火。",
      sub:"— 柴米清欢，便是白首之约",
      photos:["assets/img/相守-01.webp","assets/img/相守-02.webp","assets/img/相守-03.webp","assets/img/相守-04.webp","assets/img/相守-05.webp","assets/img/相守-06.webp"] },
    { date:"2027 · JANUARY", title:"成 礼", layout:"red",
      text:"腊月廿四，北杜坞村，备薄酒一樽，恭候亲友共证嘉礼。",
      sub:"— 结发为夫妻，恩爱两不疑",
      tagTitle:"定良盟",      // ★ 成礼章标签·标题（红底墨字金描边，建议 4~6 字；留空则不显示标题）
      tagText:"天地为证，岁月为媒。\n" +
          "两心相契，谨订良缘。",  // ★ 成礼章标签·内容（建议 8~16 字；两项都留空 = 整块标签不显示）
      photos:["assets/img/成礼-02.webp","assets/img/成礼-01.webp","assets/img/成礼-06.webp","assets/img/成礼-03.webp"] }
  ]
};

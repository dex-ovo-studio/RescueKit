const { cfg, connected, demo, apply, open } = require("../../service");
Page({
  data: {
    cfg,
    connected,
    demo,
    choice: -1,
    busy: false,
    result: null,
    notice: connected
      ? cfg.privacy
      : "仅在本机保存最近一次申请方向，不发送昵称和邮箱。请用虚构昵称和 example.org 邮箱。",
  },
  open,
  onLoad() {
    wx.setNavigationBarTitle({ title: cfg.nav.apply });
  },
  choose(e) {
    this.setData({ choice: Number(e.detail.value) });
  },
  async submit(e) {
    if (this.data.busy) return;
    this.setData({ busy: true });
    const v = e.detail.value;
    try {
      const result = await apply({
        nickname: v.nickname,
        email: v.email.trim(),
        direction: cfg.directions[this.data.choice],
        consent: (v.consent || []).includes("yes"),
      });
      this.setData({ result });
    } catch (err) {
      wx.showToast({ title: err.message, icon: "none" });
    } finally {
      this.setData({ busy: false });
    }
  },
});

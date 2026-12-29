const {
  cfg,
  connected,
  demo,
  status,
  storageKey,
  states,
  open,
} = require("../../service");
Page({
  data: { cfg, connected, demo, item: null, states, busy: false },
  open,
  onShow() {
    wx.setNavigationBarTitle({ title: cfg.nav.me });
    if (cfg.features.apply && !connected) this.lookup();
  },
  async lookup(e) {
    if (this.data.busy) return;
    this.setData({ busy: true, item: null });
    try {
      const item = await status(connected ? e.detail.value.receipt.trim() : "");
      this.setData({ item });
    } catch (err) {
      wx.showToast({ title: err.message, icon: "none" });
    } finally {
      this.setData({ busy: false });
    }
  },
  clear() {
    if (!connected) {
      try {
        wx.removeStorageSync(storageKey);
      } catch {
        wx.showToast({ title: "本机记录清除失败，请重试", icon: "none" });
        return;
      }
    }
    this.setData({ item: null });
  },
});

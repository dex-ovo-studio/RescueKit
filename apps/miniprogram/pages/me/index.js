const {
  withDisplay,
  cfg,
  connected,
  demo,
  status,
  storageKey,
  states,
  open,
} = require("../../service");

const screen = {
  data: {
    cfg,
    connected,
    demo,
    item: null,
    states,
    busy: false,
    visible: true,
    issue: "",
    confirming: false,
    cleared: false,
  },
  open,
  sequence: 0,
  onShow() {
    wx.setNavigationBarTitle({ title: cfg.nav.me });
    if (!cfg.features.apply) return;
    if (connected) this.setData({ visible: true });
    else this.lookup();
  },
  onHide() {
    // Unmount the native receipt input. Ignore any response that arrives later.
    if (connected) {
      this.clear();
      this.setData({ visible: false });
    }
  },
  onUnload() {
    this.sequence++;
  },
  edit() {
    if (this.data.issue) this.setData({ issue: "" });
  },
  async lookup(e) {
    if (!cfg.features.apply || this.data.busy || !this.data.visible) return;
    if (connected && this.data.item) return;
    const request = ++this.sequence;
    const value = e && e.detail && e.detail.value;
    // The keyboard sends a string, the submit button sends form values.
    const receipt = typeof value === "string" ? value : value && value.receipt;
    this.setData({
      busy: true,
      item: null,
      issue: "",
      confirming: false,
      cleared: false,
    });
    try {
      const item = await status(
        typeof receipt === "string" ? receipt.trim() : "",
      );
      if (request === this.sequence) this.setData({ item, busy: false });
    } catch (err) {
      if (request !== this.sequence) return;
      this.setData({ issue: err.message, busy: false });
      if (!connected) wx.showToast({ title: err.message, icon: "none" });
    }
  },
  confirmClear() {
    this.setData({ confirming: true });
  },
  cancelClear() {
    this.setData({
      confirming: false,
      issue: this.data.item ? "" : this.data.issue,
    });
  },
  clear() {
    if (!cfg.features.apply) return;
    this.sequence++;
    if (!connected) {
      try {
        wx.removeStorageSync(storageKey);
      } catch {
        const issue = "本机记录清除失败，请重试";
        this.setData({ issue, busy: false });
        wx.showToast({ title: issue, icon: "none" });
        return;
      }
    }
    this.setData({
      item: null,
      issue: "",
      busy: false,
      confirming: false,
      cleared: !connected,
    });
  },
};
Page(withDisplay(screen));

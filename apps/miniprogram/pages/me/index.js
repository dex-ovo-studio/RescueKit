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

const idle = {
  item: null,
  busy: false,
  issue: "",
  confirming: false,
  cleared: false,
};
const active = (page) => cfg.features.apply && !page.away && page.data.visible;
function currentPrompt(page, e) {
  const id = e?.currentTarget?.dataset?.confirmation;
  const { confirming, confirmation } = page.data;
  return confirming && (id === confirmation || id === String(confirmation));
}

// Compare the stored value, including damaged records, without binding it to
// the view. Forget the snapshot on refresh, removal or leaving the page.
const snapshots = new WeakMap();
function localVersion() {
  const record = wx.getStorageSync(storageKey);
  if (record !== undefined && record !== null && record !== "")
    return JSON.stringify(record);
}

const screen = {
  data: {
    cfg,
    connected,
    demo,
    ...idle,
    states,
    visible: true,
    confirmation: 0,
  },
  open,
  sequence: 0,
  onShow() {
    wx.setNavigationBarTitle({ title: cfg.nav.me });
    if (!cfg.features.apply) return;
    if (!this.data.visible) this.setData({ visible: true });
    if (!connected) this.lookup();
  },
  onHide() {
    // Unmount the native receipt input and expire any local prompt.
    this.sequence++;
    snapshots.delete(this);
    this.setData({ ...idle, visible: false });
  },
  onUnload() {
    this.sequence++;
    snapshots.delete(this);
  },
  edit() {
    if (connected && active(this) && this.data.issue)
      this.setData({ issue: "" });
  },
  async lookup(e) {
    if (!active(this) || this.data.busy) return;
    if (connected && this.data.item) return;
    const request = ++this.sequence;
    const value = e && e.detail && e.detail.value;
    // The keyboard sends a string, the submit button sends form values.
    const receipt = typeof value === "string" ? value : value && value.receipt;
    this.setData({ ...idle, busy: true });
    if (!connected) {
      snapshots.delete(this);
      try {
        const version = localVersion();
        if (version !== undefined) snapshots.set(this, version);
      } catch {
        // A failed read cannot authorize deletion. The service reports errors.
      }
    }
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
    if (!active(this) || connected || this.data.busy || this.data.confirming)
      return;
    if (!this.data.item && !this.data.issue) return;
    if (!snapshots.has(this)) return this.lookup();
    this.setData({
      confirming: true,
      confirmation: this.data.confirmation + 1,
    });
  },
  cancelClear(e) {
    if (!active(this) || connected || !currentPrompt(this, e)) return;
    this.setData({
      confirming: false,
      issue: this.data.item ? "" : this.data.issue,
    });
  },
  clear(e) {
    if (!active(this)) return;
    if (!connected) {
      if (!currentPrompt(this, e) || !snapshots.has(this)) return;
      try {
        // Recheck on every attempt, including after a failed removal.
        if (localVersion() !== snapshots.get(this)) return this.lookup();
        wx.removeStorageSync(storageKey);
        snapshots.delete(this);
      } catch {
        const issue = "本机记录清除失败，请重试";
        this.setData({ issue, busy: false });
        wx.showToast({ title: issue, icon: "none" });
        return;
      }
    }
    this.sequence++;
    this.setData({ ...idle, cleared: !connected });
  },
};
Page(withDisplay(screen));

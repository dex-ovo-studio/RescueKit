const {
  withDisplay,
  cfg,
  connected,
  demo,
  applicationErrors,
  apply,
  open,
} = require("../../service");

const agreed = (value) => Array.isArray(value) && value.includes("yes");
const locked = ({ busy, uncertain, result }) => busy || uncertain || !!result;

const screen = {
  data: {
    cfg,
    connected,
    demo,
    choice: -1,
    consent: false,
    focus: "",
    errors: {},
    issue: "",
    uncertain: false,
    busy: false,
    result: null,
    waitingReceipt: false,
    reconfirm: false,
    notice: connected
      ? cfg.privacy
      : "请使用虚构昵称和 example.org 邮箱。本机只保留最近一次服务方向，不保存昵称或邮箱。",
  },
  open,
  onLoad() {
    wx.setNavigationBarTitle({ title: cfg.nav.apply });
  },
  onShow() {
    this.backgrounded = false;
  },
  onHide() {
    this.backgrounded = true;
    if (!this.data.result) {
      // Never reapply an earlier checkbox event on return.
      if (this.data.consent || this.data.busy) {
        this.setData({ consent: false, reconfirm: true, focus: "" });
      }
      return;
    }
    if (connected) this.setData({ result: { state: this.data.result.state } });
    else this.setData({ result: null, choice: -1, consent: false });
  },
  onUnload() {
    this.unloaded = true;
    this.unseen = null;
  },
  reveal() {
    if (this.backgrounded || this.unloaded || !this.unseen) return;
    const result = this.unseen;
    this.unseen = null;
    this.setData({ result, waitingReceipt: false });
  },
  next() {
    this.setData({ focus: "email" });
  },
  blur(e) {
    if (this.data.focus === e.currentTarget.id) this.setData({ focus: "" });
  },
  // Keep free text in the native inputs, including during a retry.
  edit(e) {
    const field = e.currentTarget.id;
    const value = e.detail.value;
    this.review(field, field === "email" ? value.trim() : value);
  },
  review(field, value) {
    if (!this.data.errors[field]) return;
    const errors = { ...this.data.errors };
    const error = applicationErrors({ [field]: value })[field];
    if (error) errors[field] = error;
    else delete errors[field];
    this.setData({ errors });
  },
  choose(e) {
    if (locked(this.data)) return;
    const value = e.detail.value;
    if (
      typeof value !== "number" &&
      !(typeof value === "string" && /^\d+$/.test(value))
    )
      return;
    const choice = Number(value);
    if (!Number.isInteger(choice) || !cfg.directions[choice]) return;
    this.setData({ choice });
    this.review("direction", cfg.directions[choice]);
  },
  agree(e) {
    if (this.away || locked(this.data)) return;
    const consent = agreed(e.detail.value);
    this.revoked = !consent;
    this.setData({ consent, reconfirm: !consent && this.data.reconfirm });
    this.review("consent", consent);
  },
  resume() {
    if (this.data.uncertain) this.setData({ uncertain: false, issue: "" });
  },
  async submit(e) {
    if (this.away || !cfg.features.apply || locked(this.data)) return;
    const v = e.detail.value;
    const fields = {
      nickname: v.nickname,
      email: typeof v.email === "string" ? v.email.trim() : "",
      direction: cfg.directions[this.data.choice],
      consent: !this.revoked && !this.data.reconfirm && agreed(v.consent),
    };
    const errors = applicationErrors(fields);
    if (Object.keys(errors).length) {
      const focus = errors.nickname ? "nickname" : errors.email ? "email" : "";
      this.setData({ errors, focus, issue: "" });
      return;
    }
    this.setData({ busy: true, errors: {}, issue: "", focus: "" });
    try {
      const response = await apply(fields);
      if (this.unloaded) return;
      // A request can finish after the user switches away. Keep an unseen receipt
      // out of the hidden view. Only the same page can reveal it, once, on tap.
      if (connected && this.backgrounded) {
        this.unseen = response;
        this.setData({
          result: { state: response.state },
          waitingReceipt: true,
          busy: false,
        });
      } else this.setData({ result: response, busy: false });
    } catch (err) {
      if (this.unloaded) return;
      this.setData({
        issue: err.message,
        busy: false,
        uncertain: !!err.uncertain,
        consent: err.uncertain || this.data.reconfirm ? false : fields.consent,
        reconfirm: !!err.uncertain || this.data.reconfirm,
      });
      if (!connected) wx.showToast({ title: err.message, icon: "none" });
    }
  },
};
Page(withDisplay(screen));

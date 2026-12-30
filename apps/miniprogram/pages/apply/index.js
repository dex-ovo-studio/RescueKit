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
const editable = (page) =>
  cfg.features.apply && !page.away && !page.unloaded && !locked(page.data);
const hasWork = (page) =>
  page.hasNickname ||
  page.hasEmail ||
  page.data.choice >= 0 ||
  page.data.consent;

// Do not mirror either text field in page data or storage. A host warning
// belongs to the visible page that requested it. Ignore older callbacks.
function syncLeave(page, refresh = false) {
  if (!cfg.features.apply || page.away || page.unloaded) return;
  const d = page.data;
  const message =
    connected && (d.busy || d.uncertain || d.waitingReceipt)
      ? "离开前请核对申请结果，及时保存回执。"
      : !d.result && hasWork(page)
        ? "离开本页会清空未提交的内容。"
        : "";
  const previous = page.warning;
  if (
    previous?.message === message &&
    (!refresh || (!message && !previous.armed))
  )
    return;
  const hint = (text) => {
    if (page.data.leaveHint !== text) page.setData({ leaveHint: text });
  };
  page.warning = null;
  hint("");
  if (!message) {
    if (previous?.armed) {
      // Retry a rejected cleanup on the next visit to this same page, never
      // from a callback that might arrive after a different edit or page.
      const clearing = (page.warning = {
        message: "",
        armed: false,
        pending: true,
      });
      const failed = () => {
        if (page.warning !== clearing || page.unloaded) return;
        clearing.armed = true;
        clearing.pending = false;
      };
      const success = () => {
        if (page.warning === clearing && !page.unloaded)
          clearing.pending = false;
      };
      try {
        wx.disableAlertBeforeUnload({ success, fail: failed });
      } catch {
        failed();
      }
    }
    return;
  }
  const guard = (page.warning = { message, armed: false });
  const fallback = () => {
    if (page.warning !== guard || page.away || page.unloaded) return;
    // A failed refresh does not revoke a previous registration.
    guard.armed = !!(previous?.armed || previous?.pending);
    hint(message);
  };
  try {
    if (
      typeof wx.enableAlertBeforeUnload !== "function" ||
      typeof wx.disableAlertBeforeUnload !== "function" ||
      (typeof wx.canIUse === "function" &&
        (!wx.canIUse("enableAlertBeforeUnload") ||
          !wx.canIUse("disableAlertBeforeUnload")))
    )
      return fallback();
    guard.armed = true;
    wx.enableAlertBeforeUnload({ message, fail: fallback });
  } catch {
    fallback();
  }
}

// Reuse the same validation used at submit. Only fixed labels and booleans
// are visible in the progress model. Native inputs remain the source of truth.
const required = [
  ["nickname", "昵称"],
  ["email", "联系邮箱"],
  ["direction", "服务方向"],
  ["consent", "资料使用说明"],
];
function progress(checks = required.map(([key]) => ({ key, ok: false }))) {
  const missing = checks.findIndex((item) => !item.ok);
  return {
    checks,
    count: checks.filter((item) => item.ok).length,
    next: missing < 0 ? "" : required[missing][1],
  };
}
function setChecked(page, key, ok) {
  const current = page.data.progress.checks;
  if (!current.some((item) => item.key === key && item.ok !== ok)) return;
  const checks = current.map((item) => (item.key === key ? { key, ok } : item));
  page.setData({ progress: progress(checks) });
}

const screen = {
  data: {
    cfg,
    connected,
    demo,
    progress: progress(),
    choice: -1,
    consent: false,
    focus: "",
    errors: {},
    issue: "",
    uncertain: false,
    busy: false,
    result: null,
    waitingReceipt: false,
    leaveHint: "",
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
    syncLeave(this, true);
  },
  onHide() {
    this.backgrounded = true;
    if (this.data.busy && connected) this.interrupted = true;
    if (!this.data.result) {
      // Never reapply an earlier checkbox event on return.
      this.revoked = true;
      setChecked(this, "consent", false);
      if (hasWork(this) || this.data.busy) {
        this.setData({ consent: false, reconfirm: true, focus: "" });
      } else if (this.data.focus) this.setData({ focus: "" });
      return;
    }
    if (connected) this.setData({ result: { state: this.data.result.state } });
    else
      this.setData({
        result: null,
        choice: -1,
        consent: false,
        progress: progress(),
      });
  },
  onUnload() {
    this.unloaded = true;
    this.warning = null;
    this.unseen = null;
  },
  reveal() {
    if (this.backgrounded || this.unloaded || !this.unseen) return;
    const result = this.unseen;
    this.unseen = null;
    this.setData({ result, waitingReceipt: false });
    syncLeave(this);
  },
  next() {
    if (!editable(this)) return;
    this.setData({ focus: "email" });
  },
  blur(e) {
    if (!editable(this)) return;
    if (this.data.focus === e.currentTarget.id) this.setData({ focus: "" });
  },
  // Keep free text in the native inputs, including during a retry.
  edit(e) {
    if (!editable(this)) return;
    const field = e.currentTarget.id;
    const value = e.detail.value;
    if (typeof value !== "string") return;
    if (field === "nickname") this.hasNickname = !!value;
    else if (field === "email") this.hasEmail = !!value;
    else return;
    syncLeave(this);
    this.review(field, field === "email" ? value.trim() : value);
  },
  review(field, value) {
    const error = applicationErrors({ [field]: value })[field];
    setChecked(this, field, !error);
    if (!this.data.errors[field]) return;
    const errors = { ...this.data.errors };
    if (error) errors[field] = error;
    else delete errors[field];
    this.setData({ errors });
  },
  choose(e) {
    if (!editable(this)) return;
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
    syncLeave(this);
  },
  agree(e) {
    if (!editable(this)) return;
    const consent = agreed(e.detail.value);
    this.revoked = !consent;
    this.setData({ consent, reconfirm: !consent && this.data.reconfirm });
    this.review("consent", consent);
    syncLeave(this);
  },
  resume() {
    if (this.away || !this.data.uncertain) return;
    this.setData({ uncertain: false, issue: "" });
    syncLeave(this);
  },
  async submit(e) {
    if (!editable(this)) return;
    const v = e.detail.value;
    const fields = {
      nickname: v.nickname,
      email: typeof v.email === "string" ? v.email.trim() : "",
      direction: cfg.directions[this.data.choice],
      consent: !this.revoked && !this.data.reconfirm && agreed(v.consent),
    };
    this.hasNickname = !!fields.nickname;
    this.hasEmail = !!v.email;
    const errors = applicationErrors(fields);
    const summary = progress(
      required.map(([key]) => ({ key, ok: !errors[key] })),
    );
    if (Object.keys(errors).length) {
      const focus = errors.nickname ? "nickname" : errors.email ? "email" : "";
      this.setData({
        errors,
        focus,
        issue: "",
        progress: summary,
        consent: fields.consent,
      });
      syncLeave(this);
      return;
    }
    this.interrupted = false;
    this.setData({
      busy: true,
      errors: {},
      issue: "",
      focus: "",
      progress: summary,
    });
    syncLeave(this);
    try {
      const response = await apply(fields);
      if (this.unloaded) return;
      this.hasNickname = this.hasEmail = false;
      // A return before the reply must behave like a return after the reply.
      // Keep the unseen receipt outside the view until the visitor asks for it.
      if (connected && this.interrupted) {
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
      setChecked(this, "consent", this.data.consent);
      if (!connected) wx.showToast({ title: err.message, icon: "none" });
    } finally {
      syncLeave(this);
    }
  },
};
Page(withDisplay(screen));

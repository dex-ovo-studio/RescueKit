// Local adapter for the archived view. No accounts, storage or network.
const model = require("../../sample");
Page({
  data: { model, slide: 0 },
  slideChange(e) {
    this.setData({ slide: e.detail.current });
  },
  open(e) {
    const { view, key } = e.currentTarget.dataset;
    let item;
    if (view === "event") item = model.events.find((x) => x.id === key);
    else if (view === "story") item = model.stories.find((x) => x.id === key);
    else if (view === "message") item = model.latest;
    else item = model.quick.find((x) => x.id === view);
    if (item)
      wx.showModal({
        title: item.title || item.name,
        content: item.detail,
        showCancel: false,
      });
  },
});

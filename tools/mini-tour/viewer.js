// This viewer only switches pre-rendered examples. All state lives in this tab.
const byId = (id) => document.getElementById(id);
const back = byId("back");
const preview = byId("preview");
const trail = [];
let current,
  recorded = false;

function show(target, previous, anchor, trigger) {
  const id = target === "records" ? (recorded ? "me" : "empty") : target;
  if (current === id && !previous) {
    preview.querySelector(".error")?.scrollIntoView({ block: "center" });
    return;
  }
  if (current && !previous && anchor !== ".contact-toggle")
    trail.push({
      id: current.replace(/-contact$/, ""),
      recorded,
      top: scrollY,
      // Store the activating item in the immutable snapshot, not a DOM reference.
      item: Array.from(preview.querySelectorAll("[data-go]")).indexOf(trigger),
    });
  if (trail.length > 60) trail.shift();
  if (previous) recorded = previous.recorded;
  else if (id === "saved" || id === "me") recorded = true;
  else if (id === "cleared") recorded = false;

  const scene = byId(id);
  const { page, group, title, note, next } = scene.dataset;
  preview.replaceChildren(byId("skin-" + page).content.cloneNode(true), scene.content.cloneNode(true));
  preview.querySelector(".shell").classList.toggle("type-lg", document.body.classList.contains("large"));
  byId("topic").textContent = title;
  byId("note").textContent = note;
  byId("next").dataset.go = next;
  byId("next").textContent = byId(next).dataset.title;
  for (const tab of document.querySelectorAll("nav button")) {
    const active = tab.dataset.go === (group === "me" ? "records" : group);
    if (active) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }
  back.disabled = !trail.length && !id.endsWith("-contact");
  if (anchor) {
    const el = preview.querySelector(anchor);
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "nearest" });
    if (anchor === ".contact-toggle" && id.endsWith("-contact"))
      preview.querySelector(".enquiries").scrollIntoView({ block: "nearest" });
  } else if (current) {
    const item = previous && preview.querySelectorAll("[data-go]")[previous.item];
    (item || byId("topic")).focus({ preventScroll: true });
    scrollTo(0, previous ? previous.top : 0);
  }
  current = id;
}

back.onclick = () => {
  if (current.endsWith("-contact")) return show(current.slice(0, -8), null, ".contact-toggle");
  const previous = trail.pop();
  if (previous) show(previous.id, previous);
};
document.addEventListener("click", (e) => {
  const button = e.target.closest("[data-go]");
  if (!button) return;
  const anchor = [".next-story", ".agree", ".contact-toggle"].find((name) => button.matches(name));
  show(button.dataset.go, null, anchor, button);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") back.click();
  if (["Enter", " "].includes(e.key) && e.target.matches('[role="button"]')) {
    e.preventDefault();
    if (!e.repeat) e.target.click();
  }
});
byId("tone").onclick = (e) => {
  const dark = document.documentElement.classList.toggle("night");
  e.currentTarget.setAttribute("aria-pressed", String(dark));
};
byId("scale").onclick = (e) => {
  const large = document.body.classList.toggle("large");
  e.currentTarget.setAttribute("aria-pressed", String(large));
  preview.querySelector(".shell").classList.toggle("type-lg", large);
};
show("home");

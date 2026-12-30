import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Mail,
  Megaphone,
  Menu,
  X,
  CheckCircle2,
  Copy,
  ShieldCheck,
} from "lucide-react";
import cfg from "./config.ts";
import {
  Acknowledgments,
  acknowledgmentEntry,
  directory,
} from "./Acknowledgments.tsx";
import { Hero } from "./Hero.tsx";
import { ReadLink, ReadingView, readingEntry } from "./ReadingView.tsx";
import { Admin } from "./admin.tsx";
import { Form, flash, time } from "./common.tsx";
import { api, states, submitApplication, type Progress } from "./api.ts";
import "./base.css";
import "./site.css";
import "./acknowledgments.css";

const { features: f, nav: n } = cfg;
const recruitmentTitle = "志愿者招募";

function Header({ page }: { page: string }) {
  const [menu, setMenu] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const navigation = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!menu) return;
    const controller = new AbortController();
    const { signal } = controller;
    function dismissOutside({ target }: Event) {
      if (
        target instanceof Node &&
        !toggle.current?.contains(target) &&
        !navigation.current?.contains(target)
      )
        setMenu(false);
    }
    const desktop = window.matchMedia("(min-width: 901px)");
    desktop.addEventListener("change", () => setMenu(false), { signal });
    document.addEventListener("pointerdown", dismissOutside, { signal });
    document.addEventListener("focusin", dismissOutside, { signal });
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          setMenu(false);
          toggle.current?.focus();
        }
      },
      { signal },
    );
    return () => controller.abort();
  }, [menu]);
  const links = [
    "home",
    "about",
    "news",
    "events",
    "contact",
    "status",
  ] as const;
  return (
    <>
      <a
        className="skipContent"
        href="#main-content"
        onClick={(event) => {
          // Hashes select pages here. Keep the current form and route intact.
          event.preventDefault();
          const main = document.getElementById("main-content");
          main?.focus({ preventScroll: true });
          main?.scrollIntoView();
        }}
      >
        跳到正文
      </a>
      <div className="bar">
        <div className="wrap">
          <span>
            <ShieldCheck size={15} />{" "}
            {cfg.demo ? "虚构演示 · 仅限模拟资料" : "志愿者服务"}
          </span>
          <span>本平台不受理紧急求助</span>
        </div>
      </div>
      <header>
        <div className="wrap">
          <a href="#home" className="brand" onClick={() => setMenu(false)}>
            <img alt="" src="/mark.png" />
            <span>
              {cfg.name}
              <small>{cfg.english}</small>
            </span>
          </a>
          <button
            ref={toggle}
            className="mobile"
            aria-controls="site-navigation"
            aria-label="菜单"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
          <nav
            ref={navigation}
            id="site-navigation"
            aria-label="主导航"
            className={menu ? "open" : ""}
            onClick={() => setMenu(false)}
          >
            {links
              .filter((x) => x === "home" || f[x === "status" ? "apply" : x])
              .map((x) => (
                <a
                  className="link"
                  key={x}
                  href={"#" + x}
                  onClick={revisit}
                  aria-current={page === x ? "page" : undefined}
                >
                  {n[x]}
                </a>
              ))}
            {f.apply && (
              <a
                className="cta"
                href="#apply"
                onClick={revisit}
                aria-current={page === "apply" ? "page" : undefined}
              >
                {n.apply} <ArrowRight size={16} />
              </a>
            )}
          </nav>
        </div>
      </header>
    </>
  );
}
function Title({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <>
      <div className="eyebrow">
        <i />
        {eyebrow}
      </div>
      <h2>{title}</h2>
    </>
  );
}
function navigationPage(id: string) {
  const [feed, entry] = id.split("/", 2);
  if (feed !== "news" && feed !== "events") return id;
  if (!f[feed] || (entry !== undefined && !cfg[feed].length)) return "home";
  return feed;
}

// Use the visible section's label, never the raw hash, input or receipt.
function sectionTitle(id: string) {
  const page = navigationPage(id);
  if (page === "join" && f.apply) return recruitmentTitle;
  if (page === "apply" || page === "status") return f.apply ? n[page] : "";
  if (
    page === "news" ||
    page === "events" ||
    page === "about" ||
    page === "contact"
  )
    return f[page] ? n[page] : "";
  return "";
}

function showDestination(id: string, changed = false) {
  const page = navigationPage(id);
  const target = document.getElementById(id) ?? document.getElementById(page);
  if (target instanceof HTMLDetailsElement) {
    target.open = true;
    target.querySelector("summary")?.focus({ preventScroll: true });
  } else if (
    page !== id ||
    (changed && ["news", "events", "join"].includes(page))
  ) {
    // Give keyboard users a stable starting point after a section jump.
    // Removed entries still lead to the feed without opening a replacement.
    const heading = target?.querySelector("h2");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }
  if (target) target.scrollIntoView();
  else {
    if (
      changed &&
      (page !== id || (f.apply && (id === "status" || id === "apply")))
    )
      document.getElementById("main-content")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function followsInPlace(e: React.MouseEvent<HTMLAnchorElement>) {
  return (
    !e.defaultPrevented &&
    e.button === 0 &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.shiftKey &&
    !e.altKey
  );
}

function revisit(e: React.MouseEvent<HTMLAnchorElement>) {
  // Reopening the same link emits no hashchange. Preserve native modified clicks.
  if (!followsInPlace(e)) return;
  if (location.hash !== e.currentTarget.hash) return;
  e.preventDefault();
  if (directory && location.hash === "#thanks") {
    document.getElementById("thanks-title")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    return;
  }
  showDestination(location.hash.slice(1), true);
}

function rememberHeadline(e: React.MouseEvent<HTMLAnchorElement>) {
  if (!followsInPlace(e)) return;
  // Mark only the source entry. Back can restore its link without adding
  // a summary to history or changing where the article's return link leads.
  history.replaceState(
    { ...history.state, headline: e.currentTarget.hash },
    "",
  );
}

function restoreHeadline(previous: string) {
  const hash = history.state?.headline;
  if (hash !== "#" + previous) return false;
  const links = document.querySelectorAll<HTMLAnchorElement>(".headlines a");
  const link = Array.from(links).find((a) => a.hash === hash);
  if (!link) return false;
  link.focus({ preventScroll: true });
  link.scrollIntoView({ block: "center" });
  return true;
}

function Headlines() {
  const news = f.news && cfg.news[0];
  const event = f.events && cfg.events[0];
  if (!news && !event) return null;
  return (
    <section className="headlines" aria-label="首页速览">
      <div className="wrap">
        {[
          news && {
            id: "news/" + news.id,
            label: n.news,
            icon: Megaphone,
            title: news.title,
            date: news.date,
          },
          event && {
            id: "events/" + event.id,
            label: n.events,
            icon: CalendarDays,
            title: event.name,
            date: event.month + " 月 " + event.day + " 日",
          },
        ].map(
          (item) =>
            item && (
              <a
                href={"#" + item.id + "/read"}
                key={item.id}
                onClick={rememberHeadline}
              >
                <strong>
                  <item.icon size={18} aria-hidden />
                  {item.label}
                </strong>
                <span>{item.title}</span>
                <small>{item.date}</small>
                <ChevronRight size={18} aria-hidden />
              </a>
            ),
        )}
      </div>
    </section>
  );
}

function Home() {
  return (
    <main id="main-content" tabIndex={-1}>
      <Hero />
      <Headlines />
      {f.about && (
        <section id="about" className="wrap block cols about">
          <div>
            <Title eyebrow="OUR TEAM" title={n.about} />
            <p className="lead">{cfg.intro}</p>
            <div className="tags">
              {cfg.directions.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            {f.apply && (
              <a className="next" href="#join" onClick={revisit}>
                了解志愿者招募 <ArrowRight size={17} />
              </a>
            )}
          </div>
          <figure>
            <img src="/training.jpg" alt="志愿者一同学习读图的插画" />
          </figure>
        </section>
      )}
      {(f.news || f.events) && (
        <section className="updates">
          <div className="wrap block cols">
            {f.news && (
              <section id="news" aria-label={n.news}>
                <Title eyebrow="NOTICES" title={n.news} />
                {cfg.news.map((x) => (
                  <details key={x.id} id={"news/" + x.id}>
                    <summary>
                      <span>
                        <small>{x.date}</small>
                        <strong>{x.title}</strong>
                      </span>
                      <ChevronRight size={19} />
                    </summary>
                    <ReadLink anchor={"#news/" + x.id} title={x.title} />
                    <p>{x.detail}</p>
                  </details>
                ))}
                {!cfg.news.length && <p>暂无公告</p>}
              </section>
            )}
            {f.events && (
              <section id="events" aria-label={n.events}>
                <Title eyebrow="CALENDAR" title={n.events} />
                {cfg.events.map((x) => (
                  <details key={x.id} id={"events/" + x.id}>
                    <summary>
                      <div className="date">
                        <b>{x.day}</b>
                        {x.month} 月
                      </div>
                      <span>
                        <strong>{x.name}</strong>
                        <small>
                          {x.time} · {x.place} · {x.status}
                        </small>
                      </span>
                      <ChevronRight size={19} />
                    </summary>
                    <ReadLink anchor={"#events/" + x.id} title={x.name} />
                    <p>{x.detail}</p>
                  </details>
                ))}
                {!cfg.events.length && <p>暂无活动</p>}
              </section>
            )}
          </div>
        </section>
      )}
      {f.apply && (
        <section className="wrap block cols" id="join">
          <div>
            <Title eyebrow="JOIN THE TEAM" title={recruitmentTitle} />
            <p className="lead">{cfg.recruit}</p>
            <div className="joinActions">
              <a className="cta" href="#apply">
                {n.apply} <ArrowRight size={17} aria-hidden />
              </a>
              <a className="lookup" href="#status">
                {n.status} <ChevronRight size={17} aria-hidden />
              </a>
            </div>
          </div>
          <ol className="joinSteps" role="list" aria-label="报名流程">
            {[
              ["01", "提交意向", "选择服务方向"],
              ["02", "保存回执", "请妥善保管查询凭据"],
              ["03", n.status, "查看审核结果"],
            ].map(([no, x, sub]) => (
              <li className="step" key={no}>
                <b aria-hidden>{no}</b>
                <strong>{x}</strong>
                <small>{sub}</small>
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}
function Apply() {
  const [receipt, save] = useState("");
  const [unconfirmed, setUnconfirmed] = useState(false);
  const notice = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (unconfirmed) notice.current?.focus();
  }, [unconfirmed]);
  return (
    <main id="main-content" tabIndex={-1} className="panel">
      <Title eyebrow="VOLUNTEER" title={receipt ? "申请已提交" : n.apply} />
      {receipt ? (
        <>
          <p>
            <CheckCircle2 size={19} />{" "}
            请保存以下回执，离开后无法再次显示。持有者可查询进度。
          </p>
          <code className="receipt">{receipt}</code>
          <div className="buttons">
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(receipt);
                  flash("已复制");
                } catch {
                  flash("请选中回执后手动复制");
                }
              }}
            >
              <Copy size={17} />
              复制回执
            </button>
            <a href="#status">{n.status}</a>
          </div>
        </>
      ) : (
        <>
          <p>{cfg.recruit}</p>
          <Form
            send={async (data) => {
              if (unconfirmed) return;
              const result = await submitApplication({
                ...data,
                consent: data.consent === "on",
              });
              if (result === null) setUnconfirmed(true);
              else save(result);
            }}
          >
            <div className="grid">
              <label>
                昵称
                <input
                  name="nickname"
                  placeholder={cfg.demo ? "例如 小杉" : "你的称呼"}
                  maxLength={32}
                  required
                />
              </label>
              <label>
                联系邮箱
                <input
                  name="email"
                  placeholder={
                    cfg.demo ? "volunteer@example.org" : "用于接收联系"
                  }
                  type="email"
                  maxLength={120}
                  required
                />
              </label>
            </div>
            <label>
              服务方向
              <select name="direction" required defaultValue="">
                <option value="" disabled>
                  请选择
                </option>
                {cfg.directions.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <p className="info">{cfg.privacy}</p>
            <label className="check">
              <input type="checkbox" required name="consent" />
              我已阅读并同意以上说明
            </label>
            {unconfirmed && (
              <div className="info">
                <p role="alert" tabIndex={-1} ref={notice}>
                  无法确认提交结果。申请可能已送达，请先向组织核实。确认未收到后，再返回填写并提交。
                </p>
                {f.contact && (
                  <a href={"mailto:" + cfg.contact}>{cfg.contact}</a>
                )}
              </div>
            )}
            <div className="buttons">
              {unconfirmed ? (
                <button
                  key="resume"
                  type="button"
                  className="light"
                  onClick={(event) => {
                    setUnconfirmed(false);
                    event.currentTarget.form?.querySelector("input")?.focus();
                  }}
                >
                  返回填写
                </button>
              ) : (
                <button key="submit" type="submit">
                  提交申请 <ArrowRight size={17} />
                </button>
              )}
              <a href="#status">已有回执</a>
            </div>
          </Form>
        </>
      )}
    </main>
  );
}
function Status() {
  const [item, setItem] = useState<Progress>();
  return (
    <main id="main-content" tabIndex={-1} className="panel">
      <Title eyebrow="APPLICATION" title={n.status} />
      <Form
        send={async (v) => {
          setItem(undefined);
          setItem(await api<Progress>("status", v));
        }}
      >
        <label>
          申请回执
          <input
            name="receipt"
            autoComplete="off"
            placeholder="粘贴提交后收到的 48 位回执"
            required
            maxLength={48}
            onChange={() => setItem(undefined)}
          />
        </label>
        <button>查询</button>
      </Form>
      {item && (
        <div className="info" role="status">
          <strong>{states[item.state]}</strong>
          <p>
            {item.direction} · {time(item.created)}
          </p>
        </div>
      )}
    </main>
  );
}
function App() {
  const route = () => location.hash.slice(1) || "home";
  const [page, go] = useState(route);
  const previous = useRef(page);
  const reading = readingEntry(page);
  const thanks = acknowledgmentEntry(page);
  useEffect(() => {
    const change = () => go(route());
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    const title = thanks?.title ?? reading?.title ?? sectionTitle(page);
    document.title = title ? title + " · " + cfg.name : cfg.name;
    if (reading || thanks) {
      document
        .getElementById(thanks ? "thanks-title" : "reading-title")
        ?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    } else {
      if (!restoreHeadline(previous.current))
        showDestination(page, page !== previous.current);
    }
    previous.current = page;
  }, [page]);
  return (
    <>
      <Header page={navigationPage(page)} />
      {thanks ? (
        <Acknowledgments {...thanks} />
      ) : reading ? (
        <ReadingView {...reading} />
      ) : f.apply && page === "apply" ? (
        <Apply />
      ) : f.apply && page === "status" ? (
        <Status />
      ) : f.apply && f.admin && page === "admin" ? (
        <Admin />
      ) : (
        <Home />
      )}
      <footer id="contact">
        <div className="wrap">
          <strong>{cfg.name}</strong>
          {f.contact && (
            <a href={"mailto:" + cfg.contact}>
              <Mail size={17} /> {cfg.contact}
            </a>
          )}
          {directory && (
            <a href="#thanks" className="thanksLink" onClick={revisit}>
              {directory.label}
            </a>
          )}
          {f.apply && f.admin && <a href="#admin">管理后台</a>}
          <small>本平台不受理紧急求助</small>
        </div>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <>
    <div id="toast" role="alert" />
    <App />
  </>,
);

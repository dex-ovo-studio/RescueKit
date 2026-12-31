import { useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Mail,
  Megaphone,
  Menu,
  X,
  CheckCircle2,
  Copy,
  ShieldCheck,
  TriangleAlert,
  UserRoundPlus,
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
import { lookupReceipt, states, type LookupResult } from "./api.ts";
import { useApplication } from "./useApplication.ts";
import "./base.css";
import "./site.css";
import "./acknowledgments.css";
import "./review.css";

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
    // With no enabled service or feed links, Tab can move to the browser UI.
    window.addEventListener("blur", () => setMenu(false), { signal });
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
          <span>
            <TriangleAlert size={14} aria-hidden />
            本平台不受理紧急求助
          </span>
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
            onClickCapture={rememberApplicant}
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
                  data-applicant={x === "status" ? "nav-status" : undefined}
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
                data-applicant="nav-apply"
                href="#apply"
                onClick={revisit}
                aria-current={page === "apply" ? "page" : undefined}
              >
                <UserRoundPlus size={17} aria-hidden /> {n.apply}
              </a>
            )}
          </nav>
        </div>
      </header>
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
    (changed && ["about", "news", "events", "join", "contact"].includes(page))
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
      (page !== id ||
        (f.apply &&
          (id === "status" || id === "apply" || (f.admin && id === "admin"))))
    )
      document.getElementById("main-content")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function followsInPlace(e: React.MouseEvent<HTMLElement>) {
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

function followFooter(e: React.MouseEvent<HTMLAnchorElement>) {
  if (!followsInPlace(e)) return;
  const hash = e.currentTarget.hash;
  if (hash === location.hash) return revisit(e);
  e.preventDefault();
  // The same note can appear on both sides of a directory visit. Pair the
  // exact history entries without storing a URL, form value or account data.
  const visit = crypto.getRandomValues(new Uint32Array(2)).join("-");
  history.replaceState({ ...history.state, footerSource: visit }, "");
  location.hash = hash;
  history.replaceState({ ...history.state, footerVisit: visit }, "");
}

// Save a fixed control name on the originating entry, never a field value.
function rememberApplicant(e: React.MouseEvent<HTMLElement>) {
  if (!followsInPlace(e) || !(e.target instanceof Element)) return;
  const control = e.target.closest<HTMLElement>("[data-applicant]");
  if (control instanceof HTMLAnchorElement && control.hash === location.hash)
    return;
  const entry = control?.dataset.applicant;
  if (entry) history.replaceState({ ...history.state, applicant: entry }, "");
}

function restoreApplicant(previous: string) {
  if (previous !== "apply" && previous !== "status") return false;
  const entry = history.state?.applicant;
  if (
    entry !== "hero-" + previous &&
    entry !== "join-" + previous &&
    entry !== "nav-" + previous
  )
    return false;
  let target = document.querySelector<HTMLElement>(
    '[data-applicant="' + entry + '"]',
  );
  // A closed mobile menu hides its links. Restore the visible toggle instead,
  // even if the viewport changed while the form was open.
  if (entry === "nav-" + previous && target && !target.getClientRects().length)
    target = document.querySelector('button[aria-controls="site-navigation"]');
  if (!target) return false;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "center" });
  return true;
}

function restoreLink(previous: string, page: string, visit?: string) {
  const footer = previous === "thanks" || previous === "admin";
  const hash = "#" + previous;
  if (footer) {
    if (!visit || visit !== history.state?.footerSource) return false;
  } else if (hash !== history.state?.headline) return false;
  const links = document.querySelectorAll<HTMLAnchorElement>(
    footer ? 'footer a[href^="#"]' : ".headlines a",
  );
  const link = Array.from(links).find((a) => a.hash === hash);
  if (!link) return false;
  // Returning to a bookmarked entry still expands its summary. Keep focus
  // on the footer instead of moving it twice while the page mounts.
  if (footer) {
    const entry = document.getElementById(page);
    if (entry instanceof HTMLDetailsElement) entry.open = true;
  }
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

function Home({ hint }: { hint: string }) {
  return (
    <main id="main-content" tabIndex={-1} onClickCapture={rememberApplicant}>
      <Hero revisit={revisit} />
      <Headlines />
      {f.about && (
        <section id="about" className="wrap block cols about">
          <div>
            <h2 className="sectionHeading">{n.about}</h2>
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
            <img src="/training.jpg" alt={cfg.webImages?.alt ?? ""} />
          </figure>
        </section>
      )}
      {(f.news || f.events) && (
        <section className="updates">
          <div className="wrap block cols">
            {f.news && (
              <section id="news" aria-label={n.news}>
                <h2 className="sectionHeading">{n.news}</h2>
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
                <h2 className="sectionHeading">{n.events}</h2>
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
            <h2 className="sectionHeading">{recruitmentTitle}</h2>
            <p className="lead">{cfg.recruit}</p>
            <div className="joinActions">
              <div>
                <span id="apply-hint">{hint || "首次申请"}</span>
                <a
                  data-applicant="join-apply"
                  className="cta"
                  href="#apply"
                  aria-describedby="apply-hint"
                >
                  {n.apply} <ArrowRight size={17} aria-hidden />
                </a>
              </div>
              <div>
                <span id="lookup-hint">已有申请回执</span>
                <a
                  data-applicant="join-status"
                  className="lookup"
                  href="#status"
                  aria-describedby="lookup-hint"
                >
                  {n.status} <ChevronRight size={17} aria-hidden />
                </a>
              </div>
            </div>
          </div>
          <ol className="joinSteps" role="list" aria-label="报名流程">
            {[
              ["01", "提交申请", "填写昵称和邮箱，选择服务方向"],
              ["02", "保存申请回执", "回执只显示一次，请勿转发"],
              ["03", n.status, "使用申请回执查看审核结果"],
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
// Keep the first field next in the tab order after "Skip to content".
// Only the destination is shared between pages, never a form value.
function ApplicantPage({
  mode,
  hint,
  children,
}: {
  mode: "apply" | "status" | "submitted";
  hint?: string;
  children: ReactNode;
}) {
  const lookup = mode === "status";
  const submitted = mode === "submitted";
  return (
    <div className="applicantPage">
      <div className="applicantLinks" role="navigation" aria-label="志愿者申请">
        <a href="#join">
          <ChevronLeft size={17} aria-hidden />
          {recruitmentTitle}
        </a>
        {!submitted && (
          <a href={lookup ? "#apply" : "#status"}>
            <span>{lookup ? hint || "首次申请？" : "已有申请回执？"}</span>
            <strong>{lookup ? (hint ? "返回申请" : n.apply) : n.status}</strong>
            <ArrowRight size={17} aria-hidden />
          </a>
        )}
      </div>
      <main id="main-content" tabIndex={-1} className="panel">
        <h1>
          {submitted && <CheckCircle2 size={28} aria-hidden />}
          {submitted ? "申请已提交" : lookup ? n.status : n.apply}
        </h1>
        {children}
      </main>
    </div>
  );
}

function Apply({
  application,
}: {
  application: ReturnType<typeof useApplication>;
}) {
  const [receipt, save] = useState("");
  const { outcome, submit, reset, instruction } = application;
  const pending = outcome === "pending";
  const unconfirmed = outcome === "uncertain";
  const notice = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (unconfirmed) notice.current?.focus();
  }, [unconfirmed]);
  useEffect(() => {
    if (receipt || typeof outcome === "object") {
      document.getElementById("main-content")?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [receipt, outcome]);
  return (
    <ApplicantPage
      mode={receipt || typeof outcome === "object" ? "submitted" : "apply"}
    >
      {receipt ? (
        <>
          <p>
            请先保存申请回执。离开本页后无法再次显示，持有回执的人可以查询进度。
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
      ) : typeof outcome === "object" ? (
        <>
          <p role="status">{instruction}</p>
          <button
            type="button"
            onClick={() => {
              save(outcome.receipt);
              reset();
            }}
          >
            查看申请回执
          </button>
        </>
      ) : (
        <>
          <p role="status">{instruction}</p>
          <Form
            pending={pending}
            send={(data, form) => submit(data, form, save)}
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
            <details className="recruitNote">
              <summary>
                查看招募说明 <ChevronRight size={17} aria-hidden />
              </summary>
              <p>{cfg.recruit}</p>
            </details>
            <p className="info" id="application-privacy">
              {cfg.privacy}
            </p>
            <label className="check">
              <input
                type="checkbox"
                required
                name="consent"
                aria-describedby="application-privacy"
              />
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
                    reset();
                    event.currentTarget.form?.querySelector("input")?.focus();
                  }}
                >
                  返回填写
                </button>
              ) : (
                <button key="submit" type="submit">
                  {pending ? "正在提交，请稍候" : "提交申请"}{" "}
                  <ArrowRight size={17} aria-hidden />
                </button>
              )}
            </div>
          </Form>
        </>
      )}
    </ApplicantPage>
  );
}
function Status({ hint }: { hint: string }) {
  const [lookup, setLookup] = useState<LookupResult | { kind: "loading" }>();
  const item = lookup?.kind === "found" ? lookup.item : undefined;
  const field = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      request.current?.abort();
      request.current = null;
    },
    [],
  );
  return (
    <ApplicantPage mode="status" hint={hint}>
      <p id="receipt-help">
        输入保存的 48 位申请回执查看审核结果。请勿转发回执。
      </p>
      <Form
        pending={lookup?.kind === "loading"}
        send={async ({ receipt }) => {
          if (request.current) return;
          const controller = new AbortController();
          request.current = controller;
          setLookup({ kind: "loading" });
          const timer = setTimeout(() => controller.abort(), 15000);
          try {
            const next = await lookupReceipt(
              String(receipt),
              controller.signal,
            );
            if (request.current === controller) setLookup(next);
          } finally {
            clearTimeout(timer);
            if (request.current === controller) request.current = null;
          }
        }}
      >
        <div className="receiptLookup">
          <label>
            申请回执
            <input
              ref={field}
              name="receipt"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-describedby={
                lookup?.kind === "error"
                  ? "receipt-help lookup-feedback"
                  : "receipt-help"
              }
              placeholder="粘贴申请回执"
              required
              maxLength={48}
              onChange={() => setLookup(undefined)}
            />
          </label>
          <button>{lookup?.kind === "loading" ? "查询中…" : "查询"}</button>
        </div>
      </Form>
      {lookup?.kind === "error" && (
        <p id="lookup-feedback" className="info" role="alert">
          {lookup.message}
        </p>
      )}
      {item && (
        <section className="receiptResult" aria-label="申请记录" role="status">
          <dl>
            <div>
              <dt>审核结果</dt>
              <dd>{states[item.state]}</dd>
            </div>
            <div>
              <dt>服务方向</dt>
              <dd>{item.direction}</dd>
            </div>
            <div>
              <dt>提交时间</dt>
              <dd>{time(item.created)}</dd>
            </div>
          </dl>
          <button
            type="button"
            className="link"
            onClick={() => {
              field.current?.form?.reset();
              setLookup(undefined);
              field.current?.focus();
            }}
          >
            清空查询
          </button>
        </section>
      )}
    </ApplicantPage>
  );
}
function App() {
  const route = () => location.hash.slice(1) || "home";
  const [page, go] = useState(route);
  const application = useApplication();
  const previous = useRef(page);
  const footerVisit = useRef<string | undefined>(history.state?.footerVisit);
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
    if (
      !restoreApplicant(previous.current) &&
      !restoreLink(previous.current, page, footerVisit.current)
    ) {
      if (reading || thanks) {
        document
          .getElementById(thanks ? "thanks-title" : "reading-title")
          ?.focus({ preventScroll: true });
        window.scrollTo(0, 0);
      } else showDestination(page, page !== previous.current);
    }
    previous.current = page;
    footerVisit.current = history.state?.footerVisit;
  }, [page]);
  return (
    <>
      <Header page={navigationPage(page)} />
      {thanks ? (
        <Acknowledgments {...thanks} />
      ) : reading ? (
        <ReadingView {...reading} />
      ) : f.apply && page === "apply" ? (
        <Apply application={application} />
      ) : f.apply && page === "status" ? (
        <Status hint={application.hint} />
      ) : f.apply && f.admin && page === "admin" ? (
        <Admin />
      ) : (
        <Home hint={application.hint} />
      )}
      <footer id="contact">
        <div className="wrap">
          <div className="footerIdentity">
            <img src="/mark.png" alt="" width="42" height="42" />
            <strong>{cfg.name}</strong>
          </div>
          {f.contact && (
            <div className="contactDetails">
              <h2>{n.contact}</h2>
              <a href={"mailto:" + cfg.contact}>
                <Mail size={17} aria-hidden /> {cfg.contact}
              </a>
            </div>
          )}
          {directory && (
            <a href="#thanks" className="thanksLink" onClick={followFooter}>
              {directory.label}
            </a>
          )}
          {f.apply && f.admin && (
            <a href="#admin" onClick={followFooter}>
              管理后台
            </a>
          )}
          <small>本平台不受理紧急求助，遇险请联系当地紧急服务。</small>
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

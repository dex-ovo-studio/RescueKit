import { useLayoutEffect, useRef, useState } from "react";
import {
  Check,
  X,
  LogOut,
  RefreshCw,
  LockKeyhole,
  Eye,
  EyeOff,
} from "lucide-react";
import { api, ReviewAccessDenied, states, type Progress } from "./api.ts";
import { Form, time } from "./common.tsx";

type Row = Progress & { id: number; nickname: string; email: string };
type Batch = { rows: Row[]; more: boolean };
type Result = "accepted" | "declined";
type Filter = keyof typeof states | "all";
type Note = { error: boolean; text: string; needsCheck?: boolean };
const filters = { all: "全部", ...states };
const empty = { rows: [], more: false };

export function Admin() {
  const [key, auth] = useState("");
  const [visible, reveal] = useState(false);
  const [data, set] = useState<Batch>(empty);
  const [busy, wait] = useState(false);
  const [filter, select] = useState<Filter>("all");
  const [note, report] = useState<Note>();
  const [uncertain, block] = useState<number>();
  const request = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const returnToField = useRef(false);
  const listHeading = useRef<HTMLHeadingElement>(null);
  const site = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const protect = () => reveal(false);
    document.addEventListener("visibilitychange", protect);
    window.addEventListener("pagehide", protect);
    return () => {
      document.removeEventListener("visibilitychange", protect);
      window.removeEventListener("pagehide", protect);
      request.current?.abort();
      request.current = null;
    };
  }, []);
  useLayoutEffect(() => {
    if (key) heading.current?.focus();
  }, [key]);
  useLayoutEffect(() => {
    if (!key && !busy && returnToField.current) {
      returnToField.current = false;
      if (field.current) {
        field.current.value = "";
        field.current.focus();
      }
    }
  }, [key, busy]);

  function leave(message?: string) {
    returnToField.current = true;
    auth("");
    reveal(false);
    set(empty);
    select("all");
    report(message ? { error: true, text: message } : undefined);
    block(undefined);
  }

  // Ignore late results from a previous visit. Aborting a browser request
  // cannot reverse an accepted decision. Only a fresh read can confirm it.
  async function run(
    action: (signal: AbortSignal) => Promise<void>,
    decision?: number,
  ) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 18000);
    wait(true);
    report(undefined);
    try {
      await action(controller.signal);
    } catch (err) {
      if (request.current !== controller) return;
      if (err instanceof ReviewAccessDenied) {
        leave("管理密钥无效，请重新输入。");
        return;
      }
      if (decision !== undefined) block(decision);
      const message =
        decision !== undefined
          ? "暂时无法确认审核结果。请刷新列表核对后再操作。"
          : "暂时无法读取申请，请检查网络后重试。";
      report({
        error: true,
        text: message,
        needsCheck: decision !== undefined,
      });
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        wait(false);
      }
    }
  }

  async function list(k: string, before?: number) {
    if (!key) reveal(false);
    await run(async (signal) => {
      const items = await api<Batch>("review/list", { before }, k, signal);
      if (signal.aborted) return;
      if (
        !Array.isArray(items?.rows) ||
        typeof items.more !== "boolean" ||
        (items.more && !items.rows.length) ||
        items.rows.some(
          (row) =>
            !Number.isSafeInteger(row?.id) ||
            row.id <= 0 ||
            !Object.hasOwn(states, row.state) ||
            ![row.email, row.nickname, row.direction].every(
              (x) => typeof x === "string",
            ) ||
            !Number.isFinite(row.created),
        )
      )
        throw new Error();
      set((prev) =>
        before ? { ...items, rows: [...prev.rows, ...items.rows] } : items,
      );
      if (!before) block(undefined);
      if (!key) auth(k);
      else
        report({
          error: false,
          text: before ? "已载入更早的申请。" : "已刷新申请列表。",
        });
    });
  }
  const notice = note && (
    <p className="reviewNote" role={note.error ? "alert" : "status"}>
      {note.text}
    </p>
  );
  if (!key)
    return (
      <main id="main-content" tabIndex={-1} className="panel reviewEntry">
        <h1>
          <LockKeyhole aria-hidden="true" size={25} />
          申请审核
        </h1>
        <p>仅供授权审核人员使用。离开本页后需重新输入管理密钥。</p>
        <Form send={(values) => list(String(values.key))} pending={busy}>
          <label htmlFor="review-key">管理密钥</label>
          <div className="reviewField">
            <input
              id="review-key"
              ref={field}
              type={visible ? "text" : "password"}
              name="key"
              required
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="none"
              onInput={() => report(undefined)}
            />
            <button
              className="link"
              type="button"
              aria-controls="review-key"
              aria-label={visible ? "隐藏密钥" : "显示密钥"}
              onClick={() => reveal((v) => !v)}
            >
              {visible ? (
                <EyeOff aria-hidden="true" size={19} />
              ) : (
                <Eye aria-hidden="true" size={19} />
              )}
            </button>
          </div>
          {notice}
          <button type="submit">
            {busy ? "正在读取申请…" : "进入审核工作台"}
          </button>
        </Form>
      </main>
    );
  const rows = data.rows.filter((x) => filter === "all" || x.state === filter);

  function decide(x: Row, state: Result) {
    if (
      busy ||
      uncertain !== undefined ||
      !window.confirm(
        "确认将申请 #" +
          x.id +
          " 标记为「" +
          states[state] +
          "」？提交后无法再修改。",
      )
    )
      return;
    void run(async (signal) => {
      const result = await api<{ ok: true }>(
        "review/decide",
        { id: x.id, state },
        key,
        signal,
      );
      if (signal.aborted) return;
      if (result?.ok !== true) throw new Error();
      set((prev) => ({
        ...prev,
        rows: prev.rows.map((i) => (i.id === x.id ? { ...i, state } : i)),
      }));
      report({
        error: false,
        text: "申请 #" + x.id + " 已标记为「" + states[state] + "」。",
      });
      requestAnimationFrame(() => {
        if (!site.current?.isConnected) return;
        const row = site.current.querySelector<HTMLElement>(
          '[data-review-id="' + x.id + '"] h3',
        );
        (row ?? listHeading.current)?.focus();
      });
    }, x.id);
  }
  return (
    <main
      ref={site}
      id="main-content"
      tabIndex={-1}
      className="wrap block reviewDesk"
    >
      <header className="reviewHeading">
        <h1 tabIndex={-1} ref={heading}>
          申请审核
        </h1>
        <div className="row">
          <button
            className="light"
            disabled={busy}
            onClick={() => void list(key)}
          >
            <RefreshCw size={16} aria-hidden="true" />
            刷新列表
          </button>
          <button className="link" disabled={busy} onClick={() => leave()}>
            <LogOut size={16} aria-hidden="true" />
            退出
          </button>
        </div>
      </header>
      <div className="desk">
        <aside aria-label="按审核状态筛选">
          {(Object.keys(filters) as Filter[]).map((k) => (
            <button
              key={k}
              aria-pressed={k === filter}
              className={k === filter ? "light" : "link"}
              onClick={() => select(k)}
            >
              {filters[k]}
              <b>
                {
                  data.rows.filter((item) => k === "all" || k === item.state)
                    .length
                }
              </b>
            </button>
          ))}
          <small>仅统计已加载的申请</small>
        </aside>
        <section aria-label="申请列表" className="queue" aria-busy={busy}>
          <h2 tabIndex={-1} ref={listHeading} aria-live="polite">
            {filters[filter]}申请 · {rows.length} 份
          </h2>
          {notice}
          {uncertain !== undefined && !note?.needsCheck && (
            <p className="reviewNote">
              申请 #{uncertain} 的结果待核对。请刷新列表。
            </p>
          )}
          {rows.map((x) => (
            <article key={x.id} data-review-id={x.id}>
              <div className="row between">
                <h3 tabIndex={-1}>
                  {x.nickname} <small>#{x.id}</small>
                </h3>
                <span className={"badge " + x.state}>{states[x.state]}</span>
              </div>
              <dl>
                <div>
                  <dt>服务方向</dt>
                  <dd>{x.direction}</dd>
                </div>
                <div>
                  <dt>电子邮箱</dt>
                  <dd>
                    <bdi>{x.email}</bdi>
                  </dd>
                </div>
              </dl>
              <div className="row between">
                <small>{time(x.created)}</small>
                {x.state === "pending" && (
                  <div className="row">
                    {(["declined", "accepted"] as const).map((state) => (
                      <button
                        key={state}
                        disabled={busy || uncertain !== undefined}
                        className={state === "declined" ? "light" : ""}
                        onClick={() => decide(x, state)}
                      >
                        {state === "declined" ? (
                          <>
                            <X size={16} aria-hidden="true" />
                            不通过
                          </>
                        ) : (
                          <>
                            <Check size={16} aria-hidden="true" />
                            通过
                          </>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
          {!rows.length && (
            <p className="emptyQueue">
              {!data.rows.length
                ? "还没有收到申请。"
                : data.more
                  ? "当前已加载的申请中没有匹配项，可继续加载。"
                  : "没有符合这个状态的申请。"}
            </p>
          )}
          {data.more && (
            <button
              disabled={busy}
              onClick={() => void list(key, data.rows.at(-1)?.id)}
            >
              加载更早记录
            </button>
          )}
        </section>
      </div>
    </main>
  );
}

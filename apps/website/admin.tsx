import { useState } from "react";
import { Check, X, LogOut, RefreshCw, LockKeyhole } from "lucide-react";
import { api, states, type Progress } from "./api.ts";
import { Form, time, flash } from "./common.tsx";

type Row = Progress & { id: number; nickname: string; email: string };
type Batch = { rows: Row[]; more: boolean };
export function Admin() {
  const [key, auth] = useState("");
  const [data, set] = useState<Batch>({ rows: [], more: false });
  const [busy, wait] = useState(false);
  const [filter, select] = useState("all");
  async function list(k: string, before?: number) {
    const items = await api<Batch>("review/list", { before }, k);
    set((prev) =>
      before ? { ...items, rows: [...prev.rows, ...items.rows] } : items,
    );
  }
  async function run(fn: () => Promise<void>) {
    wait(true);
    try {
      await fn();
    } catch (err) {
      flash(err instanceof Error ? err.message : "操作失败");
    } finally {
      wait(false);
    }
  }
  if (!key)
    return (
      <main id="main-content" tabIndex={-1} className="panel">
        <div className="eyebrow">
          <LockKeyhole size={16} /> REVIEW
        </div>
        <h2>申请管理</h2>
        <p>仅供授权审核人员使用。管理密钥只在当前页面保留。</p>
        <Form
          send={async (v) => {
            const k = String(v.key);
            await list(k);
            auth(k);
          }}
        >
          <label>
            管理密钥
            <input type="password" name="key" required autoComplete="off" />
          </label>
          <button>进入后台</button>
        </Form>
      </main>
    );
  const rows = data.rows.filter((x) => filter === "all" || x.state === filter);
  return (
    <main id="main-content" tabIndex={-1} className="wrap block">
      <div className="row between">
        <div>
          <div className="eyebrow">
            <i /> REVIEW DESK
          </div>
          <h2>志愿者申请</h2>
        </div>
        <div className="row">
          <button
            className="light"
            disabled={busy}
            onClick={() => run(() => list(key))}
          >
            <RefreshCw size={16} />
            刷新
          </button>
          <button
            className="link"
            disabled={busy}
            onClick={() => {
              auth("");
              set({ rows: [], more: false });
              select("all");
            }}
          >
            <LogOut size={16} />
            退出
          </button>
        </div>
      </div>
      <div className="desk">
        <aside>
          {Object.entries({ all: "全部", ...states }).map(([k, v]) => (
            <button
              key={k}
              className={k === filter ? "light" : "link"}
              onClick={() => select(k)}
            >
              {v}
              <b>
                {
                  data.rows.filter((item) => k === "all" || k === item.state)
                    .length
                }
              </b>
            </button>
          ))}
        </aside>
        <div className="queue">
          {rows.map((x) => (
            <article key={x.id}>
              <div className="row between">
                <strong>
                  {x.nickname}　<small>#{x.id}</small>
                </strong>
                <span className={"badge " + x.state}>{states[x.state]}</span>
              </div>
              <p>
                {x.direction}　·　{x.email}
              </p>
              <div className="row between">
                <small>{time(x.created)}</small>
                {x.state === "pending" && (
                  <div className="row">
                    {(["declined", "accepted"] as const).map((state) => (
                      <button
                        key={state}
                        disabled={busy}
                        className={state === "declined" ? "light" : ""}
                        onClick={() => {
                          if (
                            !window.confirm(
                              "确认将这条申请标记为「" +
                                states[state] +
                                "」？提交后无法再修改。",
                            )
                          )
                            return;
                          void run(async () => {
                            await api(
                              "review/decide",
                              { id: x.id, state },
                              key,
                            );
                            set((prev) => ({
                              ...prev,
                              rows: prev.rows.map((i) =>
                                i.id === x.id ? { ...i, state } : i,
                              ),
                            }));
                            flash("审核结果已保存");
                          });
                        }}
                      >
                        {state === "declined" ? (
                          <>
                            <X size={16} />
                            不通过
                          </>
                        ) : (
                          <>
                            <Check size={16} />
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
          {!rows.length && <article>当前列表没有符合条件的申请。</article>}
          {data.more && (
            <button
              disabled={busy}
              onClick={() => run(() => list(key, data.rows.at(-1)?.id))}
            >
              加载更早记录
            </button>
          )}
          <small>筛选和数量仅包含已加载的记录。</small>
        </div>
      </div>
    </main>
  );
}

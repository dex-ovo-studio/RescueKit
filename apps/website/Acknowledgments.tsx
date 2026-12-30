import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

type Project = { id: string; title: string; round: string };
declare const __ACKNOWLEDGMENTS__: {
  label: string;
  note: string;
  projects: Project[];
} | null;

export const directory = __ACKNOWLEDGMENTS__;
export function acknowledgmentEntry(page: string) {
  if (!directory) return;
  if (page === "thanks")
    return { title: directory.label, step: "note" } as const;
  if (page !== "thanks/projects" && !page.startsWith("thanks/project/")) return;
  const project = directory.projects.find(
    ({ id }) => page === "thanks/project/" + id,
  );
  // Old links to retired projects return to the directory without a roster request.
  return project
    ? ({
        title: project.round + " · " + project.title,
        step: "roster",
        project,
      } as const)
    : ({ title: "共创项目", step: "list" } as const);
}

function Roster({ id }: { id: string }) {
  const [names, setNames] = useState<string[] | "error">();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;
    const timeout = setTimeout(() => controller.abort(), 10000);
    const load = async () => {
      try {
        const response = await fetch("/acknowledgments.json", {
          credentials: "omit",
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw Error();
        const data: unknown = await response.json();
        if (!Array.isArray(data)) throw Error();
        const aliases: unknown = data.find((item) => item?.id === id)?.aliases;
        if (
          !Array.isArray(aliases) ||
          aliases.length > 500 ||
          !aliases.every(
            (name) =>
              typeof name === "string" && name.trim() && name.length <= 64,
          )
        )
          throw Error();
        if (mounted) setNames(aliases);
      } catch {
        if (mounted) setNames("error");
      } finally {
        clearTimeout(timeout);
      }
    };
    void load();
    return () => {
      mounted = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [id, attempt]);

  if (!names) return <p role="status">正在载入名单…</p>;
  if (names === "error")
    return (
      <>
        <p role="status">暂时无法显示名单。</p>
        <button
          type="button"
          onClick={() => {
            setNames(undefined);
            setAttempt(attempt + 1);
          }}
        >
          重试
        </button>
      </>
    );
  if (!names.length) return <p role="status">本期暂无公开署名。</p>;
  return (
    <>
      <p role="status">共 {names.length} 位参与者，排名不分先后。</p>
      <ul className="publicAliases" aria-label="参与者名单" translate="no">
        {names.map((name, i) => (
          <li key={i}>
            <bdi>{name}</bdi>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Acknowledgments(
  entry: NonNullable<ReturnType<typeof acknowledgmentEntry>>,
) {
  if (!directory) return null;
  return (
    <main
      className="readingView acknowledgments"
      id="main-content"
      tabIndex={-1}
    >
      <article aria-labelledby="thanks-title">
        {entry.step !== "note" && (
          <div className="readingMeta">
            <span>{directory.label}</span>
          </div>
        )}
        <h1 id="thanks-title" tabIndex={-1}>
          {entry.title}
        </h1>
        {entry.step === "note" ? (
          <>
            <p>{directory.note}</p>
            <a href="#thanks/projects">
              查看共创项目 <ArrowRight size={18} aria-hidden />
            </a>
          </>
        ) : entry.step === "list" ? (
          <>
            <ul className="publishedProjects">
              {directory.projects.map(({ id, title, round }) => (
                <li key={id}>
                  <a href={"#thanks/project/" + id}>
                    <span>
                      {round} · {title}
                    </span>{" "}
                    <ArrowRight size={18} aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
            <a href="#thanks">
              <ArrowLeft size={18} aria-hidden /> 返回致谢词
            </a>
          </>
        ) : (
          <>
            <Roster key={entry.project.id} id={entry.project.id} />
            <a href="#thanks/projects">
              <ArrowLeft size={18} aria-hidden /> 返回共创项目
            </a>
          </>
        )}
      </article>
    </main>
  );
}

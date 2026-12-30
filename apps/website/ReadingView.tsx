import { ArrowLeft, BookOpen } from "lucide-react";
import cfg from "./config.ts";

export function readingEntry(route: string) {
  const [feed, id, view, extra] = route.split("/", 4);
  if (
    view !== "read" ||
    extra !== undefined ||
    (feed !== "news" && feed !== "events") ||
    !cfg.features[feed]
  )
    return;
  const item = cfg[feed].find((entry) => entry.id === id);
  if (!item) return;
  const title = "title" in item ? item.title : item.name;
  return { feed, item, title } as const;
}

export function ReadLink({ anchor, title }: { anchor: string; title: string }) {
  return (
    <a
      className="readLink"
      href={anchor + "/read"}
      aria-label={"阅读全文，" + title}
      onClick={(event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
          return;
        // Opening a native summary does not change the hash. Record its
        // exact destination for Back before following the reading link.
        if (location.hash !== anchor) history.pushState(null, "", anchor);
        else if (history.state?.headline) {
          // The visitor may have used a headline from this same bookmark
          // earlier. This time Back should return to the list.
          const { headline, ...state } = history.state;
          history.replaceState(state, "");
        }
      }}
    >
      <BookOpen size={17} aria-hidden /> 阅读全文
    </a>
  );
}

export function ReadingView({
  feed,
  item,
  title,
}: NonNullable<ReturnType<typeof readingEntry>>) {
  return (
    <main id="main-content" tabIndex={-1} className="readingView">
      <article aria-labelledby="reading-title">
        <div className="readingMeta" id="reading-meta">
          <span>{cfg.nav[feed]}</span>
          <span>
            {"date" in item
              ? item.date
              : item.month + " 月 " + item.day + " 日"}
          </span>
        </div>
        <h1 id="reading-title" aria-describedby="reading-meta" tabIndex={-1}>
          {title}
        </h1>
        {"time" in item && (
          <dl>
            <dt>时间</dt>
            <dd>{item.time}</dd>
            <dt>地点</dt>
            <dd>{item.place}</dd>
            <dt>状态</dt>
            <dd>{item.status}</dd>
          </dl>
        )}
        <p>{item.detail}</p>
        <a href={"#" + feed + "/" + item.id}>
          <ArrowLeft size={18} aria-hidden /> 返回{cfg.nav[feed]}
        </a>
      </article>
    </main>
  );
}

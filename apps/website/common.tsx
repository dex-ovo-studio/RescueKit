import { useState } from "react";
export const time = (v: number) =>
  new Date(v).toLocaleString("zh-CN", { hour12: false });
let timer: ReturnType<typeof setTimeout>;
export function flash(msg: string) {
  let el = document.getElementById("toast")!;
  el.textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => (el.textContent = ""), 4500);
}
export function Form({
  send,
  children,
  cls = "",
  pending = false,
}: {
  send: (
    data: Record<string, FormDataEntryValue>,
    form: HTMLFormElement,
  ) => Promise<void>;
  children: React.ReactNode;
  cls?: string;
  pending?: boolean;
}) {
  let [busy, set] = useState(false);
  return (
    <form
      className={cls}
      aria-busy={pending || undefined}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || pending) return;
        let form = e.currentTarget,
          obj = Object.fromEntries(new FormData(form));
        set(true);
        try {
          await send(obj, form);
        } catch (e) {
          flash(e instanceof Error ? e.message : "请稍后再试");
        } finally {
          set(false);
        }
      }}
    >
      <fieldset disabled={busy || pending}>{children}</fieldset>
    </form>
  );
}

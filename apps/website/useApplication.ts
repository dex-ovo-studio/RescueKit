import { useRef, useState } from "react";
import { submitApplication } from "./api.ts";

// A route can unmount the form while the service is still writing. Only the
// outcome belongs to this document. Field values and displayed receipts do not.
const messages = {
  ready: {
    hint: "",
    instruction: "填写 3 项资料并确认同意。提交后请保存申请回执。",
  },
  pending: { hint: "申请提交中", instruction: "申请正在提交，请等待回执。" },
  uncertain: {
    hint: "申请待核实",
    instruction: "请先核实上次申请的结果，避免重复提交。",
  },
  rejected: {
    hint: "申请未受理",
    instruction: "上次申请未被受理，请核对后重新填写。",
  },
  saved: {
    hint: "回执待查看",
    instruction: "请在私密环境下查看并保存申请回执。关闭或刷新页面后无法找回。",
  },
};
type Outcome =
  | "ready"
  | "pending"
  | "uncertain"
  | "rejected"
  | { receipt: string };

export function useApplication() {
  const [outcome, setOutcome] = useState<Outcome>("ready");
  const sending = useRef(false);

  async function submit(
    data: Record<string, FormDataEntryValue>,
    form: HTMLFormElement,
    show: (value: string) => void,
  ) {
    // Two submit events can run before React commits the disabled fieldset.
    if (sending.current || (outcome !== "ready" && outcome !== "rejected"))
      return;
    sending.current = true;
    setOutcome("pending");
    const here = () =>
      form.isConnected && location.hash === "#apply" && !document.hidden;
    try {
      const receipt = await submitApplication({
        ...data,
        consent: data.consent === "on",
      });
      if (receipt === null) setOutcome("uncertain");
      else if (here()) {
        show(receipt);
        setOutcome("ready");
      } else setOutcome({ receipt });
    } catch (error) {
      // Never flash a late rejection over an unrelated page.
      if (!here()) {
        setOutcome("rejected");
        return;
      }
      setOutcome("ready");
      throw error;
    } finally {
      sending.current = false;
    }
  }

  const message =
    typeof outcome === "object" ? messages.saved : messages[outcome];
  return { outcome, submit, ...message, reset: () => setOutcome("ready") };
}

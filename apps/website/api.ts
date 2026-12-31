import cfg from "./config.ts";
export const states = {
  pending: "待审核",
  accepted: "已通过",
  declined: "未通过",
};
export type Progress = {
  state: keyof typeof states;
  direction: string;
  created: number;
};
export class ReviewAccessDenied extends Error {}

async function post(
  path: string,
  body: object,
  { key, signal }: { key?: string; signal?: AbortSignal },
) {
  const response = await fetch(cfg.apiPath + "/" + path, {
    method: "POST",
    signal,
    redirect: "error",
    credentials: "omit",
    headers: {
      "Content-Type": "application/json",
      ...(key ? { Authorization: "Bearer " + key } : {}),
    },
    body: JSON.stringify(body),
  });
  // Check the status before decoding a response that may not contain JSON.
  if (key && response.status === 401) throw new ReviewAccessDenied();
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw Error("请检查服务地址");
  return { response, result: await response.json() };
}

export async function api<T>(
  path: string,
  body: object = {},
  key?: string,
  signal?: AbortSignal,
): Promise<T> {
  const { response, result } = await post(path, body, { key, signal });
  if (!response.ok) throw Error(result.error || "服务暂时不可用");
  return result;
}

export type LookupResult =
  | { kind: "found"; item: Progress }
  | { kind: "error"; message: string };

export async function lookupReceipt(
  receipt: string,
  signal: AbortSignal,
): Promise<LookupResult> {
  if (!/^[0-9a-f]{48}$/.test(receipt))
    return {
      kind: "error",
      message: "请粘贴完整的 48 位回执，仅含数字和小写字母 a 至 f。",
    };
  const unavailable: LookupResult = {
    kind: "error",
    message: "暂时无法查询，请稍后重试。",
  };
  const reply = await post("status", { receipt }, { signal }).catch(() => null);
  if (!reply || signal.aborted) return unavailable;
  const { response, result } = reply;
  // An unavailable endpoint can also return 404. Only the service knows a record is missing.
  if (response.status === 404 && result?.error === "未找到该回执")
    return { kind: "error", message: "未找到该回执，请核对后重试。" };
  if (response.status === 429)
    return { kind: "error", message: "查询过于频繁，请稍后再试。" };
  if (
    response.status !== 200 ||
    typeof result?.state !== "string" ||
    !Object.hasOwn(states, result.state) ||
    typeof result.direction !== "string" ||
    !result.direction.trim() ||
    !Number.isSafeInteger(result.created) ||
    !Number.isFinite(new Date(result.created).getTime())
  )
    return unavailable;
  return { kind: "found", item: result };
}

// Losing the response does not tell us whether the server saved the application.
export async function submitApplication(body: object): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  const reply = await post("apply", body, { signal: controller.signal })
    .catch(() => null)
    .finally(() => clearTimeout(timer));
  if (!reply) return null;
  const { response, result } = reply;
  const status = response.status;
  if (
    status >= 400 &&
    status < 500 &&
    status !== 408 &&
    typeof result?.error === "string" &&
    result.error.trim()
  )
    throw Error(result.error);
  if (
    status !== 200 ||
    typeof result?.receipt !== "string" ||
    !/^[0-9a-f]{48}$/.test(result.receipt) ||
    typeof result.state !== "string" ||
    !Object.hasOwn(states, result.state)
  )
    return null;
  return result.receipt;
}

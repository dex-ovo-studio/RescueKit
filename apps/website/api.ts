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
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw Error("请检查服务地址");
  return { response, result: await response.json() };
}

export async function api<T>(
  path: string,
  body: object = {},
  key?: string,
): Promise<T> {
  const { response, result } = await post(path, body, { key });
  if (!response.ok) throw Error(result.error || "服务暂时不可用");
  return result;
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

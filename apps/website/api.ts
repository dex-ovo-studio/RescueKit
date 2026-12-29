import cfg from "../../configs/brand.json" with { type: "json" };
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
export async function api<T>(
  path: string,
  body: object = {},
  key?: string,
): Promise<T> {
  const response = await fetch(cfg.apiPath + "/" + path, {
    method: "POST",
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
  const result = await response.json();
  if (!response.ok) throw Error(result.error || "服务暂时不可用");
  return result;
}

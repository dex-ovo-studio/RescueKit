import brand from "../../configs/brand.json" with { type: "json" };

// JSON imports infer never[] when an organization starts with an empty feed.
type Notice = Record<"id" | "date" | "title" | "detail", string>;
type Activity = Record<
  "id" | "day" | "month" | "time" | "name" | "place" | "status" | "detail",
  string
>;
type Brand = Omit<
  typeof brand,
  "news" | "events" | "heroVideo" | "webImages"
> & {
  webImages?: { hero: string; caption: string; teamImage: string; alt: string };
  heroVideo?: { wide: string; portrait?: string };
  news: Notice[];
  events: Activity[];
};
const cfg: Brand = brand;
export default cfg;

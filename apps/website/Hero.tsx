import { ArrowRight, ClipboardList, MapPin } from "lucide-react";
import cfg from "../../configs/brand.json" with { type: "json" };
export function Hero() {
  return (
    <section className="hero">
      <div className="wrap">
        <div className="eyebrow gold">
          <i /> {cfg.english}
        </div>
        <h1>{cfg.name}</h1>
        <p>{cfg.motto}</p>
        {cfg.features.apply && (
          <div className="buttons">
            <button onClick={() => (location.hash = "apply")}>
              申请加入 <ArrowRight size={18} />
            </button>
            <button
              className="glass"
              onClick={() => (location.hash = "status")}
            >
              <ClipboardList size={18} /> 查询进度
            </button>
          </div>
        )}
        <div className="caption">
          <MapPin size={15} /> {cfg.region}
        </div>
      </div>
    </section>
  );
}

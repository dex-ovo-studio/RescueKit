import { ArrowRight, ClipboardList, MapPin } from "lucide-react";
import cfg from "./config.ts";
import { BackgroundFilm } from "./BackgroundFilm.tsx";
export function Hero() {
  return (
    <section className="hero">
      {cfg.heroVideo && <BackgroundFilm clips={cfg.heroVideo} />}
      <div className="wrap">
        <div className="eyebrow gold">
          <i /> {cfg.english}
        </div>
        <h1>{cfg.name}</h1>
        <p>{cfg.motto}</p>
        {cfg.features.apply && (
          <div className="buttons">
            <button
              data-applicant="hero-apply"
              onClick={() => (location.hash = "apply")}
            >
              {cfg.nav.apply} <ArrowRight size={18} />
            </button>
            <button
              data-applicant="hero-status"
              className="glass"
              onClick={() => (location.hash = "status")}
            >
              <ClipboardList size={18} /> {cfg.nav.status}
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

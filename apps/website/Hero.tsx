import type { MouseEventHandler } from "react";
import {
  Camera,
  ChevronRight,
  ClipboardList,
  HandHeart,
  Mail,
  Flag,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import cfg from "./config.ts";
import { BackgroundFilm } from "./BackgroundFilm.tsx";

const { features, nav } = cfg;
function Service({
  icon: Icon,
  title,
  detail,
}: {
  icon: LucideIcon;
  title: string;
  detail: string;
}) {
  return (
    <>
      <Icon size={31} strokeWidth={1.65} aria-hidden />
      <span>
        <strong>{title}</strong>
        <small>{detail}</small>
      </span>
      <ChevronRight size={17} aria-hidden />
    </>
  );
}

export function Hero({
  revisit,
}: {
  revisit: MouseEventHandler<HTMLAnchorElement>;
}) {
  const caption =
    cfg.webImages && !cfg.heroVideo ? cfg.webImages.caption : null;
  return (
    <section className="hero" aria-labelledby="team-title">
      <div className="heroScene">
        {cfg.heroVideo && <BackgroundFilm clips={cfg.heroVideo} />}
        <div className="wrap">
          <div className="eyebrow">
            <i aria-hidden />
            {cfg.region}
          </div>
          <h1 id="team-title">{cfg.name}</h1>
          <p>{cfg.motto}</p>
          <div className="caption">
            {caption ? (
              <Camera size={16} aria-hidden />
            ) : (
              <Flag size={16} aria-hidden />
            )}
            {caption ?? cfg.english}
          </div>
        </div>
      </div>
      {(features.about || features.apply || features.contact) && (
        <div className="serviceBand" role="group" aria-label="公众服务">
          <div className="buttons serviceItems">
            {features.about && (
              <a href="#about" onClick={revisit} aria-label={nav.about}>
                <Service
                  icon={UsersRound}
                  title={nav.about}
                  detail="了解队伍与服务方向"
                />
              </a>
            )}
            {features.apply && (
              <>
                <button
                  type="button"
                  data-applicant="hero-apply"
                  aria-label={nav.apply}
                  onClick={() => (location.hash = "apply")}
                >
                  <Service
                    icon={HandHeart}
                    title={nav.apply}
                    detail="填写志愿服务申请"
                  />
                </button>
                <button
                  type="button"
                  data-applicant="hero-status"
                  aria-label={nav.status}
                  onClick={() => (location.hash = "status")}
                >
                  <Service
                    icon={ClipboardList}
                    title={nav.status}
                    detail="凭回执查看申请进度"
                  />
                </button>
              </>
            )}
            {features.contact && (
              <a href="#contact" onClick={revisit} aria-label={nav.contact}>
                <Service
                  icon={Mail}
                  title={nav.contact}
                  detail="日常咨询与合作"
                />
              </a>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

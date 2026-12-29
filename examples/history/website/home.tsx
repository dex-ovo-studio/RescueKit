// Adapted from the first public layout. The buttons now navigate within the example.
import { createRoot } from "react-dom/client";
import { ArrowRight, ClipboardList, MapPin } from "lucide-react";
import cfg from "../sample.json" with { type: "json" };

function Brand() {
  return (
    <a className="brand" href="#start">
      <img src="./mark.png" alt="" />
      <span>
        {cfg.name}
        <small>{cfg.english}</small>
      </span>
    </a>
  );
}

function Home() {
  const go = (target: string) =>
    document.getElementById(target)?.scrollIntoView();
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="eyebrow gold">
            <i /> {cfg.english}
          </div>
          <h1>{cfg.name}</h1>
          <p>{cfg.motto}</p>
          <div className="buttons">
            <button onClick={() => go("about")}>
              了解招募 <ArrowRight size={18} />
            </button>
            <button className="glass" onClick={() => go("steps")}>
              <ClipboardList size={18} /> 查看步骤
            </button>
          </div>
          <div className="caption">
            <MapPin size={15} /> {cfg.region}
          </div>
        </div>
      </section>
      <section className="wrap block" id="about">
        <div className="eyebrow">
          <i /> JOIN THE TEAM
        </div>
        <h2>志愿者招募</h2>
        <div className="cols">
          <div>
            <p className="lead">{cfg.conditions}</p>
            <div className="tags">
              {cfg.directions.map((x) => (
                <span key={x}>{x}</span>
              ))}
            </div>

            <small>仅作历史界面演示，不收集申请。</small>
            <h3 id="steps">如何参与</h3>
            {cfg.steps.map(([n, x, y]) => (
              <div className="step" key={n}>
                <b>{n}</b>
                <strong>{x}</strong>
                <small>{y}</small>
              </div>
            ))}
          </div>
          <div className="photos">
            <figure>
              <img src="./ridge.jpg" alt="山地徒步插画" />
              <figcaption>山野协作</figcaption>
            </figure>
            <figure>
              <img src="./training.jpg" alt="志愿者读图插画" />
              <figcaption>读图练习</figcaption>
            </figure>
          </div>
        </div>
      </section>
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <div id="start">
    <div className="bar">
      <div className="wrap">RescueKit · 早期布局演示</div>
    </div>
    <header>
      <div className="wrap">
        <Brand />
        <nav>
          <a className="link" href="#start">
            首页
          </a>
          <a className="link" href="#about">
            志愿者招募
          </a>
        </nav>
      </div>
    </header>
    <main>
      <Home />
    </main>
    <footer>
      <div className="wrap">
        {cfg.name}　·　{cfg.english}
        <small>本平台仅供招募测试，不受理紧急求助。</small>
      </div>
    </footer>
  </div>,
);

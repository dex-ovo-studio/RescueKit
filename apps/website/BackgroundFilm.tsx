import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Clips = { wide: string; portrait?: string };
const tallScreen = "(max-width: 720px) and (orientation: portrait)";
const lessMotion = "(prefers-reduced-motion: reduce)";
// Keep an explicit pause across route changes, only for this document.
let pausedByUser = false;

function source(clips: Clips) {
  const slot =
    clips.portrait && matchMedia(tallScreen).matches ? "portrait" : "wide";
  return "/intro-" + slot + (clips[slot]?.endsWith(".webm") ? ".webm" : ".mp4");
}

export function BackgroundFilm({ clips }: { clips: Clips }) {
  const film = useRef<HTMLVideoElement>(null);
  const network = (
    navigator as Navigator & {
      connection?: EventTarget & { saveData?: boolean };
    }
  ).connection;
  const [src, setSrc] = useState(() => source(clips));
  const [enabled, enable] = useState(
    () =>
      !pausedByUser && !network?.saveData && !matchMedia(lessMotion).matches,
  );
  const [visible, reveal] = useState(false);
  const [failed, fail] = useState(false);

  useEffect(() => {
    const screen = matchMedia(tallScreen);
    const motion = matchMedia(lessMotion);
    const rotate = () => setSrc(source(clips));
    const reduce = () => {
      if (motion.matches || network?.saveData) enable(false);
    };
    screen.addEventListener("change", rotate);
    motion.addEventListener("change", reduce);
    network?.addEventListener?.("change", reduce);
    return () => {
      screen.removeEventListener("change", rotate);
      motion.removeEventListener("change", reduce);
      network?.removeEventListener?.("change", reduce);
    };
  }, [clips, network]);

  useEffect(() => {
    const frame = film.current!.parentElement!;
    let inView = !window.IntersectionObserver;
    const update = () => reveal(inView && !document.hidden);
    const observer = inView
      ? null
      : new IntersectionObserver((entries) => {
          inView = entries[entries.length - 1].isIntersecting;
          update();
        });
    observer?.observe(frame);
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    const el = film.current!;
    if (!enabled || !visible) return;
    let active = true;
    const stopped = () => {
      if (!active) return;
      fail(true);
      enable(false);
    };
    // Don't attach a URL until playback is wanted. Leave a manually paused
    // frame in place, and reuse the decoder on return from another tab.
    const changed = el.getAttribute("src") !== src;
    if (changed || el.error) {
      el.classList.remove("playing");
      el.src = src;
    }
    el.addEventListener("error", stopped);
    el.play().catch(stopped);
    return () => {
      active = false;
      el.removeEventListener("error", stopped);
      el.pause();
    };
  }, [enabled, visible, src]);

  const label = enabled ? "暂停背景视频" : "播放背景视频";
  return (
    <>
      <div className="heroFilm" aria-hidden="true">
        <video
          muted
          loop
          playsInline
          disablePictureInPicture
          preload="none"
          ref={film}
          onPlaying={(e) => e.currentTarget.classList.add("playing")}
          hidden={failed}
        />
        <span className="filmShade" />
      </div>
      <button
        className="heroPlayback"
        type="button"
        aria-label={label}
        title={failed ? "视频暂不可用，点击重试" : label}
        onClick={() => {
          fail(false);
          pausedByUser = enabled;
          enable(!enabled);
        }}
      >
        {enabled ? (
          <Pause aria-hidden size={18} />
        ) : (
          <Play aria-hidden size={18} />
        )}
      </button>
    </>
  );
}

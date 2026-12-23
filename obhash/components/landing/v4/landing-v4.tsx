"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { MotionConfig, useScroll, useSpring, motion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./landing-v4.css";
import { Header, Hero } from "./hero";
import { Film } from "./film";
import { Panels, Part2 } from "./panels";

gsap.registerPlugin(ScrollTrigger);

export function LandingV4() {
  const root = useRef<HTMLDivElement>(null);
  // Movement that never stops by itself (hero cubes, logo rows). WCAG 2.2.2: people must be able to pause it.
  const ambient = useRef(new Set<gsap.core.Tween>());
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const toggleMotion = () => {
    const next = !paused;
    pausedRef.current = next;
    setPaused(next);
    ambient.current.forEach((t) => t.paused(next));
  };
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.2 });

  useLayoutEffect(() => {
    const endless = ambient.current;
    const keep = (t: gsap.core.Tween) => { endless.add(t); t.paused(pausedRef.current); return t; };
    const fit = () => {
      const pn = root.current?.querySelector<HTMLElement>("[data-panel]");
      if (!pn || !root.current) return;
      const s = Math.min(pn.clientWidth / 1000, pn.clientHeight / 560) * 0.97;
      root.current.style.setProperty("--s", s.toFixed(3));
    };
    fit();
    window.addEventListener("resize", fit);
    const mm = gsap.matchMedia(root);
    mm.add({ motionOk: "(prefers-reduced-motion: no-preference)", wide: "(min-width: 901px)" }, (ctx) => {
      const { motionOk, wide } = ctx.conditions as { motionOk: boolean; wide: boolean };
      if (!motionOk) return;
      const q = gsap.utils.selector(root);

      // Hero: floating cubes, scroll parallax, mouse tilt.
      if (wide) {
        q("[data-cube]").forEach((el, i) => {
          keep(gsap.to(el, { y: -14, duration: 3 + i * 0.4, ease: "sine.inOut", yoyo: true, repeat: -1, delay: -i * 0.9 }));
          const sp = Number((el as HTMLElement).dataset.speed ?? 0.5);
          gsap.to(el, { yPercent: -60 * sp, ease: "none", scrollTrigger: { trigger: "[data-hero]", start: "top top", end: "bottom top", scrub: 0.6 } });
        });
        gsap.to("[data-pillar]", { y: 120, ease: "none", scrollTrigger: { trigger: "[data-hero]", start: "top top", end: "bottom top", scrub: true } });
        const scene = q("[data-scene]")[0];
        if (scene) {
          const rx = gsap.quickTo(scene, "rotationX", { duration: 0.9, ease: "power3.out" });
          const ry = gsap.quickTo(scene, "rotationY", { duration: 0.9, ease: "power3.out" });
          const move = (e: MouseEvent) => { ry((e.clientX / innerWidth - 0.5) * 8); rx(-(e.clientY / innerHeight - 0.5) * 6); };
          window.addEventListener("mousemove", move);
          return () => window.removeEventListener("mousemove", move);
        }
      }
    });

    mm.add({ ok: "(prefers-reduced-motion: no-preference)", wide: "(min-width: 901px)" }, (ctx) => {
      const { ok, wide } = ctx.conditions as { ok: boolean; wide: boolean };
      // gsap runs this when either condition matches, so reduced motion has to be checked here.
      if (!ok) return;
      const q = gsap.utils.selector(root);

      // Text only moves, it never fades: half-faded text falls below WCAG 1.4.3 contrast, and scroll-linked fades can stay half-done.
      // Section heads rise in.
      q("[data-shead]").forEach((el) => {
        gsap.from(el.children, { y: 40, duration: 0.9, ease: "power3.out", stagger: 0.12, scrollTrigger: { trigger: el, start: "top 85%" } });
      });

      // Generic reveals.
      q("[data-reveal]").forEach((el) => {
        gsap.from(el, { y: 36, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } });
      });

      // Product film: lies tilted back below the hero, then stands up and fills the screen as it pins (pinning is CSS sticky).
      q("[data-film-frame]").forEach((el) => {
        gsap.fromTo(el, { transformOrigin: "50% 0%", transformPerspective: 1400, rotationX: wide ? 32 : 14, scale: wide ? 0.7 : 0.9 }, { rotationX: 0, scale: 1, ease: "none", scrollTrigger: { trigger: "[data-film]", start: "top bottom", end: wide ? "top top" : "top 35%", scrub: 0.6 } });
      });
      gsap.fromTo("[data-film-glow]", { yPercent: 18, opacity: 0 }, { yPercent: -10, opacity: 0.75, ease: "none", scrollTrigger: { trigger: "[data-film]", start: "top 80%", end: "bottom bottom", scrub: true } });

      // Statements: words light up as you scroll. Green words only slide in: dimmed, they fall below 3:1 contrast.
      q("[data-say]").forEach((el) => {
        gsap.fromTo(el.querySelectorAll(".w"), { opacity: (_, w: Element) => (w.closest(".gt, .gt-d") ? 1 : 0.7), y: 10 }, { opacity: 1, y: 0, ease: "none", stagger: 0.1, scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 48%", scrub: 0.5 } });
      });

      // Product panels: cards fly together while scrolling, cursor glides in.
      if (wide) {
        q("[data-panel]").forEach((panel) => {
          const ui = panel.querySelectorAll(".ui");
          const stage = panel.querySelector("[data-stage]");
          const tl = gsap.timeline({ scrollTrigger: { trigger: panel, start: "top 88%", end: "center 60%", scrub: 0.7 } });
          const part = (sel: string, v: gsap.TweenVars, at: number) => { const t = panel.querySelectorAll(sel); if (t.length) tl.from(t, v, at); };
          tl.from(ui, { yPercent: 70, scale: 0.92, rotate: (i) => (i % 2 ? 2 : -2), stagger: 0.12, ease: "power2.out" }, 0);
          const line = panel.querySelector("[data-line]");
          if (line) tl.from(line, { scaleY: 0, ease: "none" }, 0.3);
          const cur = panel.querySelector(".cur");
          if (cur) tl.from(cur, { x: -220, y: 140, opacity: 0, ease: "power2.out" }, 0.55);
          part("[data-bar]", { scaleY: 0, stagger: 0.08, ease: "power2.out" }, 0.4);
          part("[data-msg]", { y: 20, stagger: 0.12, ease: "power2.out" }, 0.4);
          part("[data-wave]", { scaleY: 0.2, stagger: 0.03, ease: "power2.out" }, 0.5);
          part("[data-prog]", { scaleX: 0, ease: "power2.out" }, 0.5);
          part("[data-fill]", { scaleX: 0, stagger: 0.1, ease: "power2.out" }, 0.5);
          if (stage) gsap.fromTo(stage, { "--py": "40px" }, { "--py": "-40px", ease: "none", scrollTrigger: { trigger: panel, start: "top bottom", end: "bottom top", scrub: true } });
          // Depth zoom: cards fly in from far away, settle at the centre of the scroll, then rush past the camera.
          // Each card has its own depth so the layers separate.
          // Cards marked data-depth share one depth (the connected column), and the dashed line rides just behind them.
          const depthEls = [...Array.from(ui), ...Array.from(panel.querySelectorAll<HTMLElement>("[data-line]"))];
          depthEls.forEach((el, i) => {
            const fixed = (el as HTMLElement).dataset.depth;
            const d = fixed ? Number(fixed) : [1.35, 0.55, 1.15, 0.8, 1.25][i % 5];
            const back = (el as HTMLElement).hasAttribute("data-line") ? -6 : 0;
            gsap.timeline({ scrollTrigger: { trigger: panel, start: "top bottom", end: "bottom top", scrub: 0.8 } })
              .fromTo(el, { z: -700 * d + back }, { z: back, ease: "power2.out", duration: 0.5 })
              .to(el, { z: 320 * d + back, ease: "power2.in", duration: 0.5 });
          });
          const bg = panel as HTMLElement;
          gsap.fromTo(bg, { backgroundPositionY: "0%" }, { backgroundPositionY: "100%", ease: "none", scrollTrigger: { trigger: panel, start: "top bottom", end: "bottom top", scrub: true } });
          panel.querySelectorAll<SVGPathElement>("[data-draw]").forEach((p) => {
            const len = p.getTotalLength();
            gsap.fromTo(p, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.2, ease: "power2.out", scrollTrigger: { trigger: panel, start: "top 60%" } });
          });
        });
      }

      // Prove-it extras: counter, integrity ring.
      q("[data-count]").forEach((el) => {
        const end = Number((el as HTMLElement).dataset.count);
        const o = { v: 0 };
        gsap.to(o, { v: end, duration: 1.6, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 92%" }, onUpdate: () => { el.textContent = String(Math.round(o.v)); } });
      });
      q("[data-ring]").forEach((el) => {
        gsap.fromTo(el, { strokeDashoffset: 201 }, { strokeDashoffset: 0, duration: 1.4, ease: "power2.inOut", scrollTrigger: { trigger: el, start: "top 80%" } });
      });
      q("[data-tick]").forEach((el) => {
        const len = (el as unknown as SVGPathElement).getTotalLength();
        gsap.fromTo(el, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.6, delay: 1, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 80%" } });
      });

      // Logo marquees speed up and flip with scroll velocity.
      const loops: gsap.core.Tween[] = [];
      q("[data-mq]").forEach((row) => {
        const dir = (row as HTMLElement).dataset.mq === "r" ? 1 : -1;
        const tracks = row.querySelectorAll(".mq-t");
        loops.push(keep(gsap.fromTo(tracks, { xPercent: dir === -1 ? 0 : -100 }, { xPercent: dir === -1 ? -100 : 0, duration: 40, ease: "none", repeat: -1 })));
      });
      ScrollTrigger.create({
        onUpdate: (self) => {
          const v = Math.min(Math.abs(self.getVelocity()) / 300, 6);
          loops.forEach((l) => { gsap.to(l, { timeScale: 1 + v, duration: 0.2, overwrite: true }); gsap.to(l, { timeScale: 1, duration: 1.2, delay: 0.2, overwrite: "auto" }); });
        },
      });

      // Closing section: the glow drifts (the steps animate in cta-parallax).
      gsap.to("[data-glow]", { x: 120, ease: "none", scrollTrigger: { trigger: "[data-cta]", start: "top bottom", end: "bottom top", scrub: true } });
    });

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    return () => { window.removeEventListener("load", refresh); window.removeEventListener("resize", fit); mm.revert(); endless.clear(); };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div ref={root} className="lv4">
        <motion.div aria-hidden="true" style={{ scaleX: progress, transformOrigin: "0 50%", position: "fixed", left: 0, right: 0, top: 0, height: 3, background: "#15803d", zIndex: 60 }} />
        <Header />
        <main id="main"><Hero /><Film paused={paused} /><Panels /><Part2 paused={paused} onToggle={toggleMotion} /></main>
      </div>
    </MotionConfig>
  );
}

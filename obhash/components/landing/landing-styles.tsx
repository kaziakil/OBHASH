// Scroll-driven effects in plain CSS. Only applied when the browser supports it and motion is allowed.
export function LandingStyles() {
  return (
    <style>{`
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    @keyframes lp-up { from { opacity: 0; transform: translateY(32px); } to { opacity: 1; transform: none; } }
    @keyframes lp-heroout { to { opacity: .2; transform: translateY(-48px) scale(.98); } }
    @keyframes lp-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @keyframes lp-shrink { to { height: 52px; } }
    @keyframes lp-on { 0%, 100% { color: var(--muted-foreground); border-left-color: transparent; } 25%, 75% { color: var(--foreground); border-left-color: var(--primary); } }
    .lp-rv { animation: lp-up linear both; animation-timeline: view(); animation-range: entry 5% cover 30%; }
    .lp-hero { animation: lp-heroout linear both; animation-timeline: view(); animation-range: exit 0% exit 80%; }
    .lp-prog { transform-origin: 0 50%; animation: lp-grow linear both; animation-timeline: scroll(root); }
    .lp-hdr > div { animation: lp-shrink linear both; animation-timeline: scroll(root); animation-range: 0 200px; }
    .lp-story { timeline-scope: --p0, --p1, --p2, --p3; }
    .lp-st0 { animation: lp-on linear both; animation-timeline: --p0; }
    .lp-st1 { animation: lp-on linear both; animation-timeline: --p1; }
    .lp-st2 { animation: lp-on linear both; animation-timeline: --p2; }
    .lp-st3 { animation: lp-on linear both; animation-timeline: --p3; }
    .lp-panel:nth-child(1) { view-timeline: --p0; }
    .lp-panel:nth-child(2) { view-timeline: --p1; }
    .lp-panel:nth-child(3) { view-timeline: --p2; }
    .lp-panel:nth-child(4) { view-timeline: --p3; }
  }
}
`}</style>
  );
}

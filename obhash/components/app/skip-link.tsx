"use client";

/** First stop for the keyboard on every page: jumps past the header and menus. Pages mark their content with id="main". */
export function SkipLink() {
  return (
    <a
      href="#main"
      // Focus is moved by hand: the docs page uses the address hash for its sections.
      onClick={(e) => {
        e.preventDefault();
        const main = document.getElementById("main");
        if (!main) return;
        main.tabIndex = -1;
        main.focus();
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:bg-foreground focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-background"
    >
      Skip to main content
    </a>
  );
}

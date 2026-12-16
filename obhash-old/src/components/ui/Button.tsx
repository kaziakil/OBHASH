import React from "react";
import Link from "next/link";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost";
  size?: "sm" | "md" | "lg";
  href?: string;
}

const SIZE_CLASSES = {
  sm: "px-3.5 py-1.5 text-xs",
  md: "px-5 py-2.5 text-sm",
  lg: "px-6 py-3.5 text-sm",
};

const VARIANT_CLASSES = {
  primary:
    "bg-[var(--ai-button-primary-bg)] text-[var(--ai-button-primary-text)] border border-transparent hover:opacity-90 font-bold",
  ghost:
    "ai-glass-panel text-[var(--ai-text)] hover:bg-[var(--ai-panel-hover)] font-semibold",
};

export function Button({
  variant = "primary",
  size = "md",
  href,
  className = "",
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const classes =
    `motion-press inline-flex items-center justify-center gap-2 rounded-[var(--ai-radius-pill)] transition-[transform,opacity,background-color,border-color] duration-200 ease-[var(--ease-standard)] disabled:opacity-50 disabled:pointer-events-none ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${className}`.trim();

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}

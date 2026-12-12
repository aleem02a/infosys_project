"use client";

interface MedAssistGptLogoProps {
  /** Visual size preset tuned for hero welcome screen, sidebar header, or message avatar */
  size?: "sm" | "md" | "hero";
  className?: string;
}

/**
 * Floating photorealistic 3D transparent emblem uniting the 6-fold OpenAI/ChatGPT
 * interlocking knot and a sculpted translucent crystal brain core without any box or outer glow.
 */
export function MedAssistGptLogo({ size = "hero", className = "" }: MedAssistGptLogoProps) {
  const isHero = size === "hero";
  const isSm = size === "sm";

  const sizeClass = isHero
    ? "h-16 w-16 sm:h-[76px] sm:w-[76px]"
    : isSm
      ? "h-5.5 w-5.5"
      : "h-7 w-7";

  const shadowClass = isHero
    ? "drop-shadow-[0_8px_16px_rgba(0,0,0,0.42)]"
    : "drop-shadow-[0_2px_4px_rgba(0,0,0,0.28)]";

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center select-none ${sizeClass} ${className}`}
      aria-hidden="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/medassist-gpt-logo.webp?v=2"
        alt=""
        width={512}
        height={512}
        draggable={false}
        decoding="async"
        className={`h-full w-full object-contain select-none pointer-events-none ${shadowClass}`}
      />
    </span>
  );
}

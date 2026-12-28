import React from "react";

interface ImageCreditBadgeProps {
  credit?: string | null;
  position?: "bottom-right" | "top-right";
}

export default function ImageCreditBadge({
  credit,
  position = "bottom-right",
}: ImageCreditBadgeProps) {
  const clean = credit?.trim();
  if (!clean) return null;

  const formatted = /^credit\s*:/i.test(clean) ? clean : `Credit: ${clean}`;
  const posClass = position === "top-right" ? "top-3 right-3 sm:top-4 sm:right-4" : "bottom-2.5 right-2.5";

  return (
    <span
      className={`absolute ${posClass} z-20 bg-black/75 backdrop-blur-[3px] border border-white/15 text-white text-xs sm:text-[13px] font-semibold tracking-wide px-3 py-1.5 rounded-sm pointer-events-none max-w-[85%] truncate`}
    >
      {formatted}
    </span>
  );
}

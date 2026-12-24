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
  const posClass = position === "top-right" ? "top-2.5 right-2.5" : "bottom-2 right-2";

  return (
    <span
      className={`absolute ${posClass} z-10 bg-black/65 backdrop-blur-[2px] text-white/95 text-[10px] font-medium px-2 py-0.5 rounded-xs pointer-events-none max-w-[85%] truncate`}
    >
      {formatted}
    </span>
  );
}

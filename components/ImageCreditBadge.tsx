import React from "react";

interface ImageCreditBadgeProps {
  credit?: string | null;
}

export default function ImageCreditBadge({ credit }: ImageCreditBadgeProps) {
  const clean = credit?.trim();
  if (!clean) return null;

  return (
    <span className="absolute bottom-2 right-2 z-10 bg-black/65 backdrop-blur-[2px] text-white/95 text-[10px] font-medium px-2 py-0.5 rounded-xs pointer-events-none max-w-[85%] truncate">
      {clean}
    </span>
  );
}

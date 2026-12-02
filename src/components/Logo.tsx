// לוגו: מתאמנת מרימה משקולת מעל הראש
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="coachOS" style={{ flexShrink: 0 }}>
      <rect width="64" height="64" rx="18" style={{ fill: "var(--dark)" }} />
      {/* משקולת */}
      <path d="M12 15h40" stroke="#FFC83D" strokeWidth="3.4" strokeLinecap="round" />
      <rect x="8" y="8" width="5" height="14" rx="2" fill="#FFC83D" />
      <rect x="51" y="8" width="5" height="14" rx="2" fill="#FFC83D" />
      <rect x="14.5" y="10.5" width="3.5" height="9" rx="1.5" fill="#FFC83D" />
      <rect x="46" y="10.5" width="3.5" height="9" rx="1.5" fill="#FFC83D" />
      {/* זרועות */}
      <path d="M26.5 36 L22 16 M37.5 36 L42 16" stroke="var(--soft)" strokeWidth="3.4" strokeLinecap="round" fill="none" />
      {/* קוקו */}
      <path d="M36.2 24.5c5-1 7.2 3.2 5 7.2-.7-2.8-2.6-3.8-4.6-3.4z" style={{ fill: "var(--soft)" }} />
      {/* ראש וגוף */}
      <circle cx="32" cy="26.5" r="5.2" style={{ fill: "var(--soft)" }} />
      <path d="M26.5 35.5h11l2.2 12.5H24.3z" style={{ fill: "var(--soft)" }} />
      {/* רגליים */}
      <path d="M28.5 48l-2 10M35.5 48l2 10" stroke="var(--soft)" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ size = 36, text = true }: { size?: number; text?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      {text && <span className="text-xl font-extrabold tracking-tight text-dark">coachOS</span>}
    </span>
  );
}

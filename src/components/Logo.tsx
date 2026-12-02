// לוגו: מתאמנת ג'ינג'ית עם נמשים, בבגדי אימון, מרימה משקולת
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="coachOS" style={{ flexShrink: 0 }}>
      <rect width="64" height="64" rx="18" style={{ fill: "var(--dark)" }} />
      <path d="M6 12h52" stroke="#FFC83D" strokeWidth="3.2" strokeLinecap="round"/>
      <rect x="4" y="4.5" width="6" height="15" rx="2.4" fill="#FFC83D"/>
      <rect x="54" y="4.5" width="6" height="15" rx="2.4" fill="#FFC83D"/>
      <rect x="10.8" y="6.8" width="3.6" height="10.4" rx="1.6" fill="#FFB000"/>
      <rect x="49.6" y="6.8" width="3.6" height="10.4" rx="1.6" fill="#FFB000"/>
      <path d="M23 46L12.5 33L19.5 14M41 46L51.5 33L44.5 14" stroke="#FFD9C0" strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      <circle cx="19.5" cy="13.5" r="3.4" fill="#FFD9C0"/>
      <circle cx="44.5" cy="13.5" r="3.4" fill="#FFD9C0"/>
      <path d="M41 24C51 21 56 31 49.5 39C49 33 46 29.5 41 29Z" fill="#F07A2C"/>
      <path d="M22 66V48Q22 42.5 27.5 41.5H36.5Q42 42.5 42 48V66Z" fill="#2EC4B6"/>
      <path d="M27.5 41.5Q32 47 36.5 41.5" fill="#FFD9C0"/>
      <rect x="28.6" y="35" width="6.8" height="8" rx="3" fill="#FFD9C0"/>
      <ellipse cx="32" cy="29.4" rx="12.6" ry="13" fill="#F07A2C"/>
      <circle cx="32" cy="27.5" r="10.4" fill="#FFD9C0"/>
      <path d="M21.6 27.5C20.6 16.5 30 14.6 36 16.4C41.6 18 43.4 22.6 42.4 27.5C40.2 22.6 34.4 21.4 29.4 22.6C25.4 23.6 23 25.4 21.6 27.5Z" fill="#F07A2C"/>
      <path d="M22.2 22.6C28 18.9 36.2 18.9 41.8 22.6" stroke="#FFC83D" strokeWidth="2.6" strokeLinecap="round" fill="none"/>
      <circle cx="25.6" cy="31.2" r="2.3" fill="#FF9BB8" fillOpacity=".55"/>
      <circle cx="38.4" cy="31.2" r="2.3" fill="#FF9BB8" fillOpacity=".55"/>
      <path d="M26.8 28.6q1.9-2.3 3.8 0M33.4 28.6q1.9-2.3 3.8 0" stroke="#4A2A1A" strokeWidth="1.3" strokeLinecap="round" fill="none"/>
      <path d="M28.2 32.2Q32 37.8 35.8 32.2Z" fill="#8F2D2D"/>
      <g fill="#C4622D"><circle cx="25.2" cy="30.2" r=".75"/><circle cx="27" cy="31.6" r=".75"/><circle cx="24.9" cy="32.4" r=".75"/><circle cx="38.8" cy="30.2" r=".75"/><circle cx="37" cy="31.6" r=".75"/><circle cx="39.1" cy="32.4" r=".75"/><circle cx="30.6" cy="29.6" r=".6"/><circle cx="33.4" cy="29.6" r=".6"/><circle cx="32" cy="30.6" r=".6"/></g>
      <path d="M17.4 24.5c1.6 2.4 2.4 3.4 2.4 4.6a2.4 2.4 0 11-4.8 0c0-1.2.8-2.2 2.4-4.6z" fill="#8EDBFF"/>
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

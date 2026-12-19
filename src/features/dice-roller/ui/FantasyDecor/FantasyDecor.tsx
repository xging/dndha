// Decorative inline SVG for the Fantasy UI skin. Both are aria-hidden: they add no information.

export function ResultWreath() {
  return (
    <svg
      className="dice-result-wreath"
      viewBox="0 0 200 200"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <path d="M40 150 C 20 120, 22 70, 60 38" />
        <path d="M160 150 C 180 120, 178 70, 140 38" />
      </g>
      <g fill="currentColor">
        <ellipse cx="30" cy="110" rx="7" ry="13" transform="rotate(-20 30 110)" />
        <ellipse cx="36" cy="82" rx="7" ry="13" transform="rotate(-45 36 82)" />
        <ellipse cx="52" cy="58" rx="7" ry="13" transform="rotate(-65 52 58)" />
        <ellipse cx="170" cy="110" rx="7" ry="13" transform="rotate(20 170 110)" />
        <ellipse cx="164" cy="82" rx="7" ry="13" transform="rotate(45 164 82)" />
        <ellipse cx="148" cy="58" rx="7" ry="13" transform="rotate(65 148 58)" />
        <ellipse cx="50" cy="138" rx="7" ry="13" transform="rotate(-5 50 138)" />
        <ellipse cx="150" cy="138" rx="7" ry="13" transform="rotate(5 150 138)" />
      </g>
    </svg>
  )
}

export function TrashIcon() {
  return (
    <svg
      className="dice-trash-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 7h16" />
        <path d="M9 7V4h6v3" />
        <path d="M6 7l1 13h10l1-13" />
        <path d="M10 11v6M14 11v6" />
      </g>
    </svg>
  )
}

interface IronmanBadgeProps {
  className?: string;
}

/**
 * Original geometric athletic emblem inspired by the classic M-dot motif:
 * red disc, white ring, and an angular white "M" mark. Not a reproduction of any trademarked logo.
 */
export function IronmanBadge({ className = 'w-9 h-9' }: IronmanBadgeProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="31" fill="#E11D2E" />
      <circle cx="32" cy="32" r="26" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
      <path
        d="M16 44V21h6l10 13 10-13h6v23h-6V31l-10 12-10-12v13h-6z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

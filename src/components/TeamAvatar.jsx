
export default function TeamAvatar({ team, size = 80, className = '' }) {
  const src = team?.avatarUrl || team?.avatar;

  if (src) {
    return (
      <img
        src={src}
        alt={team?.name || 'Team'}
        width={size}
        height={size}
        className={className}
        style={{ objectFit: 'contain', borderRadius: 12 }}
      />
    );
  }

  const name = team?.name || '?';
  const words = name.trim().split(/\s+/);
  const initials = words.length >= 2
    ? (words[0][0] + words[1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();

  const color = team?.avatarColor || '#9C9BFF';
  const fontSize = initials.length > 2 ? 52 : 66;

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={`grad-${team?.id || 'new'}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={color} stopOpacity="1" />
          <stop offset="100%" stopColor={color} stopOpacity="0.65" />
        </linearGradient>
      </defs>
      <rect
        width="200"
        height="200"
        rx="24"
        fill={`url(#grad-${team?.id || 'new'})`}
      />

      <circle cx="100" cy="100" r="78" fill="none" stroke="white" strokeWidth="1.5" opacity="0.15" />
      <text
        x="100"
        y="118"
        fontFamily="Arial Black, Arial, sans-serif"
        fontWeight="900"
        fontSize={fontSize}
        fill="white"
        textAnchor="middle"
        opacity="0.95"
      >
        {initials}
      </text>
    </svg>
  );
}

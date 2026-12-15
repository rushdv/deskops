import React from 'react';

interface DeskOpsLogoProps {
  size?: number;
  tone?: 'light' | 'dark' | 'auto';
  showWordmark?: boolean;
  subtitle?: string;
}

export const DeskOpsLogo: React.FC<DeskOpsLogoProps> = ({
  size = 30,
  tone = 'auto',
  showWordmark = true,
  subtitle,
}) => {
  const textColor =
    tone === 'light'
      ? '#f8fafc'
      : tone === 'dark'
        ? '#0f172a'
        : 'var(--sidebar-text-active)';

  const subColor =
    tone === 'light'
      ? 'rgba(226, 232, 240, 0.72)'
      : tone === 'dark'
        ? '#64748b'
        : 'var(--sidebar-text-muted)';

  return (
    <div className="inline-flex items-center gap-2.5 min-w-0">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="29"
          height="29"
          rx="7"
          fill="#1d4ed8"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="1"
        />
        <path
          d="M10 9.5H15.5C19.6421 9.5 22.5 12.1863 22.5 16C22.5 19.8137 19.6421 22.5 15.5 22.5H10V9.5Z"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M13.5 13V19"
          stroke="#93c5fd"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      {showWordmark && (
        <div className="min-w-0">
          <div
            style={{
              color: textColor,
              fontSize: '15.5px',
              fontWeight: 700,
              letterSpacing: '-0.02em',
              lineHeight: 1.2,
            }}
          >
            DeskOps
          </div>
          {subtitle && (
            <div
              style={{
                color: subColor,
                fontSize: '11.5px',
                fontWeight: 500,
                lineHeight: 1.3,
              }}
              className="truncate max-w-[175px]"
            >
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

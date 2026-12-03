import { Link } from 'react-router-dom';
import { APP_TAGLINE } from '../data/constants';

const iconSizes = {
  small: 'h-7 w-7',
  medium: 'h-9 w-9',
  large: 'h-14 w-14',
};

const wordmarkSizes = {
  small: { name: 'text-sm', tagline: 'text-[10px]' },
  medium: { name: 'text-base', tagline: 'text-xs' },
  large: { name: 'text-lg', tagline: 'text-xs' },
};

export default function BrandLogo({
  size = 'medium',
  showWordmark = true,
  showTagline = false,
  inverse = false,
}) {
  const iconSize = iconSizes[size] || iconSizes.medium;
  const wordmarkSize = wordmarkSizes[size] || wordmarkSizes.medium;

  return (
    <Link
      to="/"
      className="inline-flex min-w-0 items-center gap-2.5"
      aria-label="Coordinator home"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`${iconSize} shrink-0 ${inverse ? 'text-white' : 'text-primary'}`}
      >
        <path
          d="M43 14H33C22.5 14 14 22.1 14 32s8.5 18 19 18h10"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="square"
        />
        <path
          d="M21 50h10c10.5 0 19-8.1 19-18s-8.5-18-19-18H21"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="square"
        />
      </svg>
      {showWordmark && (
        <span className="flex min-w-0 flex-col">
          <span className={`${wordmarkSize.name} truncate font-bold leading-tight ${inverse ? 'text-white' : 'text-text'}`}>
            Coordinator
          </span>
          {showTagline && (
            <span className={`${wordmarkSize.tagline} truncate leading-tight ${inverse ? 'text-white/75' : 'text-text-muted'}`}>
              {APP_TAGLINE}
            </span>
          )}
        </span>
      )}
    </Link>
  );
}

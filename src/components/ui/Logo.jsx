import { Link } from 'react-router-dom';
import { APP_NAME, APP_TAGLINE } from '../../data/constants';

const sizes = {
  small: { image: 'h-7 w-7', name: 'text-sm', tagline: 'text-[10px]' },
  medium: { image: 'h-9 w-9', name: 'text-base', tagline: 'text-xs' },
};

export default function Logo({ size = 'medium', showTagline = false, inverse = false }) {
  const styles = sizes[size] || sizes.medium;

  return (
    <Link to="/" className="inline-flex min-w-0 items-center gap-2.5" aria-label={`${APP_NAME} home`}>
      <img src="/logo.svg" alt="" className={`${styles.image} shrink-0`} />
      <span className="flex min-w-0 flex-col">
        <span className={`${styles.name} truncate font-bold leading-tight ${inverse ? 'text-white' : 'text-text'}`}>{APP_NAME}</span>
        {showTagline && <span className={`${styles.tagline} truncate leading-tight ${inverse ? 'text-white/75' : 'text-text-muted'}`}>{APP_TAGLINE}</span>}
      </span>
    </Link>
  );
}

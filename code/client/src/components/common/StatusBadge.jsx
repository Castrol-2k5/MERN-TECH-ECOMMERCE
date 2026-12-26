import { Badge } from './Badge.jsx';
import { getBadgeMeta } from '../../utils/statusBadges.js';

export const StatusBadge = ({
  domain,
  status,
  label,
  tone,
  theme = 'dark',
  size = 'md',
  dot = true,
  className = ''
}) => {
  const meta = domain ? getBadgeMeta(domain, status, label) : { label: label || status || '—', tone: tone || 'neutral' };
  return (
    <Badge
      variant={tone || meta.tone}
      theme={theme}
      size={size}
      dot={dot}
      className={className}
    >
      {label || meta.label}
    </Badge>
  );
};

export default StatusBadge;

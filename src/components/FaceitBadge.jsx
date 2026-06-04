import '../styles/FaceitBadge.css';

export default function FaceitBadge({ verified, compact = false }) {
  return (
    <span className={`faceit-badge ${verified ? 'faceit-badge--verified' : 'faceit-badge--empty'} ${compact ? 'faceit-badge--compact' : ''}`}>
      <span className="faceit-badge-dot">✓</span>
      {!compact && (verified ? 'ELO подтверждён' : 'ELO не подтверждён')}
    </span>
  );
}

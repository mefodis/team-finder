import '../styles/TournamentDetail.css';

function getRoundLabel(round, totalRounds) {
  if (round === totalRounds) return 'Финал';
  if (round === totalRounds - 1) return 'Полуфинал';
  if (round === totalRounds - 2) return 'Четвертьфинал';
  if (round === 1 && totalRounds >= 4) return '1/8 финала';
  return `Раунд ${round}`;
}

const STATUS_TEXT = {
  finished: 'Завершён',
  live: 'LIVE',
  scheduled: 'Запланирован',
};

function MatchCard({ match, teamMap }) {
  const name1 = match.team1Id ? (teamMap[match.team1Id] || `#${match.team1Id}`) : 'TBD';
  const name2 = match.team2Id ? (teamMap[match.team2Id] || `#${match.team2Id}`) : 'TBD';
  const win1 = match.winnerId && match.winnerId === match.team1Id;
  const win2 = match.winnerId && match.winnerId === match.team2Id;

  return (
    <div className={`bracket-match bracket-match--${match.status}`}>
      <div className={`bracket-team ${win1 ? 'bracket-team--winner' : ''}`}>
        <span className="bracket-team-name">{name1}</span>
        {match.score1 !== null && match.score1 !== undefined && (
          <span className="bracket-score">{match.score1}</span>
        )}
      </div>
      <div className="bracket-divider" />
      <div className={`bracket-team ${win2 ? 'bracket-team--winner' : ''}`}>
        <span className="bracket-team-name">{name2}</span>
        {match.score2 !== null && match.score2 !== undefined && (
          <span className="bracket-score">{match.score2}</span>
        )}
      </div>
      <div className="bracket-match-footer">
        <span className={`status-badge status--${match.status}`}>
          {match.status === 'live' ? '🔴 ' : ''}{STATUS_TEXT[match.status] || match.status}
        </span>
        {match.format && <span className="match-format">{match.format.toUpperCase()}</span>}
      </div>
    </div>
  );
}

export default function BracketView({ matches, teams }) {
  if (!matches || matches.length === 0) {
    return <div className="bracket-empty">Сетка ещё не сформирована</div>;
  }

  const teamMap = {};
  (teams || []).forEach(t => { teamMap[t.id] = t.name; });

  const rounds = {};
  matches.forEach(m => {
    const r = m.round ?? 1;
    if (!rounds[r]) rounds[r] = [];
    rounds[r].push(m);
  });

  const sortedRoundKeys = Object.keys(rounds).map(Number).sort((a, b) => a - b);
  const totalRounds = Math.max(...sortedRoundKeys);

  return (
    <div className="bracket-wrap">
      <div className="bracket-hint">Сетка читается слева направо: стартовый раунд → плей-офф → финал.</div>
      <div className="bracket-container">
      {sortedRoundKeys.map(round => (
        <div key={round} className="bracket-round">
          <h4 className="bracket-round-title">
            {getRoundLabel(round, totalRounds)}
          </h4>
          <div className="bracket-matches">
            {rounds[round]
              .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
              .map(match => (
                <MatchCard key={match.id} match={match} teamMap={teamMap} />
              ))}
          </div>
        </div>
      ))}
      </div>
    </div>
  );
}

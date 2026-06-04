import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import BracketView from '../components/BracketView';
import TournamentRegisterBlock from '../components/TournamentRegisterBlock';
import '../styles/TournamentDetail.css';

const API_URL = 'http://localhost:5000';

const STATUS_LABELS = {
  registration: 'Регистрация открыта',
  active: 'Турнир идёт',
  finished: 'Завершён',
};

export default function TournamentDetail() {
  const { id } = useParams();
  const [tournament, setTournament] = useState(null);
  const [matches, setMatches] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [tRes, mRes, teamsRes] = await Promise.all([
          fetch(`${API_URL}/tournaments/${id}`),
          fetch(`${API_URL}/matches?tournamentId=${id}`),
          fetch(`${API_URL}/teams`),
        ]);

        if (!tRes.ok) throw new Error('Турнир не найден');

        const [t, m, ts] = await Promise.all([
          tRes.json(),
          mRes.json(),
          teamsRes.json(),
        ]);

        setTournament(t);
        setMatches(m);
        setTeams(ts);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) return <div className="page-loading">Загрузка турнира...</div>;
  if (error) {
    return (
      <div className="page-error">
        {error}.{' '}
        <Link to="/tournaments" style={{ color: '#9C9BFF' }}>
          ← Назад к турнирам
        </Link>
      </div>
    );
  }

  const registeredTeams = teams.filter(t =>
    (tournament.registeredTeamIds || []).includes(t.id)
  );

  return (
    <div className="pageContainer">
      <div className="tournament-detail-container">
        <Link to="/tournaments" className="tournament-back">← Все турниры</Link>

        <div className="tournament-detail-header">
          <div>
            <h1 className="tournament-detail-name">{tournament.name}</h1>
            <p className="tournament-detail-description">{tournament.description}</p>
          </div>
          <span className={`tournament-status ${tournament.status}`}>
            {STATUS_LABELS[tournament.status] || tournament.status}
          </span>
        </div>

        <div className="tournament-detail-meta">
          <div className="tournament-meta-item">
            <span className="meta-label">Призовой фонд</span>
            <span className="meta-value tournament-prize">{tournament.prize}</span>
          </div>
          <div className="tournament-meta-item">
            <span className="meta-label">Участников</span>
            <span className="meta-value">
              {registeredTeams.length} / {tournament.maxTeams}
            </span>
          </div>
          {tournament.startDate && (
            <div className="tournament-meta-item">
              <span className="meta-label">Дата начала</span>
              <span className="meta-value">
                {new Date(tournament.startDate).toLocaleDateString('ru-RU')}
              </span>
            </div>
          )}
        </div>

        <TournamentRegisterBlock
          tournament={tournament}
          onUpdate={(newIds) =>
            setTournament(prev => ({ ...prev, registeredTeamIds: newIds }))
          }
        />

        <section className="tournament-section">
          <h2 className="tournament-section-title">Турнирная сетка</h2>
          <BracketView matches={matches} teams={teams} />
        </section>

        {registeredTeams.length > 0 && (
          <section className="tournament-section">
            <h2 className="tournament-section-title">
              Участники ({registeredTeams.length})
            </h2>
            <div className="registered-teams-list">
              {registeredTeams
                .sort((a, b) => b.rating - a.rating)
                .map(team => (
                  <div key={team.id} className="registered-team-item">
                    <span className="registered-team-name">{team.name}</span>
                    <span className="registered-team-rating">
                      Рейтинг: {team.rating}
                    </span>
                  </div>
                ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

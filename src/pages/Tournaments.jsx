import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/Tournaments.css';

const API_URL = 'http://localhost:5000';
const MIN_PLAYERS = 5;

const STATUS_LABELS = {
  registration: 'Регистрация',
  active: 'Идёт',
  finished: 'Завершён',
};

export default function Tournaments() {
  const { user } = useAuth();
  const [tournaments, setTournaments]       = useState([]);
  const [captainTeam, setCaptainTeam]       = useState(null);
  const [captainMembersCount, setCaptainMembersCount] = useState(0);
  const [loading, setLoading]               = useState(true);
  const [error, setError]                   = useState(null);
  const [registering, setRegistering]       = useState(null);
  const [searchQuery, setSearchQuery]       = useState('');
  const [statusFilter, setStatusFilter]     = useState('');
  const [slotsFilter, setSlotsFilter]       = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/tournaments`);
        if (!res.ok) throw new Error('Не удалось загрузить турниры');
        setTournaments(await res.json());

        if (user) {
          const teamsRes = await fetch(`${API_URL}/teams?captainId=${user.id}`);
          const teams = await teamsRes.json();
          if (teams.length > 0) {
            const team = teams[0];
            setCaptainTeam(team);

            const usersRes = await fetch(`${API_URL}/users`);
            const allUsers = await usersRes.json();
            const members = allUsers.filter(u => u.team === team.id || u.team == team.id);
            setCaptainMembersCount(members.length);
          }
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  const isRegistered = (t) =>
    captainTeam && (t.registeredTeamIds || []).includes(captainTeam.id);

  const hasEnoughPlayers = captainMembersCount >= MIN_PLAYERS;

  const canRegister = (t) =>
    captainTeam &&
    t.status === 'registration' &&
    !isRegistered(t) &&
    hasEnoughPlayers &&
    (t.registeredTeamIds || []).length < t.maxTeams;

  const showNeedPlayers = (t) =>
    captainTeam &&
    t.status === 'registration' &&
    !isRegistered(t) &&
    !hasEnoughPlayers;

  const handleRegister = async (tournament) => {
    if (!captainTeam) return;
    setRegistering(tournament.id);
    try {
      const updatedIds = [...(tournament.registeredTeamIds || []), captainTeam.id];
      const res = await fetch(`${API_URL}/tournaments/${tournament.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registeredTeamIds: updatedIds }),
      });
      if (!res.ok) throw new Error();
      setTournaments(prev =>
        prev.map(t =>
          t.id === tournament.id ? { ...t, registeredTeamIds: updatedIds } : t
        )
      );
    } catch {
      alert('Ошибка при регистрации');
    } finally {
      setRegistering(null);
    }
  };

  const filteredTournaments = tournaments.filter(t => {
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      t.name.toLowerCase().includes(query) ||
      (t.description || '').toLowerCase().includes(query) ||
      (t.prize || '').toLowerCase().includes(query);

    const matchesStatus = statusFilter ? t.status === statusFilter : true;

    const registeredCount = (t.registeredTeamIds || []).length;
    const matchesSlots = slotsFilter === 'available'
      ? registeredCount < Number(t.maxTeams || 0)
      : slotsFilter === 'full'
        ? registeredCount >= Number(t.maxTeams || 0)
        : true;

    return matchesSearch && matchesStatus && matchesSlots;
  });

  const handleSearch = (e) => e.preventDefault();

  if (loading) return <div className="page-loading">Загрузка турниров...</div>;
  if (error)   return <div className="page-error">Ошибка: {error}</div>;

  return (
    <div className="pageContainer">
      <div className="container">
        <h1 className="page-title">Турниры</h1>

        <div className="searchSection tournaments-search-section">
          <form onSubmit={handleSearch} className="searchForm">
            <div className="searchInputWrapper">
              <svg className="searchIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/>
                <path d="m21 21-4.35-4.35"/>
              </svg>
              <input
                type="text"
                placeholder="Поиск турнира..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="searchInput"
              />
            </div>
            <button type="submit" className="searchButton">
              Поиск турниров
            </button>
          </form>
        </div>

        <div className="filtersSection tournaments-filters-section">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="filterSelect">
            <option value="">Любой статус</option>
            <option value="registration">Регистрация</option>
            <option value="active">Идёт</option>
            <option value="finished">Завершён</option>
          </select>

          <select value={slotsFilter} onChange={(e) => setSlotsFilter(e.target.value)} className="filterSelect">
            <option value="">Любая заполненность</option>
            <option value="available">Есть места</option>
            <option value="full">Полный турнир</option>
          </select>
        </div>

        {tournaments.length === 0 ? (
          <div className="tournaments-empty">Нет доступных турниров</div>
        ) : (
          filteredTournaments.length === 0 ? (
          <div className="tournaments-empty">Турниры не найдены</div>
        ) : (
          <div className="tournaments-grid">
            {filteredTournaments.map(t => (
              <div key={t.id} className="tournament-card">
                <div className="tournament-card-header">
                  <h2 className="tournament-card-name">{t.name}</h2>
                  <span className={`tournament-status ${t.status}`}>
                    {STATUS_LABELS[t.status] || t.status}
                  </span>
                </div>

                <p className="tournament-description">{t.description}</p>

                <div className="tournament-meta">
                  <div className="tournament-meta-row">
                    <span>Призовой фонд</span>
                    <span className="tournament-prize">{t.prize}</span>
                  </div>
                  <div className="tournament-meta-row">
                    <span>Команд зарегистрировано</span>
                    <span>{(t.registeredTeamIds || []).length} / {t.maxTeams}</span>
                  </div>
                  {t.startDate && (
                    <div className="tournament-meta-row">
                      <span>Дата начала</span>
                      <span>{new Date(t.startDate).toLocaleDateString('ru-RU')}</span>
                    </div>
                  )}
                </div>

                <div className="tournament-card-footer">
                  {isRegistered(t) && (
                    <span className="tournament-registered-badge">✓ Зарегистрированы</span>
                  )}

                  {showNeedPlayers(t) && (
                    <span
                      className="tournament-need-players-badge"
                      title={`Нужно минимум ${MIN_PLAYERS} игроков, сейчас ${captainMembersCount}`}
                    >
                      ⚠️ Нужно {MIN_PLAYERS - captainMembersCount} игроков.
                    </span>
                  )}

                  {canRegister(t) && (
                    <button
                      className="tournament-register-btn"
                      onClick={() => handleRegister(t)}
                      disabled={registering === t.id}
                    >
                      {registering === t.id ? 'Регистрация...' : 'Зарегистрироваться'}
                    </button>
                  )}

                  <Link to={`/tournaments/${t.id}`} className="tournament-detail-btn">
                    Подробнее →
                  </Link>
                </div>
              </div>
            ))}
          </div>
          )
        )}
      </div>
    </div>
  );
}

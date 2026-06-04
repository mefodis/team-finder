import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import PlayerCard from './PlayerCard';
import '../styles/Players.css';

const API_URL = 'http://localhost:5000';

export default function Players() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [faceitFilter, setFaceitFilter] = useState('');
  const [teamFilter, setTeamFilter] = useState('');
  const [players, setPlayers] = useState([]);
  const [captainTeamId, setCaptainTeamId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/users`)
      .then(res => res.json())
      .then(data => {
        const filtered = data.filter(p => p.id !== user?.id && p.email !== 'admin@test.ru');
        setPlayers(filtered);
        setLoading(false);
      })
      .catch(() => setLoading(false));

    if (user) {
      fetch(`${API_URL}/teams?captainId=${user.id}`)
        .then(res => res.json())
        .then(teams => {
          if (teams.length > 0) setCaptainTeamId(teams[0].id);
        });
    }
  }, [user]);

  const filteredPlayers = players.filter(player => {
    const matchesSearch = player.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (player.role && player.role.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesRole = roleFilter ? player.role === roleFilter : true;
    const matchesFaceit = faceitFilter === 'verified' ? Boolean(player.faceitVerified) : faceitFilter === 'empty' ? !player.faceitVerified : true;

    let matchesTeam = true;
    if (teamFilter === 'in-team') matchesTeam = !!player.team;
    else if (teamFilter === 'no-team') matchesTeam = !player.team;

    return matchesSearch && matchesRole && matchesFaceit && matchesTeam;
  });

  const handleSearch = (e) => e.preventDefault();

  return (
    <div className="pageContainer">
      <div className="container">
        <div className="searchSection">
          <form onSubmit={handleSearch} className="searchForm">
            <div className="searchInputWrapper">
              <svg className="searchIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/>
                <path d="m21 21-4.35-4.35"/>
              </svg>
              <input
                type="text"
                placeholder="Поиск игрока..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="searchInput"
              />
            </div>
            <button type="submit" className="searchButton">
              Поиск игроков
            </button>
          </form>
        </div>

        <div className="filtersSection">
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="filterSelect">
            <option value="">Все роли</option>
            <option value="Рифлер">Рифлер</option>
            <option value="Снайпер">Снайпер</option>
            <option value="Поддержка">Поддержка</option>
            <option value="Капитан">Капитан</option>
            <option value="Инсайдер">Инсайдер</option>
          </select>

          <select value={faceitFilter} onChange={(e) => setFaceitFilter(e.target.value)} className="filterSelect">
            <option value="">Все статусы ELO</option>
            <option value="verified">С подтверждённым ELO</option>
            <option value="empty">Без подтверждённого ELO</option>
          </select>

          <select value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)} className="filterSelect">
            <option value="">Все игроки</option>
            <option value="in-team">В команде</option>
            <option value="no-team">Не в команде</option>
          </select>
        </div>

        <div className="playersGrid">
          {loading ? (
            <div className="noResults">Загрузка...</div>
          ) : filteredPlayers.length > 0 ? (
            filteredPlayers.map((player) => (
              <PlayerCard key={player.id} player={player} captainTeamId={captainTeamId} />
            ))
          ) : (
            <div className="noResults">Игроки не найдены</div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import TeamCard from './TeamCard';
import '../styles/Teams.css';

const API_URL = 'http://localhost:5000';

export default function Teams() {
  const [searchQuery, setSearchQuery] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [slotsFilter, setSlotsFilter] = useState('');
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/teams`)
      .then(res => res.json())
      .then(data => {
        setTeams(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filteredTeams = teams.filter(team => {
    const matchesSearch = team.name.toLowerCase().includes(searchQuery.toLowerCase());

    let matchesRating = true;
    if (ratingFilter === 'high') matchesRating = team.rating >= 90;
    else if (ratingFilter === 'mid') matchesRating = team.rating >= 80 && team.rating < 90;
    else if (ratingFilter === 'low') matchesRating = team.rating < 80;

    let matchesSlots = true;
    if (slotsFilter === 'available') matchesSlots = (team.maxMembers - team.members) > 0;
    else if (slotsFilter === 'full') matchesSlots = (team.maxMembers - team.members) === 0;

    return matchesSearch && matchesRating && matchesSlots;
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
                placeholder="Поиск команды..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="searchInput"
              />
            </div>
            <button type="submit" className="searchButton">
              Поиск команды
            </button>
          </form>
        </div>

        <div className="filtersSection">
          <select value={ratingFilter} onChange={(e) => setRatingFilter(e.target.value)} className="filterSelect">
            <option value="">Любой рейтинг</option>
            <option value="high">Топ рейтинг (90+)</option>
            <option value="mid">Средний (80-89)</option>
            <option value="low">Низкий (&lt;80)</option>
          </select>

          <select value={slotsFilter} onChange={(e) => setSlotsFilter(e.target.value)} className="filterSelect">
            <option value="">Любой статус</option>
            <option value="available">Есть места</option>
            <option value="full">Полный состав</option>
          </select>
        </div>

        <div className="teamsGrid">
          {loading ? (
            <div className="noResults">Загрузка...</div>
          ) : filteredTeams.length > 0 ? (
            filteredTeams.map((team) => (
              <TeamCard key={team.id} team={team} />
            ))
          ) : (
            <div className="noResults">Команды не найдены</div>
          )}
        </div>
      </div>
    </div>
  );
}

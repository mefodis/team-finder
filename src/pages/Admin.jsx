import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getTeamMembersCount } from '../utils/teamStats';
import RosterManager from '../components/RosterManager';
import '../styles/Admin.css';

const API_URL = 'http://localhost:5000';

export default function Admin() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userTeamFilter, setUserTeamFilter] = useState('');

  const [teamSearch, setTeamSearch] = useState('');
  const [teamRatingFilter, setTeamRatingFilter] = useState('');

  const [tournamentForm, setTournamentForm] = useState({
    name: '',
    status: 'registration',
    maxTeams: 16,
    prize: '',
    startDate: '',
    description: '',
  });
  const [creatingTournament, setCreatingTournament] = useState(false);

  useEffect(() => {
    if (!user || user.email !== 'admin@test.ru') {
      navigate('/');
      return;
    }
    loadData();
  }, [user, navigate]);

  const loadData = () => {
    Promise.all([
      fetch(`${API_URL}/users`).then(res => res.json()),
      fetch(`${API_URL}/teams`).then(res => res.json()),
      fetch(`${API_URL}/tournaments`).then(res => res.json())
    ]).then(([usersData, teamsData, tournamentsData]) => {
      setAllUsers(usersData);
      setUsers(usersData.filter(u => u.email !== 'admin@test.ru'));
      setTeams(teamsData);
      setTournaments(tournamentsData);
      setLoading(false);
    });
  };

  const deleteApplicationsWhere = async (queryString) => {
    const res = await fetch(`${API_URL}/applications?${queryString}`);
    if (!res.ok) return;
    const apps = await res.json();
    await Promise.all(
      apps.map(app => fetch(`${API_URL}/applications/${app.id}`, { method: 'DELETE' }))
    );
  };

  const deleteUser = async (id) => {
    if (!confirm('Удалить пользователя?')) return;
    await fetch(`${API_URL}/users/${id}`, { method: 'DELETE' });
    await deleteApplicationsWhere(`userId=${id}`);
    loadData();
  };

  const deleteTeam = async (id) => {
    if (!confirm('Удалить команду?')) return;
    await fetch(`${API_URL}/teams/${id}`, { method: 'DELETE' });
    await deleteApplicationsWhere(`teamId=${id}`);

    const usersRes = await fetch(`${API_URL}/users`);
    const allUsersData = await usersRes.json();
    const usersInTeam = allUsersData.filter(u => u.team === id || u.team == id);
    await Promise.all(
      usersInTeam.map(u =>
        fetch(`${API_URL}/users/${u.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ team: '' }),
        })
      )
    );
    loadData();
  };

  const handleTournamentFormChange = (field, value) => {
    setTournamentForm(prev => ({ ...prev, [field]: value }));
  };

  const createTournament = async (e) => {
    e.preventDefault();

    const name = tournamentForm.name.trim();
    const prize = tournamentForm.prize.trim();
    const description = tournamentForm.description.trim();
    const maxTeams = Number(tournamentForm.maxTeams);

    if (!name) {
      alert('Укажите название турнира');
      return;
    }

    if (!Number.isInteger(maxTeams) || maxTeams < 2) {
      alert('Максимум команд должен быть числом от 2 и выше');
      return;
    }

    setCreatingTournament(true);

    try {
      const newTournament = {
        name,
        status: tournamentForm.status,
        maxTeams,
        registeredTeamIds: [],
        prize: prize || 'Не указан',
        startDate: tournamentForm.startDate,
        description: description || 'Описание турнира пока не добавлено',
      };

      const res = await fetch(`${API_URL}/tournaments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTournament),
      });

      if (!res.ok) throw new Error('Не удалось создать турнир');

      setTournamentForm({
        name: '',
        status: 'registration',
        maxTeams: 16,
        prize: '',
        startDate: '',
        description: '',
      });
      loadData();
    } catch (err) {
      alert(err.message || 'Ошибка при создании турнира');
    } finally {
      setCreatingTournament(false);
    }
  };

  const deleteTournament = async (id) => {
    if (!confirm('Удалить турнир?')) return;
    await fetch(`${API_URL}/tournaments/${id}`, { method: 'DELETE' });
    loadData();
  };

  const updateUser = async (id, field, value) => {
    await fetch(`${API_URL}/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: value })
    });
    loadData();
  };

  const updateTeam = async (id, field, value) => {
    if (field === 'members') return;
    await fetch(`${API_URL}/teams/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: value })
    });
    loadData();
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
                          u.email.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole = userRoleFilter ? u.role === userRoleFilter : true;
    const matchesTeam = userTeamFilter === 'in-team' ? !!u.team :
                        userTeamFilter === 'no-team' ? !u.team : true;
    return matchesSearch && matchesRole && matchesTeam;
  });

  const filteredTeams = teams.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(teamSearch.toLowerCase());
    const matchesRating = teamRatingFilter === 'high' ? t.rating >= 90 :
                          teamRatingFilter === 'mid' ? t.rating >= 80 && t.rating < 90 :
                          teamRatingFilter === 'low' ? t.rating < 80 : true;
    return matchesSearch && matchesRating;
  });

  if (loading) return <div className="admin-loading">Загрузка...</div>;

  return (
    <div className="admin-container">
      <h1 className="admin-title">Админ панель</h1>

      <div className="admin-tabs">
        <button className={`admin-tab ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>
          Пользователи ({users.length})
        </button>
        <button className={`admin-tab ${activeTab === 'teams' ? 'active' : ''}`} onClick={() => setActiveTab('teams')}>
          Команды ({teams.length})
        </button>
        <button className={`admin-tab ${activeTab === 'rosters' ? 'active' : ''}`} onClick={() => setActiveTab('rosters')}>
          Составы команд
        </button>
        <button className={`admin-tab ${activeTab === 'tournaments' ? 'active' : ''}`} onClick={() => setActiveTab('tournaments')}>
          Турниры ({tournaments.length})
        </button>
      </div>

      {activeTab === 'users' && (
        <div className="admin-section">
          <div className="admin-filters">
            <input type="text" placeholder="Поиск..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} className="admin-filter-input" />
            <select value={userRoleFilter} onChange={(e) => setUserRoleFilter(e.target.value)} className="admin-filter-select">
              <option value="">Все роли</option>
              <option value="Рифлер">Рифлер</option>
              <option value="Снайпер">Снайпер</option>
              <option value="Поддержка">Поддержка</option>
              <option value="Капитан">Капитан</option>
              <option value="Инсайдер">Инсайдер</option>
            </select>
            <select value={userTeamFilter} onChange={(e) => setUserTeamFilter(e.target.value)} className="admin-filter-select">
              <option value="">Все</option>
              <option value="in-team">В команде</option>
              <option value="no-team">Без команды</option>
            </select>
          </div>

          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th><th>Имя</th><th>Email</th><th>ELO</th><th>Роль</th><th>Команда</th><th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map(u => (
                  <tr key={u.id}>
                    <td>{u.id}</td>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{u.faceitVerified ? (u.faceitElo || u.elo) : 'ELO не подтверждён'}</td>
                    <td>
                      <select value={u.role || ''} onChange={(e) => updateUser(u.id, 'role', e.target.value)} className="admin-select">
                        <option value="">Не указана</option>
                        <option value="Рифлер">Рифлер</option>
                        <option value="Снайпер">Снайпер</option>
                        <option value="Поддержка">Поддержка</option>
                        <option value="Капитан">Капитан</option>
                        <option value="Инсайдер">Инсайдер</option>
                      </select>
                    </td>
                    <td>{u.team ? teams.find(t => t.id === u.team)?.name || u.team : '—'}</td>
                    <td>
                      <button className="admin-btn delete" onClick={() => deleteUser(u.id)}>Удалить</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'teams' && (
        <div className="admin-section">
          <div className="admin-filters">
            <input type="text" placeholder="Поиск команды..." value={teamSearch} onChange={(e) => setTeamSearch(e.target.value)} className="admin-filter-input" />
            <select value={teamRatingFilter} onChange={(e) => setTeamRatingFilter(e.target.value)} className="admin-filter-select">
              <option value="">Любой рейтинг</option>
              <option value="high">Топ (90+)</option>
              <option value="mid">Средний (80-89)</option>
              <option value="low">Низкий (&lt;80)</option>
            </select>
          </div>

          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th><th>Название</th><th>Тренер</th><th>Игроков</th><th>Рейтинг</th><th>Капитан</th><th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {filteredTeams.map(t => {
                  const currentMembers = getTeamMembersCount(t.id, allUsers);
                  return (
                    <tr key={t.id}>
                      <td>{t.id}</td>
                      <td><input type="text" value={t.name} onChange={(e) => updateTeam(t.id, 'name', e.target.value)} className="admin-input" /></td>
                      <td><input type="text" value={t.coach || ''} onChange={(e) => updateTeam(t.id, 'coach', e.target.value)} className="admin-input" /></td>
                      <td>{currentMembers} / {t.maxMembers}</td>
                      <td><input type="number" value={t.rating} onChange={(e) => updateTeam(t.id, 'rating', parseInt(e.target.value))} className="admin-input-small" /></td>
                      <td>
                        <select value={t.captainId || ''} onChange={(e) => updateTeam(t.id, 'captainId', e.target.value)} className="admin-select">
                          <option value="">Не назначен</option>
                          {users.filter(u => u.team === t.id).map(u => (
                            <option key={u.id} value={u.id}>{u.name}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <button className="admin-btn delete" onClick={() => deleteTeam(t.id)}>Удалить</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'rosters' && (
        <div className="admin-section">
          <RosterManager users={users} teams={teams} onUpdate={loadData} />
        </div>
      )}

      {activeTab === 'tournaments' && (
        <div className="admin-section">
          <form className="admin-create-card" onSubmit={createTournament}>
            <div className="admin-create-header">
              <div>
                <h2 className="admin-subtitle">Создать турнир</h2>
                <p className="admin-create-hint">После создания турнир появится на странице «Турниры».</p>
              </div>
              <button className="admin-btn create" type="submit" disabled={creatingTournament}>
                {creatingTournament ? 'Создание...' : 'Создать турнир'}
              </button>
            </div>

            <div className="admin-form-grid">
              <label className="admin-form-field">
                <span>Название</span>
                <input
                  type="text"
                  value={tournamentForm.name}
                  onChange={(e) => handleTournamentFormChange('name', e.target.value)}
                  placeholder="Например: Summer Cup 2026"
                  className="admin-input"
                />
              </label>

              <label className="admin-form-field">
                <span>Статус</span>
                <select
                  value={tournamentForm.status}
                  onChange={(e) => handleTournamentFormChange('status', e.target.value)}
                  className="admin-select"
                >
                  <option value="registration">Регистрация</option>
                  <option value="active">Идёт</option>
                  <option value="finished">Завершён</option>
                </select>
              </label>

              <label className="admin-form-field">
                <span>Максимум команд</span>
                <input
                  type="number"
                  min="2"
                  value={tournamentForm.maxTeams}
                  onChange={(e) => handleTournamentFormChange('maxTeams', e.target.value)}
                  className="admin-input"
                />
              </label>

              <label className="admin-form-field">
                <span>Призовой фонд</span>
                <input
                  type="text"
                  value={tournamentForm.prize}
                  onChange={(e) => handleTournamentFormChange('prize', e.target.value)}
                  placeholder="Например: 500 000 ₽"
                  className="admin-input"
                />
              </label>

              <label className="admin-form-field">
                <span>Дата начала</span>
                <input
                  type="date"
                  value={tournamentForm.startDate}
                  onChange={(e) => handleTournamentFormChange('startDate', e.target.value)}
                  className="admin-input"
                />
              </label>

              <label className="admin-form-field wide">
                <span>Описание</span>
                <textarea
                  value={tournamentForm.description}
                  onChange={(e) => handleTournamentFormChange('description', e.target.value)}
                  placeholder="Краткое описание турнира"
                  className="admin-textarea"
                  rows="3"
                />
              </label>
            </div>
          </form>

          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th><th>Название</th><th>Статус</th><th>Команд</th><th>Приз</th><th>Дата начала</th><th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {tournaments.map(t => (
                  <tr key={t.id}>
                    <td>{t.id}</td>
                    <td>{t.name}</td>
                    <td>{t.status}</td>
                    <td>{(t.registeredTeamIds || []).length} / {t.maxTeams}</td>
                    <td>{t.prize || '—'}</td>
                    <td>{t.startDate ? new Date(t.startDate).toLocaleDateString('ru-RU') : '—'}</td>
                    <td>
                      <button className="admin-btn delete" onClick={() => deleteTournament(t.id)}>Удалить</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}

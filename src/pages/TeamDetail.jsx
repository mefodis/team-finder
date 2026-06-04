import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getTeamMembersCount } from '../utils/teamStats';
import TeamAvatar from '../components/TeamAvatar';
import UserAvatar from '../components/UserAvatar';
import FaceitBadge from '../components/FaceitBadge';
import { getFaceitEloLabel, isFaceitVerified } from '../utils/faceit';
import '../styles/TeamDetail.css';

const API_URL = 'http://localhost:5000';

export default function TeamDetail() {
  const { id } = useParams();
  const { user, applyToTeam, cancelApplication } = useAuth();

  const [team, setTeam] = useState(null);
  const [members, setMembers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [myApplication, setMyApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [teamRes, usersRes, tournamentsRes] = await Promise.all([
          fetch(`${API_URL}/teams/${id}`),
          fetch(`${API_URL}/users`),
          fetch(`${API_URL}/tournaments`),
        ]);

        if (!teamRes.ok) throw new Error('Команда не найдена');

        const [teamData, allUsersData, allTournaments] = await Promise.all([
          teamRes.json(),
          usersRes.json(),
          tournamentsRes.json(),
        ]);

        setTeam(teamData);
        setAllUsers(allUsersData);
        setMembers(allUsersData.filter(u => (u.team === id || u.team == id) && u.email !== 'admin@test.ru'));

        setTournaments(
          allTournaments.filter(t => (t.registeredTeamIds || []).includes(id))
        );

        if (user) {
          const appsRes = await fetch(`${API_URL}/applications`);
          if (appsRes.ok) {
            const allApps = await appsRes.json();
            const pending = allApps.find(a =>
              (a.userId === user.id || a.userId == user.id) &&
              (a.teamId === id || a.teamId == id) &&
              a.status === 'pending'
            );
            setMyApplication(pending || null);
          }
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [id, user]);

  const handleApply = async () => {
    setApplying(true);
    const res = await applyToTeam(id);
    if (res.success) {
      setMyApplication({ id: 'temp', status: 'pending', type: 'apply' });
    }
    setApplying(false);
  };

  const handleCancel = async () => {
    if (!myApplication?.id || myApplication.id === 'temp') return;
    setApplying(true);
    const res = await cancelApplication(myApplication.id);
    if (res.success) setMyApplication(null);
    setApplying(false);
  };

  if (loading) return <div className="page-loading">Загрузка команды...</div>;
  if (error) return (
    <div className="page-error">
      {error}.{' '}
      <Link to="/teams" style={{ color: '#9C9BFF' }}>← Назад к командам</Link>
    </div>
  );

  const currentMembersCount = getTeamMembersCount(id, allUsers);
  const isFull = currentMembersCount >= team.maxMembers;

  const userInThisTeam = user?.team === id;
  const userInAnyTeam = !!user?.team;
  const hasApplied = !!myApplication;

  const captain = members.find(m => m.id === team.captainId);

  return (
    <div className="pageContainer">
      <div className="team-detail-container">
        <Link to="/teams" className="detail-back-link">← Все команды</Link>

        <div className="team-detail-header">
          <div className="team-detail-logo">
            <TeamAvatar team={team} size={80} />
          </div>
          <div className="team-detail-header-info">
            <h1 className="team-detail-name">{team.name}</h1>
            <div className="team-detail-badges">
              <span className="team-rating-badge">★ {team.rating}</span>
              {isFull
                ? <span className="team-status-badge full">Полный состав</span>
                : <span className="team-status-badge open">Есть места</span>
              }
            </div>
          </div>
        </div>

        <div className="team-detail-meta">
          <div className="team-meta-item">
            <span className="team-meta-label">Тренер</span>
            <span className="team-meta-value">{team.coach || 'Не указан'}</span>
          </div>
          <div className="team-meta-item">
            <span className="team-meta-label">Игроков</span>
            <span className="team-meta-value">{currentMembersCount} / {team.maxMembers}</span>
          </div>
          <div className="team-meta-item">
            <span className="team-meta-label">Капитан</span>
            <span className="team-meta-value">
              {captain ? captain.name : 'Не назначен'}
            </span>
          </div>
        </div>

        <section className="team-detail-section">
          <h2 className="team-detail-section-title">
            Состав ({members.length})
          </h2>
          {members.length === 0 ? (
            <p className="team-detail-empty">Нет игроков</p>
          ) : (
            <div className="team-members-list">
              {members.map(member => (
                <Link
                  key={member.id}
                  to={`/players/${member.id}`}
                  className="team-member-row"
                >
                  <div className="team-member-left">
                    <UserAvatar
                      src={member.avatar}
                      name={member.name}
                      className="team-member-avatar"
                    />
                    <div className="team-member-info">
                      <span className="team-member-name">{member.name} <FaceitBadge verified={isFaceitVerified(member)} compact /></span>
                      {team.captainId === member.id && (
                        <span className="team-member-captain">★ Капитан</span>
                      )}
                    </div>
                  </div>
                  <div className="team-member-right">
                    <span className="team-member-role">
                      {member.role || 'Роль не указана'}
                    </span>
                    <span className="team-member-elo">
                      ELO: {getFaceitEloLabel(member)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {tournaments.length > 0 && (
          <section className="team-detail-section">
            <h2 className="team-detail-section-title">
              Турниры ({tournaments.length})
            </h2>
            <div className="team-tournaments-list">
              {tournaments.map(t => (
                <Link
                  key={t.id}
                  to={`/tournaments/${t.id}`}
                  className="team-tournament-row"
                >
                  <span className="team-tournament-name">{t.name}</span>
                  <span className={`tournament-status ${t.status}`}>
                    {t.status === 'registration' && 'Регистрация'}
                    {t.status === 'active' && 'Идёт'}
                    {t.status === 'finished' && 'Завершён'}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {user && !userInAnyTeam && (
          <div className="team-detail-apply">
            {hasApplied ? (
              <div className="apply-row">
                <span className="apply-sent-badge">✓ Заявка отправлена</span>
                {myApplication?.id !== 'temp' && (
                  <button className="apply-cancel-btn" onClick={handleCancel} disabled={applying}>
                    Отменить
                  </button>
                )}
              </div>
            ) : isFull ? (
              <span className="apply-full-note">Команда укомплектована</span>
            ) : (
              <button className="apply-btn" onClick={handleApply} disabled={applying}>
                {applying ? 'Отправка...' : 'Подать заявку'}
              </button>
            )}
          </div>
        )}

        {userInThisTeam && (
          <div className="team-detail-apply">
            <span className="apply-member-note">Вы состоите в этой команде</span>
          </div>
        )}
      </div>
    </div>
  );
}

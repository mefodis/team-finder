import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import UserAvatar from '../components/UserAvatar';
import FaceitBadge from '../components/FaceitBadge';
import { getFaceitEloLabel, isFaceitVerified } from '../utils/faceit';
import '../styles/PlayerDetail.css';

const API_URL = 'http://localhost:5000';

export default function PlayerDetail() {
  const { id } = useParams();
  const { user, invitePlayer } = useAuth();

  const [player, setPlayer] = useState(null);
  const [team, setTeam] = useState(null);
  const [captainTeam, setCaptainTeam] = useState(null);
  const [invitePending, setInvitePending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [inviting, setInviting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const playerRes = await fetch(`${API_URL}/users/${id}`);
        if (!playerRes.ok) throw new Error('Игрок не найден');
        const playerData = await playerRes.json();
        setPlayer(playerData);

        if (playerData.team) {
          const teamRes = await fetch(`${API_URL}/teams/${playerData.team}`);
          if (teamRes.ok) setTeam(await teamRes.json());
        }

        if (user) {
          const teamsRes = await fetch(`${API_URL}/teams?captainId=${user.id}`);
          const myTeams = await teamsRes.json();
          if (myTeams.length > 0) {
            setCaptainTeam(myTeams[0]);

            const appsRes = await fetch(`${API_URL}/applications?userId=${id}&teamId=${myTeams[0].id}`);
            const apps = await appsRes.json();
            setInvitePending(apps.length > 0);
          }
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [id, user]);

  const handleInvite = async () => {
    if (!captainTeam) return;
    setInviting(true);
    const res = await invitePlayer(player.id, captainTeam.id);
    if (res.success) setInvitePending(true);
    setInviting(false);
  };

  if (loading) return <div className="page-loading">Загрузка...</div>;
  if (error) return (
    <div className="page-error">
      {error}. <Link to="/players" style={{ color: '#9C9BFF' }}>← Назад к игрокам</Link>
    </div>
  );

  const isOwnProfile = user?.id === player.id;
  const canInvite = captainTeam && !player.team && !invitePending && !isOwnProfile && !inviting;
  const verified = isFaceitVerified(player);

  return (
    <div className="pageContainer">
      <div className="player-detail-card">
        <Link to="/players" className="detail-back-link">← Все игроки</Link>

        <div className="player-detail-header">
          <div className="player-detail-avatar">
            <UserAvatar src={player.avatar} name={player.name} />
          </div>
          <div className="player-detail-name-row">
            <h1 className="player-detail-name">{player.name}</h1>
            <FaceitBadge verified={verified} />
          </div>
          {team && (
            <Link to={`/teams/${team.id}`} className="player-detail-team-badge">
              {team.name}
            </Link>
          )}
          {!player.team && <span className="player-detail-free-badge">Свободный агент</span>}
        </div>

        <div className="player-detail-stats">
          <div className="player-stat-item">
            <span className="player-stat-label">ELO</span>
            <span className="player-stat-value">{getFaceitEloLabel(player)}</span>
          </div>
          <div className="player-stat-item">
            <span className="player-stat-label">Level</span>
            <span className="player-stat-value">{verified ? player.faceitLevel : '—'}</span>
          </div>
          <div className="player-stat-item">
            <span className="player-stat-label">ADR</span>
            <span className="player-stat-value">{verified ? player.faceitAdr : '—'}</span>
          </div>
          <div className="player-stat-item">
            <span className="player-stat-label">K/D</span>
            <span className="player-stat-value">{verified ? player.faceitKd : '—'}</span>
          </div>
          <div className="player-stat-item">
            <span className="player-stat-label">Winrate</span>
            <span className="player-stat-value">{verified ? `${player.faceitWinRate}%` : '—'}</span>
          </div>
          <div className="player-stat-item">
            <span className="player-stat-label">Роль</span>
            <span className="player-stat-value">{player.role || 'Не указана'}</span>
          </div>
        </div>

        {verified && (
          <a href={player.faceitUrl} target="_blank" rel="noreferrer" className="player-faceit-link">
            Открыть FACEIT профиль →
          </a>
        )}

        {team && (
          <div className="player-detail-section">
            <h2 className="player-detail-section-title">Команда</h2>
            <div className="player-detail-team-info">
              <div className="team-info-row">
                <span className="team-info-label">Название</span>
                <Link to={`/teams/${team.id}`} className="team-info-link">{team.name}</Link>
              </div>
              <div className="team-info-row">
                <span className="team-info-label">Рейтинг</span>
                <span className="team-info-value">{team.rating}</span>
              </div>
              <div className="team-info-row">
                <span className="team-info-label">Тренер</span>
                <span className="team-info-value">{team.coach || 'Не указан'}</span>
              </div>
              {team.captainId === player.id && (
                <div className="team-info-row">
                  <span className="team-info-label">Роль в команде</span>
                  <span className="player-captain-badge">★ Капитан</span>
                </div>
              )}
            </div>
          </div>
        )}

        {captainTeam && !isOwnProfile && (
          <div className="player-detail-actions">
            {invitePending ? (
              <span className="invite-sent-badge">✓ Приглашение отправлено</span>
            ) : player.team ? (
              <span className="player-in-team-note">Игрок уже состоит в команде</span>
            ) : (
              <button className="player-invite-btn" onClick={handleInvite} disabled={!canInvite}>
                {inviting ? 'Отправка...' : `Пригласить в «${captainTeam.name}»`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

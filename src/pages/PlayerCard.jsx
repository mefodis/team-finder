import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import UserAvatar from '../components/UserAvatar';
import FaceitBadge from '../components/FaceitBadge';
import { getFaceitEloLabel, isFaceitVerified } from '../utils/faceit';
import '../styles/PlayerCard.css';

const API_URL = 'http://localhost:5000';

export default function PlayerCard({ player, captainTeamId }) {
  const { invitePlayer } = useAuth();
  const [isPending, setIsPending] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!captainTeamId || !player?.id) {
      setLoading(false);
      return;
    }

    fetch(`${API_URL}/applications?status=pending`)
      .then(res => res.json())
      .then(allApps => {
        const found = allApps.find(app => app.userId === player.id && app.teamId === captainTeamId);
        setIsPending(!!found);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [captainTeamId, player?.id]);

  const isPlayerInTeam = !!player.team;
  const canInvite = captainTeamId && !isPlayerInTeam && !isPending && !loading;

  const handleInvite = async () => {
    const res = await invitePlayer(player.id, captainTeamId);
    if (res.success) setIsPending(true);
  };

  const getButtonText = () => {
    if (isPlayerInTeam) return 'В команде';
    if (loading) return '...';
    if (isPending) return 'Приглашение отправлено';
    return 'Пригласить';
  };

  return (
    <div className="player-card">
      <div className="player-card-photo">
        <UserAvatar src={player.avatar} name={player.name} className="player-card-photo-img" />
      </div>

      <div className="player-card-title-wrap">
        <h3 className="player-card-title">{player.name}</h3>
        <FaceitBadge verified={isFaceitVerified(player)} compact />
      </div>

      <div className="player-card-info">
        <div className="player-card-info-row">
          <span className="player-card-info-label">ELO:</span>
          <span className="player-card-info-value">{getFaceitEloLabel(player)}</span>
        </div>
        <div className="player-card-info-row">
          <span className="player-card-info-label">Level:</span>
          <span className="player-card-info-value">{player.faceitVerified ? player.faceitLevel : '—'}</span>
        </div>
        <div className="player-card-info-row">
          <span className="player-card-info-label">Роль:</span>
          <span className="player-card-info-value">{player.role || 'Не указана'}</span>
        </div>
      </div>

      {captainTeamId && (
        <button className="player-card-button" onClick={handleInvite} disabled={!canInvite}>
          {getButtonText()}
        </button>
      )}

      <Link to={`/players/${player.id}`} className="player-card-detail-link">
        Подробнее →
      </Link>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getTeamMembersCount } from '../utils/teamStats';
import TeamAvatar from '../components/TeamAvatar';
import '../styles/TeamCard.css';

const API_URL = 'http://localhost:5000';

export default function TeamCard({ team }) {
  const { user, applyToTeam, cancelApplication } = useAuth();
  const [myApplication, setMyApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [allUsers, setAllUsers] = useState([]);

  useEffect(() => {
    fetch(`${API_URL}/users`)
      .then(res => res.json())
      .then(setAllUsers)
      .catch(() => setAllUsers([]));
  }, []);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    fetch(`${API_URL}/applications?status=pending`)
      .then(res => res.json())
      .then(allApps => {
        const found = allApps.find(app =>
          app.userId == user.id && app.teamId == team.id
        );
        setMyApplication(found || null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user, team.id]);

  const currentMembers = getTeamMembersCount(team.id, allUsers);
  const alreadyInTeam = user?.team;
  const hasApplied = !!myApplication;
  const isFull = currentMembers >= team.maxMembers;

  const getButtonText = () => {
    if (alreadyInTeam) return 'Вы в команде';
    if (loading) return '...';
    if (hasApplied) return 'Заявка отправлена';
    if (isFull) return 'Нет мест';
    return 'Подать заявку';
  };

  const isDisabled = alreadyInTeam || loading || hasApplied || isFull;

  const handleClick = async () => {
    if (hasApplied && myApplication?.id) {
      const res = await cancelApplication(myApplication.id);
      if (res.success) setMyApplication(null);
    } else {
      const res = await applyToTeam(team.id);
      if (res.success) {
        setMyApplication({ id: 'temp', status: 'pending' });
      }
    }
  };

  return (
    <div className="team-card">
      <div className="team-card-logo">
        <TeamAvatar team={team} size={80} className="team-card-logo-img" />
      </div>

      <h3 className="team-card-title">{team.name}</h3>

      <div className="team-card-info">
        <div className="team-card-info-row">
          <span className="team-card-info-label">Тренер:</span>
          <span className="team-card-info-value">{team.coach || 'Не указан'}</span>
        </div>
        <div className="team-card-info-row">
          <span className="team-card-info-label">Игроков:</span>

          <span className="team-card-info-value">{currentMembers} / {team.maxMembers}</span>
        </div>
        <div className="team-card-info-row">
          <span className="team-card-info-label">Рейтинг:</span>
          <span className="team-card-info-value">{team.rating}</span>
        </div>
      </div>

      <button
        className="team-card-button"
        onClick={handleClick}
        disabled={isDisabled}
      >
        {getButtonText()}
      </button>

      <Link to={`/teams/${team.id}`} className="team-card-detail-link">
        Подробнее →
      </Link>
    </div>
  );
}

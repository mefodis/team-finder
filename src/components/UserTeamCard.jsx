import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import TeamAvatar from './TeamAvatar';

const API_URL = 'http://localhost:5000';

export default function UserTeamCard() {
  const { user } = useAuth();
  const [teamData, setTeamData] = useState(null);
  const [loading, setLoading]  = useState(true);

  useEffect(() => {
    if (!user) { setLoading(false); return; }

    let cancelled = false;

    (async () => {
      try {

        const capRes = await fetch(`${API_URL}/teams?captainId=${user.id}`);
        const capTeams = await capRes.json();

        let foundTeam = capTeams[0] || null;

        if (!foundTeam && user.team) {
          const teamRes = await fetch(`${API_URL}/teams/${user.team}`);
          if (teamRes.ok) foundTeam = await teamRes.json();
        }

        if (!foundTeam || cancelled) { setLoading(false); return; }

        const usersRes = await fetch(`${API_URL}/users`);
        const allUsers = await usersRes.json();
        const members = allUsers.filter(u => u.team === foundTeam.id || u.team == foundTeam.id);

        if (!cancelled) {

          setTeamData({ team: foundTeam, membersCount: members.length });
        }
      } catch {
        if (!cancelled) setTeamData(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [user]);

  if (!user || loading || !teamData) return null;

  const { team, membersCount } = teamData;
  const isCaptain = team.captainId === user.id;

  return (
    <div className="user-team-card">
      <div className="user-team-card-logo">
        <TeamAvatar team={team} size={56} />
      </div>

      <div className="user-team-card-info">
        <span className="user-team-card-label">
          {isCaptain ? '👑 Моя команда (капитан)' : '🎮 Моя команда'}
        </span>
        <span className="user-team-card-name">{team.name}</span>
        <span className="user-team-card-meta">
          {membersCount} / {team.maxMembers} игроков
          {team.rating > 0 && ` · Рейтинг ${team.rating}`}
        </span>
      </div>

      <Link to={`/teams/${team.id}`} className="user-team-card-link">
        Перейти →
      </Link>
    </div>
  );
}

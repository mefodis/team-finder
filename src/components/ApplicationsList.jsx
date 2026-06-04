import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';
import { getFaceitEloLabel } from '../utils/faceit';
import '../styles/ApplicationsList.css';

const API_URL = 'http://localhost:5000';

async function enrichWithUser(app) {
  try {
    const res = await fetch(`${API_URL}/users/${app.userId}`);
    const userData = await res.json();
    return { ...app, user: userData };
  } catch {
    return { ...app, user: { name: 'Неизвестный', role: '', elo: '', avatar: '/strogo.jpg' } };
  }
}

function AppItem({ app, children }) {
  return (
    <div className="application-item">
      <div className="application-user">
        <UserAvatar
          src={app.user?.avatar}
          name={app.user?.name}
          className="application-avatar"
        />
        <div className="application-info">
          <span className="application-name">{app.user?.name}</span>
          <span className="application-role">{app.user?.role || 'Роль не указана'}</span>
          <span className="application-elo">ELO: {getFaceitEloLabel(app.user)}</span>
        </div>
      </div>
      <div className="application-actions">{children}</div>
    </div>
  );
}

export default function ApplicationsList({ teamId, onAccept }) {
  const { acceptApplication, rejectApplication } = useAuth();
  const [incomingApps, setIncomingApps] = useState([]);
  const [outgoingInvites, setOutgoingInvites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(null);

  useEffect(() => {
    if (!teamId) { setLoading(false); return; }

    (async () => {
      try {

        const res = await fetch(`${API_URL}/applications`);
        if (!res.ok) throw new Error(`Ошибка ${res.status}`);
        const all = await res.json();

        const pending = all.filter(a =>
          (a.teamId === teamId || a.teamId == teamId) &&
          a.status === 'pending'
        );
        const withUsers = await Promise.all(pending.map(enrichWithUser));

        setIncomingApps(withUsers.filter(a => a.type === 'apply' || !a.type));

        setOutgoingInvites(withUsers.filter(a => a.type === 'invite'));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [teamId]);

  const handleAccept = async (appId, userId) => {
    setProcessing(appId);
    const res = await acceptApplication(appId, userId, teamId);
    if (res.success) {
      setIncomingApps(prev => prev.filter(a => a.id !== appId));
      onAccept?.();
    }
    setProcessing(null);
  };

  const handleReject = async (appId) => {
    setProcessing(appId);
    const res = await rejectApplication(appId);
    if (res.success) setIncomingApps(prev => prev.filter(a => a.id !== appId));
    setProcessing(null);
  };

  const handleCancelInvite = async (appId) => {
    setProcessing(appId);
    const res = await rejectApplication(appId);
    if (res.success) setOutgoingInvites(prev => prev.filter(a => a.id !== appId));
    setProcessing(null);
  };

  if (loading) return <div className="applications-loading">Загрузка заявок...</div>;
  if (error) return <div className="applications-error">Ошибка загрузки: {error}</div>;
  if (!incomingApps.length && !outgoingInvites.length) {
    return <div className="applications-empty">Нет активных заявок</div>;
  }

  return (
    <div className="applications-list">
      {incomingApps.length > 0 && (
        <section className="apps-section">
          <h3 className="applications-title">Заявки на вступление ({incomingApps.length})</h3>
          <div className="applications-items">
            {incomingApps.map(app => (
              <AppItem key={app.id} app={app}>
                <button
                  className="app-btn accept"
                  onClick={() => handleAccept(app.id, app.userId)}
                  disabled={processing === app.id}
                >
                  {processing === app.id ? '...' : 'Принять'}
                </button>
                <button
                  className="app-btn reject"
                  onClick={() => handleReject(app.id)}
                  disabled={processing === app.id}
                >
                  {processing === app.id ? '...' : 'Отклонить'}
                </button>
              </AppItem>
            ))}
          </div>
        </section>
      )}

      {outgoingInvites.length > 0 && (
        <section className="apps-section">
          <h3 className="applications-title">Отправленные приглашения ({outgoingInvites.length})</h3>
          <div className="applications-items">
            {outgoingInvites.map(invite => (
              <AppItem key={invite.id} app={invite}>
                <span className="app-status pending">Ожидает ответа</span>
                <button
                  className="app-btn reject"
                  onClick={() => handleCancelInvite(invite.id)}
                  disabled={processing === invite.id}
                >
                  {processing === invite.id ? '...' : 'Отозвать'}
                </button>
              </AppItem>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

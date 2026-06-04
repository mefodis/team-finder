import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import '../styles/NotificationsBlock.css';

const API_URL = 'http://localhost:5000';

export default function NotificationsBlock() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [dismissing, setDismissing]       = useState(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    fetch(`${API_URL}/notifications?userId=${user.id}&read=false`)
      .then(res => res.json())
      .then(data => { if (!cancelled) setNotifications(data); })
      .catch(() => { if (!cancelled) setNotifications([]); });

    return () => { cancelled = true; };
  }, [user]);

  const handleDismiss = async (id) => {
    setDismissing(id);
    try {
      await fetch(`${API_URL}/notifications/${id}`, { method: 'DELETE' });
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch {

    } finally {
      setDismissing(null);
    }
  };

  if (!notifications.length) return null;

  return (
    <div className="notifications-block">
      <h3 className="notifications-block-title">Уведомления</h3>
      <div className="notification-list">
        {notifications.map((n) => (
          <div key={n.id} className="notification-item">
            <span className="notification-icon">🚫</span>

            <div className="notification-text">
              <strong>Вас исключили из команды</strong>
              <span>Команда «{n.teamName}» исключила вас из своего состава.</span>
            </div>

            <button
              className="notification-dismiss-btn"
              onClick={() => handleDismiss(n.id)}
              disabled={dismissing === n.id}
            >
              {dismissing === n.id ? '...' : 'Прочитано'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

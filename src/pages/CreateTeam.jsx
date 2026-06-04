import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import TeamAvatar from '../components/TeamAvatar';
import '../styles/CreateTeam.css';

const API_URL = 'http://localhost:5000';

const PRESET_COLORS = [
  '#9C9BFF',
  '#E8002D',
  '#1A6DFF',
  '#27ae60',
  '#FF6B2C',
  '#FFD700',
  '#00A3E0',
  '#e74c3c',
  '#8E44AD',
  '#1A1A2E',
];

export default function CreateTeam() {
  const { user, createTeam } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    coach: '',
    maxMembers: '10',
    avatarColor: '#9C9BFF',
    avatarUrl: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [isCaptain, setIsCaptain] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    const check = async () => {
      try {
        const res = await fetch(`${API_URL}/teams?captainId=${user.id}`);
        const captainTeams = await res.json();
        setIsCaptain(captainTeams.length > 0);
      } catch {
        setIsCaptain(false);
      } finally {
        setCheckingStatus(false);
      }
    };
    check();
  }, [user, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleColorSwatch = (color) => {
    setFormData(prev => ({ ...prev, avatarColor: color }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim()) {
      setError('Введите название команды');
      return;
    }
    if (formData.name.trim().length < 2) {
      setError('Название должно быть не короче 2 символов');
      return;
    }

    setSubmitting(true);
    const result = await createTeam({
      name: formData.name.trim(),
      coach: formData.coach.trim(),
      maxMembers: parseInt(formData.maxMembers, 10),
      avatarColor: formData.avatarColor,
      avatarUrl: formData.avatarUrl.trim() || null,
    });

    if (result.success) {
      navigate('/profile');
    } else {
      setError(result.message || 'Ошибка при создании команды');
      setSubmitting(false);
    }
  };

  const previewTeam = {
    id: 'new',
    name: formData.name || 'Команда',
    avatarColor: formData.avatarColor,
    avatarUrl: formData.avatarUrl || null,
    avatar: null,
  };

  if (checkingStatus) {
    return (
      <div className="create-team-page">
        <div className="create-team-card">
          <p style={{ textAlign: 'center', color: '#666' }}>Загрузка...</p>
        </div>
      </div>
    );
  }

  const isBlocked = !!user?.team || isCaptain;

  if (isBlocked) {
    const reason = isCaptain
      ? 'Вы уже являетесь капитаном команды'
      : 'Вы уже состоите в команде';
    const hint = isCaptain
      ? 'Чтобы создать новую команду, сначала покиньте текущую или расформируйте её через профиль.'
      : 'Чтобы создать свою команду, нужно сначала выйти из текущей.';

    return (
      <div className="create-team-page">
        <div className="create-team-card">
          <Link to="/profile" className="create-team-back">← Назад в профиль</Link>
          <div className="create-team-blocked">
            <span className="create-team-blocked-icon">🔒</span>
            <h2>{reason}</h2>
            <p>{hint}</p>
            <Link to="/profile" className="create-team-blocked-link">Перейти в профиль</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="create-team-page">
      <div className="create-team-card">
        <Link to="/profile" className="create-team-back">← Назад в профиль</Link>

        <h1 className="create-team-title">Создать команду</h1>
        <p className="create-team-subtitle">
          Вы автоматически станете капитаном новой команды
        </p>

        <div className="avatar-preview-section">
          <div className="avatar-preview-wrap">
            <TeamAvatar team={previewTeam} size={120} />
          </div>
          <span className="avatar-preview-label">Предпросмотр логотипа</span>
        </div>

        {error && <div className="form-error">{error}</div>}

        <form className="create-team-form" onSubmit={handleSubmit}>

          <div className="form-group">
            <label className="form-label">Название команды</label>
            <input
              className="form-input"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Например: Phoenix Squad"
              maxLength={40}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              Тренер <span>(необязательно)</span>
            </label>
            <input
              className="form-input"
              type="text"
              name="coach"
              value={formData.coach}
              onChange={handleChange}
              placeholder="Имя тренера"
              maxLength={30}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Максимум игроков</label>
            <select
              className="form-select"
              name="maxMembers"
              value={formData.maxMembers}
              onChange={handleChange}
            >
              {[5, 6, 7, 8, 9, 10, 12, 15, 20].map(n => (
                <option key={n} value={n}>{n} игроков</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Цвет логотипа</label>
            <div className="color-picker-row">
              <div className="color-swatches">
                {PRESET_COLORS.map(c => (
                  <div
                    key={c}
                    className={`color-swatch${formData.avatarColor === c ? ' active' : ''}`}
                    style={{ background: c }}
                    onClick={() => handleColorSwatch(c)}
                    title={c}
                  />
                ))}
              </div>
              <input
                type="color"
                className="color-input-custom"
                name="avatarColor"
                value={formData.avatarColor}
                onChange={handleChange}
                title="Свой цвет"
              />
            </div>
          </div>

          <div className="form-divider">или вставьте ссылку на картинку</div>

          <div className="form-group">
            <label className="form-label">
              Ссылка на изображение <span>(необязательно)</span>
            </label>
            <input
              className="form-input"
              type="url"
              name="avatarUrl"
              value={formData.avatarUrl}
              onChange={handleChange}
              placeholder="https://example.com/logo.png"
            />
          </div>

          <button
            type="submit"
            className="create-team-submit"
            disabled={submitting}
          >
            {submitting ? 'Создаём команду...' : '🚀 Создать команду'}
          </button>
        </form>
      </div>
    </div>
  );
}

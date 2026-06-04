import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/Register.css';

const validate = ({ name, email, password }) => {
  const errors = {};

  if (!name.trim()) {
    errors.name = 'Введите имя';
  } else if (name.trim().length < 2) {
    errors.name = 'Имя должно содержать не менее 2 символов';
  }

  if (!email.trim()) {
    errors.email = 'Введите email';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = 'Некорректный формат email';
  }

  if (!password) {
    errors.password = 'Введите пароль';
  } else if (password.length < 6) {
    errors.password = 'Пароль должен содержать не менее 6 символов';
  }

  return errors;
};

export default function Register() {
  const [name, setName]       = useState('');
  const [email, setEmail]     = useState('');
  const [password, setPassword] = useState('');

  const [touched, setTouched] = useState({ name: false, email: false, password: false });
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const errors = validate({ name, email, password });
  const hasErrors = Object.keys(errors).length > 0;

  const handleBlur = (field) =>
    setTouched(prev => ({ ...prev, [field]: true }));

  const handleSubmit = async (e) => {
    e.preventDefault();

    setTouched({ name: true, email: true, password: true });
    if (hasErrors) return;

    setLoading(true);
    setServerError('');
    const result = await register(name.trim(), email.trim(), password);
    setLoading(false);

    if (result.success) {
      navigate('/');
    } else {
      setServerError(result.message || 'Ошибка при регистрации');
    }
  };

  const fieldError = (field) => touched[field] && errors[field];

  return (
    <div className="register-page">
      <div className="register-card">
        <h1 className="register-title">Регистрация</h1>

        {serverError && <div className="register-error">{serverError}</div>}

        <form onSubmit={handleSubmit} className="register-form" noValidate>

          <div className="register-field">
            <input
              type="text"
              placeholder="Имя (от 2 символов)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => handleBlur('name')}
              className={`register-input${fieldError('name') ? ' register-input--error' : ''}`}
            />
            {fieldError('name') && (
              <span className="register-field-error">{errors.name}</span>
            )}
          </div>

          <div className="register-field">
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => handleBlur('email')}
              className={`register-input${fieldError('email') ? ' register-input--error' : ''}`}
            />
            {fieldError('email') && (
              <span className="register-field-error">{errors.email}</span>
            )}
          </div>

          <div className="register-field">
            <input
              type="password"
              placeholder="Пароль (от 6 символов)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => handleBlur('password')}
              className={`register-input${fieldError('password') ? ' register-input--error' : ''}`}
            />
            {fieldError('password') && (
              <span className="register-field-error">{errors.password}</span>
            )}
          </div>

          <button
            type="submit"
            className="register-button"
            disabled={loading}
          >
            {loading ? 'Регистрация...' : 'Зарегистрироваться'}
          </button>
        </form>

        <p className="register-text">
          Есть аккаунт? <Link to="/login" className="link">Войти</Link>
        </p>
      </div>
    </div>
  );
}

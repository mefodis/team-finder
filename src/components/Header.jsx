import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/Header.css';

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="header">
      <div className="headerContainer">
        <Link to="/" className="logo">
          <img src="/samurai.png" alt="Team Finder" />
        </Link>

        <nav className="nav">
          <Link to="/" className="navLink">Главная</Link>
          <Link to="/players" className="navLink">Игроки</Link>
          <Link to="/teams" className="navLink">Команды</Link>
          <Link to="/tournaments" className="navLink">Турниры</Link>
          {user && <Link to="/profile" className="navLink">Кабинет</Link>}
        </nav>

        <div className="userSection">
          {user ? (
            <>
              <span className="userName">{user.name}</span>

              {user.email === 'admin@test.ru' && (
                <Link to="/admin" className="navLink adminLink">Админ</Link>
              )}
              <button onClick={handleLogout} className="logoutButton">Выйти</button>
            </>
          ) : (
            <>
              <Link to="/login" className="navLink">Вход</Link>
              <Link to="/register" className="navLink">Регистрация</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

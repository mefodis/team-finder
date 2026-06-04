import { Link } from 'react-router-dom';
import UserTeamCard from '../components/UserTeamCard';
import '../styles/Home.css';

const mainNews = {
  title: 'Vitality — победители PGL Bucharest 2026',
  image: '/vitality.jpg',
  date: '04.04.2026',
  tag: 'Главная новость',
  description: 'Команда уверенно прошла плей-офф и забрала титул после плотной финальной серии.',
};

const blogPosts = [
  {
    title: 'Как собрать стабильный стак для FACEIT',
    date: '02.04.2026',
    tag: 'Гайд',
    text: 'Разбираем роли, коммуникацию и первые тренировки для новой команды.',
  },
  {
    title: 'Турниры недели: где можно заявиться',
    date: '31.03.2026',
    tag: 'Турниры',
    text: 'Подборка открытых турниров для команд с разным уровнем подготовки.',
  },
  {
    title: 'Игрок месяца: лучший рейтинг среди новичков',
    date: '28.03.2026',
    tag: 'Игроки',
    text: 'Смотрим, кто быстрее всех поднялся по ELO и уже ищет команду.',
  },
];

const topTeams = [
  { rank: 1, name: 'Team Vitality' },
  { rank: 2, name: 'FURIA Esports' },
  { rank: 3, name: 'MOUZ' },
  { rank: 4, name: 'Team Falcons' },
  { rank: 5, name: 'PARIVISION' },
];

export default function Home() {
  return (
    <div className="homePage">
      <div className="homeContainer">
        <UserTeamCard />

        <section className="homeHero">
          <div className="heroContent">
            <span className="heroEyebrow">Team Finder</span>
            <h1>Найди команду, собери состав и заявись на турнир</h1>
            <p>
              Новости CS2-сцены, свежие турниры, поиск игроков и управление командой — всё в одном месте.
            </p>
            <div className="heroActions">
              <Link to="/teams" className="heroPrimaryLink">Найти команду</Link>
              <Link to="/tournaments" className="heroSecondaryLink">Смотреть турниры</Link>
            </div>
          </div>
          <div className="heroStats">
            <div className="heroStatCard">
              <strong>24/7</strong>
              <span>поиск тиммейтов</span>
            </div>
            <div className="heroStatCard">
              <strong>5v5</strong>
              <span>командный формат</span>
            </div>
          </div>
        </section>

        <section className="homeGrid">
          <article className="featuredNewsCard">
            <div className="featuredNewsImage">
              <img src={mainNews.image} alt={mainNews.title} />
              <span className="newsTag">{mainNews.tag}</span>
            </div>
            <div className="featuredNewsText">
              <span className="newsDate">{mainNews.date}</span>
              <h2>{mainNews.title}</h2>
              <p>{mainNews.description}</p>
            </div>
          </article>

          <aside className="rankingBlock">
            <div className="rankingHeader">
              <span className="sectionKicker">Рейтинг</span>
              <h2 className="rankingTitle">Тир 5 команд CS2</h2>
            </div>
            <ol className="rankingList">
              {topTeams.map((team) => (
                <li key={team.rank} className="rankingItem">
                  <span className="rankNumber">#{team.rank}</span>
                  <span className="teamName">{team.name}</span>
                </li>
              ))}
            </ol>
            <Link to="/teams" className="allTeamsLink">
              Смотреть все команды →
            </Link>
          </aside>
        </section>

        <section className="blogSection">
          <div className="blogHeader">
            <span className="sectionKicker">Блог</span>
            <h2>Последние материалы</h2>
          </div>

          <div className="blogGrid">
            {blogPosts.map((post) => (
              <article key={post.title} className="blogCard">
                <div className="blogCardTop">
                  <span className="blogTag">{post.tag}</span>
                  <span className="blogDate">{post.date}</span>
                </div>
                <h3>{post.title}</h3>
                <p>{post.text}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

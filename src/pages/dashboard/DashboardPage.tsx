export const DashboardPage = () => {
  return (
    <section className="dashboard-page" aria-labelledby="dashboard-title">
      <p className="eyebrow">ВАША ИГРОВАЯ СЕССИЯ</p>
      <h1 id="dashboard-title">Добро пожаловать в приключение</h1>
      <p className="page-intro">
        Здесь появится ваша панель кампаний, персонажей и игровых заметок.
      </p>
      <div className="dashboard-card">
        <span className="card-kicker">ПРОСТРАНСТВО ПРИКЛЮЧЕНИЙ</span>
        <h2>Пока здесь тихо</h2>
        <p>
          Архитектурная основа готова. Игровые разделы можно добавлять отдельными
          функциями, не смешивая их с каркасом приложения.
        </p>
      </div>
    </section>
  )
};

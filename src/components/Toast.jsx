// Простые всплывающие уведомления в правом нижнем углу.
// Контейнер помечен aria-live, чтобы скринридер озвучивал новые сообщения;
// каждый тост — кнопка, чтобы его можно было закрыть мышью и с клавиатуры.
export default function Toast({ toasts, onDismiss }) {
  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="false">
      {toasts.map((t) => (
        <button
          key={t.id}
          type="button"
          className={`toast toast--${t.type}`}
          onClick={() => onDismiss(t.id)}
        >
          {t.text}
        </button>
      ))}
    </div>
  )
}

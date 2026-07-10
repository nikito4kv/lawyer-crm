// Простые всплывающие уведомления в правом нижнем углу.
export default function Toast({ toasts, onDismiss }) {
  if (toasts.length === 0) return null

  return (
    <div className="toast-stack">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast toast--${t.type}`}
          onClick={() => onDismiss(t.id)}
          role="status"
        >
          {t.text}
        </div>
      ))}
    </div>
  )
}

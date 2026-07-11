import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'

const ICON_BY_TYPE = {
  success: 'check',
  error: 'alert',
  info: null,
}

// Одно всплывающее уведомление. Само управляет своим таймером автозакрытия и
// плавными анимациями входа/выхода, поэтому список в App остаётся простым.
// Наведение курсора ставит таймер на паузу — чтобы успеть нажать «Отменить».
function ToastItem({ toast, onDismiss }) {
  const [visible, setVisible] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const timerRef = useRef(null)
  const duration = toast.action ? 6000 : 4500

  // Плавный уход: проигрываем анимацию, затем убираем из списка.
  function dismiss() {
    if (leaving) return
    setLeaving(true)
    setTimeout(() => onDismiss(toast.id), 200)
  }

  function startTimer() {
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(dismiss, duration)
  }

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true))
    startTimer()
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(timerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const icon = ICON_BY_TYPE[toast.type]

  return (
    <div
      className={`toast toast--${toast.type} ${visible ? 'is-visible' : ''} ${
        leaving ? 'is-leaving' : ''
      }`}
      role={toast.type === 'error' ? 'alert' : 'status'}
      // Пауза автозакрытия и при наведении мышью, и при фокусе с клавиатуры —
      // чтобы пользователь без мыши успел дойти до кнопки «Отменить».
      onMouseEnter={() => clearTimeout(timerRef.current)}
      onMouseLeave={startTimer}
      onFocusCapture={() => clearTimeout(timerRef.current)}
      onBlurCapture={startTimer}
    >
      {icon && <Icon name={icon} size={18} className="toast__icon" />}
      <span className="toast__text">{toast.text}</span>
      {toast.action && (
        <button
          type="button"
          className="toast__action"
          onClick={() => {
            toast.action.onClick()
            dismiss()
          }}
        >
          {toast.action.label}
        </button>
      )}
      <button
        type="button"
        className="toast__close"
        onClick={dismiss}
        aria-label="Закрыть уведомление"
      >
        <Icon name="close" size={15} />
      </button>
    </div>
  )
}

// Стопка уведомлений в правом нижнем углу. Сам контейнер НЕ является live-регионом:
// каждый тост объявляется собственной ролью (status/alert), чтобы не вкладывать
// один live-регион в другой (иначе скринридеры дублируют/глушат объявления).
export default function Toast({ toasts, onDismiss }) {
  return (
    <div className="toast-stack">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  )
}

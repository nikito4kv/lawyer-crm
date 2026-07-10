import { useState, useEffect, useRef } from 'react'
import { sendTelegramMessage, buildTestMessage } from '../lib/telegram.js'

// Модальное окно настроек Telegram-уведомлений.
// Токен бота и chat_id вводит сам пользователь; значения хранятся только
// в его localStorage и в коде нигде не зашиты.
export default function SettingsModal({ settings, onSave, onClose }) {
  const [form, setForm] = useState(settings)
  const [testState, setTestState] = useState({ status: 'idle', message: '' })
  const modalRef = useRef(null)
  const triggerRef = useRef(null)
  const onCloseRef = useRef(onClose)

  // Держим ссылку на актуальный onClose, чтобы основной эффект мог быть mount-only
  // (иначе он перезапускался бы на каждый ре-рендер родителя и крал фокус из поля,
  // которое редактирует пользователь).
  useEffect(() => {
    onCloseRef.current = onClose
  })

  // Управление фокусом и клавиатурой: запоминаем элемент, с которого открыли окно,
  // ставим фокус внутрь, закрываем по Escape, зацикливаем Tab внутри модалки и
  // возвращаем фокус обратно при закрытии. Выполняется один раз при открытии.
  useEffect(() => {
    triggerRef.current = document.activeElement

    const focusable = () =>
      modalRef.current
        ? Array.from(
            modalRef.current.querySelectorAll(
              'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((el) => !el.disabled && el.offsetParent !== null)
        : []

    // Начальный фокус — на первое интерактивное поле.
    const first = focusable()[0]
    if (first) first.focus()

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onCloseRef.current()
        return
      }
      if (e.key === 'Tab') {
        const items = focusable()
        if (items.length === 0) return
        const firstEl = items[0]
        const lastEl = items[items.length - 1]
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault()
          lastEl.focus()
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault()
          firstEl.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      // Возвращаем фокус на кнопку, с которой открыли окно.
      if (triggerRef.current && triggerRef.current.focus) {
        triggerRef.current.focus()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function update(patch) {
    setForm((prev) => ({ ...prev, ...patch }))
    setTestState({ status: 'idle', message: '' })
  }

  async function handleTest() {
    setTestState({ status: 'loading', message: 'Отправляем…' })
    const res = await sendTelegramMessage(
      { ...form, telegramEnabled: true },
      buildTestMessage(),
    )
    if (res.ok) {
      setTestState({ status: 'ok', message: 'Сообщение отправлено! Проверьте Telegram.' })
    } else {
      setTestState({
        status: 'error',
        message: res.error || 'Не удалось отправить',
      })
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    onSave(form)
    onClose()
  }

  function handleForget() {
    update({ telegramEnabled: false, botToken: '', chatId: '' })
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        <div className="modal__header">
          <h2 className="modal__title" id="settings-title">
            Уведомления в Telegram
          </h2>
          <button className="modal__close" onClick={onClose} aria-label="Закрыть">
            ✕
          </button>
        </div>

        <form className="modal__body" onSubmit={handleSubmit}>
          <label className="switch">
            <input
              type="checkbox"
              checked={form.telegramEnabled}
              onChange={(e) => update({ telegramEnabled: e.target.checked })}
            />
            <span>
              Присылать уведомление при добавлении нового клиента
            </span>
          </label>

          <div className="field field--stacked">
            <label className="field__label" htmlFor="st-token">
              Токен бота
            </label>
            <input
              id="st-token"
              className="field__input"
              type="password"
              placeholder="123456789:AAExample-token-from-BotFather"
              value={form.botToken}
              onChange={(e) => update({ botToken: e.target.value.trim() })}
              autoComplete="off"
            />
          </div>

          <div className="field field--stacked">
            <label className="field__label" htmlFor="st-chat">
              Chat ID
            </label>
            <input
              id="st-chat"
              className="field__input"
              type="text"
              placeholder="Например: 123456789"
              value={form.chatId}
              onChange={(e) => update({ chatId: e.target.value.trim() })}
              autoComplete="off"
            />
          </div>

          <details className="hint">
            <summary>Как получить токен и chat_id?</summary>
            <ol>
              <li>
                Откройте <b>@BotFather</b> в Telegram, команда{' '}
                <code>/newbot</code> — получите токен.
              </li>
              <li>Напишите своему новому боту любое сообщение.</li>
              <li>
                Узнайте свой <b>chat_id</b> у бота <b>@userinfobot</b> (он пришлёт
                ваш ID).
              </li>
              <li>Вставьте оба значения сюда и нажмите «Отправить тест».</li>
            </ol>
          </details>

          <p className="modal__note">
            ⚠ Токен хранится в этом браузере (localStorage). Не используйте на
            общем компьютере. Если токен «засветился» — отзовите его через
            @BotFather.
          </p>

          {testState.status !== 'idle' && (
            <p className={`test-result test-result--${testState.status}`} role="status">
              {testState.message}
            </p>
          )}

          <div className="modal__footer">
            <div className="modal__footer-left">
              <button
                type="button"
                className="btn btn--ghost"
                onClick={handleTest}
                disabled={
                  !form.botToken || !form.chatId || testState.status === 'loading'
                }
              >
                Отправить тест
              </button>
              {(form.botToken || form.chatId) && (
                <button
                  type="button"
                  className="btn btn--ghost-danger"
                  onClick={handleForget}
                >
                  Забыть токен
                </button>
              )}
            </div>
            <div className="modal__footer-right">
              <button type="button" className="btn btn--ghost" onClick={onClose}>
                Отмена
              </button>
              <button type="submit" className="btn btn--primary">
                Сохранить
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

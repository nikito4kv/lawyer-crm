import { useState } from 'react'
import {
  sendTelegramMessage,
  buildTestMessage,
} from '../lib/telegram.js'

// Модальное окно настроек Telegram-уведомлений.
// Токен бота и chat_id вводит сам пользователь; значения хранятся только
// в его localStorage и в коде нигде не зашиты.
export default function SettingsModal({ settings, onSave, onClose }) {
  const [form, setForm] = useState(settings)
  const [testState, setTestState] = useState({ status: 'idle', message: '' })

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

  function handleSave() {
    onSave(form)
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="modal__header">
          <h2 className="modal__title">Уведомления в Telegram</h2>
          <button className="modal__close" onClick={onClose} aria-label="Закрыть">
            ✕
          </button>
        </div>

        <div className="modal__body">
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
              type="text"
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

          {testState.status !== 'idle' && (
            <p className={`test-result test-result--${testState.status}`}>
              {testState.message}
            </p>
          )}
        </div>

        <div className="modal__footer">
          <button
            className="btn btn--ghost"
            onClick={handleTest}
            disabled={!form.botToken || !form.chatId || testState.status === 'loading'}
          >
            Отправить тест
          </button>
          <div className="modal__footer-right">
            <button className="btn btn--ghost" onClick={onClose}>
              Отмена
            </button>
            <button className="btn btn--primary" onClick={handleSave}>
              Сохранить
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

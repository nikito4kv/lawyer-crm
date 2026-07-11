// Отправка уведомлений в Telegram напрямую из браузера.
//
// Telegram Bot API отдаёт заголовок Access-Control-Allow-Origin: *, поэтому запрос
// с фронтенда проходит без отдельного бэкенда. Токен бота и chat_id вводит сам юрист
// в панели настроек — в коде никаких секретов нет.
//
// Как получить данные:
//   1. Создать бота у @BotFather → получить токен вида 123456:AA...
//   2. Написать своему боту любое сообщение.
//   3. Узнать chat_id (например, через бота @userinfobot).

import { deadlineInfo, formatEventWhen } from './format.js'
import { nextEvent } from './events.js'

export async function sendTelegramMessage(settings, text) {
  if (!settings?.telegramEnabled) {
    return { ok: false, skipped: true }
  }
  if (!settings.botToken || !settings.chatId) {
    return { ok: false, error: 'Не заданы токен бота или chat_id' }
  }

  const url = `https://api.telegram.org/bot${settings.botToken}/sendMessage`

  // Ограничиваем ожидание, чтобы при «зависшей» сети запрос не висел бесконечно
  // (иначе состояние «Отправляем…» в интерфейсе останется навсегда).
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10000)

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: settings.chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      signal: controller.signal,
    })
    const data = await res.json()
    if (!data.ok) {
      return { ok: false, error: data.description || 'Ошибка Telegram API' }
    }
    return { ok: true }
  } catch (e) {
    if (e.name === 'AbortError') {
      return { ok: false, error: 'Превышено время ожидания ответа Telegram' }
    }
    return { ok: false, error: e.message || 'Сеть недоступна' }
  } finally {
    clearTimeout(timer)
  }
}

// Текст уведомления о новом клиенте.
export function buildNewClientMessage(client, statusLabel, categoryLabel = '') {
  const lines = [
    `🧑‍⚖️ <b>Новый клиент в ЮрCRM</b>`,
    ``,
    `<b>Имя:</b> ${escapeHtml(client.name)}`,
    `<b>Телефон:</b> ${escapeHtml(client.phone || '—')}`,
  ]
  if (client.email) lines.push(`<b>E-mail:</b> ${escapeHtml(client.email)}`)
  if (categoryLabel) lines.push(`<b>Категория:</b> ${escapeHtml(categoryLabel)}`)
  lines.push(`<b>Статус:</b> ${escapeHtml(statusLabel)}`)
  const next = nextEvent(client)
  if (next) {
    const note = next.note ? ` (${next.note})` : ''
    lines.push(
      `<b>Ближайшее событие:</b> ${escapeHtml(formatEventWhen(next.at) + note)}`,
    )
  }
  return lines.join('\n')
}

// Дайджест-напоминание о просроченных и сегодняшних событиях. Принимает список
// клиентов, у которых есть ближайшее событие сегодня или ранее.
export function buildReminderMessage(clients, now = new Date()) {
  const lines = [`⏰ <b>ЮрCRM: события на сегодня</b>`, ``]
  for (const c of clients) {
    const next = nextEvent(c)
    if (!next) continue
    const info = deadlineInfo(next.at, now)
    const mark = info.severity === 'overdue' ? '🔴' : '🟡'
    const note = next.note ? ` — ${next.note}` : ''
    lines.push(
      `${mark} <b>${escapeHtml(c.name)}</b>: ${escapeHtml(info.label)}${escapeHtml(note)}`,
    )
  }
  return lines.join('\n')
}

// Тестовое сообщение из панели настроек.
export function buildTestMessage() {
  return '✅ ЮрCRM: тестовое уведомление. Бот подключён корректно.'
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

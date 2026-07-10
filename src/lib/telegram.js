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
export function buildNewClientMessage(client, statusLabel) {
  return (
    `🧑‍⚖️ <b>Новый клиент в ЮрCRM</b>\n\n` +
    `<b>Имя:</b> ${escapeHtml(client.name)}\n` +
    `<b>Телефон:</b> ${escapeHtml(client.phone || '—')}\n` +
    `<b>Статус:</b> ${escapeHtml(statusLabel)}`
  )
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

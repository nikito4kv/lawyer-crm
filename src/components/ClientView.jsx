import Modal from './Modal.jsx'
import Icon from './Icon.jsx'
import DeadlineBadge from './DeadlineBadge.jsx'
import { statusLabel, statusColor, categoryLabel } from '../lib/constants.js'
import { toWhatsAppNumber } from '../lib/validation.js'
import { formatMoney, formatDateTime, formatEventWhen } from '../lib/format.js'
import { compareEvents } from '../lib/events.js'

// Карточка просмотра клиента (режим чтения). Раньше клик по имени сразу открывал
// форму редактирования, а заметки по делу вообще не было видно в списке. Теперь
// здесь собрана вся информация о деле: контакты с быстрыми действиями, реквизиты
// дела, финансы, все события (с галочкой «сделано») и заметки. Отсюда можно
// позвонить/написать, отредактировать, распечатать или удалить.
export default function ClientView({
  client,
  statusMap,
  onClose,
  onEdit,
  onDelete,
  onToggleEvent,
  onToast,
}) {
  const status = statusMap[client.status]
  const cat = categoryLabel(client.category)
  // Номер для WhatsApp в международном формате (8→7, 10 цифр → 7 + номер).
  const waNumber = toWhatsAppNumber(client.phone)
  // Для tel: сохраняем ведущий + (международный формат), убираем прочие символы.
  const telHref = String(client.phone || '').replace(/[^\d+]/g, '')

  // Открытые события — сверху по дате, закрытые — внизу.
  const events = [...(client.events || [])]
  const openEvents = events.filter((e) => !e.done).sort(compareEvents)
  const doneEvents = events.filter((e) => e.done).sort(compareEvents)
  const sortedEvents = [...openEvents, ...doneEvents]

  async function copyPhone() {
    try {
      await navigator.clipboard.writeText(client.phone)
      onToast?.('Номер скопирован', 'success')
    } catch {
      onToast?.('Не удалось скопировать номер', 'error')
    }
  }

  function handlePrint() {
    window.print()
  }

  return (
    <Modal
      title="Карточка клиента"
      onClose={onClose}
      size="lg"
      labelledById="client-view-title"
    >
      {(close) => (
        <>
          <div className="modal__body client-view printable-card">
            {/* Заголовок карточки */}
            <div className="client-view__head">
              <div className="client-view__title-wrap">
                <h3 className="client-view__name" id="client-view-title">
                  {client.name}
                </h3>
                <div className="client-view__tags">
                  {status && (
                    <span
                      className="chip chip--status"
                      style={{ '--accent': statusColor(statusMap, client.status) }}
                    >
                      <span className="chip__dot" />
                      {statusLabel(statusMap, client.status)}
                    </span>
                  )}
                  {cat && <span className="tag">{cat}</span>}
                  {client.caseNumber && (
                    <span className="client-view__case">№ {client.caseNumber}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Быстрые действия с контактом */}
            <div className="client-view__quick no-print">
              {client.phone ? (
                <>
                  <a className="quick-btn" href={`tel:${telHref}`}>
                    <Icon name="phone" size={16} /> Позвонить
                  </a>
                  <button type="button" className="quick-btn" onClick={copyPhone}>
                    <Icon name="copy" size={16} /> Копировать
                  </button>
                  <a
                    className="quick-btn quick-btn--wa"
                    href={`https://wa.me/${waNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Icon name="whatsapp" size={16} /> WhatsApp
                  </a>
                </>
              ) : (
                <span className="text-soft">Телефон не указан</span>
              )}
              {client.email && (
                <a className="quick-btn" href={`mailto:${client.email}`}>
                  <Icon name="mail" size={16} /> Написать
                </a>
              )}
            </div>

            {/* Контакты и реквизиты дела */}
            <dl className="detail-grid">
              <Detail label="Телефон">
                {client.phone ? (
                  <a href={`tel:${telHref}`} className="link">
                    {client.phone}
                  </a>
                ) : (
                  <span className="text-soft">—</span>
                )}
              </Detail>
              <Detail label="E-mail">
                {client.email ? (
                  <a href={`mailto:${client.email}`} className="link">
                    {client.email}
                  </a>
                ) : (
                  <span className="text-soft">—</span>
                )}
              </Detail>
              <Detail label="Суд">
                {client.court || <span className="text-soft">—</span>}
              </Detail>
              <Detail label="Категория">
                {cat || <span className="text-soft">—</span>}
              </Detail>
              <Detail label="Гонорар">
                {client.fee === '' ? (
                  <span className="text-soft">—</span>
                ) : (
                  <span className="client-view__fee">
                    {formatMoney(client.fee)}
                    <span
                      className={`fee-status ${
                        client.feePaid ? 'fee-status--paid' : 'fee-status--due'
                      }`}
                    >
                      {client.feePaid ? 'оплачено' : 'не оплачено'}
                    </span>
                  </span>
                )}
              </Detail>
              <Detail label="Добавлен">
                {client.createdAt ? (
                  formatDateTime(client.createdAt)
                ) : (
                  <span className="text-soft">—</span>
                )}
              </Detail>
            </dl>

            {/* События по делу */}
            <div className="client-view__section">
              <h4 className="client-view__section-title">
                <Icon name="calendar" size={15} /> События по делу
                {openEvents.length > 0 && (
                  <span className="client-view__count">
                    {openEvents.length} активн.
                  </span>
                )}
              </h4>
              {sortedEvents.length === 0 ? (
                <p className="text-soft client-view__empty">
                  Событий по делу пока нет.
                </p>
              ) : (
                <ul className="event-view-list">
                  {sortedEvents.map((e) => (
                    <li
                      key={e.id}
                      className={`event-view ${e.done ? 'is-done' : ''}`}
                    >
                      <label className="event-view__check" title="Сделано">
                        <input
                          type="checkbox"
                          checked={e.done}
                          onChange={() => onToggleEvent(client.id, e.id)}
                        />
                        <span className="sr-only">
                          {`Отметить «сделано»: ${e.note || 'событие'}`}
                        </span>
                      </label>
                      <div className="event-view__main">
                        <span className="event-view__note">
                          {e.note || 'Событие'}
                        </span>
                        {e.done ? (
                          <span className="event-view__when text-soft">
                            {formatEventWhen(e.at)}
                          </span>
                        ) : (
                          <DeadlineBadge at={e.at} />
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Заметки по делу */}
            <div className="client-view__section">
              <h4 className="client-view__section-title">
                <Icon name="list" size={15} /> Заметки по делу
              </h4>
              {client.notes ? (
                <p className="client-view__notes">{client.notes}</p>
              ) : (
                <p className="text-soft client-view__empty">Заметок нет.</p>
              )}
            </div>
          </div>

          <div className="modal__footer no-print">
            <button
              type="button"
              className="btn btn--ghost-danger-outline"
              onClick={() => {
                close()
                onDelete(client)
              }}
            >
              <Icon name="trash" size={16} /> Удалить
            </button>
            <div className="client-view__footer-right">
              <button type="button" className="btn btn--ghost" onClick={handlePrint}>
                <Icon name="printer" size={16} /> Печать
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  close()
                  onEdit(client)
                }}
              >
                <Icon name="edit" size={16} /> Редактировать
              </button>
            </div>
          </div>
        </>
      )}
    </Modal>
  )
}

// Одна пара «подпись — значение» в сетке реквизитов.
function Detail({ label, children }) {
  return (
    <div className="detail">
      <dt className="detail__label">{label}</dt>
      <dd className="detail__value">{children}</dd>
    </div>
  )
}

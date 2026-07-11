import { blankRow } from '../lib/events.js'
import { EVENT_NOTE_MAX } from '../lib/validation.js'
import Icon from './Icon.jsx'

// Редактор списка событий/задач по делу. Дело — это цепочка (подать иск →
// заседание → апелляция), поэтому у клиента не одно событие, а список: у каждого
// дата, необязательное время, описание и галочка «сделано». В таблицу и повестку
// потом выводится ближайшее незакрытое.
//
// Работает со «строками» { id, date, time, note, done } — так удобнее держать
// раздельные поля даты и времени. Родитель конвертирует их в события при отправке.
export default function EventsEditor({ rows, onChange }) {
  function updateRow(id, patch) {
    onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }

  function removeRow(id) {
    onChange(rows.filter((r) => r.id !== id))
  }

  function addRow() {
    onChange([...rows, blankRow()])
  }

  return (
    <div className="events-editor">
      {rows.length === 0 ? (
        <p className="events-editor__empty">
          Событий пока нет. Добавьте заседание, срок подачи или задачу по делу.
        </p>
      ) : (
        <ul className="events-editor__list">
          {rows.map((r) => (
            <li key={r.id} className="event-row">
              <div className="event-row__when">
                <input
                  type="date"
                  className="field__input event-row__date"
                  value={r.date}
                  aria-label="Дата события"
                  onChange={(e) => updateRow(r.id, { date: e.target.value })}
                />
                <input
                  type="time"
                  className="field__input event-row__time"
                  value={r.time}
                  aria-label="Время события (необязательно)"
                  onChange={(e) => updateRow(r.id, { time: e.target.value })}
                />
              </div>
              <input
                type="text"
                className="field__input event-row__note"
                placeholder="Заседание, подача иска, срок…"
                value={r.note}
                maxLength={EVENT_NOTE_MAX}
                aria-label="Описание события"
                onChange={(e) => updateRow(r.id, { note: e.target.value })}
              />
              <label
                className="event-row__done"
                title="Событие выполнено"
              >
                <input
                  type="checkbox"
                  checked={r.done}
                  onChange={(e) => updateRow(r.id, { done: e.target.checked })}
                />
                <span className="sr-only">Сделано</span>
                <span aria-hidden="true">Готово</span>
              </label>
              <button
                type="button"
                className="icon-btn icon-btn--danger event-row__remove"
                onClick={() => removeRow(r.id)}
                aria-label="Удалить событие"
                title="Удалить событие"
              >
                <Icon name="trash" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        className="btn btn--ghost events-editor__add"
        onClick={addRow}
      >
        <Icon name="plus" size={16} /> Добавить событие
      </button>
    </div>
  )
}

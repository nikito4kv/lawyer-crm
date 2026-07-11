import { useEffect, useMemo, useState } from 'react'
import { CATEGORIES } from '../lib/constants.js'
import { rowsFromEvents, eventsFromRows } from '../lib/events.js'
import EventsEditor from './EventsEditor.jsx'
import {
  validateClient,
  hasErrors,
  NAME_MAX,
  PHONE_MAX,
  EMAIL_MAX,
  CASE_NUMBER_MAX,
  COURT_MAX,
  NOTES_MAX,
} from '../lib/validation.js'

// Пустая заготовка клиента для формы добавления.
function blankForm(defaultStatus) {
  return {
    name: '',
    phone: '',
    email: '',
    status: defaultStatus,
    category: '',
    caseNumber: '',
    court: '',
    fee: '',
    feePaid: false,
    notes: '',
  }
}

// Приводит гонорар (число или '') к строке для поля ввода.
function feeToInput(fee) {
  return fee === '' || fee === null || fee === undefined ? '' : String(fee)
}

// «Отпечаток» формы для сравнения с исходным состоянием — так узнаём, есть ли
// несохранённые изменения (защита от случайного закрытия окна).
function signature(form, rows) {
  return JSON.stringify({ form, rows })
}

// Форма клиента: используется и для добавления, и для редактирования — разница
// только в начальных значениях (initial) и подписи кнопки (submitLabel).
// Живёт внутри модального окна; onCancel закрывает окно, onSubmit отдаёт данные.
// onDirtyChange сообщает наверх, есть ли несохранённые изменения.
export default function ClientForm({
  initial = null,
  statuses,
  onSubmit,
  onCancel,
  onDirtyChange,
  submitLabel = 'Сохранить',
}) {
  const defaultStatus = statuses?.[0]?.key ?? 'new'
  const [form, setForm] = useState(() =>
    initial
      ? {
          ...blankForm(defaultStatus),
          name: initial.name ?? '',
          phone: initial.phone ?? '',
          email: initial.email ?? '',
          status: initial.status || defaultStatus,
          category: initial.category ?? '',
          caseNumber: initial.caseNumber ?? '',
          court: initial.court ?? '',
          fee: feeToInput(initial.fee),
          feePaid: Boolean(initial.feePaid),
          notes: initial.notes ?? '',
        }
      : blankForm(defaultStatus),
  )
  // Список событий держим отдельно как «строки» редактора (дата + время раздельно).
  const [eventRows, setEventRows] = useState(() =>
    rowsFromEvents(initial?.events),
  )
  const [errors, setErrors] = useState({})

  // Исходный отпечаток фиксируем один раз — с ним сравниваем текущее состояние.
  const initialSig = useMemo(() => signature(form, eventRows), [])

  // Сообщаем родителю о «грязном» состоянии (появились несохранённые правки).
  useEffect(() => {
    onDirtyChange?.(signature(form, eventRows) !== initialSig)
  }, [form, eventRows, initialSig, onDirtyChange])

  function set(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
    // Сбрасываем ошибку конкретного поля при первом же изменении.
    setErrors((prev) => (prev[field] ? { ...prev, [field]: null } : prev))
  }

  function handleSubmit(e) {
    e.preventDefault()
    const errs = validateClient(form)
    if (hasErrors(errs)) {
      setErrors(errs)
      return
    }
    onSubmit({ ...form, events: eventsFromRows(eventRows) })
  }

  return (
    <form className="client-form" onSubmit={handleSubmit} noValidate>
      <div className="modal__body client-form__body">
        {/* --- Контакты --- */}
        <div className="form-grid">
          <div className="field field--span2">
            <label className="field__label" htmlFor="cf-name">
              Имя клиента <span className="field__req">*</span>
            </label>
            <input
              id="cf-name"
              className="field__input"
              type="text"
              placeholder="Иван Петров"
              value={form.name}
              maxLength={NAME_MAX}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? 'cf-name-error' : undefined}
              onChange={(e) => set('name', e.target.value)}
            />
            {/* Слот ошибки рендерится всегда (пустой, когда ошибки нет) — место под
                него зарезервировано в CSS, поэтому появление ошибки не сдвигает форму. */}
            <span id="cf-name-error" className="field__error" role="alert">
              {errors.name}
            </span>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="cf-phone">
              Телефон
            </label>
            <input
              id="cf-phone"
              className="field__input"
              type="tel"
              placeholder="+7 999 123-45-67"
              value={form.phone}
              maxLength={PHONE_MAX}
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? 'cf-phone-error' : undefined}
              onChange={(e) => set('phone', e.target.value)}
            />
            <span id="cf-phone-error" className="field__error" role="alert">
              {errors.phone}
            </span>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="cf-email">
              E-mail
            </label>
            <input
              id="cf-email"
              className="field__input"
              type="email"
              placeholder="name@mail.ru"
              value={form.email}
              maxLength={EMAIL_MAX}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'cf-email-error' : undefined}
              onChange={(e) => set('email', e.target.value)}
            />
            <span id="cf-email-error" className="field__error" role="alert">
              {errors.email}
            </span>
          </div>
        </div>

        <div className="form-divider" />

        {/* --- Дело --- */}
        <div className="form-grid">
          <div className="field">
            <label className="field__label" htmlFor="cf-status">
              Статус дела
            </label>
            <select
              id="cf-status"
              className="field__input"
              value={form.status}
              onChange={(e) => set('status', e.target.value)}
            >
              {/* Если статус клиента был удалён из настроек — показываем его
                  отдельным пунктом, чтобы реальное значение не подменилось. */}
              {!statuses.some((s) => s.key === form.status) && (
                <option value={form.status}>{form.status}</option>
              )}
              {statuses.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="cf-category">
              Категория
            </label>
            <select
              id="cf-category"
              className="field__input"
              value={form.category}
              onChange={(e) => set('category', e.target.value)}
            >
              <option value="">Не указана</option>
              {CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="cf-case">
              Номер дела
            </label>
            <input
              id="cf-case"
              className="field__input"
              type="text"
              placeholder="А40-12345/2026"
              value={form.caseNumber}
              maxLength={CASE_NUMBER_MAX}
              onChange={(e) => set('caseNumber', e.target.value)}
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="cf-court">
              Суд
            </label>
            <input
              id="cf-court"
              className="field__input"
              type="text"
              placeholder="Арбитражный суд г. Москвы"
              value={form.court}
              maxLength={COURT_MAX}
              onChange={(e) => set('court', e.target.value)}
            />
          </div>
        </div>

        <div className="form-divider" />

        {/* --- Гонорар --- */}
        <div className="form-grid">
          <div className="field">
            <label className="field__label" htmlFor="cf-fee">
              Гонорар, ₽
            </label>
            <input
              id="cf-fee"
              className="field__input"
              type="text"
              inputMode="numeric"
              placeholder="50000"
              value={form.fee}
              aria-invalid={!!errors.fee}
              aria-describedby={errors.fee ? 'cf-fee-error' : undefined}
              onChange={(e) => set('fee', e.target.value)}
            />
            <span id="cf-fee-error" className="field__error" role="alert">
              {errors.fee}
            </span>
          </div>

          <div className="field field--checkbox">
            <span className="field__label">Оплата</span>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={form.feePaid}
                onChange={(e) => set('feePaid', e.target.checked)}
              />
              <span>Гонорар оплачен</span>
            </label>
          </div>
        </div>

        <div className="form-divider" />

        {/* --- События по делу --- */}
        <div className="field field--stacked">
          <span className="field__label">События и задачи по делу</span>
          <EventsEditor rows={eventRows} onChange={setEventRows} />
        </div>

        <div className="form-divider" />

        {/* --- Заметки --- */}
        <div className="field field--stacked">
          <label className="field__label" htmlFor="cf-notes">
            Заметки по делу
          </label>
          <textarea
            id="cf-notes"
            className="field__input field__textarea"
            rows={4}
            placeholder="Суть дела, договорённости, что сделано…"
            value={form.notes}
            maxLength={NOTES_MAX}
            onChange={(e) => set('notes', e.target.value)}
          />
        </div>
      </div>

      <div className="modal__footer modal__footer--end">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>
          Отмена
        </button>
        <button type="submit" className="btn btn--primary">
          {submitLabel}
        </button>
      </div>
    </form>
  )
}

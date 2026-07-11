import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'

// Стек открытых модалок (на уровне модуля). Клавиатурой — Tab (фокус-трап) и
// Escape — управляет ТОЛЬКО верхняя модалка. Иначе при вложенном окне (например,
// «Закрыть без сохранения?» поверх формы) обработчик нижнего окна перехватывал бы
// Tab и уводил фокус на скрытый под диалогом элемент.
const modalStack = []

// Универсальное доступное модальное окно: подложка, плавные открытие и закрытие,
// закрытие по Escape и клику вне окна, фокус-трап (Tab не выходит за пределы окна)
// и возврат фокуса на элемент, с которого окно открыли.
//
// children — это функция (close) => JSX: любую кнопку внутри («Сохранить»,
// «Отмена») можно закрыть с той же плавной анимацией, вызвав close().
export default function Modal({
  title,
  onClose,
  children,
  size = 'md',
  labelledById = 'modal-title',
  describedById,
  role = 'dialog',
  beforeClose,
}) {
  const modalRef = useRef(null)
  const triggerRef = useRef(null)
  const closingRef = useRef(false)
  // Токен этого окна в стеке модалок (стабилен на всё время жизни компонента).
  const stackTokenRef = useRef({})
  const [open, setOpen] = useState(false)

  // Держим свежий beforeClose в ref: обработчик Escape навешивается один раз при
  // монтировании и иначе «заморозил» бы beforeClose первого рендера (а он читает
  // меняющийся флаг «есть несохранённые изменения»).
  const beforeCloseRef = useRef(beforeClose)
  beforeCloseRef.current = beforeClose

  // Запрос на закрытие: проигрываем анимацию выхода, затем размонтируем.
  // Уважает prefers-reduced-motion (тогда закрываем сразу).
  // beforeClose (если задан) может отменить закрытие, вернув false — например,
  // при несохранённых изменениях в форме показать диалог подтверждения.
  function requestClose() {
    if (closingRef.current) return
    if (beforeCloseRef.current && beforeCloseRef.current() === false) return
    closingRef.current = true
    const reduce = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches
    if (reduce) {
      onClose()
      return
    }
    setOpen(false)
    setTimeout(onClose, 160)
  }

  useEffect(() => {
    triggerRef.current = document.activeElement
    // Встаём на вершину стека модалок — теперь клавиатура наша.
    const token = stackTokenRef.current
    modalStack.push(token)
    const isTopmost = () => modalStack[modalStack.length - 1] === token
    // Запускаем анимацию входа на следующий кадр после монтирования.
    const raf = requestAnimationFrame(() => setOpen(true))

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
      // Реагируем на клавиши только если это окно — верхнее в стеке.
      if (!isTopmost()) return
      if (e.key === 'Escape') {
        e.preventDefault()
        requestClose()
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
      cancelAnimationFrame(raf)
      document.removeEventListener('keydown', handleKeyDown)
      // Убираем себя из стека модалок (управление вернётся окну под нами).
      const idx = modalStack.indexOf(token)
      if (idx !== -1) modalStack.splice(idx, 1)
      // Возвращаем фокус на элемент, с которого открыли окно — но только если он
      // ещё в документе и фокус не «ушёл» в другое окно (например, диалог
      // подтверждения, открытый поверх этого). Иначе мы бы украли фокус у него.
      const active = document.activeElement
      const focusStillHere =
        active === document.body ||
        active === null ||
        (modalRef.current && modalRef.current.contains(active))
      if (
        focusStillHere &&
        triggerRef.current &&
        triggerRef.current.isConnected &&
        triggerRef.current.focus
      ) {
        triggerRef.current.focus()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      className={`modal-overlay ${open ? 'is-open' : ''}`}
      onMouseDown={(e) => {
        // Закрываем только по клику именно на подложку (не по «отпусканию»
        // выделения текста, начатого внутри окна).
        if (e.target === e.currentTarget) requestClose()
      }}
    >
      <div
        className={`modal modal--${size} ${open ? 'is-open' : ''}`}
        ref={modalRef}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledById}
        aria-describedby={describedById}
      >
        <div className="modal__header">
          <h2 className="modal__title" id={labelledById}>
            {title}
          </h2>
          <button
            type="button"
            className="modal__close"
            onClick={requestClose}
            aria-label="Закрыть"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        {children(requestClose)}
      </div>
    </div>
  )
}

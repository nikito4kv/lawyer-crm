import { useRef, useState } from 'react'
import Modal from './Modal.jsx'
import ClientForm from './ClientForm.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'

// Модальное окно добавления/редактирования клиента. Оборачивает форму в общий
// Modal (фокус-трап, Escape, анимации). initial=null — режим добавления.
//
// Защита от потери данных: если в форме есть несохранённые изменения, закрытие по
// Escape, клику по фону или кнопке «Отмена» сначала спросит подтверждение — иначе
// длинную заметку легко потерять одним случайным кликом.
export default function ClientModal({ initial, statuses, onSubmit, onClose }) {
  const editing = Boolean(initial)
  const [dirty, setDirty] = useState(false)
  const [discardOpen, setDiscardOpen] = useState(false)
  // Пропускаем проверку «грязной» формы, когда закрываем осознанно
  // (после сохранения или после подтверждения выхода без сохранения).
  const forceRef = useRef(false)

  function beforeClose() {
    if (forceRef.current) return true
    if (dirty) {
      setDiscardOpen(true)
      return false
    }
    return true
  }

  return (
    <Modal
      title={editing ? 'Редактировать клиента' : 'Новый клиент'}
      onClose={onClose}
      size="lg"
      labelledById="client-modal-title"
      beforeClose={beforeClose}
    >
      {(close) => (
        <>
          <ClientForm
            initial={initial}
            statuses={statuses}
            submitLabel={editing ? 'Сохранить' : 'Добавить клиента'}
            onDirtyChange={setDirty}
            onCancel={close}
            onSubmit={(data) => {
              // Если onSubmit вернул false — сохранение отложено (спрашивается
              // подтверждение дубликата), окно оставляем открытым, чтобы не
              // потерять правки. Иначе закрываем осознанно (без диалога о потере).
              const result = onSubmit(data)
              if (result !== false) {
                forceRef.current = true
                close()
              }
            }}
          />

          {discardOpen && (
            <ConfirmDialog
              title="Закрыть без сохранения?"
              message="В форме есть несохранённые изменения. Если закрыть окно, они будут потеряны."
              confirmLabel="Закрыть без сохранения"
              cancelLabel="Продолжить редактирование"
              danger
              onConfirm={() => {
                forceRef.current = true
                setDiscardOpen(false)
                close()
              }}
              onCancel={() => setDiscardOpen(false)}
            />
          )}
        </>
      )}
    </Modal>
  )
}

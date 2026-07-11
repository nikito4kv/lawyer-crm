import Modal from './Modal.jsx'

// Диалог подтверждения вместо системного window.confirm: в стиле приложения,
// с фокус-трапом, плавной анимацией и опасным (красным) вариантом для удаления.
export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Подтвердить',
  cancelLabel = 'Отмена',
  danger = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      title={title}
      onClose={onCancel}
      size="sm"
      role="alertdialog"
      labelledById="confirm-title"
      describedById="confirm-message"
    >
      {(close) => (
        <>
          <div className="modal__body">
            <p className="confirm__message" id="confirm-message">
              {message}
            </p>
          </div>
          <div className="modal__footer modal__footer--end">
            <button type="button" className="btn btn--ghost" onClick={close}>
              {cancelLabel}
            </button>
            <button
              type="button"
              className={`btn ${danger ? 'btn--danger' : 'btn--primary'}`}
              onClick={() => {
                onConfirm()
                close()
              }}
            >
              {confirmLabel}
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}

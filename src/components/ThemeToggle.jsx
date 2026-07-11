import Icon from './Icon.jsx'

// Быстрое переключение светлой/тёмной темы в шапке. Показывает иконку той темы,
// на которую переключит (луна в светлой, солнце в тёмной).
export default function ThemeToggle({ resolved, onToggle }) {
  const next = resolved === 'dark' ? 'светлую' : 'тёмную'
  return (
    <button
      type="button"
      className="btn btn--icon"
      onClick={onToggle}
      title={`Переключить на ${next} тему`}
      aria-label={`Переключить на ${next} тему`}
    >
      <Icon name={resolved === 'dark' ? 'sun' : 'moon'} size={18} />
    </button>
  )
}

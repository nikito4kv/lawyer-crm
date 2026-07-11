import { summarizeFinances } from '../lib/finance.js'
import { formatMoney } from '../lib/format.js'
import Icon from './Icon.jsx'

// Финансовая сводка: всего гонораров, сколько оплачено и сколько ещё должны.
// Показываем, только если хотя бы у одного клиента указан гонорар — иначе ряд
// пустых нулей лишь занимал бы место.
export default function FinanceSummary({ clients }) {
  const { total, paid, due, count } = summarizeFinances(clients)
  if (count === 0) return null

  return (
    <section className="finance" aria-label="Финансовая сводка">
      <div className="finance__card finance__card--total">
        <span className="finance__icon">
          <Icon name="wallet" size={18} />
        </span>
        <div className="finance__body">
          <span className="finance__label">Гонораров всего</span>
          <span className="finance__value">{formatMoney(total)}</span>
          <span className="finance__note">
            по {count} {clientWord(count)}
          </span>
        </div>
      </div>

      <div className="finance__card finance__card--paid">
        <span className="finance__icon">
          <Icon name="check" size={18} />
        </span>
        <div className="finance__body">
          <span className="finance__label">Оплачено</span>
          <span className="finance__value">{formatMoney(paid)}</span>
        </div>
      </div>

      <div
        className={`finance__card finance__card--due ${due > 0 ? 'is-active' : ''}`}
      >
        <span className="finance__icon">
          <Icon name="alert" size={18} />
        </span>
        <div className="finance__body">
          <span className="finance__label">В долгу</span>
          <span className="finance__value">{formatMoney(due)}</span>
        </div>
      </div>
    </section>
  )
}

// Склонение слова «клиент» для подписи «по N клиентам».
function clientWord(n) {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return 'клиенту'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'клиентам'
  return 'клиентам'
}

// Финансовая сводка по клиентам. Данные о гонорарах уже есть в каждой карточке,
// но нигде не суммировались — юристу важно видеть общую картину: сколько всего
// гонораров, сколько оплачено и сколько ещё должны.
//
// Считаем только клиентов с заполненным числовым гонораром (fee). Пустой гонорар
// в подсчёт не входит. Оплаченным считаем клиента с флагом feePaid.

export function summarizeFinances(clients) {
  let total = 0 // сумма всех гонораров
  let paid = 0 // из них оплачено
  let due = 0 // из них в долгу (не оплачено)
  let count = 0 // сколько клиентов с указанным гонораром

  for (const c of clients || []) {
    if (c.fee === '' || c.fee === null || c.fee === undefined) continue
    const fee = Number(c.fee)
    if (Number.isNaN(fee)) continue
    count += 1
    total += fee
    if (c.feePaid) paid += fee
    else due += fee
  }

  return { total, paid, due, count }
}

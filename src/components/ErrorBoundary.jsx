import { Component } from 'react'

// Ловит неожиданные ошибки рендера в дереве и показывает аккуратный экран вместо
// белого экрана. Последний рубеж на случай, если что-то всё же сломается.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    // В прототипе просто логируем; в проде здесь был бы вызов Sentry и т.п.
    console.error('Необработанная ошибка UI:', error, info)
  }

  handleReset = () => {
    this.setState({ hasError: false })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-screen">
          <h1>Что-то пошло не так</h1>
          <p>
            Произошла непредвиденная ошибка. Попробуйте перезагрузить страницу —
            сохранённые данные останутся на месте.
          </p>
          <button
            className="btn btn--primary"
            onClick={() => window.location.reload()}
          >
            Перезагрузить
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

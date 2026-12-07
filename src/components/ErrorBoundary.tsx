import { Component, type ErrorInfo, type ReactNode } from 'react'
import { ErrorFallback } from './ErrorFallback'
import { reportError } from '@/lib/errorReporting'

interface Props {
  children: ReactNode
}
interface State {
  error: Error | null
}

/** Top-level boundary so a render error shows a friendly page instead of a blank app. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    reportError(error, info)
  }

  reset = () => this.setState({ error: null })

  override render() {
    if (this.state.error) {
      return <ErrorFallback error={this.state.error} onRetry={this.reset} />
    }
    return this.props.children
  }
}

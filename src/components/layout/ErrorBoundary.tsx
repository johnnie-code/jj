import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface State {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('J&J render error', error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="relative flex min-h-dvh items-center justify-center bg-void px-5">
          <div className="ambient" />
          <div className="relative w-full max-w-[460px] rounded-modal glass p-7 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[14px] border border-danger/25 bg-danger/10">
              <AlertTriangle className="h-5 w-5 text-danger" />
            </div>
            <h1 className="mt-4 text-[20px] font-semibold text-ink">Something broke on the surface.</h1>
            <p className="mt-2 text-[12px] leading-5 text-sub">
              The workspace caught the error so nothing else was lost.
            </p>
            <pre className="mt-4 max-h-32 overflow-auto rounded-xl bg-black/30 p-3 text-left font-mono text-[10.5px] text-danger/90">
              {this.state.message}
            </pre>
            <Button
              variant="primary"
              className="mt-5"
              icon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={() => window.location.reload()}
            >
              Reload J&J
            </Button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

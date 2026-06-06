import { useState } from 'react'

import { ApiError } from '@/services/http/api-client'

type AsyncAction<TArgs extends unknown[], TResult> = (...args: TArgs) => Promise<TResult>

export function useServiceAction<TArgs extends unknown[], TResult>(
  action: AsyncAction<TArgs, TResult>,
) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function execute(...args: TArgs) {
    setError(null)
    setIsLoading(true)

    try {
      return await action(...args)
    } catch (caughtError) {
      setError(resolveErrorMessage(caughtError))
      return null
    } finally {
      setIsLoading(false)
    }
  }

  function clearError() {
    setError(null)
  }

  return {
    execute,
    isLoading,
    error,
    clearError,
  }
}

function resolveErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    return error.message
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message
  }

  return 'Unexpected error. Please try again.'
}

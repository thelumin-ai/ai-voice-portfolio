'use client'

import Link from 'next/link'

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const safeMessage =
    process.env.NODE_ENV === 'development' && error?.message
      ? error.message
      : 'An unexpected error occurred while rendering this page. Please try again or return to the homepage.'

  return (
    <div className="min-h-screen bg-white dark:bg-black text-black dark:text-white flex flex-col transition-colors duration-300">
      <header className="border-b border-black/10 dark:border-white/10 px-6 h-16 flex items-center justify-between max-w-[1400px] w-full mx-auto">
        <Link href="/" className="text-xl font-bold tracking-tighter">
          Abimbola<span className="text-blue-600 dark:text-blue-500">.AI</span>
        </Link>
        <Link
          href="/#consultation"
          className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline"
        >
          Contact Support
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="max-w-lg w-full text-center space-y-6 p-8 rounded-3xl border border-black/10 dark:border-white/10 bg-gray-50 dark:bg-zinc-950 shadow-sm">
          <div className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/20">
            Something went wrong
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Unexpected application error
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
            {safeMessage}
          </p>
          {error?.digest && (
            <p className="text-xs font-mono text-gray-500 dark:text-zinc-500">
              Reference ID: {error.digest}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => reset()}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
            >
              Try Again
            </button>
            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl border border-black/10 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/5 text-sm font-semibold transition-colors"
            >
              Return Home
            </Link>
            <Link
              href="/playground"
              className="px-5 py-2.5 rounded-xl border border-black/10 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/5 text-sm font-semibold transition-colors"
            >
              Interactive Demos
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}

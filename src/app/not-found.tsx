import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-white dark:bg-black text-black dark:text-white flex flex-col transition-colors duration-300">
      <header className="border-b border-black/10 dark:border-white/10 px-6 h-16 flex items-center justify-between max-w-[1400px] w-full mx-auto">
        <Link href="/" className="text-xl font-bold tracking-tighter">
          Abimbola<span className="text-blue-600 dark:text-blue-500">.AI</span>
        </Link>
        <div className="flex items-center gap-4 text-sm font-medium text-gray-700 dark:text-zinc-300">
          <Link href="/playground" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            Playground
          </Link>
          <Link href="/portfolio" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            Portfolio
          </Link>
          <Link href="/blog" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            Blog
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="max-w-lg w-full text-center space-y-6 p-8 rounded-3xl border border-black/10 dark:border-white/10 bg-gray-50 dark:bg-zinc-950 shadow-sm">
          <div className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/25">
            404 — Page Not Found
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            This route doesn&apos;t exist
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base leading-relaxed">
            The page you are looking for may have been moved or removed. Explore systems case studies, test interactive AI demos, or return home.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
            >
              Back to Home
            </Link>
            <Link
              href="/playground"
              className="px-5 py-2.5 rounded-xl border border-black/10 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/5 text-sm font-semibold transition-colors"
            >
              Interactive Demos
            </Link>
            <Link
              href="/portfolio"
              className="px-5 py-2.5 rounded-xl border border-black/10 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/5 text-sm font-semibold transition-colors"
            >
              View Portfolio
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}

import Image, { type ImageProps } from 'next/image'
import { isSafeHttpUrl, isWhitelistedNextImageUrl } from '@/lib/url'

type SafeImageProps = Omit<ImageProps, 'src'> & {
  src?: string | null
  fallbackSrc?: string
}

/**
 * Renders `next/image` for local assets and configured remote hosts, and falls back
 * gracefully to a lazy native `<img>` for arbitrary safe external CMS URLs so
 * unconfigured hostnames never throw an unhandled Next.js runtime crash.
 */
export function SafeImage({
  src,
  fallbackSrc,
  alt,
  fill,
  width,
  height,
  className,
  priority,
  sizes,
  ...rest
}: SafeImageProps) {
  const candidate = (src || '').trim() || (fallbackSrc || '').trim()
  if (!candidate) return null

  const isLocal = candidate.startsWith('/') && !candidate.startsWith('//')
  const isSafeExternal = isSafeHttpUrl(candidate)
  if (!isLocal && !isSafeExternal) return null

  if (isWhitelistedNextImageUrl(candidate)) {
    return (
      <Image
        src={candidate}
        alt={alt}
        fill={fill}
        width={fill ? undefined : width}
        height={fill ? undefined : height}
        className={className}
        priority={priority}
        sizes={sizes}
        {...rest}
      />
    )
  }

  // Safe fallback for arbitrary external https:// CMS URLs outside next.config remotePatterns
  const fallbackClass = fill
    ? `absolute inset-0 h-full w-full ${className || ''}`.trim()
    : className

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={candidate}
      alt={alt}
      width={fill ? undefined : typeof width === 'number' ? width : undefined}
      height={fill ? undefined : typeof height === 'number' ? height : undefined}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className={fallbackClass}
    />
  )
}

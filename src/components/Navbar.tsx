"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { sanitizeHref } from '@/lib/url';
import { defaultChromeContent, type NavLinkItem } from '@/lib/content/defaults';
import { polishPrimaryNavLinks } from '@/lib/content/polish';

export default function Navbar({
  consultationLink = "/#consultation",
  brandName = "Abimbola.AI",
  navLinks: customNavLinks,
  ctaLabel = defaultChromeContent.navbar_cta_label,
}: {
  consultationLink?: string;
  brandName?: string;
  navLinks?: NavLinkItem[];
  ctaLabel?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  const toggleMenu = () => setIsOpen((prev) => !prev);
  const safeConsultationLink = sanitizeHref(consultationLink, "/#consultation");
  const isExternalConsult = safeConsultationLink.startsWith("http");
  const resolvedCtaLabel = (ctaLabel || "").trim() || defaultChromeContent.navbar_cta_label;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const navLinks = polishPrimaryNavLinks(
    Array.isArray(customNavLinks) && customNavLinks.length > 0
      ? customNavLinks
      : defaultChromeContent.nav_links
  ).map((link) => ({
    label: link.label,
    href: sanitizeHref(link.href, "/"),
  }));

  const isActiveLink = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href.startsWith('/#')) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-black/10 dark:border-white/10 bg-white/85 dark:bg-black/85 backdrop-blur-md transition-colors duration-300">
      <nav aria-label="Primary" className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1400px]">
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex-shrink-0">
            <Link
              href="/"
              className="text-xl font-bold tracking-tighter text-black dark:text-white whitespace-nowrap"
            >
              {brandName.includes(".") ? (
                <>
                  {brandName.split(".")[0]}
                  <span className="text-blue-600 dark:text-blue-500">
                    .{brandName.split(".").slice(1).join(".")}
                  </span>
                </>
              ) : (
                brandName
              )}
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden lg:block min-w-0">
            <div className="ml-4 flex items-center gap-4 xl:gap-6">
              {navLinks.map((link, idx) => {
                const active = isActiveLink(link.href);
                const isExternal = link.href.startsWith("http");
                return (
                  <Link
                    key={`${link.href}-${idx}`}
                    href={link.href}
                    target={isExternal ? "_blank" : undefined}
                    rel={isExternal ? "noopener noreferrer" : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={`transition-colors duration-200 text-sm font-medium whitespace-nowrap ${
                      active
                        ? 'text-blue-700 dark:text-blue-400 font-semibold'
                        : 'text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="hidden lg:flex items-center space-x-3 shrink-0">
            <ThemeToggle />
            <Link
              href={safeConsultationLink}
              target={isExternalConsult ? "_blank" : undefined}
              rel={isExternalConsult ? "noopener noreferrer" : undefined}
              className="inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200 whitespace-nowrap shrink-0"
            >
              {resolvedCtaLabel}
            </Link>
          </div>

          {/* Mobile & Tablet menu button */}
          <div className="lg:hidden flex items-center space-x-3 shrink-0">
            <ThemeToggle />
            <button
              type="button"
              onClick={toggleMenu}
              className="inline-flex items-center justify-center p-2.5 min-h-[44px] min-w-[44px] rounded-md text-gray-700 dark:text-gray-300 hover:text-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 dark:hover:text-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
              aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={isOpen}
              aria-controls="mobile-nav-menu"
            >
              {isOpen ? (
                <X className="block h-6 w-6" aria-hidden="true" />
              ) : (
                <Menu className="block h-6 w-6" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile & Tablet drawer */}
      {isOpen && (
        <div
          id="mobile-nav-menu"
          className="lg:hidden overflow-hidden border-t border-black/10 dark:border-white/10"
        >
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-white dark:bg-black">
            {navLinks.map((link, idx) => {
              const active = isActiveLink(link.href);
              const isExternal = link.href.startsWith("http");
              return (
                <Link
                  key={`${link.href}-${idx}`}
                  href={link.href}
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noopener noreferrer" : undefined}
                  onClick={() => setIsOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={`block px-3 py-2.5 rounded-md text-base font-medium ${
                    active
                      ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 font-semibold'
                      : 'text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <div className="px-3 py-4">
              <Link
                href={safeConsultationLink}
                target={isExternalConsult ? "_blank" : undefined}
                rel={isExternalConsult ? "noopener noreferrer" : undefined}
                onClick={() => setIsOpen(false)}
                className="w-full flex items-center justify-center px-4 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
              >
                {resolvedCtaLabel}
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

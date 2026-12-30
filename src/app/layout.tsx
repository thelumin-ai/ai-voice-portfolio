import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { JsonLd } from "@/components/JsonLd";
import { SITE_URL } from "@/lib/site-config";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const HOME_TITLE =
  "Abimbola Akinsanmi — AI Systems Architect, Voice AI & RevOps Engineering";
const HOME_DESCRIPTION =
  "Founder of Luminous Automation. Production AI voice & chat agents, self-hosted n8n stacks, CRM/ERP integrations, and custom Shopify & Next.js infrastructure built to scale.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: HOME_TITLE,
    template: "%s | Abimbola.AI",
  },
  description: HOME_DESCRIPTION,
  alternates: {
    canonical: SITE_URL,
    types: {
      "application/rss+xml": [
        {
          url: "/rss.xml",
          title: "Abimbola.AI — AI Systems Architecture & Automation Blog",
        },
      ],
    },
  },
  verification: {
    google: "ua1-FfmwrIXAlxh92HTeJ4tqadx-m-dGx5Nki3eqdVw",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "Abimbola.AI — Luminous Automation",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: HOME_TITLE,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: "Abimbola.AI — Luminous Automation",
        description: HOME_DESCRIPTION,
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "Luminous Automation (Abimbola.AI)",
        url: SITE_URL,
        logo: {
          "@type": "ImageObject",
          url: `${SITE_URL}/apple-icon`,
        },
        founder: {
          "@type": "Person",
          "@id": `${SITE_URL}/#person`,
          name: "Abimbola Akinsanmi",
          jobTitle: "AI Systems Architect & RevOps Engineer",
          url: `${SITE_URL}/about`,
        },
      },
    ],
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} font-sans antialiased min-h-screen flex flex-col bg-white dark:bg-black text-black dark:text-white transition-colors duration-300 overflow-x-clip`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <JsonLd data={jsonLd} />
        </ThemeProvider>
      </body>
    </html>
  );
}

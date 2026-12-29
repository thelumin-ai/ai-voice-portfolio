import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { serializeJsonLd } from "@/lib/seo/jsonLd";
import { getSiteUrl } from "@/lib/seo/site";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "AI Systems Architect | RevOps, CRM, Workflow Automation & AI Agents",
    template: "%s | Abimbola.AI",
  },
  description:
    "AI Systems Architect, RevOps & Automation Engineer building CRM pipelines, self-hosted automation stacks, ERP/accounting sync, custom Shopify & web apps, and omnichannel AI agents.",
  alternates: {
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
    url: siteUrl,
    siteName: "Abimbola.AI — AI Systems Architecture & RevOps",
    title: "AI Systems Architect | RevOps, CRM, Workflow Automation & AI Agents",
    description:
      "AI Systems Architect, RevOps & Automation Engineer building CRM pipelines, self-hosted automation stacks, ERP/accounting sync, custom Shopify & web apps, and omnichannel AI agents.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "AI Systems Architect & RevOps Engineer — Abimbola Akinsanmi",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Systems Architect | RevOps, CRM, Workflow Automation & AI Agents",
    description:
      "AI Systems Architect, RevOps & Automation Engineer building CRM pipelines, self-hosted automation stacks, ERP/accounting sync, custom Shopify & web apps, and omnichannel AI agents.",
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
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: "Abimbola.AI — AI Systems Architecture & RevOps",
        description:
          "AI Systems Architect, RevOps & Automation Engineer building CRM pipelines, self-hosted automation stacks, ERP/accounting sync, custom Shopify & web apps, and omnichannel AI agents.",
        publisher: { "@id": `${siteUrl}/#organization` },
      },
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "Abimbola.AI",
        url: siteUrl,
        logo: {
          "@type": "ImageObject",
          url: `${siteUrl}/apple-icon`,
        },
        founder: {
          "@type": "Person",
          name: "Abimbola Akinsanmi",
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
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}

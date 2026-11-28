import type { Metadata, Viewport } from "next";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import { CommandPalette } from "@/components/CommandPalette";
import AiAssistant from "@/components/AiAssistant";
import SudoTerminal from "@/components/SudoTerminal";
import Navbar from "@/components/Navbar";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://yashmarathe.dev';

export const viewport: Viewport = {
  themeColor: '#060608',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  colorScheme: 'dark',
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Yash Marathe | AI Systems Engineer & Full Stack Developer',
    template: '%s | Yash Marathe',
  },
  description: 'Official portfolio of Yash Marathe — AI Systems Engineer, Full Stack Developer, and Open Source Contributor. Building intelligent neural systems, distributed scalable architectures, and high-performance web applications.',
  keywords: [
    'Yash Marathe',
    'Yash Ramesh Marathe',
    'AI Systems Engineer',
    'Full Stack Developer',
    'Software Engineer',
    'Machine Learning Engineer',
    'Next.js Developer',
    'Python Developer',
    'React',
    'TypeScript',
    'Deep Learning',
    'Distributed Systems',
    'Cloud Architecture',
    'GSSoC Contributor',
    'CodeAlpha Intern',
    'Portfolio',
    'High Performance Computing'
  ],
  authors: [{ name: 'Yash Marathe', url: 'https://github.com/Yash-Marathe91' }],
  creator: 'Yash Marathe',
  publisher: 'Yash Marathe',
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: [
      { url: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  openGraph: {
    title: 'Yash Marathe | AI Systems Engineer & Full Stack Developer',
    description: 'Explore the high-performance engineering portfolio of Yash Marathe. Scalable architectures, AI systems, and interactive tech credentials.',
    url: siteUrl,
    siteName: 'Yash Marathe Portfolio',
    images: [
      {
        url: '/yash-monogram.png',
        width: 1200,
        height: 630,
        alt: 'Yash Marathe - AI Systems Engineer & Full Stack Developer',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Yash Marathe | AI Systems Engineer & Full Stack Developer',
    description: 'Explore the high-performance engineering portfolio of Yash Marathe. Scalable architectures, AI systems, and interactive tech credentials.',
    images: ['/yash-monogram.png'],
    creator: '@yashmarathe',
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${siteUrl}/#person`,
      "name": "Yash Marathe",
      "alternateName": "Yash Ramesh Marathe",
      "url": siteUrl,
      "image": `${siteUrl}/pic.png`,
      "jobTitle": "AI Systems Engineer & Full Stack Developer",
      "description": "AI Systems Engineer and Full Stack Developer specialized in scalable architectures, distributed platforms, machine learning, and modern full-stack web engineering.",
      "sameAs": [
        "https://github.com/Yash-Marathe91",
        "https://leetcode.com/u/yash_still_exists/",
        "https://www.kaggle.com/yashrameshmarathe",
        "https://discord.com/users/1090971198738931744",
        "https://gssoc.girlscript.org/profile/6991c419-a093-44d4-a60f-4f1973437599",
        "https://unstop.com/u/yashmar82114",
        "https://www.credly.com/users/yash-marathe.5e44828f",
        "https://devpost.com/yashmarathe4141",
        "https://learn.microsoft.com/en-us/users/YashMarathe-0997"
      ],
      "knowsAbout": [
        "Artificial Intelligence",
        "Machine Learning",
        "Full Stack Development",
        "Next.js",
        "React",
        "TypeScript",
        "Python",
        "PostgreSQL",
        "Docker",
        "Distributed Systems",
        "Cloud Architecture"
      ]
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      "url": siteUrl,
      "name": "Yash Marathe Portfolio",
      "description": "High-Performance Engineering Portfolio of Yash Marathe, featuring intelligent solutions, operational milestones, and technical certifications.",
      "publisher": {
        "@id": `${siteUrl}/#person`
      }
    }
  ]
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="dark antialiased"
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground selection:bg-primary-container overflow-x-hidden">
        <SmoothScroll>
          <Navbar />
          <CommandPalette />
          <AiAssistant />
          <SudoTerminal />
          {children}
        </SmoothScroll>
      </body>
    </html>
  );
}

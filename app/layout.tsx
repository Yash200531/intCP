import type { Metadata } from 'next';
import { Inter, Noto_Sans, Playfair_Display, Fragment_Mono } from 'next/font/google';
import { ThemeProvider } from '@/components/ThemeProvider';
import { ToastProvider } from '@/components/ToastProvider';
import Toast from '@/components/Toast';
import Navigation from '@/components/Navigation';
import RouteScrollManager from '@/components/RouteScrollManager';
import Footer from '@/components/Footer';
import CookieBanner from '@/components/CookieBanner';
import SiteChrome from '@/components/SiteChrome';
import './globals.css';
import './test1/arclight.css';
import { cn } from "@/lib/utils";

const playfairDisplayHeading = Playfair_Display({subsets:['latin'],variable:'--font-heading',preload:false,display:'swap'});

const notoSans = Noto_Sans({subsets:['latin'],variable:'--font-sans',preload:false,display:'swap'});

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '600', '700'],
  variable: '--font-text',
  display: 'swap',
});

const fragmentMono = Fragment_Mono({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-fragment',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'intCP — Coding Problems & Algorithm Walkthroughs',
  description:
    'Explore coding problems through step-by-step algorithm walkthroughs, multiple approaches, and interactive visualizations.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={cn("h-full", "antialiased", inter.variable, fragmentMono.variable, "font-sans", notoSans.variable, playfairDisplayHeading.variable)}>
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
        />
      </head>
      <body className={`${inter.className} min-h-full flex flex-col bg-background text-foreground`}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <ToastProvider>
            <SiteChrome>
              <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-white">
                Skip to content
              </a>
            </SiteChrome>
            <SiteChrome hideWhenErrorPage hideOnProblemSlugPaths hideOnExactPaths={["/", "/problems", "/manim", "/collections", "/yours", "/login", "/signup", "/forgot-password", "/reset-password", "/verify-email"]}>
              <Navigation />
            </SiteChrome>
            <RouteScrollManager />
            <main id="main-content" className="relative z-10 flex-1">{children}</main>
            <SiteChrome hideWhenErrorPage hideOnExactPaths={["/", "/problems", "/manim", "/collections", "/yours", "/login", "/signup", "/forgot-password", "/reset-password", "/verify-email"]}>
              <Footer />
            </SiteChrome>
            <Toast />
            <SiteChrome>
              <CookieBanner />
            </SiteChrome>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import NextTopLoader from "nextjs-toploader";
import { OrganisationProvider } from "@/contexts/organisation-context";
import { RealtimeProvider } from "@/contexts/realtime-context";
import { QueryProvider } from "@/components/generic/providers/query-provider";
import { ThemeProvider } from "@/components/generic/theme/theme-provider";
import { PostHogProvider } from "@/components/generic/providers/posthog-provider";
import { SplashScreen } from "@/components/global/splash-screen";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-poppins",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://leadio.in"
  ),
  title: {
    default: "Leadio — Restaurant Growth & Agency CRM",
    template: "%s | Leadio CRM",
  },
  description:
    "Leadio is the all-in-one CRM and growth pipeline for restaurant agencies. Streamline FSSAI licensing, Swiggy & Zomato onboarding, menu engineering, and repeat client deals.",
  keywords: [
    "Leadio",
    "Leadio CRM",
    "Restaurant CRM",
    "Restaurant Agency",
    "Swiggy Onboarding",
    "Zomato Onboarding",
    "FSSAI Food License",
    "Menu Engineering",
    "Food Business CRM",
  ],
  authors: [{ name: "Leadio Team" }],
  creator: "Leadio",
  publisher: "Leadio",
  applicationName: "Leadio CRM",
  icons: {
    icon: [
      { url: "/logo.png", type: "image/png" },
      { url: "/icon.png", type: "image/png" },
    ],
    shortcut: ["/logo.png"],
    apple: [{ url: "/logo.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "Leadio — Restaurant Growth & Agency CRM",
    description:
      "All-in-one CRM for restaurant agencies managing FSSAI, Swiggy & Zomato onboarding, and revenue growth.",
    siteName: "Leadio CRM",
    images: [
      {
        url: "/logo.png",
        width: 1600,
        height: 1600,
        alt: "Leadio Logo",
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Leadio — Restaurant Growth & Agency CRM",
    description:
      "All-in-one CRM for restaurant agencies managing FSSAI, Swiggy & Zomato onboarding, and revenue growth.",
    images: ["/logo.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={poppins.variable} suppressHydrationWarning>
      <head>
        <script
          id="leadio-theme-init"
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('leadio_theme');if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className={`${poppins.className} font-sans antialiased`} suppressHydrationWarning>
        <NextTopLoader
          color="#ca614e"
          initialPosition={0.12}
          crawlSpeed={180}
          height={3}
          crawl
          showSpinner={false}
          easing="ease"
          speed={200}
          shadow="0 0 10px rgba(202,97,78,0.45),0 0 4px rgba(202,97,78,0.35)"
          zIndex={1600}
        />
        <SplashScreen />
        <QueryProvider>
          <ThemeProvider>
            <OrganisationProvider>
              <PostHogProvider>
                <RealtimeProvider>{children}</RealtimeProvider>
              </PostHogProvider>
            </OrganisationProvider>
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}

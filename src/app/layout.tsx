import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-poppins",
});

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

const clerkPublishableKey =
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
  "pk_test_ZXF1YWwtY295b3RlLTQ5ODAuY2xlcmsuYWNjb3VudHMuZGV2JA";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider publishableKey={clerkPublishableKey}>
      <html lang="en" className={poppins.variable} suppressHydrationWarning>
        <body className="antialiased" suppressHydrationWarning>{children}</body>
      </html>
    </ClerkProvider>
  );
}

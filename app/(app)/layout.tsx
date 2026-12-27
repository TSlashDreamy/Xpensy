import { Geist } from "next/font/google";
import { cookies } from "next/headers";
import { ThemeProvider } from "next-themes";
import { Suspense } from "react";

import PrivacyBoundary from "@/components/privacy/privacy-boundary";
import { TooltipProvider } from "@/components/ui/tooltip";
import HomepageStageSkeleton from "@/containers/homepage-stage/homepage-stage-skeleton";

import type { Metadata } from "next";

import "../globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000",
  ),
  title: "Xpensy | Your expense tracker",
  description:
    "The convenient way to track all your expenses in one place together.",
};

const geistSans = Geist({
  variable: "--font-sans",
  display: "swap",
  subsets: ["latin", "cyrillic"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Start the cookie lookup without awaiting so the static shell can render;
  // PrivacyBoundary resolves it inside the Suspense boundary below.
  const cookiePromise = cookies();

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.className} antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Suspense fallback={<HomepageStageSkeleton />}>
            <PrivacyBoundary cookiePromise={cookiePromise}>
              <TooltipProvider>{children}</TooltipProvider>
            </PrivacyBoundary>
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  );
}

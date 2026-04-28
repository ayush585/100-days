import type { Metadata } from "next";

import { ClerkProvider } from "@clerk/nextjs";

import { clerkAuthPaths } from "@/lib/clerk-paths";

import "./globals.css";

export const metadata: Metadata = {
  title: "ExtLaunch · 100-Day Challenge",
  description: "Ideas vault, workflow, and attendance for the Chrome extension sprint.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <ClerkProvider
          signInUrl={clerkAuthPaths.signIn}
          signUpUrl={clerkAuthPaths.signUp}
          signInFallbackRedirectUrl={clerkAuthPaths.fallbackAfterSignIn}
          signUpFallbackRedirectUrl={clerkAuthPaths.fallbackAfterSignIn}
          afterSignOutUrl={clerkAuthPaths.afterSignOut}
        >
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}

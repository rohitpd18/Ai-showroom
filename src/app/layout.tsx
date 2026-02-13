import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "@/styles/nprogress.css";
import QueryProvider from "@/components/providers/QueryProvider";
import { Toaster } from "@/components/ui/toaster";
import { NavigationProgressProvider } from "@/components/layout/NavigationProgressProvider";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "AI Showroom",
  description: "AI-powered service booking and slot management for car showrooms",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <QueryProvider>
          <NavigationProgressProvider />
          {children}
          <Toaster />
        </QueryProvider>
      </body>
    </html>
  );
}

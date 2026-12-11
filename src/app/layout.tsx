import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Football Game Manager",
  description:
    "Manage your football team calendar, matchday attendance polls, results, goals, assists, and squad stats.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="corporate" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-base-200 text-base-content">
        {children}
      </body>
    </html>
  );
}

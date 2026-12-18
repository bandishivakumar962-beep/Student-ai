import type { Metadata } from 'next';
import { AppProviders } from '@/components/providers';
import './globals.css';

export const metadata: Metadata = {
  title: "Student's AI — Shivvvv College of Engineering",
  description:
    "Student's AI for Shivvvv College of Engineering: intelligent academic portal, AI student support, attendance, timetable, placements, library, and campus services.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}

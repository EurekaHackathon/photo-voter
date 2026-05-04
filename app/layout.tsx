import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { sql } from "@/lib/db";
import { getCurrentUserId } from "@/lib/session";
import HeaderUser from "@/components/HeaderUser";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Eureka Photos",
  description: "Vote on hackathon photos and videos",
};

async function currentUserName(): Promise<string | null> {
  const id = await getCurrentUserId();
  if (!id) return null;
  const rows = await sql<{ name: string }[]>`SELECT name FROM users WHERE id = ${id} LIMIT 1`;
  return rows[0]?.name ?? null;
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const name = await currentUserName();
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-neutral-950 text-neutral-100">
        <header className="flex items-center justify-between px-6 py-3 border-b border-neutral-800">
          <Link href="/" className="font-semibold tracking-tight">Eureka Photos</Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/vote" className="hover:underline">Vote</Link>
            <Link href="/results" className="hover:underline">Results</Link>
            <Link href="/admin" className="hover:underline">Admin</Link>
            <HeaderUser name={name} />
          </nav>
        </header>
        <main className="flex-1 flex flex-col">{children}</main>
      </body>
    </html>
  );
}

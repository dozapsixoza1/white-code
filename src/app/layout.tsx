import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "WHITE CODE — Fullstack Academy", description: "Learn to build the future. Fullstack development education by WHITE CODE." };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
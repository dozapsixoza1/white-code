import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
export const metadata:Metadata={title:"WHITE CODE — Telegram Academy",description:"A self-paced fullstack development academy inside Telegram."};
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body><Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive"/>{children}</body></html>; }
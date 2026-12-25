import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "../context/AuthContext.js";
import { ToastProvider, ToasterWithBridge } from "../components/Toaster.js";

const instrumentSerif = Instrument_Serif({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

export const metadata = {
  title: "Fluent — AI Interview Intelligence",
  description:
    "Practice with an AI that thinks like a senior interviewer. Adaptive questions, live feedback, deep analytics — engineered for candidates who are serious about landing the role.",
  keywords:
    "Fluent, AI Interview, Mock Interview, Interview Coaching, Coding Interview, Resume Analysis, Technical Interview, Career Prep",
  openGraph: {
    title: "Fluent — AI Interview Intelligence",
    description:
      "Practice with an AI that thinks like a senior interviewer. Adaptive questions, live feedback, deep analytics.",
    url: process.env.NEXT_PUBLIC_SITE_URL || undefined,
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Fluent — AI Interview Intelligence",
    description: "Practice with an AI that thinks like a senior interviewer.",
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${instrumentSerif.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <head />
      <body className="font-body bg-linen text-navy antialiased min-h-screen">
        <AuthProvider>
          <ToastProvider>
            <ToasterWithBridge />
            {children}
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

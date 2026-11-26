import type { Metadata } from "next";
import { Anek_Devanagari, Noto_Serif_Devanagari } from "next/font/google";
import "./globals.css";

const anekDevanagari = Anek_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: "variable",
  axes: ["wdth"],
  display: "swap",
  variable: "--font-anek",
});

const notoSerifDevanagari = Noto_Serif_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: "variable",
  display: "swap",
  variable: "--font-noto-serif",
});

export const metadata: Metadata = {
  title: "मंडी मित्र | Mandi Mitra",
  description:
    "मालवा के किसानों के लिए भाड़ा घटाकर आज के सबसे बेहतर मंडी भाव की सूची और अनुमान पर्ची।",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="hi"
      className={`${anekDevanagari.variable} ${notoSerifDevanagari.variable} min-h-full`}
    >
      <body className="min-h-screen bg-khet text-ink font-sans antialiased">
        {children}
      </body>
    </html>
  );
}

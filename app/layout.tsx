import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Noto_Serif_Devanagari } from "next/font/google";
import { SwRegister } from "@/components/SwRegister";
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
  icons: {
    icon: "/icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "मंडी मित्र",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#123D2E",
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
        <SwRegister />
        {children}
      </body>
    </html>
  );
}

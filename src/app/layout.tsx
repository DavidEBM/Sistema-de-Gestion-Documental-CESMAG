import type { Metadata } from "next";
import { FeedbackProvider } from "@/components/feedback/FeedbackProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIGED - Gestión Documental",
  description: "Sistema Institucional de Gestión Documental",
  icons: {
    icon: "/logo/logo_color_unicesmag.png",
    shortcut: "/logo/logo_color_unicesmag.png",
    apple: "/logo/logo_color_unicesmag.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" data-scroll-behavior="smooth" className="h-full antialiased">
      <body className="min-h-full flex flex-col"><FeedbackProvider>{children}</FeedbackProvider></body>
    </html>
  );
}

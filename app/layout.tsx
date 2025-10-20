import type React from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"
import { LayoutWrapper } from "@/components/layout-wrapper"
import { Toaster } from "@/components/ui/sonner"

const _geist = Geist({ subsets: ["latin"] })
const _geistMono = Geist_Mono({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "SupraToner - Sistema de Gerenciamento de Suprimentos",
  description: "Sistema de gerenciamento de suprimentos de impressão",
  generator: "v0.app",
}

if (typeof window === "undefined") {
  import("@/lib/db").then(({ runMigrations }) => {
    runMigrations()
  })
  
  // Iniciar serviço de notificações automáticas
  import("@/lib/notification-service").then(({ startNotificationService }) => {
    startNotificationService(60) // Verificar a cada 60 minutos
  })
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR">
      <body className={`font-sans antialiased`}>
        <LayoutWrapper>
          {children}
        </LayoutWrapper>
        <Toaster />
        <Analytics />
      </body>
    </html>
  )
}

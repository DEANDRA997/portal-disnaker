import type { Metadata } from 'next'
import './globals.css'
import { Analytics } from "@vercel/analytics/next"

export const metadata: Metadata = {
  title: 'Disnaker Satu Mimpi',
  description: 'Portal logistik Pemerintah Kota Satu Mimpi',
  icons: { icon: '/kota.webp' },
}
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="id">
    <body>
      {children}
        <Analytics />
    </body>
</html>
}

import type { Metadata, Viewport } from 'next';
import {
  Amiri,
  Amiri_Quran,
  Aref_Ruqaa,
  Galada,
  Hind_Siliguri,
  Noto_Serif_Bengali,
  Plus_Jakarta_Sans,
  Reem_Kufi,
} from 'next/font/google';
import './globals.css';

const hindSiliguri = Hind_Siliguri({
  weight: ['400', '500', '600', '700'],
  subsets: ['bengali', 'latin'],
  variable: '--font-hind-siliguri',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const notoSerifBengali = Noto_Serif_Bengali({
  weight: ['500', '600', '700'],
  subsets: ['bengali', 'latin'],
  variable: '--font-noto-serif-bn',
  display: 'swap',
});

const arefRuqaa = Aref_Ruqaa({
  weight: ['400', '700'],
  subsets: ['arabic', 'latin'],
  variable: '--font-aref-ruqaa',
  display: 'swap',
});

const amiri = Amiri({
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  subsets: ['arabic', 'latin'],
  variable: '--font-amiri',
  display: 'swap',
});

const amiriQuran = Amiri_Quran({
  weight: '400',
  subsets: ['arabic', 'latin'],
  variable: '--font-amiri-quran',
  display: 'swap',
});

const galada = Galada({
  weight: '400',
  subsets: ['bengali', 'latin'],
  variable: '--font-galada',
  display: 'swap',
});

const reemKufi = Reem_Kufi({
  weight: ['500', '600', '700'],
  subsets: ['arabic', 'latin'],
  variable: '--font-reem-kufi',
  display: 'swap',
});

const fontVars = [
  hindSiliguri.variable,
  plusJakartaSans.variable,
  notoSerifBengali.variable,
  arefRuqaa.variable,
  amiri.variable,
  amiriQuran.variable,
  galada.variable,
  reemKufi.variable,
].join(' ');

export const metadata: Metadata = {
  title: 'Qadr (ক্বদর)',
  description:
    'Qadr (ক্বদর) — Islamic Salah & Qada Tracker, 30-Para & 114-Surah Quran Reader, Tasbih, Masnoon Duas, Hijri Calendar & Fasting Tracker.',
  icons: {
    icon: '/images/app-logo.jpg',
    apple: '/images/app-logo.jpg',
  },
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#091b32',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="bn"
      className={`dark ${fontVars}`}
      data-app-theme="cosmic"
      suppressHydrationWarning
    >
      <body className="antialiased selection:bg-emerald-500/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}

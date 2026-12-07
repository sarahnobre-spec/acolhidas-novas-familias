import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

export const metadata: Metadata = {
  title: 'Acolhida Família | Colégio Saber Viver',
  description:
    'Reserve o melhor horário para o atendimento individualizado da sua família na escola.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${jakarta.className} bg-[#F8FAFC] text-slate-800 antialiased`}>
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Puertos de montaña en bici',
  description:
    'Puertos de montaña que hemos subido. Desnivel, dificultad y rutas que los incluyen.',
  alternates: { canonical: '/puertos' },
  openGraph: {
    url: '/puertos',
    title: 'Puertos de montaña en bici | BALAK RIDE',
    description:
      'Puertos de montaña que hemos subido. Desnivel, dificultad y rutas que los incluyen.',
  },
};

export default function PuertosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

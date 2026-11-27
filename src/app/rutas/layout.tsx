import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Rutas de ciclismo en España',
  description:
    'Rutas de ciclismo de carretera y gravel en España: Madrid, Sierra Norte, Pirineo y más. Distancia, desnivel, mapa, GPX y paradas de café.',
  alternates: { canonical: '/rutas' },
  openGraph: {
    url: '/rutas',
    title: 'Rutas de ciclismo en España | BALAK RIDE',
    description:
      'Rutas de ciclismo de carretera y gravel en España: Madrid, Sierra Norte, Pirineo y más. Distancia, desnivel, mapa, GPX y paradas de café.',
  },
};

export default function RutasLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

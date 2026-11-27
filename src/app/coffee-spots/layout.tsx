import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cafés para ciclistas',
  description:
    'Paradas de café en ruta. Los mejores sitios para reponer fuerzas durante tus salidas en bici.',
  alternates: { canonical: '/coffee-spots' },
  openGraph: {
    url: '/coffee-spots',
    title: 'Cafés para ciclistas | BALAK RIDE',
    description:
      'Paradas de café en ruta. Los mejores sitios para reponer fuerzas durante tus salidas en bici.',
  },
};

export default function CoffeeSpotsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

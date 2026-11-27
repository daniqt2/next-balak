import type { Metadata } from 'next';
import HomeHero from '@/components/heroes/HomeHero';
import HomeScrollRoot from '@/components/home/HomeScrollRoot';
import HomeScrollIntro from '@/components/sections/HomeScrollIntro';
import HomeGpxTeaser from '@/components/sections/HomeGpxTeaser';
import HomeBalak from '@/components/sections/HomeBalak';
import HomeScrollAbout from '@/components/sections/HomeScrollAbout';
import {
  HOME_DESCRIPTION,
  HOME_KNOWS_ABOUT,
  HOME_TITLE,
  homeJsonLd,
  serializeJsonLd,
} from '@/lib/structured-data';

export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  keywords: HOME_KNOWS_ABOUT,
  alternates: { canonical: '/' },
  openGraph: {
    url: '/',
    title: 'BALAK RIDE',
    description: HOME_DESCRIPTION,
  },
};

export default function Home() {
  return (
    <HomeScrollRoot>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(homeJsonLd()) }}
      />
      <div className="home-page-root min-h-screen bg-charcoal-900" data-page="home">
        <div className="home-snap-section min-h-screen">
          <HomeHero />
        </div>
        <div id="intro" className="home-snap-section min-h-screen bg-charcoal-900 section-texture">
          <HomeScrollIntro />
        </div>
        <div id="balak" className="home-snap-section min-h-screen bg-charcoal-900 section-texture">
          <HomeBalak />
        </div>
        <div id="about" className="home-snap-section min-h-screen bg-charcoal-900 section-texture">
          <HomeScrollAbout />
        </div>
        <div id="gpx" className="home-snap-section min-h-screen bg-charcoal-900 section-texture">
          <HomeGpxTeaser />
        </div>
      </div>
    </HomeScrollRoot>
  );
}

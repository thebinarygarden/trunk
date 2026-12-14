import Image from 'next/image';
import { Button } from '@binarygarden/flora/form';
import { Feature, ShotStack } from '@binarygarden/flora/marketing';
import { Card } from '@binarygarden/flora/ui';
import { IconGithub } from '@binarygarden/flora/icons';
import { DesktopDownloads } from '@/components/product/desktop-downloads';
import { ProductPage, ProductSection } from '@/components/product/product-page';
import { getI18n, type Locale } from '@/lib/i18n';
import { torta } from '@/products/torta/meta';
import en from '@/products/torta/copy.en.json';
import es from '@/products/torta/copy.es.json';

// Typed against English, so a key missing from copy.es.json fails the build.
const copy: Record<Locale, typeof en> = { en, es };

const repo = 'https://github.com/thebinarygarden/torta';

// The release workflow names every installer the same way each release, so
// /latest/download always points at the newest one.
const download = (file: string) => `${repo}/releases/latest/download/${file}`;
const links = {
  macArm: download('torta-mac-arm64.dmg'),
  macIntel: download('torta-mac-x64.dmg'),
  windows: download('torta-windows.exe'),
  linux: download('torta-linux.AppImage'),
};

// Screenshots live in public/torta as <file>-light.png and <file>-dark.png.
const tablet = { width: 2360, height: 1640 };
const tall = { width: 2560, height: 2140 };
const files = {
  order: { file: 'order-cart', ...tablet },
  kitchen: { file: 'kitchen', width: 2360, height: 1420 },
  server: { file: 'devices', width: 2560, height: 1600 },
  sales: { file: 'sales', ...tall },
  inventory: { file: 'inventory', ...tall },
};

export async function TortaPage() {
  const { locale, t } = await getI18n();
  const c = copy[locale];
  // One row of the tour: its words, and its screenshots from back to front.
  const feature = (
    point: keyof typeof c.features.tour,
    names: (keyof typeof files)[],
    mediaSide?: 'left'
  ) => (
    <Feature
      title={c.features.tour[point].title}
      subtitle={c.features.tour[point].body}
      points={c.features.tour[point].list}
      mediaSide={mediaSide}
      media={
        <ShotStack
          imageAs={Image}
          labels={t.flora.shots}
          shots={names.map((name) => {
            const { file, ...size } = files[name];
            return {
              ...c.features.shots[name],
              ...size,
              src: {
                light: `/torta/${file}-light.png`,
                dark: `/torta/${file}-dark.png`,
              },
            };
          })}
        />
      }
    />
  );
  return (
    <ProductPage
      product={torta}
      title={c.title}
      actions={
        <>
          <DesktopDownloads
            links={links}
            releases={`${repo}/releases/latest`}
            t={t.product}
          />
          <Button
            size="lg"
            variant="secondary"
            href={repo}
            iconLeft={<IconGithub size={16} />}
          >
            {t.product.source}
          </Button>
        </>
      }
    >
      <ProductSection title={c.features.title}>
        <div className="tour">
          {feature('orders', ['kitchen', 'order'])}
          {feature('books', ['sales', 'inventory'], 'left')}
          {feature('server', ['server'])}
          <div className="tour-cards">
            {c.features.items.map((f) => (
              <Card key={f.title} title={f.title} description={f.body} />
            ))}
          </div>
        </div>
      </ProductSection>
    </ProductPage>
  );
}

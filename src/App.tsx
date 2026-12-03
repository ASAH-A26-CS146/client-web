import React from 'react';
import { CanvasWorkspace } from './components/canvas/CanvasWorkspace';
import { LayerManagerPanel } from './components/canvas/LayerManagerPanel';
import { ChatBotView } from './components/chatbot/ChatBotView';
import { HomeView } from './components/home/HomeView';
import { KatalogView } from './components/katalog/KatalogView';
import { ProductDetailModal } from './components/katalog/ProductDetailModal';
import { AssetCatalogMenu } from './components/layout/AssetCatalogMenu';
import { TopNavbar } from './components/layout/TopNavbar';
import { BottomNavbar } from './components/navigation/BottomNavbar';
import { AiPricePredictionModal } from './components/order/AiPricePredictionModal';
import { WorkshopView } from './components/workshop/WorkshopView';
import { CanvasProvider, useCanvasContext } from './context/CanvasContext';

const MainAppShell: React.FC = () => {
  const {
    activeRoute,
    selectedKatalogProduct,
    setSelectedKatalogProduct,
  } = useCanvasContext();
  const isBloomCraftActive = activeRoute === 'bloomcraft';

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden flex flex-col bg-background text-foreground bg-[radial-gradient(ellipse_at_top_left,_rgba(236,72,153,0.06)_0%,_transparent_60%),radial-gradient(ellipse_at_bottom_right,_rgba(124,58,237,0.05)_0%,_transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top_left,_rgba(244,114,182,0.07)_0%,_transparent_60%),radial-gradient(ellipse_at_bottom_right,_rgba(155,107,255,0.07)_0%,_transparent_60%)]">
      {/* Ultra-faint vignetted hairline grid pattern for non-canvas pages (starts below header) */}
      {!isBloomCraftActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-14 sm:top-16 bottom-0 z-0 opacity-[0.03] dark:opacity-[0.025]"
          style={{
            backgroundImage:
              'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
            backgroundSize: '32px 32px',
            maskImage:
              'radial-gradient(ellipse 75% 65% at 50% 45%, black 20%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 75% 65% at 50% 45%, black 20%, transparent 100%)',
          }}
        />
      )}

      {/* Top Header: Active Page Title (Mobile/Portrait) OR Brand + Inline Nav (Desktop/Landscape) + Theme & Actions */}
      <TopNavbar />

      {/* 1. Beranda Welcome & Overview View (Default Route) */}
      {activeRoute === 'home' && (
        <main className="flex-1 flex flex-col overflow-hidden relative z-10 min-h-0">
          <HomeView />
        </main>
      )}

      {/* 2. BloomCraft Interactive Floral Canvas View
          Kept mounted via CSS display toggle so canvas state, objects, & history never reset */}
      <main
        aria-hidden={!isBloomCraftActive}
        className={`flex-1 flex-col tablet-landscape:flex-row overflow-hidden relative z-10 min-h-0 ${
          isBloomCraftActive ? 'flex' : 'hidden'
        }`}
      >
        {/* Interactive Floral Canvas Area (1:1 tight fit on mobile/portrait; full flex workspace on desktop/landscape) */}
        <div className="order-1 tablet-landscape:order-2 shrink-0 px-3 pt-1 pb-2 flex items-center justify-center tablet-landscape:flex-1 tablet-landscape:min-w-0 tablet-landscape:min-h-0 tablet-landscape:h-full tablet-landscape:p-0 relative overflow-hidden touch-none">
          <div className="aspect-square w-full max-w-[min(100%,48dvh)] sm:max-w-[min(100%,52dvh)] mx-auto tablet-landscape:aspect-auto tablet-landscape:max-w-none tablet-landscape:w-full tablet-landscape:h-full flex relative overflow-hidden rounded-lg tablet-landscape:rounded-none">
            <CanvasWorkspace />
          </div>
        </div>

        {/* Always-Open Asset Catalog Menu (Fills remaining vertical space below 1:1 canvas in Portrait; Left Sidebar in Landscape/Desktop) */}
        <div className="order-2 flex-1 min-h-0 flex flex-col overflow-hidden tablet-landscape:order-1 tablet-landscape:flex-none tablet-landscape:shrink-0 tablet-landscape:h-full">
          <AssetCatalogMenu />
        </div>

        {/* Responsive Layer Manager Panel (Compact Bottom Overlay in Portrait, Right Sidebar in Landscape/Desktop) */}
        <div className="order-3 shrink-0">
          <LayerManagerPanel />
        </div>
      </main>

      {/* 3. Katalog Ready-to-Order Products View */}
      {activeRoute === 'katalog' && (
        <main className="flex-1 flex flex-col overflow-hidden relative z-10 min-h-0">
          <KatalogView />
        </main>
      )}

      {/* 4. ChatBot AI Consultation View */}
      {activeRoute === 'chatbot' && (
        <main className="flex-1 flex flex-col overflow-hidden relative z-10 min-h-0">
          <ChatBotView />
        </main>
      )}

      {/* 5. Workshop Floral Arrangement Schedule & Registration View */}
      {activeRoute === 'workshop' && (
        <main className="flex-1 flex flex-col overflow-hidden relative z-10 min-h-0">
          <WorkshopView />
        </main>
      )}

      {/* Bottom Navigation Bar (Mobile & Tablet Portrait; hidden on Desktop & Tablet Landscape) */}
      <BottomNavbar />

      {/* Reusable Product Detail Modal (Opened from KatalogView or ChatBot Contextual Recommendations) */}
      <ProductDetailModal
        product={selectedKatalogProduct}
        onClose={() => setSelectedKatalogProduct(null)}
      />

      {/* AI Price Prediction & Direct WhatsApp Order Modal */}
      <AiPricePredictionModal />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <CanvasProvider>
      <MainAppShell />
    </CanvasProvider>
  );
};

export default App;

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
    <div className="relative h-[100dvh] w-screen overflow-hidden flex flex-col bg-[#f7f1e7] text-[#26221e] selection:bg-[#dfb3b8]/40 selection:text-[#26221e]">
      {/* Tekstur garis sketsa lembut ala kertas kriya di luar kanvas */}
      {!isBloomCraftActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-14 sm:top-16 bottom-0 z-0 opacity-[0.045]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #5e735c 1px, transparent 1px), linear-gradient(to bottom, #c98b93 1px, transparent 1px)',
            backgroundSize: '36px 36px',
            maskImage:
              'radial-gradient(ellipse 80% 70% at 50% 45%, black 25%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 80% 70% at 50% 45%, black 25%, transparent 100%)',
          }}
        />
      )}

      {/* Top Header */}
      <TopNavbar />

      {/* 1. Beranda */}
      {activeRoute === 'home' && (
        <main className="flex-1 flex flex-col overflow-hidden relative z-10 min-h-0">
          <HomeView />
        </main>
      )}

      {/* 2. 2D Custom Bouquet Builder (tetap terpasang agar state & objek tidak reset) */}
      <main
        aria-hidden={!isBloomCraftActive}
        className={`flex-1 flex-col tablet-landscape:flex-row overflow-hidden relative z-10 min-h-0 ${
          isBloomCraftActive ? 'flex' : 'hidden'
        }`}
      >
        <div className="order-1 tablet-landscape:order-2 shrink-0 px-3 pt-1 pb-2 flex items-center justify-center tablet-landscape:flex-1 tablet-landscape:min-w-0 tablet-landscape:min-h-0 tablet-landscape:h-full tablet-landscape:p-0 relative overflow-hidden touch-none">
          <div className="aspect-square w-full max-w-[min(100%,48dvh)] sm:max-w-[min(100%,52dvh)] mx-auto tablet-landscape:aspect-auto tablet-landscape:max-w-none tablet-landscape:w-full tablet-landscape:h-full flex relative overflow-hidden rounded-[6px] tablet-landscape:rounded-none">
            <CanvasWorkspace />
          </div>
        </div>

        <div className="order-2 flex-1 min-h-0 flex flex-col overflow-hidden tablet-landscape:order-1 tablet-landscape:flex-none tablet-landscape:shrink-0 tablet-landscape:h-full">
          <AssetCatalogMenu />
        </div>

        <div className="order-3 shrink-0">
          <LayerManagerPanel />
        </div>
      </main>

      {/* 3. Katalog */}
      {activeRoute === 'katalog' && (
        <main className="flex-1 flex flex-col overflow-hidden relative z-10 min-h-0">
          <KatalogView />
        </main>
      )}

      {/* 4. AI Assistant */}
      {activeRoute === 'chatbot' && (
        <main className="flex-1 flex flex-col overflow-hidden relative z-10 min-h-0">
          <ChatBotView />
        </main>
      )}

      {/* 5. Workshop */}
      {activeRoute === 'workshop' && (
        <main className="flex-1 flex flex-col overflow-hidden relative z-10 min-h-0">
          <WorkshopView />
        </main>
      )}

      {/* Navigasi Bawah untuk HP / Tablet Portrait */}
      <BottomNavbar />

      {/* Modal Detail Produk */}
      <ProductDetailModal
        product={selectedKatalogProduct}
        onClose={() => setSelectedKatalogProduct(null)}
      />

      {/* Modal Estimasi Harga & Ringkasan Pesanan WhatsApp */}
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
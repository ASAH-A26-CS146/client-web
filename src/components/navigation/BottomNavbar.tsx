import React from 'react';
import { useCanvasContext } from '../../context/CanvasContext';
import { APP_MENU_ITEMS } from '../../data/navigationConfig';

export const BottomNavbar: React.FC = () => {
  const { activeRoute, setActiveRoute } = useCanvasContext();

  return (
    <nav
      aria-label="Navigasi utama"
      className="block desktop-landscape:hidden w-full shrink-0 px-2.5 pt-1 pb-[calc(0.4rem+env(safe-area-inset-bottom))] bg-transparent border-t-0 z-30 text-[#26221e]"
    >
      <div className="relative max-w-lg mx-auto h-12 px-2 rounded-[10px] border border-[#cbbba7] bg-[#fcf9f4] shadow-[0_-2px_10px_rgba(94,115,92,0.06),2px_3px_0px_#dfd4c3] flex items-center justify-between gap-1">
        {/* Selotip washi tape kecil di sudut kiri atas bilah */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1.5 left-4 h-2 w-8 -rotate-2 bg-[#dfb3b8]/70 border border-dashed border-[#c98b93]"
        />

        {APP_MENU_ITEMS.map((item, idx) => {
          const Icon = item.icon;
          const isActive = activeRoute === item.id;
          const tiltClass =
            idx % 2 === 0 ? '-rotate-1 hover:rotate-0' : 'rotate-1 hover:rotate-0';

          if (item.isCenterFeatured) {
            return (
              <div
                key={item.id}
                className="flex-1 h-full flex flex-col items-center justify-center gap-0.5"
              >
                <button
                  type="button"
                  onClick={() => setActiveRoute(item.id)}
                  aria-label={item.label}
                  title={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative w-12 h-9 rounded-[5px] rotate-1 hover:rotate-0 flex items-center justify-center border border-[#3f523e] bg-[#5e735c] text-[#fcf9f4] shadow-[2px_2px_0px_#c98b93] transition-all active:translate-y-[1px] cursor-pointer ${
                    isActive
                      ? 'ring-2 ring-offset-1 ring-offset-[#fcf9f4] ring-[#c98b93]'
                      : 'opacity-95 hover:opacity-100'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-1.5 right-1.5 h-1.5 w-5 -rotate-3 bg-[#dfb3b8]/85 border border-dashed border-[#c98b93]"
                  />
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                </button>
                <span
                  aria-hidden="true"
                  className={`block w-4 h-1 rounded-full transition-colors ${
                    isActive ? 'bg-[#c98b93]' : 'bg-transparent'
                  }`}
                />
              </div>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveRoute(item.id)}
              aria-label={item.label}
              title={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={`flex-1 h-full rounded-[5px] ${tiltClass} flex flex-col items-center justify-center gap-0.5 group transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#dfb3b8]/30 border border-dashed border-[#c98b93] shadow-[1px_2px_0px_#e2d6c5]'
                  : 'hover:bg-[#f4ece0] border border-transparent'
              }`}
            >
              <Icon
                className={`w-5 h-5 shrink-0 transition-colors ${
                  isActive
                    ? 'text-[#6e3f46]'
                    : 'text-[#5c5349] group-hover:text-[#26221e]'
                }`}
              />
              <span
                aria-hidden="true"
                className={`block w-3.5 h-1 rounded-full transition-colors ${
                  isActive ? 'bg-[#5e735c]' : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
};
import React from 'react';
import { useCanvasContext } from '../../context/CanvasContext';
import { APP_MENU_ITEMS } from '../../data/navigationConfig';

export const BottomNavbar: React.FC = () => {
  const { activeRoute, setActiveRoute } = useCanvasContext();

  return (
    <nav
      aria-label="Navigasi utama"
      className="block desktop-landscape:hidden w-full shrink-0 border-t border-border bg-card/95 backdrop-blur-sm px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] z-30"
    >
      <div className="flex items-center justify-between max-w-lg mx-auto h-10">
        {APP_MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeRoute === item.id;

          if (item.isCenterFeatured) {
            return (
              <div
                key={item.id}
                className="flex-1 h-10 flex flex-col items-center justify-center gap-1"
              >
                <button
                  type="button"
                  onClick={() => setActiveRoute(item.id)}
                  aria-label={item.label}
                  title={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  className="w-11 h-8 rounded-md flex items-center justify-center bg-[#ec4899] dark:bg-[#f472b6] text-white dark:text-[#180814] shadow-xs shadow-[#ec4899]/25 dark:shadow-[#f472b6]/20 ring-1 ring-inset ring-white/25 transition-transform active:scale-95"
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                </button>
                <span
                  aria-hidden="true"
                  className={`block w-4 h-0.5 rounded-md transition-colors ${
                    isActive
                      ? 'bg-[#ec4899] dark:bg-[#f472b6]'
                      : 'bg-transparent'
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
              className="flex-1 h-10 flex flex-col items-center justify-center gap-1 group"
            >
              <Icon
                className={`w-5 h-5 shrink-0 transition-colors ${
                  isActive
                    ? 'text-[#ec4899] dark:text-[#f472b6]'
                    : 'text-muted-foreground group-hover:text-foreground'
                }`}
              />
              <span
                aria-hidden="true"
                className={`block w-4 h-0.5 rounded-md transition-colors ${
                  isActive
                    ? 'bg-[#ec4899] dark:bg-[#f472b6]'
                    : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
};

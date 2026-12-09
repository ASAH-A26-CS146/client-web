import React from 'react';
import {
  ArrowRight,
  Flower2,
  HeartHandshake,
  MessageCircleHeart,
  Sparkles,
} from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';

const CLIENT_INTRO_STEPS = [
  {
    number: '1',
    title: 'Intip-Intip Dulu Koleksinya',
    description:
      'Masih cari inspirasi? Cek buket bunga kawat yang sudah jadi buat lihat gaya dan warnanya dulu.',
    buttonText: 'Lihat Koleksi',
    route: 'katalog' as const,
    icon: HeartHandshake,
  },
  {
    number: '2',
    title: 'Cerita aja Mau Buket Seperti Apa',
    description:
      'Bingung pilih warna atau jumlah tangkai buat wisuda, ulang tahun, atau kado? Ceritain aja ke asisten kami.',
    buttonText: 'Minta Saran',
    route: 'chatbot' as const,
    icon: Sparkles,
  },
  {
    number: '3',
    title: 'Coba Susun Sendiri Sesukamu',
    description:
      'Pilih bunga dan kertas pembungkusnya, geser-geser posisinya, lalu lihat perkiraan harganya sebelum pesan.',
    buttonText: 'Coba Susun Buket',
    route: 'bloomcraft' as const,
    icon: Flower2,
  },
  {
    number: '4',
    title: 'Simpan & Kirim ke WhatsApp',
    description:
      'Kalau sudah sreg sama hasilnya, simpan gambarnya atau langsung kirim rinciannya ke WhatsApp buat dipesan.',
    buttonText: 'Cek Perkiraan Harga',
    route: 'bloomcraft' as const,
    openEstimateModal: true,
    icon: MessageCircleHeart,
  },
];

export const HomeFeatureGuide: React.FC = () => {
  const { setActiveRoute, setIsPriceModalOpen } = useCanvasContext();

  return (
    <section
      aria-labelledby="client-welcome-guide-heading"
      className="w-full max-w-5xl mx-auto text-[#26221e]"
    >
      <div className="relative rounded-2xl border border-[#dfd5c7] bg-[#fcf9f4] p-5 sm:p-8 shadow-[0_6px_24px_-12px_rgba(38,34,30,0.12)]">
        {/* Potongan selotip kecil di atas kartu */}
        <span
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute -top-2 left-8 h-2.5 w-11 -rotate-2 border border-dashed border-[#c98b93] bg-[#dfb3b8]/70"
        />

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-dashed border-[#dfd5c7]">
          <div>
            <span className="font-hand text-xl text-[#5e735c] leading-none block">
              baru pertama kali ke sini? kenalan dulu yuk
            </span>
            <h2
              id="client-welcome-guide-heading"
              className="font-display text-lg sm:text-2xl font-semibold text-[#26221e] mt-0.5"
            >
              Bisa Ngapain Aja di Sini?
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#5c5349] max-w-md leading-relaxed">
            Nggak perlu bingung—kamu bisa lihat-lihat dulu, minta saran, atau langsung
            nyusun buket sendiri sampai siap dipesan.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
          {CLIENT_INTRO_STEPS.map((stepItem, idx) => {
            const Icon = stepItem.icon;
            const tiltClass =
              idx % 2 === 0
                ? '-rotate-[0.4deg] hover:rotate-0'
                : 'rotate-[0.4deg] hover:rotate-0';

            return (
              <div
                key={stepItem.number}
                className={`flex flex-col justify-between rounded-xl border border-[#dfd5c7] bg-[#f7f1e7] p-4 shadow-[2px_3px_0px_#e2d6c5] hover:border-[#c98b93] transition-all ${tiltClass}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full border border-[#3f523e] bg-[#5e735c] text-[#fcf9f4] text-xs font-semibold">
                      {stepItem.number}
                    </span>
                    <span className="w-8 h-8 rounded-lg border border-[#dfd5c7] bg-[#fcf9f4] flex items-center justify-center text-[#8c5a60]">
                      <Icon className="w-4 h-4" />
                    </span>
                  </div>

                  <h3 className="font-display text-base font-semibold text-[#26221e] leading-snug">
                    {stepItem.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5c5349] mt-1.5 leading-relaxed">
                    {stepItem.description}
                  </p>
                </div>

                <div className="mt-4 pt-2.5 border-t border-dashed border-[#dfd5c7]">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveRoute(stepItem.route);
                      if (stepItem.openEstimateModal) {
                        setIsPriceModalOpen(true);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#3f523e] hover:text-[#9c5a63] transition-colors cursor-pointer"
                  >
                    <span>{stepItem.buttonText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
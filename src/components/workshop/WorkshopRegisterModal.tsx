import React, { useEffect, useState } from 'react';
import { Calendar, Flower2, MapPin, MessageCircle, Minus, Plus, Send } from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';
import type { WorkshopSession } from '../../types/canvas.types';
import {
  buildWorkshopWhatsAppUrl,
  formatRupiah,
} from '../../utils/pricePredictor';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';

interface WorkshopRegisterModalProps {
  session: WorkshopSession | null;
  onClose: () => void;
}

export const WorkshopRegisterModal: React.FC<WorkshopRegisterModalProps> = ({
  session,
  onClose,
}) => {
  const { storeSettings } = useCanvasContext();
  const [participantName, setParticipantName] = useState<string>('');
  const [participantCount, setParticipantCount] = useState<number>(1);
  const [notes, setNotes] = useState<string>('');
  const [isBannerError, setIsBannerError] = useState<boolean>(false);

  useEffect(() => {
    if (session) {
      setParticipantCount(1);
      setIsBannerError(false);
    }
  }, [session]);

  if (!session) return null;

  const totalFee = session.price * participantCount;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!participantName.trim()) return;

    const waUrl = buildWorkshopWhatsAppUrl({
      session,
      participantName,
      participantCount,
      notes,
      whatsappNumber: storeSettings?.storeProfile.whatsappNumber,
    });
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <Dialog open={Boolean(session)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="sm:max-w-lg p-0 rounded-[18px] border border-[#cbbba7] bg-[#f7f1e7] text-[#26221e] shadow-[0_12px_30px_rgba(94,115,92,0.16),4px_5px_0px_#dfd4c3]"
      >
        <DialogHeader className="border-b border-dashed border-[#cbbba7] bg-[#fcf9f4] px-5 py-4 rounded-t-[18px]">
          <DialogTitle className="font-display text-lg font-semibold text-[#26221e]">
            Pendaftaran Workshop
          </DialogTitle>
          <DialogDescription className="font-hand text-base text-[#5e735c] truncate">
            {session.title}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 min-h-0 flex-col"
        >
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4">
            {/* Ringkasan Kelas Bergaya Lembar Kertas */}
            <div className="p-4 rounded-[14px] bg-[#fcf9f4] border border-[#cbbba7] shadow-[2px_3px_0px_#e2d6c5] space-y-3">
              <div className="aspect-[16/9] w-full rounded-[10px] border border-[#e5dccf] bg-[#f3eadc] overflow-hidden">
                {session.bannerImageUrl && !isBannerError ? (
                  <img
                    src={session.bannerImageUrl}
                    alt={session.title}
                    loading="lazy"
                    onError={() => setIsBannerError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#5e735c]">
                    <Flower2 className="w-8 h-8" />
                  </div>
                )}
              </div>

              <div className="font-display font-semibold text-sm text-[#26221e]">
                {session.title}
              </div>

              <div className="space-y-1.5 text-xs text-[#5c5349]">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#5e735c] shrink-0" />
                  <span>
                    {session.dateLabel}, {session.timeLabel}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#8c5a60] shrink-0" />
                  <span>{session.location}</span>
                </div>
              </div>

              <div className="pt-2.5 border-t border-dashed border-[#dfd5c7]">
                <div className="text-xs font-semibold text-[#3f523e] mb-1.5">
                  Fasilitas yang didapat:
                </div>
                <ul className="space-y-1 text-xs text-[#5c5349] list-disc list-inside">
                  {session.includes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Form Peserta */}
            <div className="space-y-3.5">
              <div>
                <label
                  htmlFor="ws-participant-name"
                  className="block text-xs font-semibold text-[#26221e] mb-1"
                >
                  Nama lengkap peserta
                </label>
                <Input
                  id="ws-participant-name"
                  type="text"
                  required
                  value={participantName}
                  onChange={(e) => setParticipantName(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder="Masukkan nama lengkap Anda"
                  className="rounded-[10px] border-[#cbbba7] bg-[#fcf9f4] text-[#26221e] placeholder:text-[#85786b] text-[14px]"
                />
              </div>

              {/* Stepper Jumlah Peserta */}
              <div className="p-3.5 rounded-[14px] border border-[#cbbba7] bg-[#fcf9f4] flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#26221e]">
                    Jumlah peserta
                  </div>
                  <div className="text-xs text-[#5c5349] mt-0.5 tabular-nums">
                    {formatRupiah(session.price)} / orang
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setParticipantCount((prev) => Math.max(1, prev - 1))
                    }
                    disabled={participantCount <= 1}
                    aria-label="Kurangi jumlah peserta"
                    className="h-9 w-9 rounded-full border border-[#cbbba7] bg-[#f7f1e7] hover:bg-[#efe6d8] text-[#26221e] inline-flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center font-semibold text-sm text-[#26221e] tabular-nums">
                    {participantCount}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setParticipantCount((prev) => Math.min(10, prev + 1))
                    }
                    aria-label="Tambah jumlah peserta"
                    className="h-9 w-9 rounded-full border border-[#cbbba7] bg-[#f7f1e7] hover:bg-[#efe6d8] text-[#26221e] inline-flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="ws-notes"
                  className="block text-xs font-semibold text-[#26221e] mb-1"
                >
                  Catatan tambahan{' '}
                  <span className="font-normal text-[#786c60]">(opsional)</span>
                </label>
                <Textarea
                  id="ws-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder="Contoh: Pemula belum pernah merangkai"
                  className="rounded-[10px] border-[#cbbba7] bg-[#fcf9f4] text-[#26221e] placeholder:text-[#85786b] min-h-[64px] text-[14px]"
                />
              </div>
            </div>
          </div>

          {/* Footer Biaya & CTA WhatsApp */}
          <DialogFooter className="flex-col gap-3 border-t border-dashed border-[#cbbba7] bg-[#fcf9f4] px-5 py-4 rounded-b-[18px]">
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-medium text-[#5c5349] tabular-nums">
                Total biaya ({participantCount} orang)
              </span>
              <span className="font-display text-lg font-semibold text-[#3f523e] tabular-nums">
                {formatRupiah(totalFee)}
              </span>
            </div>

            <button
              type="submit"
              disabled={!participantName.trim()}
              className="w-full h-11 rounded-full border border-[#c98b93] bg-[#dfb3b8]/55 hover:bg-[#dfb3b8]/80 text-[#26221e] shadow-[0_3px_0px_#c98b93] font-semibold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:pointer-events-none transition-all cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-[#7a3f47]" />
              <span>Kirim Pendaftaran ke WhatsApp</span>
              <Send className="w-3.5 h-3.5 text-[#7a3f47] ml-0.5" />
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
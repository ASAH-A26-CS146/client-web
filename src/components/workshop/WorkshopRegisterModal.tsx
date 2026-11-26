import React, { useEffect, useState } from 'react';
import { Calendar, Flower2, MapPin, MessageCircle, Minus, Plus, Send } from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';
import type { WorkshopSession } from '../../types/canvas.types';
import {
  buildWorkshopWhatsAppUrl,
  formatRupiah,
} from '../../utils/pricePredictor';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input } from '../ui/input';
import { Separator } from '../ui/separator';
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
        className="sm:max-w-lg p-0"
      >
        <DialogHeader>
          <DialogTitle>Pendaftaran Workshop</DialogTitle>
          <DialogDescription className="truncate">
            {session.title}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 min-h-0 flex-col"
        >
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4">
            {/* Selected Class Summary & Banner Preview */}
            <div className="p-4 rounded-lg bg-muted/40 border border-border space-y-3">
              <div className="aspect-[16/9] w-full rounded-md bg-muted overflow-hidden">
                {session.bannerImageUrl && !isBannerError ? (
                  <img
                    src={session.bannerImageUrl}
                    alt={session.title}
                    loading="lazy"
                    onError={() => setIsBannerError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    <Flower2 className="w-8 h-8" />
                  </div>
                )}
              </div>

              <div className="font-semibold text-sm text-foreground">
                {session.title}
              </div>

              <div className="space-y-1.5 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span>
                    {session.dateLabel}, {session.timeLabel}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span>{session.location}</span>
                </div>
              </div>

              <Separator />

              <div>
                <div className="text-xs font-medium text-foreground mb-1.5">
                  Fasilitas yang didapat:
                </div>
                <ul className="space-y-1 text-xs text-muted-foreground list-disc list-inside">
                  {session.includes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Registration Form Fields */}
            <div className="space-y-3.5">
              <div>
                <label
                  htmlFor="ws-participant-name"
                  className="block text-xs font-medium text-foreground mb-1"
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
                  className="rounded-md text-[14px]"
                />
              </div>

              {/* Participant Stepper */}
              <div className="p-3.5 rounded-lg border border-border bg-card flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-foreground">
                    Jumlah peserta
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                    {formatRupiah(session.price)} / orang
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() =>
                      setParticipantCount((prev) => Math.max(1, prev - 1))
                    }
                    disabled={participantCount <= 1}
                    aria-label="Kurangi jumlah peserta"
                    className="h-9 w-9 rounded-md"
                  >
                    <Minus className="w-4 h-4" />
                  </Button>
                  <span className="w-8 text-center font-semibold text-sm text-foreground tabular-nums">
                    {participantCount}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() =>
                      setParticipantCount((prev) => Math.min(10, prev + 1))
                    }
                    aria-label="Tambah jumlah peserta"
                    className="h-9 w-9 rounded-md"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="ws-notes"
                  className="block text-xs font-medium text-foreground mb-1"
                >
                  Catatan tambahan{' '}
                  <span className="text-muted-foreground">(opsional)</span>
                </label>
                <Textarea
                  id="ws-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder="Contoh: Pemula belum pernah merangkai"
                  className="rounded-md min-h-[64px] text-[14px]"
                />
              </div>
            </div>
          </div>

          {/* Pinned Footer with Total Fee & WhatsApp Registration CTA */}
          <DialogFooter className="flex-col gap-3">
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-medium text-muted-foreground tabular-nums">
                Total biaya ({participantCount} orang)
              </span>
              <span className="text-lg font-semibold text-foreground tabular-nums">
                {formatRupiah(totalFee)}
              </span>
            </div>

            <Button
              type="submit"
              disabled={!participantName.trim()}
              className="w-full h-11 rounded-md font-semibold text-sm"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Kirim Pendaftaran ke WhatsApp</span>
              <Send className="w-3.5 h-3.5 ml-0.5" />
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

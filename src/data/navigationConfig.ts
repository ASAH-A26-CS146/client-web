import { Calendar, Flower2, Home, MessageSquare, ShoppingBag } from 'lucide-react';
import type { NavMenuItem } from '../types/canvas.types';

/**
 * Konfigurasi daftar 5 menu utama satu baris (single-line) aplikasi Bloomcraft AI.
 * Urutan wajib menempatkan BloomCraft tepat di posisi tengah (indeks ke-3) sebagai centerpiece action.
 */
export const APP_MENU_ITEMS: NavMenuItem[] = [
  {
    id: 'home',
    label: 'Beranda',
    icon: Home,
  },
  {
    id: 'katalog',
    label: 'Katalog',
    icon: ShoppingBag,
  },
  {
    id: 'bloomcraft',
    label: 'BloomCraft',
    icon: Flower2,
    isCenterFeatured: true,
  },
  {
    id: 'chatbot',
    label: 'ChatBot',
    icon: MessageSquare,
  },
  {
    id: 'workshop',
    label: 'Workshop',
    icon: Calendar,
  },
];

export const DEFAULT_ROUTE_ID = 'home';

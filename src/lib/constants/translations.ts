// ============================================================
// src/lib/constants/translations.ts
// Lightweight multilingual UI strings supporting English, Hindi, Spanish, and RTL Arabic
// ============================================================

import { LanguageCode } from '@/types';

export interface UiStrings {
  appName: string;
  tagline: string;
  farmerRole: string;
  ownerRole: string;
  tabDiscover: string;
  tabCompare: string;
  tabRequests: string;
  tabOwner: string;
  lowBandwidth: string;
  searchPlaceholder: string;
  requestBooking: string;
  contactLocked: string;
  contactUnlocked: string;
}

export const TRANSLATIONS: Record<LanguageCode, UiStrings> = {
  [LanguageCode.En]: {
    appName: 'AgriShare Local',
    tagline: 'Trusted Farm Equipment Sharing & Booking',
    farmerRole: 'Farmer Seeking Equipment',
    ownerRole: 'Equipment Owner',
    tabDiscover: 'Discover Nearby',
    tabCompare: 'Compare',
    tabRequests: 'Rental Requests',
    tabOwner: 'Owner Portal',
    lowBandwidth: 'Low-Bandwidth Mode',
    searchPlaceholder: 'Search tractor, pump, seed drill...',
    requestBooking: 'Request Booking',
    contactLocked: 'Owner phone & WhatsApp unlock once request is accepted',
    contactUnlocked: 'Verified Owner Contact Unlocked',
  },
  [LanguageCode.Hi]: {
    appName: 'एग्रीशेयर लोकल',
    tagline: 'भरोसेमंद स्थानीय कृषि यंत्र किराया मंच',
    farmerRole: 'किसान (यंत्र खोजें)',
    ownerRole: 'यंत्र मालिक',
    tabDiscover: 'नज़दीकी यंत्र',
    tabCompare: 'तुलना करें',
    tabRequests: 'बुकिंग अनुरोध',
    tabOwner: 'मालिक पोर्टल',
    lowBandwidth: 'कम डेटा मोड',
    searchPlaceholder: 'ट्रैक्टर, पंप, सीड ड्रिल खोजें...',
    requestBooking: 'बुकिंग भेजें',
    contactLocked: 'अनुरोध स्वीकार होने के बाद मालिक का नंबर दिखेगा',
    contactUnlocked: 'सत्यापित मालिक संपर्क उपलब्ध',
  },
  [LanguageCode.Es]: {
    appName: 'AgriShare Local',
    tagline: 'Alquiler Local Confiable de Maquinaria Agrícola',
    farmerRole: 'Agricultor',
    ownerRole: 'Propietario',
    tabDiscover: 'Descubrir',
    tabCompare: 'Comparar',
    tabRequests: 'Solicitudes',
    tabOwner: 'Portal Dueño',
    lowBandwidth: 'Modo Bajo Consumo',
    searchPlaceholder: 'Buscar tractor, bomba, sembradora...',
    requestBooking: 'Solicitar Reserva',
    contactLocked: 'El contacto se muestra al aceptar la solicitud',
    contactUnlocked: 'Contacto del Propietario Desbloqueado',
  },
  [LanguageCode.Ar]: {
    appName: 'أغري شير المحلي',
    tagline: 'منصة موثوقة لمشاركة وحجز المعدات الزراعية',
    farmerRole: 'مزارع يبحث عن معدات',
    ownerRole: 'مالك المعدات',
    tabDiscover: 'اكتشف القريب',
    tabCompare: 'مقارنة',
    tabRequests: 'طلبات الحجز',
    tabOwner: 'بوابة المالك',
    lowBandwidth: 'وضع النطاق المنخفض',
    searchPlaceholder: 'ابحث عن جرار، مضخة، بذارة...',
    requestBooking: 'طلب حجز',
    contactLocked: 'تظهر بيانات الاتصال بعد قبول الطلب',
    contactUnlocked: 'تم فتح بيانات اتصال المالك الموثق',
  },
};

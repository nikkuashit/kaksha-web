export type Language = 'en' | 'hi';

export interface Translations {
  synced: string;
  syncing: string;
  offline: string;
  offlineBanner: string;
  success: string;
  allChangesSaved: string;
  savingChanges: string;
  changesSavedLocally: string;
  youAreOffline: string;
  backOnline: string;
  switchToHindi: string;
  switchToEnglish: string;
  receiptId: string;
  timestamp: string;
  scanQrCode: string;
  loading: string;
  noDataAvailable: string;
}

export const translations: Record<Language, Translations> = {
  en: {
    synced: 'Synced',
    syncing: 'Syncing...',
    offline: 'Offline',
    offlineBanner: 'You are offline. Changes will be saved locally.',
    success: 'Success!',
    allChangesSaved: 'All changes saved',
    savingChanges: 'Saving changes...',
    changesSavedLocally: 'Changes saved locally',
    youAreOffline: 'You are offline',
    backOnline: 'You are back online',
    switchToHindi: 'Switch to Hindi',
    switchToEnglish: 'Switch to English',
    receiptId: 'Receipt ID',
    timestamp: 'Timestamp',
    scanQrCode: 'Scan QR Code',
    loading: 'Loading...',
    noDataAvailable: 'No data available',
  },
  hi: {
    synced: 'सिंक किया गया',
    syncing: 'सिंक हो रहा है...',
    offline: 'ऑफ़लाइन',
    offlineBanner: 'आप ऑफ़लाइन हैं। परिवर्तन स्थानीय रूप से सहेजे जाएंगे।',
    success: 'सफल!',
    allChangesSaved: 'सभी बदलाव सहेजे गए',
    savingChanges: 'परिवर्तन सहेज रहे हैं...',
    changesSavedLocally: 'परिवर्तन स्थानीय रूप से सहेजे गए',
    youAreOffline: 'आप ऑफ़लाइन हैं',
    backOnline: 'आप फिर से ऑनलाइन हैं',
    switchToHindi: 'हिंदी में बदलें',
    switchToEnglish: 'अंग्रेज़ी में बदलें',
    receiptId: 'रसीद आईडी',
    timestamp: 'समय टिकट',
    scanQrCode: 'QR कोड स्कैन करें',
    loading: 'लोड हो रहा है...',
    noDataAvailable: 'कोई डेटा उपलब्ध नहीं',
  },
};

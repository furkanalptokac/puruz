const en = {
  launcher: 'Report a bug',
  close: 'Close',
  title: 'Title',
  titleHint: 'Short summary of the issue',
  description: 'What happened?',
  descriptionHint: 'Steps to reproduce or what looked wrong…',
  severity: 'Severity',
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
  email: 'Your email (optional)',
  emailHint: 'you@example.com',
  capture: 'Screenshot',
  attach: 'Attach image',
  replace: 'Replace',
  removeImage: 'Remove image',
  previewImage: 'Preview attached image',
  preparingImage: 'Preparing image…',
  checkImage: 'Check for private information before sending.',
  previewFailed: 'Image preview unavailable. No image attached.',
  captureCanceled: 'No screen captured. You can attach an image instead.',
  invalidImage: 'Choose a PNG, JPEG or WebP up to 10 MB.',
  uploadFailed: 'The image was rejected. Replace or remove it and try again.',
  include: 'Share technical details',
  review: 'Review',
  hide: 'Hide',
  availableLogs: 'Optional error logs available',
  selectedLogs: (names: string) => `Sharing ${names}`,
  page: 'Page',
  browser: 'Browser & OS',
  screen: 'Screen',
  viewport: 'Viewport',
  language: 'Language',
  agent: 'User agent',
  optionalLogs: 'Only checked logs will be shared. Check for private information first.',
  consoleErrors: 'Console errors',
  networkErrors: 'Failed requests',
  CONSOLE: 'Console',
  EXCEPTION: 'Exception',
  REJECTION: 'Unhandled rejection',
  NETWORK: 'Network error',
  TIMEOUT: 'Timeout',
  ABORT: 'Canceled',
  send: 'Send report',
  sending: 'Sending…',
  poweredBy: 'Powered by Pürüz',
  invalidTitle: 'Enter a title between 3 and 200 characters.',
  invalidDescription: 'Describe the issue in 5 to 5,000 characters.',
  invalidEmail: 'Enter a valid email address or leave it blank.',
  unavailable: 'Reporting is unavailable on this site.',
  rateLimited: 'Too many reports. Please wait a moment and try again.',
  failed: 'Could not send the report. Please try again.',
  network: 'Could not connect. Check your connection and try again.',
  received: (id: string) => `Report received (${id}).`,
};

const tr: typeof en = {
  launcher: 'Hata bildir',
  close: 'Kapat',
  title: 'Başlık',
  titleHint: 'Sorunu kısaca özetleyin',
  description: 'Ne oldu?',
  descriptionHint: 'Hatayı hangi adımlardan sonra gördünüz?',
  severity: 'Önem derecesi',
  LOW: 'Düşük',
  MEDIUM: 'Orta',
  HIGH: 'Yüksek',
  CRITICAL: 'Kritik',
  email: 'E-posta adresiniz (isteğe bağlı)',
  emailHint: 'siz@example.com',
  capture: 'Ekran görüntüsü al',
  attach: 'Görsel ekle',
  replace: 'Değiştir',
  removeImage: 'Görseli kaldır',
  previewImage: 'Ekli görseli önizle',
  preparingImage: 'Görsel hazırlanıyor…',
  checkImage: 'Göndermeden önce özel bilgileri kontrol edin.',
  previewFailed: 'Önizleme açılamadı. Görsel eklenmedi.',
  captureCanceled: 'Ekran görüntüsü alınamadı. Dosyadan bir görsel ekleyebilirsiniz.',
  invalidImage: 'En fazla 10 MB boyutunda PNG, JPEG veya WebP seçin.',
  uploadFailed: 'Görsel kabul edilmedi. Değiştirip veya kaldırıp tekrar deneyin.',
  include: 'Teknik bilgileri paylaş',
  review: 'İncele',
  hide: 'Gizle',
  availableLogs: 'İsteğe bağlı hata kayıtları var',
  selectedLogs: (names: string) => `${names} seçildi`,
  page: 'Sayfa',
  browser: 'Tarayıcı ve sistem',
  screen: 'Ekran',
  viewport: 'Görünüm alanı',
  language: 'Dil',
  agent: 'Tarayıcı kimliği',
  optionalLogs: 'Yalnızca seçtiğiniz kayıtlar paylaşılır. Önce özel bilgi içermediklerini kontrol edin.',
  consoleErrors: 'Konsol hataları',
  networkErrors: 'Başarısız istekler',
  CONSOLE: 'Konsol',
  EXCEPTION: 'Yakalanmayan hata',
  REJECTION: 'İşlenmeyen Promise reddi',
  NETWORK: 'Ağ hatası',
  TIMEOUT: 'Zaman aşımı',
  ABORT: 'İptal edildi',
  send: 'Bildirim gönder',
  sending: 'Gönderiliyor…',
  poweredBy: 'Pürüz ile çalışır',
  invalidTitle: '3 ile 200 karakter arasında bir başlık girin.',
  invalidDescription: 'Sorunu 5 ile 5.000 karakter arasında açıklayın.',
  invalidEmail: 'Geçerli bir e-posta adresi girin veya alanı boş bırakın.',
  unavailable: 'Bu sitede şu anda bildirim gönderilemiyor.',
  rateLimited: 'Çok fazla bildirim gönderildi. Biraz bekleyip tekrar deneyin.',
  failed: 'Bildirim gönderilemedi. Lütfen tekrar deneyin.',
  network: 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.',
  received: (id: string) => `Bildiriminiz alındı (${id}).`,
};

export const messages = { en, tr };

export function resolveLanguage(language: unknown, visitorLanguage: string) {
  return language === 'tr' || (language === 'auto' && /^tr(?:-|$)/i.test(visitorLanguage)) ? 'tr' : 'en';
}

export async function reportError(response: Response, text: typeof en, hasImage = false): Promise<string> {
  if (response.status === 429) return text.rateLimited;
  if (response.status === 401 || response.status === 403) return text.unavailable;
  if (response.status === 413 && hasImage) return text.uploadFailed;
  if (response.status === 400) {
    try {
      const problem = await response.json();
      if (problem?.code === 'INVALID_SCREENSHOT') return text.uploadFailed;
      const fields = problem?.fieldCodes ?? problem?.fieldErrors;
      if (fields?.title) return text.invalidTitle;
      if (fields?.description) return text.invalidDescription;
      if (fields?.reporterEmail) return text.invalidEmail;
    } catch {
      // Older servers and proxies can return a non-JSON response.
    }
  }
  return text.failed;
}

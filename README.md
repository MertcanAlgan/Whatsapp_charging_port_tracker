# WhatsApp Port Tracker

Bu proje, WhatsApp gruplarındaki mesajları takip ederek liman/port bilgilerini Gemini AI kullanarak analiz eden ve bir arayüz üzerinden sunan bir sistemdir.

## Kurulum

### 1. Gereksinimler
- Node.js (v18+)
- npm veya yarn
- Bir Google Gemini API Anahtarı

### 2. Ortam Değişkenleri (.env)
Projenin çalışması için kök dizinde bir `.env` dosyası oluşturmanız gerekmektedir. `.env.example` dosyasını kopyalayarak başlayabilirsiniz:

```bash
cp .env.example .env
```

Ardından `.env` dosyasını düzenleyin ve aşağıdaki değerleri girin:

*   **GEMINI_API_KEY**: [Google AI Studio](https://aistudio.google.com/app/apikey) üzerinden alacağınız API anahtarı.
*   **PORT**: Backend sunucusunun çalışacağı port (Varsayılan: 5001).
*   **TARGET_GROUP_NAME**: Takip edilmek istenen WhatsApp grubunun tam adı.

### 3. Yükleme ve Çalıştırma

#### Backend (Sunucu)
```bash
# Bağımlılıkları yükleyin
npm install

# Uygulamayı başlatın
node index.js
```
*İlk çalıştırmada terminalde çıkan QR kodu WhatsApp uygulamanızdan taratmanız gerekecektir.*

#### Frontend (İstemci)
```bash
cd client

# Bağımlılıkları yükleyin
npm install

# Geliştirme modunda başlatın
npm run dev
```

## Güvenlik Notu
`.env` dosyası hassas veriler (API anahtarları gibi) içerdiği için kesinlikle Git'e **eklenmemelidir**. Bu proje için `.gitignore` dosyası gerekli kısıtlamaları içerecek şekilde yapılandırılmıştır.

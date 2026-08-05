# 🏫 Okul Dövüşleri (School Wars RTS)

**Okul Dövüşleri**, modern **Monorepo** ve **Feature-Based Architecture** mimarisiyle geliştirilmiş, yüksek performanslı izometrik 2D Gerçek Zamanlı Strateji (RTS) oyunudur.

---

## 🚀 Proje Yapısı (Monorepo)

Proje **NPM Workspaces** kullanılarak `apps` ve `packages` altında modüler hale getirilmiştir:

```
okuldovusleri/
├── apps/
│   ├── web/                              # Web Tarayıcı Oyunu
│   └── mobile/                           # Capacitor Mobil (iOS / Android) Oyunu
├── packages/
│   ├── core/                             # Oyun Motoru (Game Engine, AI, Ses, Etkinlikler)
│   └── ui/                               # Arayüz & HUD Bileşenleri (Glassmorphism CSS)
├── assets/                               # Görseller, Spritelar ve Sesler
├── tools/                                # Ayıklama ve Dönüştürme Araçları (ffdec)
└── extracted/                            # Ham Ayıklanmış Grafikler ve Varlıklar
```

---

## 🛠️ Teknolojiler & Mimari

- **Core Engine**: HTML5 Canvas 2D, Izometrik Izgara (16x16 Blok, 64x64 Alt Izgara), Yol Bulma (Pathfinding).
- **Modüler Yapı**: `@okuldovusleri/core` ve `@okuldovusleri/ui` paketleri.
- **Ses Motoru**: WebAudio API Sentetik BGM jeneratörü ve MP3/SFX ses efektleri.
- **Mobil Entegrasyon**: Capacitor v8 (Native iOS Xcode projesi entegre).
- **Feature-Based Architecture**:
  - `game-engine`: Ana oyun döngüsü ve render katmanı
  - `units`: Öğrenci rolleri (Dövüşçü, Koşucu, Tank, Revirci/Medic) & Kaptan Özelleştirici
  - `bases`: Okçu kuleleri & Müdürün odası bölge kontrolü
  - `audio`: Ses yöneticisi
  - `events`: Okul zili ve enerji kutusu düşürme etkinlikleri
  - `hud` & `modals`: Canlı harita kontrol çubuğu ve ayar pencereleri

---

## 💻 Geliştirme Komutları

```bash
# Tüm bağımlılıkları yükleme
npm install

# Web uygulamasını geliştirme modunda çalıştırma (localhost:3000)
npm run dev

# Web çıktısını derleme
npm run build

# Mobil uygulamaya güncel web çıktılarını senkronize etme
npm run mobile:sync

# iOS projesini Xcode'da açma
npm run mobile:open
```

---

## 🎮 Oyun Özellikleri

- **Mutlak Kullanıcı Komutu Önceliği**: Kullanıcının birliğe verdiği hareket emirleri oto-dövüş AI tarafından ezilmez.
- **Müdürün Odası & Bölge Kontrolü**: Haritadaki bölgeleri boyayarak üstünlük sağlama.
- **Okul Zili Etkinliği**: Zil çaldığında 3 kat daha hızlı boyama ve hareket.
- **Kaptan Laboratuvarı**: Kendi kaptan öğrencini giydir, aksesuarlarını ve pasif yeteneklerini seç!
- **Özel Yetenekler**: Çılgınlık, Kalkan, Toplanın ve Okul Reviri Şifası.

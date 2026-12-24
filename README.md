# Dev Daily

[![CI](https://github.com/umut-gldn/dev-daily/actions/workflows/ci.yml/badge.svg)](https://github.com/umut-gldn/dev-daily/actions/workflows/ci.yml)

**Canlı site:** [dev-daily-umut.vercel.app](https://dev-daily-umut.vercel.app)

Backend geliştiricinin sabah özeti. Her sabah Java, veri, mimari, DevOps ve AI dünyasından 5 önemli haberi seçer, Türkçe ve İngilizce özetler.

![Dev Daily ana sayfası: günün 5 haberi](docs/screenshot.jpg)

## Nasıl çalışır?

1. **Topla:** Spring, PostgreSQL, Kubernetes ve InfoQ akışları, Hacker News, Redis ve Docker sürümleri
2. **Ele ve puanla:** Tekrarlar ve 10 günden eski haberler atılır, her haber 5 başlıktan birine girer
3. **5'i seç:** Başlık başına en fazla 2 haber, güvenlik güncellemeleri önde, bir kez seçilen tekrar gelmez
4. **AI yazar:** Gemini özetler, yoğunsa daha küçük Gemini modeli, o da olmazsa Groq devreye girer. Kaynakta olmayan sürüm ve CVE numaraları reddedilir
5. **Soru:** Kod yaklaşık 70 konuluk listeden günün haberine uyanı, yoksa sıradakini seçer. AI o konuda bir mülakat sorusu ve cevabı yazar, daha önce sorulan reddedilir. Hepsi `/sorular` sayfasında
6. **Sakla:** Sonuç Redis'e yazılır, site sadece hazır kaydı okur

Haberleri kod seçer, AI sadece metinleri ve günün sorusunu yazar. AI çalışmazsa site haberleri orijinal başlıklarıyla gösterir.

## Kurulum

```bash
npm install     # paketleri kurar
npm test        # testleri çalıştırır
npm run dev:api # API'yi 3000 portunda açar (Vercel CLI gerekir)
npm run dev     # siteyi açar, /api isteklerini 3000 portuna yollar
```

## Ortam değişkenleri

| Değişken | Zorunlu | Açıklama |
|----------|---------|----------|
| `KV_REST_API_URL` | Evet | Redis, Vercel'deki Upstash eklentisi ekler |
| `KV_REST_API_TOKEN` | Evet | Redis, Vercel'deki Upstash eklentisi ekler |
| `CRON_SECRET` | Evet | Sabah görevini korur, en az 16 harf/rakam |
| `GEMINI_API_KEY` | Hayır | AI özet (ana model) |
| `GROQ_API_KEY` | Hayır | AI özet (yedek model) |
| `GITHUB_TOKEN` | Hayır | GitHub istek limitini artırır |

## API

```
GET /api/digest                  en son gün
GET /api/digest?date=YYYY-MM-DD  geçmiş bir gün
GET /api/questions               mülakat soruları, en yenisi önce
GET /api/rss?lang=tr             son 7 günün RSS akışı
```

## Teknolojiler

React 19, Vite 6, Vercel Functions, Upstash Redis, Gemini API, Groq API

## Lisans

[MIT](LICENSE)

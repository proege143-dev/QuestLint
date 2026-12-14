# QuestLint

[English](README.md)

QuestLint, Roblox oyunlarında kullanılan JSON görev verilerini doğrular. Tarayıcıda çalışır ve görev verilerini bellekte tutar. Bağımsız bir topluluk aracıdır ve Roblox ile resmî bir bağlantısı yoktur.

![Türkçe QuestLint arayüzünde yinelenen kimlik, geçersiz zorluk ve boş çeviri hataları](docs/images/questlint-tr.jpg)

## Kullanım

1. Kaynak ZIP dosyasını indirip arşivden çıkarın. Depo herkese açıldığında GitHub'daki **Code → Download ZIP** seçeneğini de kullanabilirsiniz.
2. Arşivden çıkan dosyaları aynı klasörde tutun ve `index.html` dosyasını güncel bir tarayıcıda açın. Windows'ta dosyayı Dosya Gezgini'nden açabilirsiniz. Kurulum, derleme ve sunucu gerekmez.
3. **Örneği yükle** düğmesini kullanın, dosyayı bırakma alanına sürükleyin, **Dosya seç** düğmesini kullanın veya JSON verisini düzenleyiciye yapıştırın.
4. Düzenleme yaptıktan sonra **JSON'u doğrula** düğmesine basın. Seçilen dosyalar ve örnek otomatik olarak doğrulanır.
5. Düzenleyicide ilgili yere gitmek için bulgunun konumuna tıklayın. Raporu indirmek için **JSON** veya **CSV** düğmesini kullanın.

Dil menüsü arayüzü ve bulgu açıklamalarını Türkçe veya İngilizce gösterir. 200'den fazla bulgu içeren raporlar birden çok sayfaya bölünür. JSON ve CSV dosyaları tüm bulguları içerir. Kural kodları sabittir, mesajlar ise seçili dildedir. JSON dosyası özeti ve karakter konumlarını içerir. CSV dosyasında her bulgu ayrı bir satırdır.

## Görev biçimi

```json
{
  "quests": [
    {
      "id": "find_the_compass",
      "difficulty": "easy",
      "translations": {
        "en": "Find the compass.",
        "tr": "Pusulayı bul."
      }
    }
  ]
}
```

- Kök değer, `quests` dizisi içeren bir nesnedir. Her görev bir nesnedir. Boş dizi uyarı oluşturur.
- Her görev boş olmayan bir `id`, `easy`, `normal`, `hard` veya `expert` değerlerinden birini içeren `difficulty` ve boş olmayan `en` ve `tr` metinlerini içeren `translations` nesnesi gerektirir.
- Kimlikler çevrelerindeki boşluklar kaldırıldıktan sonra karşılaştırılır. Büyük ve küçük harfler farklı kabul edilir. Yinelenen kimlikte ilk kullanımın yolu gösterilir.
- Ek alanlar kabul edilir. Nesne anahtarları, ek alanlar dahil, aynı nesnede birden fazla kez kullanılamaz.

Bulgu yollarında dizi indeksleri sıfırdan, satır ve sütunlar birden başlar. JSON raporundaki UTF-16 karakter konumları sıfırdan başlar ve düzenleyicideki metne göredir. Eksik alanın konumu, içinde bulunması gereken nesneyi gösterir. Sözdizimi hatalarında ve yinelenen nesne anahtarlarında çok uzun yollar kısaltılır. Satır ve sütun bilgileri tam kalır.

[Çalışan örnek](examples/island-quests.json) · [Hatalı örnek](examples/invalid-quests.json)

| Örnek | Beklenen rapor |
| --- | --- |
| Ada örneğini yükleme | 2 görev, 0 hata, 0 uyarı, 3 başarılı kontrol |
| Hatalı örneği içe aktarma | 3 görev, 6 hata, 0 uyarı, 2 başarılı kontrol |
| `{"quests":[]}` verisini yapıştırma | 0 görev, 0 hata, 1 uyarı, 1 başarılı kontrol |

## Gizlilik ve sınırlar

Uygulama yerel HTML, CSS ve JavaScript dosyalarıyla çalışır. Veriler bellekte işlenir, rapor dosyaları tarayıcıda oluşturulur ve sayfa yenilenince içerik silinir. Dış API, analiz hizmeti veya hesap kullanılmaz.

Tek seferde en fazla 2 MiB boyutunda bir UTF-8 JSON dosyası açılabilir. Yapıştırılan metin için sınır 2.097.152 UTF-16 kod birimidir. JSON verisi kökün altında en fazla 128 düzey iç içe olabilir. Bu sürüm sabit bir görev biçimini destekler. Özel şemalar, toplu doğrulama ve Roblox Studio entegrasyonu kapsam dışındadır.

## Geliştirme

Node.js 22 veya daha yeni bir sürümle proje dizininde `node --test` komutunu çalıştırın. npm yüklüyse `npm test` aynı testleri çalıştırır. Tarayıcı uygulaması Node.js gerektirmez.

[MIT Lisansı](LICENSE)

# Şifre Gücü Analizcisi

[![Testler](https://github.com/ceylintacr/password-strength-analyzer/actions/workflows/test-and-publish.yml/badge.svg)](https://github.com/ceylintacr/password-strength-analyzer/actions/workflows/test-and-publish.yml)
[![Canlı demo](https://img.shields.io/badge/canl%C4%B1%20demo-a%C3%A7-F9A662)](https://ceylintacr.github.io/password-strength-analyzer/)
![JavaScript](https://img.shields.io/badge/JavaScript-ba%C4%9F%C4%B1ml%C4%B1l%C4%B1k%20yok-F0DB4F)

[English](README.md) · **Türkçe**

Bir şifreyi saldırganın okuyacağı gibi gösterir: bilinen kelimelere, klavye sıralarına, tekrarlara ve tarihlere ayırır, bulunmasının ne kadar süreceğini tahmin eder.

**[Canlı demoyu aç](https://ceylintacr.github.io/password-strength-analyzer/)**: şifren sayfadan hiç çıkmaz.

![Yazılan şifrelerin tahmin edilebilir parçalara ayrılması](docs/demo.gif)

<sub>`P@ssw0rd` sıradan bir kayıt formunun bütün kurallarını geçer ama ilk denenen şifrelerden biridir.</sub>

## Kurallar neden yetmez

Kayıt formu karakter türlerini sayar. Saldırgan ise listelerle başlar.

| Şifre | Uzunluk ve karakterlere göre | Desenlerden sonra | Çalınmış MD5 veritabanından bulunması |
|---|---|---|---|
| `Bilgisayar2025` | 83 bit | 15 bit | anında |
| `P@ssw0rd` | 53 bit | 4 bit | anında |
| `1k9$Lm2!qZ` | 66 bit | 66 bit | 95 yıl |

Her fazladan bit, gereken deneme sayısını ikiye katlar.

## Nasıl çalışır

1. **Uzunluk ve karakterler:** `uzunluk × log2(karakter havuzu)`. Bu hesap şifrenin rastgele olduğunu varsayar.
2. **Bilinen parçalar:** Türkçe ve İngilizce yaygın şifreler ve kelimeler, `a` yerine `@` gibi değişiklikler, klavye ve alfabe sıraları, tekrarlar ve tarihler aranır. Her parça, saldırganın ona ulaşması için gereken deneme kadar bit eder.
3. **En ucuz bölme:** Parçalar çakışabildiği için dinamik programlama, saldırgana en ucuza gelen bölmeyi seçer. `passwordpassword` on altı rastgele harf değil, iki kez yazılmış tek kelimedir.
4. **Süre:** Bütün ihtimallerin yarısı, üç saldırı türündeki saniyelik deneme sayısına bölünür.

Fikir [zxcvbn](https://github.com/dropbox/zxcvbn) kütüphanesinden geliyor. Bu, onun sıfırdan yazılmış çok daha küçük bir hali.

## Güvenlik tercihleri

- İçerik güvenlik politikası (CSP), sayfanın ağ isteği yapmasını engeller.
- Yazdığın metin sayfaya HTML olarak değil `textContent` ile eklenir, bu yüzden kod gibi çalışamaz.
- Rastgele şifreler `crypto.getRandomValues` ile üretilir. Her karakterin eşit olasılıkla çıkması için sınırı aşan sayılar atılıp yeniden çekilir.

## Sınırları

- Kelime listesi küçük. Listede olmayan gerçek bir kelime ya da isim rastgele harf sayılır, sayfa da bunu söyler.
- Süreler kabaca tahmindir. Saldırganın donanımına ve sitenin şifreleri nasıl sakladığına göre değişir.

## Çalıştırma

`index.html` dosyasını tarayıcıda aç, kurulum gerekmez. Testler için `node --test`.

```
├── index.html
├── css/style.css
├── js/
│   ├── common.js      yaygın şifreler ve kelimeler
│   ├── analyzer.js    desenler, en ucuz bölme, süre
│   ├── generator.js   rastgele şifre
│   ├── texts.js       Türkçe ve İngilizce metinler
│   └── app.js         sayfa
└── tests/
```

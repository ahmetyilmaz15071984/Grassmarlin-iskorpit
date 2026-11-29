# İskorpit GrassMarlin

NSA'nın açık kaynaklı ICS/SCADA ağ haritalama aracı **GRASSMARLIN 3.2.1** için Android yol arkadaşı — arka planda kendi fotoğrafın.

GrassMarlin bir Java 8 + JavaFX masaüstü programıdır, telefonda doğrudan çalışmaz. Bu uygulama:

## Özellikler
- **Harita (pasif PCAP çözümleyici):** Telefondaki `.pcap` / `.pcapng` kaydını açar (ya da dosya yöneticisinden *Paylaş → İskorpit GrassMarlin*). Hiçbir paket göndermez, veri telefondan çıkmaz.
  - Mantıksal grafik: IP düğümleri, /24 ağ grupları, ICS/BT bağlantıları (kaydır, iki parmakla yakınlaştır, dokun-seç)
  - Cihaz rolleri: saha cihazı (PLC/RTU/IED), kontrol/HMI, çok rollü, BT — GrassMarlin parmak izi port tablosuyla (206 port, 119 dosya)
  - İçerik düzeyinde çözülen protokoller: Modbus/TCP (fonksiyon kodları, cihaz kimliği), S7comm/S7comm-plus (TSAP, yazma, program indirme, STOP), DNP3 (adresler, master/outstation, komutlar), IEC 60870-5-104 (ASDU tipleri, komutlar), EtherNet/IP (ListIdentity: ürün, üretici, seri no), BACnet/IP (I-Am, üretici, WriteProperty), OPC UA (uç nokta)
  - Fiziksel katman: MAC/VLAN, LLDP/CDP komşuları, PROFINET DCP istasyon adları, IEC 61850 GOOSE yayıncıları, yönlendirici tespiti
  - Gözlemler: yazma, komut, program indirme, yeniden başlatma gibi süreci etkileyen işlemler
  - GrassMarlin'deki üç rapor (mantıksal düğümler, mantıksal bağlantılar, gruplar arası bağlantılar) → CSV; tam veri → JSON
  - PCAP'in yoksa **Örnek ICS ağı** düğmesiyle sentetik bir ağı dene
- **Komutlar (12 kategori, 91 komut):** Kali/Debian/Ubuntu (Liberica JDK 8 Full ile güncel sistemlerde), eski resmî paketler, Windows (PowerShell), çalıştırma parametreleri, pasif kayıt alma (tcpdump/dumpcap), PCAP hazırlama, tshark ile ICS analizi, Termux, root'lu telefonda yakalama, SHA256 doğrulama, sorun giderme, kaynak koddan derleme. `{IFACE}`, `{PCAP}`, `{DIR}` alanları komutlara otomatik dolar; her komut düzenlenebilir, kopyalanır, Termux'a gönderilir ya da bilgisayara paylaşılır.
- **Terminal:** telefonun yerel kabuğu, geçmiş, Termux köprüsü.
- **Rehber:** GrassMarlin özellikleri, sürüm/lisans bilgisi, aranabilir ICS port tablosu.

## APK nasıl alınır
1. Bu depoya her `push` sonrasında **Actions → GrassMarlin APK** iş akışı kendiliğinden çalışır (~5 dk).
2. Bittiğinde **Releases** bölümünde `Iskorpit-GrassMarlin.apk` çıkar → telefondan indir ve kur
   (gerekirse "Bilinmeyen kaynaklardan yükleme" iznini ver).

## Termux'tan komut çalıştırma
Termux'u F-Droid'den kur ve Termux'a bir kez şunu yapıştır:
```
mkdir -p ~/.termux && echo "allow-external-apps=true" >> ~/.termux/termux.properties && termux-reload-settings
```
İlk "Termux" düğmesinde izin istenir; izin ver.

## Kaynaklar ve lisans notları
- GRASSMARLIN: https://github.com/nsacyber/GRASSMARLIN (LGPL-3.0, 14 Nisan 2023'te arşivlendi). `gmdata.js` içindeki port/rol tablosu ve EtherNet/IP–BACnet üretici listeleri bu depodaki `GM3/data/fingerprint` ve `GM3/data/reference` dosyalarından üretildi.
- Bu uygulama NSA ile ilişkili ya da resmî değildir.
- İmza anahtarı (`app/grassmarlin.keystore`) depoda durur ki her yeni sürüm eskisinin üzerine kurulabilsin. Depo herkese açıksa başkaları da aynı anahtarla APK imzalayabilir; APK'yı yalnızca kendi deponun Releases bölümünden indir.
- Kayıtları yalnızca yetkili olduğun ağlarda al. Endüstriyel (OT) ağlarda aktif tarama üretimi durdurabilir; GrassMarlin ve bu uygulama bu yüzden pasiftir.

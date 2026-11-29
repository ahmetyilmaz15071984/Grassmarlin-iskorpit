/*
 * GrassMarlin terminal komutları.  {IFACE} {PCAP} {DIR} yer tutucuları Komutlar sekmesindeki alanlardan dolar.
 * env: linux (Kali/Debian/Ubuntu bilgisayar) · win (Windows PowerShell) · termux (telefon) · root (root'lu telefon)
 */
window.GM_VER = '3.2.1';
window.GM_REL = 'https://github.com/nsacyber/GRASSMARLIN/releases/download/v3.2.1/';

window.GM_CMDS = [
  {
    id: 'kali', no: '01', name: 'Kurulum · Kali / Debian / Ubuntu', en: 'güncel sürümler (2024+)', env: 'linux',
    intro: 'GrassMarlin 3.2.1, JavaFX içeren Java 8 ister. Güncel Kali/Ubuntu depolarında Java 8 + JavaFX yok; bu yüzden BellSoft Liberica JDK 8 Full kurup GrassMarlin paketini klasöre açarak çalıştırıyoruz.',
    items: [
      ['1 · Gerekli araçlar (Wireshark/tshark dahil)', 'sudo apt update && sudo apt install -y wget gnupg unzip tshark wireshark tcpdump'],
      ['2 · Liberica deposunu ekle (Java 8 + JavaFX)', 'wget -qO- https://download.bell-sw.com/pki/GPG-KEY-bellsoft | sudo gpg --dearmor -o /usr/share/keyrings/bellsoft.gpg\necho "deb [arch=amd64 signed-by=/usr/share/keyrings/bellsoft.gpg] https://apt.bell-sw.com/ stable main" | sudo tee /etc/apt/sources.list.d/bellsoft.list'],
      ['3 · Liberica JDK 8 Full kur', 'sudo apt update && sudo apt install -y bellsoft-java8-full'],
      ['4 · Java 8 + JavaFX kontrolü', 'J8=$(ls -d /usr/lib/jvm/bellsoft-java8-full* | head -1); "$J8/bin/java" -version && ls "$J8"/jre/lib/ext/jfxrt.jar'],
      ['5 · GrassMarlin 3.2.1 Kali paketini indir', 'mkdir -p ~/Downloads && cd ~/Downloads && wget -c https://github.com/nsacyber/GRASSMARLIN/releases/download/v3.2.1/grassmarlin_3.2.1.kali-1_amd64.deb'],
      ['6 · SHA256 doğrula (resmî FileHash.md)', 'cd ~/Downloads && echo "ffb3960e21479439c714f1df64f58ed45da80d7e1b8fb7a5cea976c574d18a6e  grassmarlin_3.2.1.kali-1_amd64.deb" | sha256sum -c'],
      ['7 · Paketi sisteme kurmadan klasöre aç (bağımlılık çakışması olmaz)', 'mkdir -p ~/grassmarlin && dpkg-deb -x ~/Downloads/grassmarlin_3.2.1.kali-1_amd64.deb ~/grassmarlin && find ~/grassmarlin -iname "grassmarlin*.jar"'],
      ['8 · "grassmarlin" başlatıcı komutunu oluştur', 'mkdir -p ~/.local/bin && cat > ~/.local/bin/grassmarlin <<\'EOF\'\n#!/bin/sh\nJ8=$(ls -d /usr/lib/jvm/bellsoft-java8-full* 2>/dev/null | head -1)\nGMJAR=$(find "$HOME/grassmarlin" -iname "grassmarlin*.jar" 2>/dev/null | head -1)\n[ -z "$J8" ] && { echo "Java 8 + JavaFX (bellsoft-java8-full) yok"; exit 1; }\n[ -z "$GMJAR" ] && { echo "GrassMarlin.jar bulunamadi (~/grassmarlin)"; exit 1; }\ncd "$(dirname "$GMJAR")" && exec "$J8/bin/java" -Xms1g -Xmx2g -XX:+UseG1GC -XX:+DisableExplicitGC -jar "$GMJAR" "$@"\nEOF\nchmod +x ~/.local/bin/grassmarlin && echo \'export PATH="$HOME/.local/bin:$PATH"\' >> ~/.zshrc'],
      ['9 · Çalıştır (çevrimdışı PCAP analizi — önerilen)', 'export PATH="$HOME/.local/bin:$PATH"; grassmarlin -nopcap'],
      ['Alternatif · Eski yöntem: paketi doğrudan kur (Kali 2.0 dönemi için yapılmıştı)', 'sudo apt install -y ~/Downloads/grassmarlin_3.2.1.kali-1_amd64.deb && grassmarlin'],
      ['Kaldır', 'rm -rf ~/grassmarlin ~/.local/bin/grassmarlin && sudo apt remove -y bellsoft-java8-full']
    ]
  },
  {
    id: 'eski', no: '02', name: 'Kurulum · resmî paketler', en: 'Ubuntu 14.04–16.04, Debian 8, CentOS, Fedora', env: 'linux',
    intro: 'Kılavuzdaki resmî destekli platformlar: Windows 7/8/10 64-bit, Fedora 23, Ubuntu 14.04/15.10, Kali 2.0, CentOS 6/7, Debian 8. Bu eski sistemlerde paket doğrudan kurulur.',
    items: [
      ['Ubuntu 16.04 (64-bit) paketi', 'wget -c https://github.com/nsacyber/GRASSMARLIN/releases/download/v3.2.1/grassmarlin_3.2.1.ubuntu1604-1_amd64.deb\necho "5769e7ab566d0b985da08c8f5e973b70bda7c56ad821d446ec29775f4e7f9e5c  grassmarlin_3.2.1.ubuntu1604-1_amd64.deb" | sha256sum -c\nsudo apt install -y ./grassmarlin_3.2.1.ubuntu1604-1_amd64.deb'],
      ['Debian 8 (64-bit) paketi', 'wget -c https://github.com/nsacyber/GRASSMARLIN/releases/download/v3.2.1/grassmarlin_3.2.1.debian8-1_amd64.deb\necho "18d1af2b8f4a586933b05f6928fa810eda89118fe9309cb6eca74086a28b26dd  grassmarlin_3.2.1.debian8-1_amd64.deb" | sha256sum -c\nsudo dpkg -i grassmarlin_3.2.1.debian8-1_amd64.deb || sudo apt -f install -y'],
      ['CentOS 7 (64-bit) paketi', 'wget -c https://github.com/nsacyber/GRASSMARLIN/releases/download/v3.2.1/grassmarlin-3.2.1-1.el7.x86_64.rpm\nsudo yum localinstall -y grassmarlin-3.2.1-1.el7.x86_64.rpm'],
      ['Fedora 24 (64-bit) paketi', 'wget -c https://github.com/nsacyber/GRASSMARLIN/releases/download/v3.2.1/grassmarlin-3.2.1-1.fc24.x86_64.rpm\nsudo dnf install -y ./grassmarlin-3.2.1-1.fc24.x86_64.rpm'],
      ['Kurulu paketi başlat', 'grassmarlin'],
      ['Tüm sürüm dosyalarını listele', 'xdg-open https://github.com/nsacyber/GRASSMARLIN/releases/tag/v3.2.1']
    ]
  },
  {
    id: 'win', no: '03', name: 'Kurulum · Windows', en: 'PowerShell', env: 'win',
    intro: '"Full" kurulum Java ve paket yakalama ön koşullarıyla birlikte gelir. Komutları PowerShell\'e yapıştır.',
    items: [
      ['Tam kurulum dosyasını indir (ön koşullar dahil)', '$d="$env:USERPROFILE\\Downloads"; Invoke-WebRequest -Uri "https://github.com/nsacyber/GRASSMARLIN/releases/download/v3.2.1/GrassMarlin-Full-x64.exe" -OutFile "$d\\GrassMarlin-Full-x64.exe"'],
      ['SHA256 doğrula (True çıkmalı)', '(Get-FileHash "$env:USERPROFILE\\Downloads\\GrassMarlin-Full-x64.exe" -Algorithm SHA256).Hash -eq "FA7A2812E620C0038D61C0B6C37D7CA3E663945DD4BC928477126CC7B1588437"'],
      ['Kurulumu başlat', 'Start-Process "$env:USERPROFILE\\Downloads\\GrassMarlin-Full-x64.exe"'],
      ['Sadece MSI (Java 8 ayrıca kurulu olmalı)', '$d="$env:USERPROFILE\\Downloads"; Invoke-WebRequest -Uri "https://github.com/nsacyber/GRASSMARLIN/releases/download/v3.2.1/GrassMarlin-64.msi" -OutFile "$d\\GrassMarlin-64.msi"; (Get-FileHash "$d\\GrassMarlin-64.msi").Hash -eq "059043FA984198D9DDA97956D8B67C8F78C39B750EFF1BF17BB49DE02F57289D"; msiexec /i "$d\\GrassMarlin-64.msi"'],
      ['Canlı yakalamasız MSI (yalnızca PCAP içe aktarma)', '$d="$env:USERPROFILE\\Downloads"; Invoke-WebRequest -Uri "https://github.com/nsacyber/GRASSMARLIN/releases/download/v3.2.1/GrassMarlin-NoLivePcap.msi" -OutFile "$d\\GrassMarlin-NoLivePcap.msi"; (Get-FileHash "$d\\GrassMarlin-NoLivePcap.msi").Hash -eq "D76F735EC0AB8BE07CEE3B803E4BA94B38930111477B21B46C485EDA65C265C5"; msiexec /i "$d\\GrassMarlin-NoLivePcap.msi"'],
      ['Windows\'ta yerleşik yakalama (pktmon → pcapng)', 'pktmon start --capture --pkt-size 0 -f C:\\pcap\\ics.etl\n# ... trafik toplandıktan sonra:\npktmon stop\npktmon etl2pcap C:\\pcap\\ics.etl -o C:\\pcap\\ics.pcapng'],
      ['Wireshark dumpcap ile halka tampon yakalama', '& "C:\\Program Files\\Wireshark\\dumpcap.exe" -D\n& "C:\\Program Files\\Wireshark\\dumpcap.exe" -i 1 -b filesize:100000 -b files:10 -w C:\\pcap\\ics.pcapng']
    ]
  },
  {
    id: 'run', no: '04', name: 'Çalıştırma & parametreler', en: 'Java bayrakları · -nopcap · -noplugins', env: 'linux',
    intro: 'Kılavuz bölüm 7.2: JAR\'dan önceki argümanlar Java\'ya, sonrakiler GrassMarlin\'e gider. -nopcap canlı yakalamayı kapatır, -noplugins eklentileri yüklemez.',
    items: [
      ['Kılavuzdaki ayarlarla elle başlat (bellek: 4 GB)', 'J8=$(ls -d /usr/lib/jvm/bellsoft-java8-full* | head -1); GMJAR=$(find ~/grassmarlin -iname "grassmarlin*.jar" | head -1); cd "$(dirname "$GMJAR")" && "$J8/bin/java" -Dnio.mx=1024mb -Dnio.ms=512mb -server -Xms4g -Xmx4g -XX:+UseG1GC -XX:+DisableExplicitGC -XX:NewSize=1g -XX:MaxGCPauseMillis=2000 -jar "$GMJAR"'],
      ['Canlı yakalama kapalı (yalnızca dosya içe aktarma)', 'grassmarlin -nopcap'],
      ['Eklentiler kapalı (güvenlik: bilinmeyen eklenti yükleme)', 'grassmarlin -noplugins'],
      ['Canlı pasif dinleme (root gerekir)', 'sudo -E env PATH="$HOME/.local/bin:$PATH" grassmarlin'],
      ['Bellek göstergesi kırmızıysa: daha büyük yığın', 'sed -i \'s/-Xms1g -Xmx2g/-Xms2g -Xmx6g/\' ~/.local/bin/grassmarlin && grep Xmx ~/.local/bin/grassmarlin'],
      ['Oturum dosyası (.gm3 = içinde XML olan ZIP) içeriğine bak', 'unzip -l oturum.gm3']
    ]
  },
  {
    id: 'cap', no: '05', name: 'PCAP yakalama (pasif)', en: 'SPAN/mirror port veya TAP', env: 'linux',
    intro: 'GrassMarlin aktif tarama yapmaz; trafiği bir anahtarın SPAN/mirror portundan veya ağ TAP\'ından pasif dinleyip kaydet, sonra içe aktar.',
    items: [
      ['Arayüzleri listele', 'ip -br link; sudo tcpdump -D'],
      ['Tam yakalama (paketlerin tamamı)', 'sudo tcpdump -i {IFACE} -s 0 -n -w {PCAP}'],
      ['Saatlik dosyalara bölerek, 24 saat sakla', 'sudo tcpdump -i {IFACE} -s 0 -n -G 3600 -W 24 -w "ics_%Y%m%d_%H%M.pcap"'],
      ['Yalnızca ICS protokolleri (BPF filtresi)', 'sudo tcpdump -i {IFACE} -s 0 -n -w {PCAP} \'tcp port 502 or tcp port 102 or port 20000 or tcp port 2404 or port 44818 or udp port 2222 or udp port 47808 or tcp port 4840 or udp portrange 34962-34964 or tcp port 1911 or udp port 9600 or ether proto 0x8892 or ether proto 0x88b8 or ether proto 0x88cc\''],
      ['dumpcap halka tampon (100 MB × 10 dosya)', 'sudo dumpcap -i {IFACE} -b filesize:100000 -b files:10 -w {DIR}/ics.pcapng'],
      ['Belirli bir alt ağ', 'sudo tcpdump -i {IFACE} -s 0 -n -w {PCAP} net 10.10.1.0/24'],
      ['Yakalamayı telefona gönder (Python ile geçici paylaşım)', 'cd {DIR} && python3 -m http.server 8000   # telefonda: http://BILGISAYAR_IP:8000']
    ]
  },
  {
    id: 'prep', no: '06', name: 'PCAP hazırlama', en: 'capinfos · editcap · mergecap', env: 'linux',
    intro: 'Büyük veya çok parçalı kayıtları GrassMarlin\'e ya da bu uygulamaya vermeden önce düzenle.',
    items: [
      ['Kayıt özeti (süre, paket, biçim)', 'capinfos {PCAP}'],
      ['pcapng → pcap dönüştür', 'editcap -F pcap {PCAP} cikti.pcap'],
      ['Parçaları birleştir (zaman sırasına göre)', 'mergecap -w birlesik.pcapng {DIR}/ics_*.pcap'],
      ['100 bin paketlik parçalara böl', 'editcap -c 100000 {PCAP} parca.pcap'],
      ['Yinelenen paketleri at', 'editcap -D 1000 {PCAP} tekil.pcap'],
      ['Yalnızca ICS trafiğini ayıkla', 'tshark -r {PCAP} -Y "modbus or s7comm or dnp3 or iec60870_104 or enip or cip or bacnet or opcua or pn_dcp or goose" -w ics_yalniz.pcapng'],
      ['Telefondaki uygulama için küçült (ilk 200 bin paket)', 'editcap -r {PCAP} kucuk.pcap 1-200000']
    ]
  },
  {
    id: 'tshark', no: '07', name: 'tshark ile ICS analizi', en: 'Linux veya Termux', env: 'linux',
    intro: 'GrassMarlin\'in gösterdiği düğüm/bağlantı/protokol bilgilerini komut satırından çıkar. Termux\'ta da aynen çalışır (Termux kategorisine bak).',
    items: [
      ['Protokol hiyerarşisi', 'tshark -r {PCAP} -q -z io,phs'],
      ['IP konuşmaları (mantıksal bağlantılar)', 'tshark -r {PCAP} -q -z conv,ip'],
      ['MAC uç noktaları + üretici adları', 'tshark -r {PCAP} -q -N m -z endpoints,eth'],
      ['Modbus: kim kime, hangi fonksiyon', 'tshark -r {PCAP} -Y modbus -T fields -e ip.src -e ip.dst -e mbtcp.unit_id -e modbus.func_code | sort | uniq -c | sort -rn | head -40'],
      ['Modbus yazma işlemleri', 'tshark -r {PCAP} -Y "modbus.func_code in {5 6 15 16 22 23}" -T fields -e frame.time -e ip.src -e ip.dst -e modbus.func_code'],
      ['S7comm fonksiyonları', 'tshark -r {PCAP} -Y s7comm -T fields -e ip.src -e ip.dst -e s7comm.param.func | sort | uniq -c | sort -rn'],
      ['DNP3 adresleri ve fonksiyonları', 'tshark -r {PCAP} -Y dnp3 -T fields -e ip.src -e ip.dst -e dnp3.src -e dnp3.dst -e dnp3.al.func | sort | uniq -c | sort -rn'],
      ['IEC 60870-5-104 ASDU tipleri', 'tshark -r {PCAP} -Y iec60870_asdu -T fields -e ip.src -e ip.dst -e iec60870_asdu.typeid | sort | uniq -c | sort -rn'],
      ['EtherNet/IP cihaz kimlikleri (ListIdentity)', 'tshark -r {PCAP} -Y "enip.command == 0x0063" -V | grep -iE "Product Name|Vendor ID|Serial|Device Type" | sort -u'],
      ['BACnet servisleri', 'tshark -r {PCAP} -Y bacapp -T fields -e ip.src -e ip.dst -e bacapp.type -e bacapp.confirmed_service -e bacapp.unconfirmed_service | sort | uniq -c | sort -rn'],
      ['PROFINET istasyon adları (DCP)', 'tshark -r {PCAP} -Y pn_dcp -V | grep -iE "NameOfStation|TypeOfStation" | sort -u'],
      ['IEC 61850 GOOSE yayıncıları', 'tshark -r {PCAP} -Y goose -V | grep -i gocbRef | sort -u'],
      ['LLDP komşuları (anahtar/port)', 'tshark -r {PCAP} -Y lldp -V | grep -iE "System Name|Port Id|Port Description" | sort -u'],
      ['Terminal arayüzünde incele', 'termshark -r {PCAP}']
    ]
  },
  {
    id: 'termux', no: '08', name: 'Termux (telefonda)', en: 'root gerekmez — kayıt okuma', env: 'termux',
    intro: 'GrassMarlin bir masaüstü (JavaFX) uygulamasıdır; telefonda doğrudan çalışmaz. Telefonda kaydı bu uygulamanın Harita sekmesiyle veya Termux\'ta tshark ile incele.',
    items: [
      ['Termux\'un bu uygulamadan komut almasına izin ver (bir kez, elle yapıştır)', 'mkdir -p ~/.termux && echo "allow-external-apps=true" >> ~/.termux/termux.properties && termux-reload-settings', 'manual'],
      ['Depolama izni (İndirilenler klasörüne erişim)', 'termux-setup-storage'],
      ['tshark kur (root-repo içinde)', 'pkg update -y && pkg install -y root-repo && pkg install -y tshark'],
      ['termshark kur (terminal Wireshark arayüzü)', 'pkg install -y root-repo && pkg install -y termshark'],
      ['İndirilenlerdeki kayıtları listele', 'ls -lh ~/storage/downloads/*.pcap* 2>/dev/null || echo "Download klasöründe pcap yok"'],
      ['Protokol özeti', 'tshark -r ~/storage/downloads/{PCAP} -q -z io,phs'],
      ['IP konuşmaları', 'tshark -r ~/storage/downloads/{PCAP} -q -z conv,ip'],
      ['Modbus fonksiyonları', 'tshark -r ~/storage/downloads/{PCAP} -Y modbus -T fields -e ip.src -e ip.dst -e modbus.func_code | sort | uniq -c | sort -rn | head'],
      ['S7comm fonksiyonları', 'tshark -r ~/storage/downloads/{PCAP} -Y s7comm -T fields -e ip.src -e ip.dst -e s7comm.param.func | sort | uniq -c | sort -rn'],
      ['termshark ile aç', 'termshark -r ~/storage/downloads/{PCAP}'],
      ['GrassMarlin kılavuzunu (PDF) indir', 'cd ~/storage/downloads && curl -LO "https://github.com/nsacyber/GRASSMARLIN/raw/master/GRASSMARLIN%20User%20Guide.pdf"'],
      ['Kaynak kodu ve parmak izlerini indir', 'pkg install -y git && git clone --depth 1 https://github.com/nsacyber/GRASSMARLIN ~/GRASSMARLIN && ls ~/GRASSMARLIN/GM3/data/fingerprint | head -40']
    ]
  },
  {
    id: 'root', no: '09', name: 'Telefonda canlı yakalama', en: 'yalnızca root\'lu cihaz', env: 'root',
    intro: 'Android\'de ağ arayüzünü dinlemek root ister. Kaydı alıp Harita sekmesinde aç.',
    items: [
      ['tcpdump kur', 'pkg install -y root-repo && pkg install -y tcpdump tsu'],
      ['Arayüzleri gör', 'ip -br link'],
      ['Wi-Fi arayüzünü kaydet (Ctrl+C ile durdur)', 'tcpdump -i wlan0 -s 0 -n -w /sdcard/Download/{PCAP}'],
      ['USB-Ethernet adaptörü (genelde eth0)', 'tcpdump -i eth0 -s 0 -n -w /sdcard/Download/{PCAP}']
    ]
  },
  {
    id: 'verify', no: '10', name: 'Doğrulama (SHA256)', en: 'resmî FileHash.md değerleri', env: 'linux',
    intro: 'İndirdiğin dosyanın değiştirilmediğini resmî depodaki FileHash.md ile karşılaştır.',
    items: [
      ['Kali paketi', 'echo "ffb3960e21479439c714f1df64f58ed45da80d7e1b8fb7a5cea976c574d18a6e  grassmarlin_3.2.1.kali-1_amd64.deb" | sha256sum -c'],
      ['Ubuntu 16.04 paketi', 'echo "5769e7ab566d0b985da08c8f5e973b70bda7c56ad821d446ec29775f4e7f9e5c  grassmarlin_3.2.1.ubuntu1604-1_amd64.deb" | sha256sum -c'],
      ['Debian 8 paketi', 'echo "18d1af2b8f4a586933b05f6928fa810eda89118fe9309cb6eca74086a28b26dd  grassmarlin_3.2.1.debian8-1_amd64.deb" | sha256sum -c'],
      ['Windows ZIP (64-bit)', 'echo "6b342be182d88b96a4889102f8feea5d35c6f8b96baaa597209fe137131d686a  GrassMarlin-Win-64.zip" | sha256sum -c'],
      ['Windows Full EXE', 'echo "fa7a2812e620c0038d61c0b6c37d7ca3e663945dd4bc928477126cc7b1588437  GrassMarlin-Full-x64.exe" | sha256sum -c'],
      ['Resmî karma listesini oku', 'curl -s https://raw.githubusercontent.com/nsacyber/GRASSMARLIN/master/FileHash.md | grep -A3 "###"']
    ]
  },
  {
    id: 'fix', no: '11', name: 'Sorun giderme', en: 'Java · JavaFX · manuf · libpcap', env: 'linux',
    intro: 'En sık görülen hatalar ve çözümleri.',
    items: [
      ['"javafx…" sınıf bulunamadı → yanlış Java çalışıyor', 'update-alternatives --list java; ls -d /usr/lib/jvm/*; java -version'],
      ['Java 8\'i varsayılan yap (isteğe bağlı)', 'sudo update-alternatives --config java'],
      ['Üretici (OUI) dosyası yok: Wireshark 4.2+ "manuf" dosyasını artık kurmuyor — yeniden üret', 'ls -l /usr/share/wireshark/manuf 2>/dev/null || (tshark -G manuf | sudo tee /usr/share/wireshark/manuf > /dev/null && echo "manuf oluşturuldu")'],
      ['Canlı yakalama başlamıyor (JNetPcap → libpcap)', 'sudo apt install -y libpcap0.8 && ls -l /usr/lib/x86_64-linux-gnu/libpcap.so* \nsudo ln -sf /usr/lib/x86_64-linux-gnu/libpcap.so.0.8 /usr/lib/x86_64-linux-gnu/libpcap.so'],
      ['Ekran açılmıyor (Wayland) → X11 ile dene', 'GDK_BACKEND=x11 grassmarlin -nopcap'],
      ['Ayrıntılı günlük (konsol çıktısını dosyaya al)', 'grassmarlin -nopcap 2>&1 | tee ~/grassmarlin_log.txt'],
      ['Bellek yetersiz (OutOfMemoryError)', 'free -h; sed -i \'s/-Xmx[0-9]*g/-Xmx6g/\' ~/.local/bin/grassmarlin']
    ]
  },
  {
    id: 'src', no: '12', name: 'Kaynak kod', en: 'GitHub · ant ile derleme', env: 'linux',
    intro: 'Depo 14 Nisan 2023\'te arşivlendi (salt okunur). Lisans LGPL-3.0. Derleme için JDK 8 (JavaFX) + ant ve antlr-4.5, commons-io-2.4, commons-lang3-3.3.2 kütüphaneleri gerekir.',
    items: [
      ['Kaynağı indir', 'git clone --depth 1 https://github.com/nsacyber/GRASSMARLIN && cd GRASSMARLIN/GM3 && ls'],
      ['Parmak izlerini incele (119 dosya)', 'ls GRASSMARLIN/GM3/data/fingerprint | wc -l && grep -l "<DstPort>502</DstPort>" GRASSMARLIN/GM3/data/fingerprint/*.xml'],
      ['Gerekli kütüphaneler listesi', 'cat GRASSMARLIN/GM3/lib/Required_libs.txt'],
      ['ant ile derle (dağıtım klasörü: build/app)', 'sudo apt install -y ant && cd GRASSMARLIN/GM3 && JAVA_HOME=$(ls -d /usr/lib/jvm/bellsoft-java8-full* | head -1) ant -f build-ant.xml distribution']
    ]
  }
];

window.GM_QUICK = [
  ['uname -a', 'uname'],
  ['getprop ro.product.model; getprop ro.build.version.release', 'cihaz'],
  ['ls -lh /sdcard/Download 2>&1 | head -40', 'İndirilenler'],
  ['ip -br addr 2>&1 || ifconfig 2>&1', 'IP'],
  ['ping -c 3 1.1.1.1', 'ping'],
  ['df -h /data /sdcard 2>&1', 'disk'],
  ['cat /proc/net/arp 2>&1', 'ARP'],
  ['date', 'tarih']
];


## Ülesanne 6 — HTTPS, pöördproxy ja väljalase

### 1. Kirjuta nginxi seadistuse kontroll: kas port 80 suunab 301-ga ja kas kolm edastuspäist on kohal — ja mida iga puuduja rakenduses lõhub.

Nginxi seadistuse kontrollimiseks loodi funktsioon `auditProxy`.  
Puuduliku seadistuse korral tuvastati 4 puudust, korrektse seadistuse korral 0 puudust.  

| Puuduv seadistus   | Tagajärg                                           |
| ------------------ | -------------------------------------------------- |
| 301 ümbersuunamine | HTTP-päringuid ei suunata HTTPS-ile.               |
| Host               | Rakendus ei saa algset hostinime.                  |
| X-Forwarded-For    | Rakendus ei tuvasta kliendi tegelikku IP-aadressi. |
| X-Forwarded-Proto  | Rakendus ei tuvasta algset protokolli.             |

---

### 2. Käivita nginx konteineris loengu ✓ seadistusega ja suuna ta oma rakendusele.

Nginx käivitati Docker-konteineris ning seadistati Expressi rakenduste pöördproxy'na.  
Kontrolliti päringute edastamist nginxist rakendustele.  
HTTPS-protokolli edastamist simuleeriti päise `X-Forwarded-Proto` abil, tegelikku TLS-ühendust ei loodud.  

---

### 3. Päri sama otspunkt kahe rakendusega (trust proxy sees ja väljas) ja pane kirja, mis IP ja protokolli rakendus kummalgi juhul nägi.

| Seadistus          | IP-aadress  | Protokoll |
| ------------------ | ----------- | --------- |
| trust proxy sees   | 203.0.113.7 | https     |
| trust proxy väljas | 127.0.0.1   | http      |

Sama päringu korral tuvastati erinevad IP-aadressid ja protokollid.  
Kui `trust proxy` oli sisse lülitatud, kasutati pöördproxy edastatud andmeid.  
Kui `trust proxy` oli välja lülitatud, kasutati otsese ühenduse andmeid.  
IP-aadress 203.0.113.7 oli kontrollis kasutatud simuleeritud kliendi aadress.  

---

### 4. Kirjuta, kes kolmest serverist mille eest vastutab — ja näita nginxi lisatud turvapäise peal, et rakendus seda ise EI teinud.

| Server                      | Vastutus                                                    |
| --------------------------- | ----------------------------------------------------------- |
| Veebiserver (webServer)     | HTTPS, päringute edastamine, ümbersuunamine ja turvapäised. |
| Rakendusserver (appServer)  | API, äriloogika ja autentimine.                             |
| Andmebaasiserver (dbServer) | Andmete säilitamine, päringud ja andmete terviklikkus.      |

Turvapäis `X-Content-Type-Options: nosniff` lisati nginxi seadistuses.  
Päise olemasolu kontrolliti pöördproxy kaudu saadud vastuses.  
Expressi rakendus seda päist ise ei lisanud.  

---

### 5. VIHJE: kui mõlemal juhul on IP sama, ei jõua X-Forwarded-For kohale.

Kontrolli tulemusena saadi erinevad IP-aadressid: `203.0.113.7` ja `127.0.0.1`.  
Sellega kinnitati, et `X-Forwarded-For` jõudis rakenduseni ja usaldatud pöördproxy korral kasutati selle väärtust.  

---

### 6. Kirjuta sertifikaadi seis: korras, uuenda või aegunud.

Sertifikaadi seisundi määramiseks loodi funktsioon `certificateState`.  
Kontrolliti kolme erinevat olukorda.  

| Kehtivuse lõpuni | Seisund |
| ---------------- | ------- |
| 60 päeva         | Korras  |
| 25 päeva         | Uuenda  |
| 0 päeva          | Aegunud |

Õppemudelis kasutati 90-päevast kehtivusaega ja 30-päevast uuendamispiiri.  
Reaalset sertifikaati ei väljastatud ega uuendatud.  

---

### 7. Kirjuta väljalaskekontroll, mis PEATAB puuduliku punkti peal, ja proovi teda nii täieliku kui puuduliku seisuga.

Väljalaskekontrolli lisati seitse kohustuslikku punkti.  

- Testid.
- Seadistus.
- HTTPS.
- Migratsioon.
- Tagasipööramine.
- Varukoopia ja taastamine.
- Monitooring.

| Kontrolli olukord           | Tulemus            |
| --------------------------- | ------------------ |
| Kõik 7 punkti täidetud      | Väljalase lubatud  |
| Puudub backup ja monitoring | Väljalase keelatud |

Puuduliku kontrollnimekirja korral väljalaset ei lubatud ning tagastati puuduvate punktide nimekiri.  

---

### 8. Tee tabel KUUEST reast: Let’s Encrypt ja ostetud sertifikaat kõrvuti.

| Omadus         | Let's Encrypt               | Ostetud sertifikaat                                 |
| -------------- | --------------------------- | --------------------------------------------------- |
| Hind           | Tasuta                      | Sõltub teenusepakkujast                             |
| Valideerimine  | DV                          | DV, OV või EV                                       |
| Kehtivusaeg    | Õppemudelis 90 päeva        | Sõltub sertifikaadi tüübist ja kehtivatest nõuetest |
| Uuendamine     | Automatiseeritav ACME abil  | Sõltub teenusepakkujast                             |
| Tehniline tugi | Dokumentatsioon ja kogukond | Sõltub teenusepakkuja tingimustest                  |
| Krüpteerimine  | TLS                         | TLS                                                 |

---

### 9. Seleta KOLM asja: miks trust proxy lõhub sageduspiirangu; miks lühike kehtivus on turvaomadus; ja miks varukoopia punkt küsib TAASTAMIST.

**Trust proxy ja sageduspiirang.**  
Ilma korrektse `trust proxy` seadistuseta võivad kõik kliendid paista ühe pöördproxy IP-aadressina.  
Liiga avatud usaldusseadistus võib aga võimaldada kliendil IP-aadressi võltsida ja sageduspiirangust mööda minna.  

**Sertifikaadi lühike kehtivusaeg.**  
Lühem kehtivusaeg vähendab kompromiteeritud sertifikaadi võimaliku väärkasutuse perioodi ning soodustab automaatset uuendamist.  

**Varukoopia taastamine.**  
Varukoopia olemasolu ei tõenda, et andmeid saab edukalt taastada.  
Taastamise kontrolliga kinnitatakse varukoopia kasutatavust enne tegelikku riket.  

---

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.

Kontrollkäsk:

`node materials/check-release.js`

Tulemus: 33 kontrolli OK.  

Kommiti sõnum: `C15 Ex6 — HTTPS, pöördproxy ja väljalase`.

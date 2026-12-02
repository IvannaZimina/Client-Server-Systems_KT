
## Ülesanne 1 — Mudelid, piirkonnad ja vastutus

### 1. Kirjuta kihtide nimekiri ja funktsioon, mis ütleb, kelle oma iga kiht on.
Konstandis `LAYERS` määrati kaheksa kihti ja konstandis `MODELS` teenusepakkuja hallatavate kihtide arv.  
Funktsiooniga `whoManages()` määrati iga kihi eest vastutaja.  
Kontrollimise tulemused:
| Kiht             | IaaS     | PaaS     | FaaS     | SaaS     |
| ---------------- | -------- | -------- | -------- | -------- |
| network          | provider | provider | provider | provider |
| servers          | provider | provider | provider | provider |
| virtualization   | provider | provider | provider | provider |
| operating system | you      | provider | provider | provider |
| runtime          | you      | provider | provider | provider |
| application      | you      | you      | you      | provider |
| data             | you      | you      | you      | you      |
| access           | you      | you      | you      | you      |

---

### 2. Loenda, mitu kihti jääb sinu õlule igas neljas mudelis.
Funktsiooniga `yourLayers()` loendati kasutaja hallatavad kihid.  
Kontrollimise tulemused:
| Mudel | Kasutaja kihid | Pakkuja kihid |
| ----- | -------------: | ------------: |
| IaaS  |              5 |             3 |
| PaaS  |              3 |             5 |
| FaaS  |              3 |             5 |
| SaaS  |              2 |             6 |
IaaS-is jääb kasutajale kõige rohkem ja SaaS-is kõige vähem hallatavaid kihte.  

---

### 3. Kontrolli, kas ANDMED ja ligipääs on kuskil pakkuja omad.
Kõigis neljas mudelis tagastas funktsioon `whoManages()` kihtide `data` ja `access` puhul väärtuse `you`.  
Andmed ja ligipääsuõigused jäävad alati kasutaja vastutusele.  
Automaatse kontrolli tulemus: **JAH**.  

---

### 4. Otsusta, kuhu läheb rakendus, millel on püsiv WebSocket-ühendus.
Funktsiooniga `suitableModel()` kontrolliti erinevate nõuete jaoks sobivat pilvemudelit.  
Kontrollimise tulemused:
| Nõue                       | Tulemus |
| -------------------------- | ------- |
| Püsiv WebSocket-ühendus    | paas    |
| Harva kasutatav funktsioon | faas    |
| Oma operatsioonisüsteem    | iaas    |
| Valmis tarkvaralahendus    | saas    |
Püsiva WebSocket-ühendusega rakenduse jaoks valiti PaaS, sest rakendus peab olema pidevalt kättesaadav.  

---

### 5. VIHJE: kui mõni mudel võtab andmed sinu käest ära, on funktsioon vale.
Konstandis `ALWAYS_YOURS` määrati kihid `data` ja `access`.  
Kontrollimisel ei tagastanud ükski mudel nende kihtide puhul väärtust `provider`.  
Vastutuse jaotus vastab ülesande tingimustele.  

---

### 6. Mõõda edasi-tagasi käik oma masina sees ja pane arv kirja.
Kohalik edasi-tagasi käik mõõdeti kontrollfaili `materials/check-models.js` käivitamisel.  
**Mõõdetud kohalik RTT: 1,22 ms.**  
Dublini arvutuslik minimaalne RTT on 20 ms ehk ligikaudu 16 korda suurem.  

---

### 7. Arvuta miinimum-RTT (round-trip time) viie piirkonna jaoks ette antud vahemaadest ja järjesta nad.
Arvutustes kasutati signaali levimiskiirust valguskaablis 200 000 km/s.  
RTT arvutamisel arvestati signaali liikumist sihtkohta ja tagasi.  
Valem: `RTT = (2 × km / 200000) × 1000`.  
Arvutuse tulemused:
| Piirkond       | Linn      |  Vahemaa | Minimaalne RTT | EL  |
| -------------- | --------- | -------: | -------------: | --- |
| sweden-central | Gävle     |   444 km |         4,4 ms | Jah |
| west-europe    | Amsterdam | 1 458 km |        14,6 ms | Jah |
| north-europe   | Dublin    | 2 003 km |        20,0 ms | Jah |
| east-us        | Virginia  | 7 239 km |        72,4 ms | Ei  |
| southeast-asia | Singapur  | 9 269 km |        92,7 ms | Ei  |
Piirkonnad järjestati kasvava RTT järgi.  
Tegemist on arvutatud füüsikalise miinimumiga, mitte tegeliku võrguviivituse mõõtmisega.  

---

### 8. Tee tabel KUUEST reast: mudel, näide, sinu kihid, mis kaob sinu õlult.
| Mudel | Näide                    | Sinu kihid | Mis kaob sinu õlult                               |
| ----- | ------------------------ | ---------: | ------------------------------------------------- |
| IaaS  | Azure Virtual Machines   |          5 | Võrk, serverid, virtualiseerimine                 |
| PaaS  | Azure App Service        |          3 | Lisaks operatsioonisüsteem ja käituskeskkond      |
| PaaS  | Azure Database for MySQL |          3 | Andmebaasiserveri ja käituskeskkonna haldamine    |
| FaaS  | Azure Functions          |          3 | Operatsioonisüsteemi ja käituskeskkonna haldamine |
| SaaS  | Microsoft 365            |          2 | Lisaks rakenduse haldamine                        |
| SaaS  | Microsoft Teams          |          2 | Rakenduse ja taristu haldamine                    |

---

### 9. Seleta KOLM asja: miks PaaS ja FaaS on sama vastutus; miks kolm tsooni ei ole katastroofitaluvus; ja miks isikuandmed piiravad VALIKUT, mitte vastust.
1. **Miks PaaS ja FaaS on sama vastutus?**  
   Mõlemas mudelis jäävad kasutaja vastutusele rakendus, andmed ja ligipääs.  
   Erinevus seisneb rakenduse tööajas ja arveldamises.  
   PaaS-is võib rakendus pidevalt töötada, FaaS-is käivitatakse funktsioon sündmuse või päringu peale.  
2. **Miks kolm tsooni ei ole katastroofitaluvus?**  
   Käideldavustsoonid asuvad sama piirkonna sees ja kaitsevad üksiku hoone või andmekeskuse rikke eest.  
   Terve linna või piirkonna rikke korral on vaja kasutada teist geograafilist piirkonda.  
3. **Miks isikuandmed piiravad VALIKUT, mitte vastust?**  
   Ülesandes rakendatud EL-i piirangu korral jääb viiest piirkonnast valikusse kolm.  
   Ilma piiranguta on valikus viis piirkonda.  
   Mõlemal juhul on lähim piirkond Gävle, mille minimaalne RTT on 4,4 ms.  
   Kui andmed peavad jääma EL-i, kehtib sama nõue ka varukoopiate kohta.  

---

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.
Automaatsete kontrollide tulemus: **29 kontrolli OK**.  
JavaScripti süntaksi ja TypeScripti kontroll läbiti ilma vigadeta.  
Kasutatav kommiti käsk:
```cmd
git add -A && git commit -m "C14 Ex1 — mudelid, piirkonnad ja vastutus"
```

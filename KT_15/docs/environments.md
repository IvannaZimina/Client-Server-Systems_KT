
## Ülesanne 1 — Keskkonnad ja majutuse valik


### 1. Tee Express-server, mille üks marsruut viskab vea.

Loodi Express-server, mille marsruut `/crash` viskab vea TEST ERROR.  
Sama serveri kood käivitati terminalis erinevate NODE_ENV väärtustega.  

---

### 2. Käivita ta arenduses ja tootmises; võrdle vastuse SISU ja pikkust.

| NODE_ENV    | HTTP staatus | Vastuse pikkus | Virna jälg vastuses |
| ----------- | -----------: | -------------: | ------------------- |
| development |          500 |     1880 baiti | Sees                |
| production  |          500 |      148 baiti | Väljas              |

Mõlemas keskkonnas tagastati HTTP staatus 500.  
Arenduskeskkonnas sisaldas vastus veateadet ja virna jälge.  
Tootmiskeskkonnas oli vastus 92,13% väiksem ning virna jälg puudus.  
Serveri terminalis kuvati veateade mõlemas keskkonnas.  
 

---

### 3. Kirjuta seadistuse lugeja, mis VISKAB puuduva nõutud võtme peal.

Failis `deploy/environments.js` realiseeriti funktsioon `readEnvConfig(env)`.  
Muutujate DB_URL ja SESSION_SECRET puudumisel visatakse viga ning rakenduse käivitamine katkestatakse.  
Tundmatu keskkonna korral tekib RangeError.  

---

### 4. Otsusta, millistel muutujatel tohib vaikeväärtus olla.

| Muutuja        | Vaikeväärtus   |
| -------------- | -------------- |
| PORT           | Lubatud        |
| LOG_LEVEL      | Lubatud        |
| SESSION_SECRET | Ei ole lubatud |
| DB_PASSWORD    | Ei ole lubatud |
| API_KEY        | Ei ole lubatud |

Vaikeväärtused on lubatud mittesalajastel seadistustel.  
Saladused ja autentimisandmed peavad tulema keskkonnamuutujatest.  

---

### 5. VIHJE: kui virna jälg tuli mõlemal juhul, ei ole NODE_ENV kohale jõudnud.

NODE_ENV väärtuse mõju kinnitati praktilise katsega.  
Virna jälg sisaldus ainult arenduskeskkonna HTTP-vastuses.  
Tootmiskeskkonnas jäi detailne veainfo serverisse.  
 
---

### 6. Kirjuta üheksa tööd ja märgi, millised jäävad igas variandis sinule.

| Töö                 | PaaS | VPS | Serv |
| ------------------- | ---- | --- | ---- |
| Rakenduse haldamine | Jah  | Jah | Jah  |
| Operatsioonisüsteem | Ei   | Jah | Ei   |
| Käituskeskkond      | Ei   | Jah | Ei   |
| Juurutamine         | Ei   | Jah | Ei   |
| Võrk                | Ei   | Jah | Ei   |
| TLS                 | Ei   | Jah | Ei   |
| Skaleerimine        | Ei   | Jah | Ei   |
| Seire               | Ei   | Jah | Ei   |
| Varundamine         | Jah  | Jah | Ei   |

Tööde jaotus määrati failis `deploy/environments.js`.  

---

### 7. Loenda kokku ja võrdle: PaaS, VPS ja serv.

| Majutus | Kasutaja töid |
| ------- | ------------: |
| PaaS    |             2 |
| VPS     |             9 |
| Serv    |             1 |

PaaS võtab ära seitse tööd üheksast.  
VPS-i puhul jäävad kõik üheksa tööd kasutajale.  

---

### 8. Tee tabel KUUEST reast: valik, sinu töid, mis tuleb kaasa, mis on hind.

| Valik                        | Kasutaja töid | Mis tuleb kaasa         | Hind või piirang         |
| ---------------------------- | ------------: | ----------------------- | ------------------------ |
| VPS õppimiseks               |             9 | Virtuaalserver          | Suurem ajakulu           |
| VPS täielikuks kontrolliks   |             9 | Paindlik seadistus      | Haldusvastutus           |
| PaaS väikesele meeskonnale   |             2 | Hallatud infrastruktuur | Teenusepakkuja piirangud |
| PaaS failisüsteemi vajadusel |             2 | Hallatud käituskeskkond | Püsisalvestuse vajadus   |
| Serv üksikarendajale         |             1 | Hallatud käituskeskkond | Piiratud keskkond        |
| Serv hajutatud rakendusele   |             1 | Automaatne skaleerimine | Platvormist sõltuvus     |

---

### 9. Seleta KOLM asja: miks NODE_ENV üllatab alles tootmises; miks saladusel ei tohi olla vaikeväärtust; ja miks „õpime VPS-i“ on eraldi otsus.

**NODE_ENV**  
Teekide käitumine võib sõltuda keskkonnast ka siis, kui rakenduse kood ei muutu.  
Express peidab tootmiskeskkonnas virna jälje automaatselt.  

**Saladuse vaikeväärtus**  
Vaikimisi määratud saladus võib olla teistele teada ja ohustada rakenduse turvalisust.  
Puuduva saladuse korral on turvalisem rakenduse käivitamine katkestada.  

**VPS õppimise eesmärgil**  
VPS võimaldab õppida serveri seadistamist ja haldamist.  
See on õppimise eesmärk, mitte tingimata kõige lihtsam majutuse valik.  

---

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.

Kõik 23 automaatset kontrolli läbiti edukalt.  

Kommiti sõnum: `C15 Ex1 — keskkonnad ja majutuse valik`.  

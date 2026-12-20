
## Ülesanne 6 — Taastumine ja tervik

### 1. Kirjuta taasteharjutus: kolm reeglit, kolm eri leidu.

Loodi funktsioon `recoveryDrill()`, mis kontrollib taastamise valmisolekut kolme tingimuse põhjal.  

| Kontroll                                 | Lubatud piir                |
| ---------------------------------------- | --------------------------- |
| Viimasest taasteharjutusest möödunud aeg | Kuni 90 päeva               |
| Mõõdetud taastamisaeg (RTO)              | Kuni lubatud taastamisajani |
| Varukoopia vanus                         | Kuni 24 tundi               |

Nõuetekohase seisundi kontrollimisel ei tuvastatud ühtegi puudust.  
Taastamise valmisolekut kontrolliti õppemudeli abil.  

---

### 2. Vaata, mis juhtub, kui taastamist ei ole aasta proovitud.

Kontrolliti olukorda, kus viimasest taasteharjutusest oli möödunud 400 päeva.  

| Kontroll               | Väärtus          | Tulemus |
| ---------------------- | ---------------- | ------- |
| Viimane taasteharjutus | 400 päeva tagasi | Puudus  |
| Mõõdetud RTO           | 180 minutit      | Puudus  |
| Varukoopia vanus       | 72 tundi         | Puudus  |

Kokku tuvastati kolm puudust ning taastamise valmisoleku kontroll ebaõnnestus.  

---

### 3. VIHJE: RTO on mõõdetud arv; lubatud aeg ei ole mõõtmine.

RTO määrab süsteemi taastamiseks lubatud maksimaalse aja.  
Tegeliku taastamise kestus tuleb mõõta taasteharjutuse ajal.  
Õppemudelis võrreldi 180-minutilist taastamisaega lubatud 60 minutiga.  
Tegelikku andmebaasi taastamist selles katses ei teostatud.  

---

### 4. Kirjuta päringu tee koos loengunumbrite ja aja-eelarvega ning mõõda üks päring läbi kahe kihi, jagades aja osadeks.

Käivitati kohalik HTTP-server, mis suhtles MySQL-i andmebaasiga.  
Serverile saadeti päring, mille töötlemisel loeti andmebaasist sündmuste andmed ja koostati JSON-vastus.  
Päring lõpetati edukalt HTTP-koodiga 200.  

| Päringu osa      | Mõõdetud kestus | Osakaal |
| ---------------- | --------------: | ------: |
| Andmebaas        |         2,02 ms |     38% |
| Rakendus ja võrk |         3,36 ms |     62% |
| Kokku            |         5,38 ms |    100% |

Päringu kogukestus jagunes andmebaasi ning rakenduse ja võrgu vahel.  
Päringu kaheksa sammu ja nende aja-eelarve on esitatud punktis 6.  

---

### 5. Kirjuta funktsioon, mis nimetab eelarvest välja mineva SUURIMA osa.

Loodi funktsioon `fitsBudget()`, mis arvutab päringu kogukestuse ja tuvastab eelarve ületamise korral suurima ajakuluga osa.  
Kontrollimiseks kasutati etteantud mudeli väärtusi.  

| Päringu osa   | Kestus |
| ------------- | -----: |
| DNS           |  40 ms |
| Pöördproxy    |   8 ms |
| Marsruutimine |   4 ms |
| Andmebaas     | 420 ms |
| Vastus        |  12 ms |
| Kokku         | 484 ms |

200 ms aja-eelarve ületati 284 ms võrra.  
Suurimaks ajakuluks tuvastati andmebaas, mille päringu kestus oli 420 ms.  
Seetõttu tuleb kõigepealt optimeerida andmebaasipäringut, mitte marsruutimist.  

---

### 6. Tee tabel KAHEKSAST reast: päringu tee samm, tema loeng ja aja-eelarve.

| Päringu samm       | Loeng | Aja-eelarve |
| ------------------ | ----- | ----------: |
| DNS ja TLS         | C15   |       60 ms |
| Pöördproxy         | C15   |       10 ms |
| Marsruutimine      | C03   |        5 ms |
| Õiguste kontroll   | C11   |       10 ms |
| Valideerimine      | C12   |        5 ms |
| Andmebaas          | C09   |       40 ms |
| Vastuse koostamine | C04   |       10 ms |
| Renderdus          | C16   |       60 ms |

Päringu kogu aja-eelarve oli 200 ms.  
Suurima aja-eelarvega sammud olid DNS ja TLS ning renderdus, mõlemad 60 ms.  

---

### 7. Seleta KOLM asja: miks parandatakse suurimat osa, mitte lihtsaimat; miks proovimata varukoopia ei ole varukoopia; ja miks iga uus kiht on hoolduskulu.

**Suurima ajakuluga osa optimeerimine.**  
Päringu suurima ajakuluga osa mõjutab kogukestust kõige rohkem.  
Väiksema osa optimeerimine võib nõuda tööd, kuid anda kogutulemusele väga väikese mõju.  

**Varukoopia taastamise kontroll.**  
Varukoopia olemasolu ei tõenda, et andmed on terviklikud ja taastatavad.  
Süsteemi taastamise võimalust ning tegelikku taastamisaega saab kinnitada ainult taasteharjutusega.  

**Uue kihi hoolduskulu.**  
Iga uus süsteemikiht vajab seadistamist, uuendamist, monitooringut ja tõrgete käsitlemist.  
Uue tööriista kasutamine peab lahendama konkreetse probleemi ning selle kasu peab õigustama lisanduvat keerukust.  

---

### 8. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.

Kontrollkäsk: `node materials/check-summary.js`.  
Tulemus: 20 kontrolli OK.  

Kommiti sõnum: `C16 Ex6 — taastumine ja tervik`.  

Kursuse kokkuvõte:  
Kõige parem arhitektuur on see, millest sa kell kolm öösel aru saad.  

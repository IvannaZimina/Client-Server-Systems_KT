
## Ülesanne 5 — Serverita ja servaarvutus

### 1. Kirjelda kolm sidumise liiki ja tee funktsioon, mis kirjutab KAHTE kohta.

- Päästik (trigger) — käivitab funktsiooni.
- Sisendsidumine (input binding) — loeb andmed ja annab need funktsioonile.
- Väljundsidumine (output binding) — kirjutab funktsioonist tagastatud väärtuse.
Funktsioonis kasutati nelja sidumist: üks päästik, üks sisend ja kaks väljundit.  
Ühe tagastusega kirjutati andmed andmebaasi ja järjekorda.
```json
{
  "database": { "id": 1 },
  "queue": { "orderId": 1 }
}
```
Sama töö käsitsi tegemiseks kulus viis sammu, sidumisega kaks.  

---

### 2. Arvuta GB-sekundid sama töö jaoks 128 MB ja 512 MB juures.

Koormus: 1 000 000 kutset, iga kutse kestus 200 ms.  

| Mälu   | Arvutus                 |      Tulemus |
| ------ | ----------------------- | -----------: |
| 128 MB | 1 000 000 × 0,125 × 0,2 |  25 000 GB-s |
| 512 MB | 1 000 000 × 0,5 × 0,2   | 100 000 GB-s |

Sama töö korral suurenes GB-sekundite arv neli korda.  

---

### 3. Kontrolli, mida teeb ümardus 10 ms ja 130 MB funktsiooniga.

Arvestuslik kestus ümardati 100 millisekundini ja mälu 256 megabaidini.  

| Kestus |   Mälu |    Tulemus |
| ------ | -----: | ---------: |
| 10 ms  | 130 MB | 0,025 GB-s |
| 100 ms | 256 MB | 0,025 GB-s |

Mõlemal juhul saadi sama tulemus.  

---

### 4. Vaata, kumb näidiskoormus mahub tasuta kvooti ja kumb ei mahu.

Tasuta kuukvoot on kasutatud mudelis 1 000 000 kutset ja 400 000 GB-s.  
Miljon lisakutset maksab 0,20 USD ja üks täiendav GB-s maksab 0,000016 USD.  

| Näitaja             | Väike koormus | Suur koormus |
| ------------------- | ------------: | -----------: |
| Kutsete arv         |       200 000 |    5 000 000 |
| Kestus              |        120 ms |       300 ms |
| Mälu                |        128 MB |       512 MB |
| GB-sekundid         |         5 000 |      750 000 |
| Kutseid üle kvoodi  |             0 |    4 000 000 |
| GB-s üle kvoodi     |             0 |      350 000 |
| Mahub tasuta kvooti |           Jah |           Ei |
| Kuutasu             |         0 USD |     6,40 USD |

Suure koormuse maksumus: 4 × 0,20 + 350 000 × 0,000016 = 6,40 USD.  

---

### 5. VIHJE: kui suurem mälu ei muutnud arvet, ei ole ta valemis.

GB-sekundite arvutamisel korrutatakse kutsete arv, mälu gigabaitides ja kestus sekundites.  
Mälu suurendamine 128 MB-lt 512 MB-ni suurendas arvutusressursside kasutust neli korda.  
Tegelik tasu sõltub ka tasuta kvoodi kasutamisest.  

---

### 6. Mõõda, kui kaua käivitub tühi Node protsess sinu masinas.

MÕÕDETUD: tühja Node.js protsessi käivitusaeg oli 87 ms.  
See on alumine piir, mitte pilvefunktsiooni tegelik külmkäivitusaeg.  
Pilves lisandub platvormi, rakenduse ja sõltuvuste käivitamine.  
Külmkäivituse vähendamise võimalused:
- Vähemalt ühe valmis eksemplari hoidmine — püsikulu.
- Premium-plaani kasutamine — suurem püsikulu.
- Perioodilised kutsed — võimalik lisakulu, tulemus ei ole garanteeritud.
- Väiksem pakett ja vähem sõltuvusi — täiendava püsikuluta.

---

### 7. Kirjuta otsustusreegel selle kohta, mis EI LÄHE kunagi serva, ja arvuta Ex1 mudeliga serva võit kolme käigu peal.

Failisüsteemi või pikka protsessoritööd vajav rakendus suunatakse Node.js keskkonda.  
Harvade kutsete korral sobib Functions tarbimisplaan ja püsiva koormuse korral App Service.  
Lühikeste päringute ja üle maailma paiknevate kasutajate korral sobib servaarvutus.  

| Kolm edasi-tagasi käiku | Arvutus    | Tulemus |
| ----------------------- | ---------- | ------: |
| Dublini kaudu           | 3 × 20 ms  | 60,0 ms |
| Servast                 | 3 × 0,3 ms |  0,9 ms |
| Aja kokkuhoid           | 60,0 − 0,9 | 59,1 ms |

Servaarvutuse korral vähenes mudelis võrgulatentsus 59,1 ms võrra.  

---

### 8. Tee tabel KUUEST reast: Node ja serv kõrvuti.

| Omadus         | Node.js                  | Servaarvutus             |
| -------------- | ------------------------ | ------------------------ |
| Käituskeskkond | Node.js protsess         | V8-isolaat               |
| Asukoht        | Valitud piirkond         | Kasutaja lähedal         |
| Käivitusaeg    | Pikem                    | Tavaliselt millisekundid |
| Failisüsteem   | Toetatud                 | Piiratud                 |
| Protsessoritöö | Sobib pikemaks tööks     | Sobib lühikeseks tööks   |
| Andmehoidlad   | SQL, NoSQL, Blob Storage | R2, D1, KV               |

---

### 9. Seleta KOLM asja: miks sidumine ei tee idempotentsust; miks tarbimisplaan on korraga odav ja aeglane; ja miks serv ei lahenda andmete asukohta.

1. **Sidumine ja idempotentsus.**  
   Sidumine lihtsustab andmete lugemist ja kirjutamist.  
   Korduva kutse korral võib sama toiming uuesti toimuda, seega tuleb idempotentsus eraldi tagada.
2. **Tarbimisplaani hind ja kiirus.**  
   Tarbimisplaanis makstakse tegeliku kasutuse eest.  
   Kui valmis eksemplari ei ole, lisandub esimesele kutsele külmkäivitusaeg.
3. **Serv ja andmete asukoht.**  
   Serv toob koodi kasutajale lähemale, kuid ei liiguta automaatselt andmeid.  
   Andmete asukohta, ligipääsu ja võrgulatentsust tuleb eraldi kontrollida.

---

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.

Kontrolliti JavaScripti süntaksit ja TypeScripti tüüpe.  
Kõik 29 automaatset kontrolli läbiti edukalt.  
```text
29 kontrolli OK
```
Kommiti käsk:
```bash
git add -A && git commit -m "C14 Ex5 — serverita ja servaarvutus"
```

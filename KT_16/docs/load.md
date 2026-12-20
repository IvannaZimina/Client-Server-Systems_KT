
## Ülesanne 5 — Andmebaas koormuse all

### 1. Käivita MySQL ja tekita tabelisse viiskümmend tuhat rida.

Käivitati Docker-konteiner `piletikassa-mysql`, mis kasutab MySQL 8.4.  
Loodi eraldi testandmebaas `piletikassa_load` ja tabel `customer`.  
Tabelisse lisati 50000 kirjet tuhande kirje kaupa.  
Pärast kontrolli lõpetamist eemaldati testandmebaas.  

---

### 2. Mõõda sama päring ILMA indeksita ja vaata EXPLAIN väljundit.

Mõõdeti kliendi otsimist e-posti aadressi järgi ilma indeksita.  
Pärast esimest soojenduspäringut tehti 20 mõõtmist.  
Päringu mõõdetud mediaanaeg oli 14,46 ms.  
EXPLAIN näitas täisskaneeringut (`type=ALL`) ja hinnanguliselt 49996 kontrollitavat rida.  

---

### 3. Lisa indeks, mõõda uuesti ja võrdle nii aega kui ridade arvu.

Veerule `email` lisati indeks `idx_customer_email` ning korrati sama päringu mõõtmist.  
Päringu mediaanaeg vähenes 1,49 millisekundini.  
EXPLAIN näitas indeksi kasutamist (`type=ref`) ja hinnanguliselt ühe rea kontrollimist.  
Päring muutus ligikaudu 9,7 korda kiiremaks.  

---

### 4. Kirjuta reegel, millal indeksit on vaja ja millal ta on kahjulik.

Loodi funktsioon `needsIndex()`, mis arvestab tabeli suurust, päringute sagedust ja filtreerimist.  
Väikese tabeli ning väheste päringute korral ei peetud indeksit vajalikuks.  
Õppemudelis ei lisatud indeksit veerule, mille järgi ei filtreerita.  
Indeks kiirendab lugemist, kuid võib aeglustada kirjutamisoperatsioone ning vajab täiendavat kettaruumi.  

---

### 5. VIHJE: kui EXPLAIN ütleb ikka ALL, ei kasutata sinu indeksit.

Enne indeksi lisamist näitas EXPLAIN tüüpi `ALL`.  
Pärast indeksi lisamist muutus päringu tüüp väärtuseks `ref`, mis kinnitas indeksi kasutamist.  

---

### 6. Jooksuta kuus aeglast päringut kogumiga 2 ja siis 6; võrdle kulunud aega ja seleta, kus vahe tekkis.

Käivitati kuus päringut, millest igaühe kestuseks määrati 200 ms.  
Võrreldi kahe ja kuue ühendusega kogumeid.  

| Kogumi suurus | Päringute laineid | Arvutuslik aeg | Mõõdetud aeg |
| ------------: | ----------------: | -------------: | -----------: |
|             2 |                 3 |         600 ms |       610 ms |
|             6 |                 1 |         200 ms |       205 ms |

Kahe ühendusega kogumis pidid ülejäänud päringud ootama vaba ühendust.  
Sama töö kestis ligikaudu kolm korda kauem kui kuue ühendusega kogumis.  

---

### 7. Leia koormuskõverast murdepunkt ja kirjuta diagnoos: järjekord, päring või rakendus.

Koormuskõvera analüüsimiseks kasutati etteantud mudeli mõõtmistulemusi.  

| Kasutajate arv |    p95 |
| -------------: | -----: |
|             10 |  45 ms |
|             25 |  52 ms |
|             50 |  61 ms |
|            100 | 190 ms |
|            200 | 940 ms |

Murdepunktiks määrati 100 kasutajat, sest p95 ületas seal kolmekordselt algtaseme.  
200 kasutaja korral suurenes vastuseaeg 940 millisekundini.  

Kitsaskoha tuvastamiseks loodi funktsioon `diagnosis()`.  

| Ooteaeg kogumis | Andmebaasi päringu aeg |  CPU | Diagnoos        |
| --------------: | ---------------------: | ---: | --------------- |
|          400 ms |                  20 ms |  30% | Ühenduste kogum |
|            5 ms |                 300 ms |  30% | Aeglane päring  |

Ainult koormuskõvera põhjal ei saa konkreetset kitsaskohta kindlalt määrata.  

---

### 8. Tee tabel KUUEST reast: ilma indeksita ja indeksiga kõrvuti.

| Omadus                  | Ilma indeksita             | Indeksiga                   |
| ----------------------- | -------------------------- | --------------------------- |
| Tabeli ridade arv       | 50000                      | 50000                       |
| Päringu mediaanaeg      | 14,46 ms                   | 1,49 ms                     |
| EXPLAIN tüüp            | ALL                        | ref                         |
| EXPLAIN ridade hinnang  | 49996                      | 1                           |
| Kirjutamisoperatsioonid | Indeksi hoolduskulu puudub | Indeksi hooldamise lisakulu |
| Kettaruumi kasutamine   | Väiksem                    | Suurem                      |

---

### 9. Seleta KOLM asja: miks EXPLAIN on tähtsam kui kellaaeg; miks aeglase päringu juures ei aita suurem kogum; ja miks sama rida kõigilt kasutajatelt mõõdab vahemälu.

**EXPLAIN ja päringu kestus.**  
Päringu täitmise aeg sõltub arvuti jõudlusest, koormusest ja vahemälust.  
EXPLAIN võimaldab tuvastada päringu täitmise viisi ning hinnata töödeldavate ridade arvu.  

**Ühenduste kogumi suurus.**  
Suurem kogum võimaldab käivitada rohkem päringuid samaaegselt, kuid ei muuda aeglast päringut iseenesest kiiremaks.  
Liiga suur kogum võib suurendada andmebaasi koormust ja viia kitsaskoha andmebaasi.  

**Vahemälu mõjutab koormustesti.**  
Sama rea korduv küsimine võib kasutada andmebaasi vahemällu salvestatud andmeid ega kajasta tegelikku mitmekesist koormust.  
Realistlikus koormustestis kasutatakse erinevaid andmeid ja päringuid.  

---

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.

Kontrollkäsk: `node materials/check-load.js`.  
Tulemus: 22 kontrolli OK.  

Kommiti sõnum: `C16 Ex5 — andmebaas koormuse all`.

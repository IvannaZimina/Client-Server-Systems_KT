
## Ülesanne 2 — Vearaportid ja mõõdikud

### 1. Tee server, mis on tahtlikult ebaühtlane, ja tee sada päringut.

Käivitati kohalik HTTP-server, mille päringute töötlemise kiirus oli tahtlikult ebaühtlane.  
Serverile saadeti 100 HTTP-päringut.  
Iga 20. päringu korral rakendati viivitust 120 ms, iga 25. päringu korral tagastati viga 500.  
Kokku registreeriti 4 ebaõnnestunud päringut, veamäär oli 4%.  

---

### 2. Arvuta keskmine, p50, p95 ja p99 SAMADEST mõõtmistest.

Kõik näitajad arvutati samade 100 päringu mõõtmistulemuste põhjal.  

| Mõõdik             | Mõõdetud väärtus |
| ------------------ | ---------------: |
| Keskmine           |             6 ms |
| p50                |             1 ms |
| p95                |             4 ms |
| p99                |           127 ms |
| Maksimaalne kestus |           133 ms |

---

### 3. Vaata, MILLINE neist näitab aeglasi ja milline mitte.

Keskmine, p50 ja p95 ei näidanud aeglaste päringute tegelikku mõju.  
p99 oli keskmisest ligikaudu 21 korda suurem ning näitas aeglaste päringute olemasolu.  
Selles katses oli p99 aeglaste päringute tuvastamiseks sobivam mõõdik kui p95.  

---

### 4. Arvuta sama asi üheksa kiire ja ühe aeglase päringu peal.

Kasutati üheksat 10 ms kestusega päringut ja ühte 2000 ms kestusega päringut.  

| Mõõdik   | Tulemus |
| -------- | ------: |
| Keskmine |  209 ms |
| p50      |   10 ms |
| p95      | 2000 ms |
| p99      | 2000 ms |

Keskmine 209 ms ei vastanud ühegi tegeliku päringu kestusele.  

---

### 5. VIHJE: kui aeglasi on 5%, siis p95 seisab veel kiires osas.

Kontrolliti mudelit, milles oli 19 kiiret päringut kestusega 10 ms ja üks aeglane päring kestusega 2000 ms.  

| Mõõdik                     | Tulemus |
| -------------------------- | ------: |
| Aeglaste päringute osakaal |      5% |
| p95                        |   10 ms |
| p99                        | 2000 ms |

p95 jäi kiirete päringute hulka, kuid p99 näitas aeglast päringut.  

---

### 6. Kirjuta hoiatus, mis vaatab MÄÄRA ja nõuab miinimumhulka päringuid.

Loodi funktsioon `shouldAlert()`, mis kontrollib päringute arvu, veamäära ja p95 väärtust.  
Hoiatuse miinimumtingimuseks määrati 20 päringut ning hoiatuse piirideks 5% veamäär või 500 ms p95.  

| Päringuid | Veamäär |    p95 | Hoiatus |
| --------: | ------: | -----: | ------- |
|       500 |      1% | 180 ms | Ei      |
|       500 |     12% | 180 ms | Jah     |
|       500 |      1% | 900 ms | Jah     |
|         3 |     33% | 900 ms | Ei      |

Kolme päringu põhjal hoiatust ei väljastatud, sest valim oli liiga väike.  

---

### 7. Kirjuta sõrmejälg, mis normaliseerib id-d ja räsid; saada sada veateadet eri id-dega ja loenda rühmi ning kirju.

Loodi funktsioon `fingerprint()`, mis asendab muutuvad identifikaatorid ja räsid ühtsete tähistega.  
Sama veagrupi kohta lubati saata kuni 3 teadet minutis.  
Kontrolliti 100 sama tüüpi veateadet erinevate identifikaatoritega ja ühte teist tüüpi veateadet.  

| Näitaja                        | Tulemus |
| ------------------------------ | ------: |
| Veateateid kokku               |     101 |
| Veagruppe                      |       2 |
| Saadetud teateid               |       4 |
| Esimese veagrupi esinemiskordi |     100 |

Vearaporti kontekstis säilitati ainult `requestId`, `route` ja `userId`.  
E-posti aadress ja parool jäeti kontekstist välja.  

---

### 8. Tee tabel KUUEST reast: logi ja vearaport kõrvuti.

| Omadus      | Logi                         | Vearaport                         |
| ----------- | ---------------------------- | --------------------------------- |
| Eesmärk     | Sündmuste registreerimine    | Vigade tuvastamine ja uurimine    |
| Sisu        | Info, hoiatused ja vead      | Vead ja nende kontekst            |
| Rühmitamine | Üksikud sündmused            | Sarnased vead ühes grupis         |
| Maht        | Võib sisaldada palju kirjeid | Piiratud teadete arv              |
| Teavitamine | Ei pruugi saata teavitusi    | Võimaldab saata veateavitusi      |
| Kasutamine  | Päringu ajaloo uurimine      | Korduvate probleemide tuvastamine |

---

### 9. Seleta KOLM asja: miks keskmine peidab saba; miks kolm päringut ei ole signaal; ja miks sõrmejälg ei tohi sisaldada id-d.

**Keskmine ja aeglased päringud.**  
Suur hulk kiireid päringuid vähendab keskmist vastuseaega ning peidab väheste aeglaste päringute mõju.  
Kõrged protsentiilid võimaldavad aeglasi päringuid paremini tuvastada.  

**Kolm päringut ei ole signaal.**  
Üks ebaõnnestunud päring kolmest annab veamääraks ligikaudu 33%.  
Nii väike valim ei võimalda usaldusväärselt hinnata rakenduse üldist seisundit.  

**Sõrmejälg ja muutuvad identifikaatorid.**  
Erinevad identifikaatorid võivad muuta sama probleemi veateated tekstiliselt erinevaks.  
Identifikaatorite normaliseerimine võimaldab rühmitada korduvaid vigu ja vältida liigseid teavitusi.  

---

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.

Kontrollkäsk: `node materials/check-metrics.js`.  
Tulemus: 27 kontrolli OK.  

Kommiti sõnum: `C16 Ex2 — vearaportid ja mõõdikud`.

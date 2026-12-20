
## Ülesanne 4 — Kliendipoolne jõudlus ja vahemälu

### 1. Tee päris JSON-vastus ja paki ta gzipi ning brotliga; võrdle baite.

Kasutati 200 sündmuse andmeid sisaldavat JSON-vastust.  
Andmed pakiti algoritmidega Gzip ja Brotli ning võrreldi saadud tulemuste suurust baitides.  

| Vorming        | Mõõdetud suurus | Mahu vähenemine |
| -------------- | --------------: | --------------: |
| Pakkimata JSON |         40385 B |               — |
| Gzip           |          1337 B |          96,69% |
| Brotli         |           739 B |          98,17% |

Brotli abil saadi kõige väiksem andmemaht.  

---

### 2. Paki ka juba pakitud sisu ja vaata, mis juhtub.

Juba pakitud sisu imiteerimiseks kasutati juhuslikke andmeid.  
Andmed pakiti Gzipi abil ning võrreldi algset ja pakitud suurust.  

| Vorming              | Mõõdetud suurus |
| -------------------- | --------------: |
| Algne sisu           |         50000 B |
| Gzipiga pakitud sisu |         50038 B |

Andmete suurus suurenes 38 baidi võrra.  
Seega ei andnud täiendav pakkimine mahusäästu.  

---

### 3. Kirjuta reegel, mis ütleb, mida pakkida ja mida mitte.

Loodi funktsioon `shouldCompress()`, mis kontrollib sisu tüüpi ja suurust.  
Pakkimise minimaalseks suuruseks määrati 1024 baiti.  
Tekstipõhist sisu pakitakse, kuid juba pakitud vorminguid uuesti ei pakita.  

| JSON-i suurus | Pakkimine |
| ------------- | --------- |
| 300 B         | Ei        |
| 900 B         | Ei        |
| 1500 B        | Jah       |
| 5000 B        | Jah       |

---

### 4. VIHJE: juhuslik sisu on juba pakitud faili mudel — ta ei lähe väiksemaks.

Katses kasutatud juhuslikes andmetes ei olnud pakkimiseks piisavalt korduvaid mustreid.  
Täiendav pakkimine ei vähendanud andmemahtu ning lisas pakkimisvormingu üldkulu.  
Sellega näidati juba pakitud sisu uuesti pakkimise ebaefektiivsust.  

---

### 5. Kirjuta strateegia valik: räsi nimes või lühike kestus + valideerimine.

Loodi funktsioon `pickStrategy()`, mis valib sisu tüübile vastava vahemälustrateegia.  

| Sisu liik  | Vahemälustrateegia                  |
| ---------- | ----------------------------------- |
| HTML       | Lühike kehtivusaeg ja valideerimine |
| JavaScript | Räsi failinimes                     |
| CSS        | Räsi failinimes                     |
| Pildid     | Räsi failinimes                     |
| Fondid     | Räsi failinimes                     |

Räsiga failinime kasutamisel muutub faili URL kohe pärast uue versiooni avaldamist.  
CDN-i vahemälu puhastamise jõustumine võib võtta minuteid.  

---

### 6. Arvuta, mitu päringut jõuab CDN-i taga sinu serverini.

Loodi funktsioon `requestsToServer()`, mis arvutab CDN-i mõju serveri koormusele.  

| Näitaja                    | Tulemus |
| -------------------------- | ------: |
| Päringuid kokku            |  100000 |
| CDN-i tabamusmäär          |     92% |
| CDN-i teenindatud päringud |   92000 |
| Serverini jõudnud päringud |    8000 |

Serverini jõudis ainult 8% kõigist päringutest.  
Tulemus saadi arvutusliku mudeliga, tegelikku CDN-teenust ei kasutatud.  

---

### 7. Tee tabel KUUEST reast: sisu liik, kas pakkida ja miks.

| Sisu liik  | Pakkida? | Põhjus                                        |
| ---------- | -------- | --------------------------------------------- |
| HTML       | Jah      | Tekst sisaldab korduvaid mustreid             |
| CSS        | Jah      | Stiilireeglid sisaldavad korduvaid elemente   |
| JavaScript | Jah      | Tekstipõhist lähtekoodi saab tõhusalt pakkida |
| JSON       | Jah      | Andmetes korduvad võtmed ja väärtused         |
| JPEG       | Ei       | Pilt on juba pakitud                          |
| PNG        | Ei       | Failivorming kasutab juba pakkimist           |

Tekstipõhise sisu pakkimise korral arvestatakse ka määratud minimaalset suurust.  

---

### 8. Seleta KOLM asja: miks juba pakitut ei pakita; miks HTML-i ei saa räsiga nimetada; ja miks CDN vahemälustab ka sinu vea.

**Juba pakitud sisu.**  
Pakitud andmetes on korduvaid mustreid vähe ning täiendav pakkimine ei pruugi andmemahtu vähendada.  
See võib suurendada protsessori koormust ilma märkimisväärse mahusäästuta.  

**HTML ja räsi failinimes.**  
HTML-dokument on tavaliselt rakenduse püsiva URL-iga sisenemispunkt.  
Selle jaoks kasutatakse lühikest kehtivusaega ja valideerimist, et kasutaja saaks uuendatud HTML-dokumendi samalt aadressilt.  

**Vigade vahemällu salvestamine.**  
CDN võib sobiva seadistuse korral salvestada vahemällu ka vigase vastuse.  
Seetõttu võivad kasutajad saada vana vigast vastust isegi pärast serveri vea parandamist.  
Probleemi vältimiseks tuleb määrata sobivad vahemälureeglid ja vajaduse korral vahemälu puhastada.  

---

### 9. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.

Kontrollkäsk: `node materials/check-performance.js`.  
Tulemus: 13 kontrolli OK.  

Kommiti sõnum: `C16 Ex4 — kliendipoolne jõudlus ja vahemälu`.

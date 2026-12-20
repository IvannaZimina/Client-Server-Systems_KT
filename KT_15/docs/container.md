
## Ülesanne 3 — Konteiner ja korratav ehitus

### 1. Käivita Docker ja kontrolli, et ta ehitab.

Docker Desktop käivitati Linuxi konteinerite režiimis.  
Kasutati Docker Engine versiooni 29.9.3.  
Dockeriga ehitati kujutised edukalt.  

---

### 2. Kirjuta naiivne Dockerfile ja ehita kujutis; vaata suurust.

Failis `deploy/container.js` kirjeldati naiivne Dockerfile.  
Kasutati baaskujutist node:22 ja käsku npm install.  
Naiivse kujutise suurus oli 1687 MB.  

---

### 3. Kirjuta mitmeastmeline Dockerfile: käitusastmesse jõuab ainult ehituse tulemus. Ehita ja võrdle suurusi.

Mitmeastmelises Dockerfile'is kasutati baaskujutist node:22-alpine.  
Käitusastmesse kopeeriti ainult valmis ehituse tulemus.  
Lõppkujutises rakenduse node_modules puudus.  

| Kujutis        |  Suurus |
| -------------- | ------: |
| Naiivne        | 1687 MB |
| Mitmeastmeline |  241 MB |

---

### 4. Käivita valminud kujutis ja päri /health — suurus üksi ei ole tõend.

Mitmeastmeline kujutis käivitati konteineris.  
Tervisepäring `/health` tagastas järgmised väärtused.  

| Väli    | Väärtus     |
| ------- | ----------- |
| state   | ok          |
| version | v-container |
| env     | production  |

Tulemus kinnitas, et rakendus töötas konteineris edukalt.  

---

### 5. VIHJE: kui vahe on protsentides, ei ole sa jaotust vahetanud.

Mitmeastmeline kujutis oli naiivsest kujutisest ligikaudu seitse korda väiksem.  
Mõlemas kujutises kasutati sama rakendust ja Node.js põhiversiooni.  

---

### 6. Muuda ÜKS koodirida ja ehita uuesti; mõõda aeg mõlemal korral ja vaata, et sõltuvuste paigalduse kiht tuli vahemälust (CACHED).

| Ehitus                       | Mõõdetud aeg |
| ---------------------------- | -----------: |
| Esimene ehitus               |     37477 ms |
| Pärast ühe koodirea muutmist |      3197 ms |

Teine ehitus oli ligikaudu 11,7 korda kiirem.  
Docker näitas, et npm ci kiht tuli vahemälust (CACHED).  

---

### 7. Kirjuta kontroll, mis leiab vale kihijärjekorra, ja arvuta ehituse konteksti suurus .dockerignore-ga ja ilma.

Funktsiooniga `layerOrder()` kontrolliti Dockerfile'i kihtide järjekorda.  

| Kihtide järjekord | Arvutatud ehitusaeg |
| ----------------- | ------------------: |
| Õige              |                 2 s |
| Vale              |                42 s |

Funktsiooniga `contextSize()` arvutati konteksti suurus rakenduse failide ja kolme näitliku lisafaili põhjal.  

| Ehituse kontekst      |  Suurus | Faile |
| --------------------- | ------: | ----: |
| Ilma .dockerignore-ta | 3813 kB |     7 |
| Koos .dockerignore-ga |   83 kB |     4 |

Kontekstist jäeti välja kolm mittevajalikku faili.  

---

### 8. Tee tabel KUUEST reast: npm-i paigaldused install ja ci kõrvuti.

| Omadus                   | npm install       | npm ci              |
| ------------------------ | ----------------- | ------------------- |
| Lukustusfail kohustuslik | Ei                | Jah                 |
| Sõltuvuste versioonid    | Võivad muutuda    | Lukustusfaili järgi |
| Lukustusfaili muutmine   | Võimalik          | Ei                  |
| Olemasolev node_modules  | Võidakse uuendada | Eemaldatakse        |
| Korratav paigaldus       | Ei ole tagatud    | Jah                 |
| Kasutamine CI-s          | Ei ole eelistatud | Sobib               |

---

### 9. Seleta KOLM asja: miks järjekord mõjutab vahemälu; miks kontekst saadetakse tervikuna; ja miks ilma lukustusfailita ei saa tagasi pöörata.

**Kihtide järjekord**  
Kui kood kopeeritakse enne sõltuvuste paigaldamist, tühistab koodi muutmine ka järgmiste kihtide vahemälu.  
Õige järjekorra korral saab sõltuvuste paigaldamise kihti uuesti kasutada.  

**Ehituse kontekst**  
Docker vajab ehituse käigus Dockerfile'is kasutatavaid faile.  
Failiga .dockerignore jäetakse mittevajalikud failid ehituse kontekstist välja.  

**Lukustusfail**  
Lukustusfail säilitab sõltuvuste täpsed versioonid.  
Ilma lukustusfailita ei pruugi varasema koodiversiooni uuesti ehitamine anda sama tulemust.  

---

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.

Kõik 25 automaatset kontrolli läbiti edukalt.  

Kommiti sõnum: `C15 Ex3 — konteiner ja korratav ehitus`.  

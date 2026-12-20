
## Ülesanne 2 — Strateegiad ja Git-põhine juurutus

### 1. Kirjuta funktsioon, mis ütleb, mitu kasutajat katkist versiooni näeb.

Failis `deploy/strategy.js` realiseeriti funktsioon `release()`.  
Funktsioon arvutab mõjutatud kasutajate arvu ja osakaalu vastavalt valitud juurutusstrateegiale.  

---

### 2. Arvuta kõik kolm strateegiat ja pane arvud kõrvuti.

| Strateegia                   | Mõjutatud kasutajaid | Osakaal |
| ---------------------------- | -------------------: | ------: |
| Suur pauk (Big Bang)         |                10000 |    100% |
| Sinine-roheline (Blue-Green) |                 1000 |     10% |
| Kanaarilind (Canary)         |                  500 |      5% |

Arvutused tehti 10000 kasutaja põhjal.  

---

### 3. Kirjuta takistuste kontroll: mis teeb juurutuse võimatuks.

Funktsioonis `isDeployable()` kontrolliti nelja võimalikku takistust.  

| Takistus                 | Juurutamine |
| ------------------------ | ----------- |
| Kommitimata muudatused   | Keelatud    |
| Kaugharu puudub          | Keelatud    |
| package-lock.json puudub | Keelatud    |
| Testid on punased        | Keelatud    |

Valmis projektil tuvastati 0 takistust.  
Vigases projektis tuvastati korraga 3 takistust: kommitimata muudatused, puuduv lukustusfail ja ebaõnnestunud testid.  

---

### 4. Vaata, mis muutub, kui avastamine läheb kümme korda kiiremaks.

| Avastamise suhteline aeg | Mõjutatud kasutajaid | Osakaal |
| ------------------------ | -------------------: | ------: |
| 1/10                     |                 1000 |     10% |
| 1/100                    |                  100 |      1% |

Sinine-roheline strateegia võimaldab kiiresti eelmisele versioonile tagasi pöörduda.  
Kümme korda väiksema suhtelise avastamisaja korral vähenes mõjutatud kasutajate arv 1000-lt 100-le.  

---

### 5. VIHJE: kui kanaarilind puudutab sama palju kui suur pauk, on osakaal kadunud.

Kanaarilinnu strateegia mõjutas 500 kasutajat ehk 5% kõigist kasutajatest.  
See oli 20 korda vähem kui suure paugu strateegia korral.  

---

### 6. Loo paljas hoidla ja tavaline hoidla, pushi esimene versioon ja võta töökaust välja; siis pushi teine ja juuruta uuesti.

Etteantud kontrollfailiga `materials/check-strategy.js` loodi ajutine paljas hoidla, kohalik hoidla ja juurutamise töökaust.  

| Tegevus                              | Tulemus     |
| ------------------------------------ | ----------- |
| Esimene push ja checkout             | v1          |
| Kohaliku ja serveri komm iti võrdlus | Sama kommit |
| Teine push ja checkout               | v2          |
| Eelmise komm iti checkout            | v1          |

Tagasipööramisel kasutati sama checkout-käsku eelmise komm iti viitega.  

---

### 7. Tee haru, pushi ta ja veendu, et tootmine EI muutu; ühenda siis main-i, juuruta ja sildista väljalase v1.0.

| Tegevus                        | Juurutatud versioon |
| ------------------------------ | ------------------- |
| Haru price-list push           | v2                  |
| Haru ühendamine main-haruga    | v3                  |
| Sildi v1.0 loomine ja checkout | v3                  |
| Main-haru uuendamine           | v4                  |
| Sildi v1.0 korduv checkout     | v3                  |

Haru push ei muutnud juurutatud versiooni.  
Muudatus jõudis tootmiskeskkonna simulatsiooni alles pärast haru ühendamist main-haruga.  
Silt v1.0 jäi viitama versioonile v3 ka pärast main-haru uuendamist.  

---

### 8. Tee tabel KUUEST reast: viis, korratavus, tagasitee, tema oma risk.

| Viis            | Korratavus             | Tagasitee                   | Risk                     |
| --------------- | ---------------------- | --------------------------- | ------------------------ |
| Käsitsi         | Ei                     | Eelmiste failide taastamine | Poolik üleslaadimine     |
| Git-põhine      | Jah                    | Eelmine kommit              | Erinev ehituskeskkond    |
| Konteiner       | Jah                    | Eelmine kujutise silt       | Vigane kujutis           |
| Suur pauk       | Sõltub juurutusviisist | Eelmine versioon            | Kõik kasutajad mõjutatud |
| Sinine-roheline | Sõltub juurutusviisist | Eelmine keskkond            | Kahekordne ressursikulu  |
| Kanaarilind     | Sõltub juurutusviisist | Liikluse tagasisuunamine    | Osa kasutajaid mõjutatud |

---

### 9. Seleta KOLM asja: miks vaheseis on käsitsi juurutuse päris risk; miks git-põhine ehitus üllatab serveris; ja miks pingimine ei ole ravi.

**Käsitsi juurutuse vaheseis**  
Failide üleslaadimise ajal võib rakendus sisaldada korraga vana ja uue versiooni faile.  
Selline vaheseis võib põhjustada rakenduse töökatkestuse.  

**Git-põhine ehitus serveris**  
Serveri käituskeskkond ja sõltuvused võivad erineda kohalikust arenduskeskkonnast.  
Seetõttu ei taga kohalik edukas ehitus alati edukat ehitust serveris.  

**Pingimine**  
Tasuta majutusteenuse rakendus võib pärast kasutuseta perioodi magama jääda.  
Pidev pingimine kulutab teenuse kvooti ega kõrvalda külmkäivituse põhjust.  

---

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.

Kõik 27 automaatset kontrolli läbiti edukalt.  

Kommiti sõnum: `C15 Ex2 — strateegiad ja Git-põhine juurutus`.  

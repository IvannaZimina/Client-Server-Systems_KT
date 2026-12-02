## Ülesanne 6 — Seire, skaleerimine ja kulud

### 1. Arvuta proovivõtuga loend nii naiivselt kui itemCount-iga ja võrdle.
Proovivõtu arvutamiseks realiseeriti funktsioon `sampling()`.  
Esialgne päringute arv oli 100 000.  
| Näitaja             | Tulemus |
| ------------------- | ------: |
| Proovivõtt          |      5% |
| Salvestatud kirjed  |   5 000 |
| itemCount           |      20 |
| Naiivne loend       |   5 000 |
| Korrigeeritud loend | 100 000 |
Naiivne loend näitab ainult salvestatud kirjete arvu.  
Korrigeeritud loend taastab esialgse sündmuste arvu.  

---

### 2. Arvuta viga protsentides ja kontrolli, et proovivõtuta andmetel on ta null.
Loendamise viga arvutati funktsiooniga `countingError()`.  
| Proovivõtt | Naiivne loend | Tegelik arv | Viga |
| ---------- | ------------: | ----------: | ---: |
| 5%         |         5 000 |     100 000 |  95% |
| 100%       |       100 000 |     100 000 |   0% |
Proovivõtuta andmete puhul loendamise viga puudub.  

---

### 3. VIHJE: iga alles jäänud kirje esindab itemCount sündmust, mitte ühte.
5% proovivõtu korral esindab iga salvestatud kirje 20 sündmust.  
Tegeliku sündmuste arvu taastamiseks korrutatakse salvestatud kirjete arv väärtusega `itemCount`.  
Arvutus: 5 000 × 20 = 100 000.  

---

### 4. Kirjuta automaatskaleerimise reegli ülevaatus, mis nimetab reegli vead, ja proovi seda kolme reegliga. Arvuta maksimumi kuu hind ja eksemplarid 1 ja 500 päringu juures sekundis.
Automaatskaleerimise reeglite kontrollimiseks realiseeriti funktsioon `reviewScaleRule()`.  
Eksemplari käivitusaeg oli mudelis 3 minutit, ühenduste arv eksemplari kohta 10 ja andmebaasi ühenduste piir 50.  
**Kontrollitud reeglid:**  
| Näitaja                      | Reegel 1 |  Reegel 2 | Reegel 3 |
| ---------------------------- | -------: | --------: | -------: |
| Miinimum                     |        1 |         2 |        2 |
| Maksimum                     |   Puudub |         4 |        6 |
| Välja-skaleerimise jahtumine |    0 min |     5 min |    5 min |
| Sisse-skaleerimise jahtumine |    0 min |    10 min |   10 min |
| Vigade arv                   |        4 |         0 |        1 |
| Tulemus                      |   Vigane | Korrektne |   Vigane |
**Esimese reegli vead:**  
- Jahtumisaeg on käivitusajast lühem.
- Sisse-skaleerimine ei ole välja-skaleerimisest aeglasem.
- Ühe eksemplari rike võib põhjustada seisaku.
- Maksimum puudub ja kulud ei ole piiratud.
Kolmanda reegli puhul ületatakse andmebaasi ühenduste piir: 6 × 10 = 60 > 50.  
**Maksimaalne kuukulu:**  
4 × 0,40 × 30 = 48,00 EUR.  
**Vajalik eksemplaride arv:**  
Ühe eksemplari jõudluseks määrati 100 päringut sekundis.  
| Päringuid sekundis | Eksemplare |
| -----------------: | ---------: |
|                  1 |          2 |
|                500 |          6 |
Täiendav eksemplar võimaldab jätkata tööd ühe eksemplari rikke korral.  

---

### 5. Kirjuta kontroll, mis nimetab horisontaalse skaleerimise takistused, ja arvuta kuu kulu koos väljuva liiklusega ja ilma.
Horisontaalse skaleerimise takistuste kontrollimiseks realiseeriti funktsioon `doesScale()`.  
| Rakenduse olek                 | Takistusi | Skaleerub |
| ------------------------------ | --------: | --------- |
| Seansid mälus                  |         1 | Ei        |
| Failid kohalikul kettal        |         1 | Ei        |
| Seansid mälus ja failid kettal |         2 | Ei        |
| Olekuta rakendus               |         0 | Jah       |
Seansid ja failid tuleb hoida eksemplaridest sõltumatus hoidlas.  
**Arvutatud kuukulu:**  
| Kulu                  | 300 GB liiklust | 0 GB liiklust |
| --------------------- | --------------: | ------------: |
| Rakendus ja andmebaas |       27,00 EUR |     27,00 EUR |
| Hoidla                |        0,90 EUR |      0,90 EUR |
| Väljuv liiklus        |       16,20 EUR |      0,00 EUR |
| **Kokku**             |   **44,10 EUR** | **27,90 EUR** |
Arvutused põhinevad ülesandes ette antud hinnamudelil.  
Eelarve saadab määratud piiri saavutamisel hoiatuse, kuid ei peata teenuseid ega edasisi kulusid.  
Kulude lõpetamiseks tuleb tasulised ressursid peatada, kui see lõpetab arveldamise, või kustutada.  
Iga katsetus peab lõppema ressursirühma kustutamise ja allesjäänud ressursside kontrollimisega.  

---

### 6. Tee tabel KUUEST reast: vertikaalne ja horisontaalne kõrvuti.
| Omadus      | Vertikaalne                                 | Horisontaalne                            |
| ----------- | ------------------------------------------- | ---------------------------------------- |
| Põhimõte    | Olemasoleva eksemplari suurendamine         | Uute eksemplaride lisamine               |
| Sobivus     | Ressursimahukad päringud                    | Palju samaaegseid päringuid              |
| Piirang     | Ühe masina ressursid                        | Rakendus peab olema olekuta              |
| Käideldavus | Ühe eksemplari rike võib põhjustada seisaku | Teised eksemplarid jätkavad tööd         |
| Kulu        | Suurema eksemplari hind                     | Töötavate eksemplaride arv               |
| Näide       | Rohkem protsessorituumi ja mälu             | Koormuse jagamine mitme eksemplari vahel |

---

### 7. Seleta KOLM asja: miks proovivõtuga loend valetab; miks proovivõtt jätab vead puutumata; ja miks kleepuv seanss ei tee mälus olevast seansist skaleeruvat.
**1. Miks proovivõtuga loend valetab?**  
Naiivne loend arvestab ainult salvestatud kirjeid, mitte kõiki sündmusi.  
5% proovivõtu korral on loendamise viga 95%.  
Õige tulemuse saamiseks tuleb kasutada väärtust `itemCount`.  
**2. Miks proovivõtt jätab vead puutumata?**  
Vead ja hoiatused on vajalikud probleemide avastamiseks ja analüüsimiseks.  
Harva esinev viga võib proovivõtu tõttu täielikult kaduda.  
Seetõttu säilitatakse vead ja hoiatused täies mahus.  
**3. Miks kleepuv seanss ei tee mälus olevast seansist skaleeruvat?**  
Kleepuv seanss suunab kasutaja päringud samale eksemplarile, kuid ei jaga seansi andmeid teiste eksemplaridega.  
Koormus võib jaotuda ebaühtlaselt.  
Eksemplari taaskäivitamisel või eemaldamisel kaovad selle mälus olevad seansid.  
Automaatskaleerimine seda probleemi ei lahenda.  

---

### 8. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.
JavaScripti süntaksi kontroll läbiti vigadeta.  
Automaatsed testid: 36 kontrolli OK.  
TypeScripti kontroll läbiti vigadeta.  
Kommiti käsk:
`git add -A && git commit -m "C14 Ex6 — seire, skaleerimine ja kulud"`
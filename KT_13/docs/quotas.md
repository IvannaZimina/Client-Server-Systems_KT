
## Ülesanne 6 — Kvoodid, hind ja platvormi valik

### 1. Arvuta lugemiste hind: sada dokumenti tuhat korda päevas.
Funktsiooniga `readCost()` arvutati dokumentide lugemiste arv ja kuukulu.  
Arvutustes kasutati 30-päevast kuud ja näidishinda 0,36 eurot miljoni lugemise eest.  
Arvutuse tulemused:
| Näitaja             |   Tulemus |
| ------------------- | --------: |
| Dokumente päringus  |       100 |
| Päringuid päevas    |     1 000 |
| Lugemisi päevas     |   100 000 |
| Lugemisi kuus       | 3 000 000 |
| Arvestuslik kuukulu |    1,08 € |
Firestore'is arvestatakse loetud dokumentide arvu, mitte ainult päringute arvu.  
Arvutuses ei arvestatud tasuta kvoote ega muid teenusekulusid.  

---

### 2. Arvuta sama arv loendurina ühes dokumendis ja võta vahe.
Funktsiooniga `cheaperChoice()` võrreldi kahte andmemudelit.  
Esimesel juhul loetakse kõik dokumendid, teisel juhul loetakse valmis loendur ühest dokumendist.  
Arvutuse tulemused:
| Näitaja             | 100 dokumenti | Üks loendur |
| ------------------- | ------------: | ----------: |
| Lugemisi päevas     |       100 000 |       1 000 |
| Lugemisi kuus       |     3 000 000 |      30 000 |
| Arvestuslik kuukulu |        1,08 € |      0,01 € |
Lugemiste erinevus on 2 970 000 lugemist kuus.  
Loenduri kasutamisel väheneb lugemiste arv 100 korda ehk 99%.  
Funktsiooni `cheaperChoice()` kontrollimise tulemused:
| Dokumente | Päringuid päevas | Lugemiste vahe kuus | Soovitus            |
| --------: | ---------------: | ------------------: | ------------------- |
|       100 |            1 000 |           2 970 000 | counter in document |
|         2 |               10 |                 300 | either fits         |
Soovituse piiriks määrati 10 000 lugemise erinevus kuus.  
Väikese erinevuse korral sobivad mõlemad lahendused.  
Loenduri uuendamisega seotud kirjutamiskulusid selles arvutuses ei arvestatud.  

---

### 3. Kirjuta eelarve funktsioon: mida hoiatus teeb ja mida ta EI TEE.
Konstandis `BUDGET` kirjeldati eelarvehoiatuse võimalusi ja piiranguid.  
Eelarvehoiatus saadab teavituse, kui kulud jõuavad määratud piirini.  
Hoiatus ei peata teenust ega takista lisakulude tekkimist.  
Automaatse kulude piiramise jaoks tuleb eraldi realiseerida funktsioon, mis lülitab arvelduse välja.  
Arveldusandmete viivituse tõttu ei taga ka see täpset kulupiiri.  
Funktsiooni `needsBudget()` kontrollimise tulemused:
| Plaan | Eelarve vajalik | Põhjus                                |
| ----- | --------------- | ------------------------------------- |
| Spark | Ei              | Kasutamist piirab tasuta kvoot        |
| Blaze | Jah             | Kasutuspõhised kulud võivad suureneda |
Tegelikku arvelduse väljalülitamist ei tehtud.  

---

### 4. Mõõda lukuaste kolme platvormiomaduse peal, nullist kolmeni.
Funktsiooniga `lockLevel()` hinnati sõltuvust platvormist kolme omaduse põhjal: turvareeglid, reaalaja kuulajad ja autentimine.  
Iga kasutatud omadus annab ühe punkti.  
Kontrollimise tulemused:
| Punkte | Turvareeglid | Kuulajad | Autentimine | Lukuaste  |
| -----: | ------------ | -------- | ----------- | --------- |
|      0 | Ei           | Ei       | Ei          | low       |
|      1 | Jah          | Ei       | Ei          | medium    |
|      2 | Jah          | Jah      | Ei          | high      |
|      3 | Jah          | Jah      | Jah         | very high |
Mida rohkem platvormispetsiifilisi omadusi kasutatakse, seda rohkem tööd nõuab teisele platvormile üleminek.  

---

### 5. VIHJE: päring, mis ei leia midagi, ei ole tasuta.
Funktsioonis `readCost()` kasutatakse ette antud konstanti `MIN_READS_PER_QUERY`, mille väärtus on 1.  
Tühi päring arvestatakse ühe lugemisena.  
Arvutuse tulemused:
| Näitaja             | Tulemus |
| ------------------- | ------: |
| Leitud dokumente    |       0 |
| Päringuid päevas    |   1 000 |
| Lugemisi päevas     |   1 000 |
| Lugemisi kuus       |  30 000 |
| Arvestuslik kuukulu |  0,01 € |
Ka tulemusteta päringud võivad suure kasutuskoormuse korral kulusid põhjustada.  

---

### 6. Kirjuta, millal Firebase sobib ja millal mitte — kummalgi oma nimekiri.
**Firebase sobib:**
- Reaalajas andmeid kasutavad vestlus- ja koostöörakendused.
- Kiiret arendamist vajavad mobiili- ja veebirakendused.
- Väikese meeskonnaga projektid, kus ei soovita oma serverit hallata.
- Dokumendipõhise andmemudeliga rakendused.
- Valmis autentimist ja võrguühenduseta töötamist vajavad rakendused.
**Firebase ei ole parim valik:**
- Keeruline aruandlus ja mitme tabeli andmete ühendamine.
- Relatsioonilist andmemudelit ja keerulisi SQL-päringuid vajavad rakendused.
- Projektid, kus on nõutud platvormi iseseisev majutamine.
- Rakendused, kus suur lugemiste arv võib põhjustada suuri kulusid.
- Projektid, kus tuleb vältida tugevat sõltuvust ühest teenusepakkujast.

---

### 7. Pane kirja väljumistee: mis läheb kaasa ja mis kirjutatakse ümber.
Platvormi vahetamisel tuleb arvestada järgmiste tegevustega:
| Rakenduse osa     | Vajalik tegevus                             |
| ----------------- | ------------------------------------------- |
| Andmed            | Eksport ja import uude andmebaasi           |
| Kasutajad         | Kasutajaandmete ja parooliräside üleviimine |
| Turvareeglid      | Ümberkirjutamine uue platvormi jaoks        |
| Reaalaja kuulajad | Uuesti realiseerimine                       |
| Rakenduse kood    | Kohandamine uue SDK ja andmemudeliga        |
Paroolide algväärtusi ei ekspordita, üle saab viia ainult räsid.  
Uus autentimissüsteem peab toetama vastavat räsialgoritmi.  
Kõige kallim osa on rakenduse koodi ümberkirjutamine, mitte andmete eksportimine.  

---

### 8. Tee tabel KUUEST reast: Firebase ja Supabase kõrvuti.
| Omadus       | Firebase                          | Supabase                             |
| ------------ | --------------------------------- | ------------------------------------ |
| Andmemudel   | Dokumendipõhine NoSQL             | Relatsiooniline PostgreSQL           |
| Päringud     | Dokumentide päringud, JOIN puudub | SQL, JOIN ja agregatsioonid          |
| Turvareeglid | Firebase Security Rules           | Row Level Security (RLS)             |
| Reaalaeg     | Kuulajad ja võrguühenduseta töö   | PostgreSQL-i muudatuste teavitused   |
| Autentimine  | Firebase Authentication           | Supabase Auth                        |
| Majutamine   | Hallatav pilveteenus              | Pilveteenus või iseseisev majutamine |
Funktsiooni `suitableBaaS()` kontrollimise tulemused:
| Nõue                 | Soovitus    |
| -------------------- | ----------- |
| Iseseisev majutamine | Supabase    |
| Keeruline aruandlus  | Supabase    |
| Reaalajas töötamine  | Firebase    |
| Erinõuded puuduvad   | either fits |
Valik sõltub rakenduse nõuetest.  
Mõlemad platvormid toetavad reaalajas andmete kasutamist.  

---

### 9. Seleta KOLM asja: miks hind on arhitektuuri omadus; miks tarnijalukk ei ole andmetes; ja miks RLS on sama mõte mis turvareeglid.
1. **Miks hind on arhitektuuri omadus?**  
   Andmemudel määrab, mitu lugemis- ja kirjutamisoperatsiooni on vaja teha.  
   Arvutuses vähendas ühe loenduri kasutamine lugemiste arvu 100 korda.  
   Seega mõjutavad arhitektuuriotsused otseselt rakenduse kasutuskulusid.  
2. **Miks tarnijalukk ei ole andmetes?**  
   Andmeid saab eksportida ja teise andmebaasi importida.  
   Platvormispetsiifilised turvareeglid, kuulajad ja autentimisloogika tuleb aga kohandada või ümber kirjutada.  
   Suurim sõltuvus platvormist tekib rakenduse koodis.  
3. **Miks RLS on sama mõte mis turvareeglid?**  
   Mõlemad lahendused kontrollivad kasutaja ligipääsu andmetele serveri poolel.  
   Firebase kasutab dokumentide turvareegleid, PostgreSQL aga SQL-põhiseid reapoliitikaid.  
   Mõlemal juhul ei piisa ainult kliendipoolsest ligipääsu kontrollimisest.  

---

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.
Automaatsete kontrollide tulemus: **38 kontrolli OK**.  
JavaScripti süntaksi ja TypeScripti kontroll läbiti ilma vigadeta.  
Kasutatav kommiti käsk:
```cmd
git add -A && git commit -m "C13 Ex6 — kvoodid, hind ja platvormi valik"
```

## Ülesanne 6 - Testimine ja koodikvaliteet

### 1. Kirjuta juhugeneraator: iga funktsiooni kohta neli liiki juhtu.
Loodi funktsioon `casesFor`, mis genereerib funktsiooni jaoks testjuhtumeid.  
Massiivis `CASES` määrati neli liiki testjuhtumeid.  
| Liik         | Kirjeldus                           |
| ------------ | ----------------------------------- |
| normal       | Tavaline lubatud väärtus            |
| boundary     | Piirväärtus                         |
| out of range | Lubatud piirist väljas olev väärtus |
| wrong type   | Vale andmetüüp                      |
Funktsiooni `casesFor` kontrolliti kolme erineva funktsiooni näitel.  
| Funktsioon | Piirid           | Testjuhtumite arv |
| ---------- | ---------------- | ----------------- |
| checkSeats | min: 1, max: 500 | 6                 |
| checkAge   | min: 18          | 4                 |
| checkValue | Piirid puuduvad  | 2                 |
Funktsiooni `checkSeats` jaoks saadi järgmised testjuhtumid.  
| Liik         | Väärtus   |
| ------------ | --------- |
| normal       | 250       |
| boundary     | 1         |
| out of range | 0         |
| boundary     | 500       |
| out of range | 501       |
| wrong type   | vale tüüp |
Funktsiooni `checkAge` jaoks saadi järgmised testjuhtumid.  
| Liik         | Väärtus   |
| ------------ | --------- |
| normal       | 19        |
| boundary     | 18        |
| out of range | 17        |
| wrong type   | vale tüüp |
Funktsiooni `checkValue` jaoks saadi järgmised testjuhtumid.  
| Liik       | Väärtus   |
| ---------- | --------- |
| normal     | 1         |
| wrong type | vale tüüp |
Kõigi kolme funktsiooni puhul genereeriti oodatud arv testjuhtumeid.   

---

### 2. Kirjuta süstimise tõestaja ja proovi teda KOLME olukorraga.
Loodi funktsioon `injectAndCheck`, mis kontrollib testi võimet leida viga.  
Kõigepealt käivitati test ilma defektita.  
Kui test töötas, süstiti defekt ja käivitati test uuesti.  
Pärast kontrolli taastati algne olukord.  
Kontrollimiseks kasutati kolme olukorda.  
| Olukord                        | ok    | reason                         |
| ------------------------------ | ----- | ------------------------------ |
| Test näeb defekti              | true  | Test nägi defekti              |
| Test ei näe defekti            | false | Test EI NÄINUD DEFEKTI         |
| Test oli juba enne süsti katki | false | Test oli juba enne süsti katki |
Esimeses olukorras kontrolliti funktsiooni `join(2, 3)` tulemust.  
Enne defekti süstimist tagastas funktsioon väärtuse 5.  
Defekti süstimisel tagastas funktsioon väärtuse 2.  
Test tuvastas vea.  
Pärast algse olukorra taastamist tagastas funktsioon uuesti väärtuse 5.  
Kõik kolm olukorda tuvastati õigesti.  

---

### 3. Vaata, mis juhtub, kui test ei kontrolli midagi.
Kontrollimiseks kasutati testi `typeof join === 'function'`.  
Test kontrollis ainult funktsiooni olemasolu, mitte tagastatud väärtust.  
Defekti süstimisel jäi test roheliseks.  
Funktsioon `injectAndCheck` tagastas järgmise tulemuse.  
`{ ok: false, reason: 'Test EI NÄINUD DEFEKTI' }`  
Pärast algse olukorra taastamist tagastas funktsioon `join(2, 3)` väärtuse 5.  
Kontroll näitas, et roheline test ei tähenda alati töötavat koodi.   

---

### 4. VIHJE: test, mis oli juba enne süsti punane, ei tõesta samuti midagi.
Kontrollimiseks kasutati testi, mis tagastas kohe `ok: false`.  
Test oli katki juba enne defekti süstimist.  
Funktsioon `injectAndCheck` tagastas järgmise tulemuse.  
`{ ok: false, reason: 'Test oli juba enne süsti katki' }`  
Teadet `Defect injected` ei kuvatud.  
Defekti ei süstitud, sest esimene test ebaõnnestus.  
Selline test ei tõesta süstitud defekti leidmist.    

---

### 5. Kopeeri jsconfig.json hoidla juurde, lisa @types/node; tüübikontroll ilma ehituseta: 0 viga.
Fail `materials/jsconfig.json` kopeeriti projekti `KT_12` juurkausta.  
Kopeerimiseks kasutati käsku `copy materials\jsconfig.json jsconfig.json`.  
Arendussõltuvustena paigaldati TypeScript ja `@types/node`.  
Lisaks paigaldati ESLint ja Prettier.  
Tüübikontrolliks kasutatakse käsku `npx tsc --project jsconfig.json`.  
Tüübikontroll tehakse ilma JavaScripti faile genereerimata.  

---

### 6. Tee tabel viiest reast: kolm testikihti, katvus ja süstitud defekt — mida igaüks annab ja mida ei anna.
Objektis `LAYERS` kirjeldati kolme testikihti.  
Lisaks kirjeldati koodikatvust ja defekti süstimist.  
| Kontroll          | Mida annab                                    | Mida ei anna                           |
| ----------------- | --------------------------------------------- | -------------------------------------- |
| Ühiktest          | Näitab, kus viga on                           | Ei näita, kas osad töötavad koos       |
| Liidestest        | Näitab, kas osadevaheline leping kehtib       | Ei kontrolli kõiki võimalikke olukordi |
| Käsitsi testimine | Näitab kasutaja vaadet ja ootamatuid olukordi | Ei anna automaatset kordust            |
| Koodikatvus       | Näitab, milline kood käivitati                | Ei näita, kas tulemust kontrolliti     |
| Süstitud defekt   | Näitab, kas test leiab süstitud vea           | Ei tõesta kõigi vigade leidmist        |
Objektis `TOOLS` kirjeldati kolme koodikvaliteedi tööriista.  
Paigaldatud tööriistade versioone kontrolliti terminalis.  
| Tööriist   | Versioon | Ülesanne                                   |
| ---------- | -------- | ------------------------------------------ |
| ESLint     | 10.16.0  | Koodireeglite ja võimalike vigade kontroll |
| Prettier   | 3.10.1   | Koodi vormindamine                         |
| TypeScript | 7.0.2    | Andmetüüpide kontroll                      |
Objekti `TOOLS` sisu kontrolliti käsuga `console.table(TOOLS)`.  

---

### 7. Kirjuta säilitustähtajad KOODI, mitte dokumenti.
Andmete säilitustähtajad määrati failis `security/quality.js` objektis `DEADLINES`.  

Objekti sisu kontrolliti käsuga `console.table(DEADLINES)`.  
| Andmed               | Säilitustähtaeg                   |
| -------------------- | --------------------------------- |
| Ostu kirje           | 7 aastat — raamatupidamise seadus |
| Sessioonilogi        | 90 päeva                          |
| Veebiserveri logi    | 30 päeva                          |
| Turvaintsidendi logi | 1 aasta                           |
| Aegunud sessioon     | 24 tundi                          |
Aegunud sessiooni tähtaeg lisati õppeprojekti jaoks.  
Loodi funktsioon `expired`, mis leiab säilitustähtaja ületanud kirjed.  

Kontrollimiseks kasutati nelja erineva vanusega kirjet.  
| Kirje | Vanus päevades |
| ----- | -------------- |
| a     | 40             |
| b     | 10             |
| c     | 30             |
| d     | 100            |

Funktsiooni kontrolliti kolme erineva säilitustähtajaga.  
| Säilitustähtaeg | Aegunud kirjed |
| --------------- | -------------- |
| 30 päeva        | a, c, d        |
| 90 päeva        | d              |
| 365 päeva       | Puuduvad       |
Kontrolliti ka piirväärtust ehk täpselt 30 päeva vanust kirjet.  
Kirje `c` loeti aegunuks.  
Kõik tulemused vastasid oodatud tulemustele.  
Funktsioon tagastab aegunud kirjed, kuid ei kustuta neid.  

---

### 8. Seleta KOLM asja: miks katvus ei ole eesmärk; miks linter ja vormindaja on eri tööriistad; ja miks kogumata andmed on parim kaitse.
1. **Miks katvus ei ole eesmärk?**  
   Koodikatvus näitab, millised koodiread testimise ajal käivitati.  
   See ei näita, kas nende ridade tulemust kontrolliti.  
   Ka suure katvusega test võib jätta vea leidmata.  
2. **Miks linter ja vormindaja on eri tööriistad?**  
   Linter kontrollib koodireegleid ja võimalikke vigu.  
   Vormindaja muudab koodi välimust ja paigutust.  
   Vormindamine ei asenda koodi vigade kontrollimist.  
3. **Miks kogumata andmed on parim kaitse?**  
   Andmeid, mida ei koguta, ei saa rakenduse andmebaasist varastada.  
   Kogutakse ainult andmeid, mida on kindla eesmärgi jaoks vaja.  
   Loodi funktsioon `isNeeded`, mis kontrollib andmete kogumise vajadust.  
   Funktsiooni kontrolliti viie erineva näitega.  

| Väli         | Eesmärk               | needed |
| ------------ | --------------------- | ------ |
| name         | payment               | true   |
| amount       | required by law       | true   |
| personalCode | might need it someday | false  |
| personalCode | statistics            | false  |
| phone        | payment               | false  |
Kõik viis kontrolli andsid oodatud tulemuse.  
Põhjendus, et andmeid võib kunagi vaja minna, ei ole piisav.  

## Ülesanne 5 - Sõltuvused, logi ja AI-kood

### 1. Jooksuta audit JSON-väljundiga ja loe välja kolm arvu.
Projekti `KT_12` juurkaustas käivitati käsk `npm audit --json`.  
Aruandest loeti välja pakettide arv, nõrkuste arv ja raskete nõrkuste arv.  
| Näitaja          | Tulemus |
| ---------------- | ------- |
| Pakette kokku    | 174     |
| Nõrkusi kokku    | 0       |
| Raskeid nõrkusi  | 0       |
| Nõrkuste osakaal | 0%      |
Tulemust kontrolliti ka käsuga `node materials/check-dependencies.js`.  
Kontrolli tulemus: `174 paketti, 0 nõrkust (neist raskeid 0) — 0%`.   

---

### 2. Vaata, mitu paketti tuli ÜHE tööriista paigaldusega.
Ühe tööriista paigaldamise kontrollimiseks loodi ajutine kaust `KT12-eslint-check`.  
Uus projekt loodi käsuga `npm init -y`.  
ESLint paigaldati käsuga `npm install --save-dev eslint@10.16.0`.  
Pakettide arvu kontrollimiseks kasutati käsku `node -e "console.log('Pakette kokku:',Object.keys(require('./package-lock.json').packages).length-1)"`.  
| Näitaja                              | Tulemus |
| ------------------------------------ | ------- |
| Valitud tööriist                     | ESLint  |
| Versioon                             | 10.16.0 |
| Lisatud pakette                      | 78      |
| Auditeeritud pakette koos projektiga | 79      |
| Nõrkusi                              | 0       |
Ühe tööriista paigaldamisega lisati kokku 78 paketti.  
Käsuga `npm audit` nõrkusi ei leitud.  
Kontroll tehti eraldi kaustas, et mitte muuta projekti `KT_12` sõltuvusi.   

---

### 3. Kirjuta hindaja, mis peatab ehituse AINULT raske nõrkuse peal.
Loodi funktsioon `readAudit`, mis loeb npm auditi aruandest pakettide ja nõrkuste arvu.  
Raskete nõrkuste arv saadakse `high` ja `critical` väärtuste liitmisel.  
Nõrkuste osakaal arvutatakse protsendina pakettide koguarvust.  
Funktsiooni kontrolliti kolme erineva auditi näitega.  
| Pakette | Nõrkusi | Raskeid | Osakaal | breaksBuild |
| ------- | ------- | ------- | ------- | ----------- |
| 174     | 0       | 0       | 0%      | false       |
| 174     | 14      | 0       | 8%      | false       |
| 174     | 1       | 1       | 0,6%    | true        |
Kontrollimiseks kasutati testandmeid.  
Mõõduka raskusega nõrkuste korral tagastati `breaksBuild: false`.  
Kriitilise nõrkuse korral tagastati `breaksBuild: true`.  
Projekti tegelikus auditis nõrkusi ei leitud.  
Lisaks loodi funktsioon `gradePackage`, mis kontrollib paketi ohumärke.  
| Ohumärk            | Põhjus                           |
| ------------------ | -------------------------------- |
| Sarnane paketinimi | Tuntud paketi nime jäljendamine  |
| Uus pakett         | Lühike ajalugu                   |
| postinstall        | Skript töötab kasutaja õigustega |
| Hoidla puudub      | Lähtekoodi ei saa kontrollida    |
| Vähe allalaadimisi | Vähe kasutajaid                  |
| Hüljatud pakett    | Turvavigu ei pruugita parandada  |
Funktsiooni `gradePackage` kontrolliti kolme erineva paketiga.  
| Pakett          | ok    | Leiud                                                  |
| --------------- | ----- | ------------------------------------------------------ |
| Hea pakett      | true  | Puuduvad                                               |
| Kahtlane pakett | false | new-package, postinstall, no-repository, few-downloads |
| Hüljatud pakett | false | abandoned                                              |
Hea paketi puhul ohumärke ei leitud.  
Kahtlase paketi puhul leiti neli ohumärki.  
Hüljatud paketi puhul leiti üks ohumärk.  

---

### 4. VIHJE: kui audit annab null paketti, ei ole sa lukustusfaili juures.
Audit käivitati projekti `KT_12` juurkaustas.  
Selles kaustas asuvad failid `package.json` ja `package-lock.json`.  
Pakettide koguarv saadi väljast `metadata.dependencies.total`.  
Nõrkuste koguarv saadi väljast `metadata.vulnerabilities.total`.  
Pakettide arv oli 174 ja nõrkuste arv oli 0.  

---

### 5. Kirjuta logi puhastaja, mis eemaldab ka PESASTATUD saladused ja isikuandmed.
Loodi funktsioon `scrubForLog`, mis eemaldab logist saladused ja isikuandmed.  
Keelatud väljade nimed määrati massiivis `NEVER_LOGGED`.  
Kontrolliti tavalisi välju, pesastatud objekte ja massiive.  
Keelatud välja väärtus asendati tekstiga `[eemaldatud]`.  
| Väli                  | Enne puhastamist  | Pärast puhastamist |
| --------------------- | ----------------- | ------------------ |
| userId                | k1                | k1                 |
| password              | test-password     | `[eemaldatud]`     |
| email                 | mari@example.com  | `[eemaldatud]`     |
| request.authorization | Bearer test-token | `[eemaldatud]`     |
| request.path          | /api/orders       | /api/orders        |
| items[0].id           | 1                 | 1                  |
| items[0].API_KEY      | test-key          | `[eemaldatud]`     |
Kontrollimisel eemaldati parool, e-posti aadress, ligipääsumärk ja API-võti.  
Pesastatud objekti ja massiivi väärtused puhastati samuti.  
Suurtähtedega kirjutatud välja `API_KEY` väärtus eemaldati.  
Kasutaja ID, päringu tee ja elemendi ID jäid alles.  

---

### 6. Tee tabel KUUEST kohast, mida AI-koodis üle vaadata.
Massiivis `AI_REVIEW` määrati kuus kohta, mida tuleb AI-ga genereeritud koodis kontrollida.  
| Koht                      | Kontroll                                   |
| ------------------------- | ------------------------------------------ |
| Väljamõeldud paketinimi   | Paketi olemasolu ja nimi npm registris     |
| Vananenud või olematu API | Funktsioon ametlikus dokumentatsioonis     |
| Sisendi süstimine         | SQL-i, shelli ja HTML-i sisendi kasutamine |
| Saladused lähtekoodis     | Paroolid, võtmed ja keskkonnamuutujad      |
| Puuduv ligipääsu kontroll | Kasutaja õigused ja andmete omanik         |
| Vigade peitmine           | Catch-plokid ja vigade käsitlemine         |
Massiivis `NOT_IN_PROMPT` määrati andmed, mida ei tohi AI viipasse lisada.  
Nende hulka kuuluvad paroolid, võtmed, ligipääsumärgid, isikuandmed ja konfidentsiaalsed andmed.  
Funktsiooniga `reviewPoints` kontrolliti kahte koodinäidet.  
Esimeses näites leiti kolm kandidaati.  
| Leitud kood    | Põhjus                  | Indeks |
| -------------- | ----------------------- | ------ |
| `.innerHTML =` | HTML-i süstimine        | 2      |
| `exec(`        | Shelli käsu käivitamine | 26     |
| `catch (e) {}` | Tühi catch-plokk        | 62     |
Esimese kontrolli tulemus oli `candidateCount: 3`.  
Teises näites kontrolliti koodi `el.textContent = name;`.  
Teise kontrolli tulemus oli `candidateCount: 0`.  
Mõlemal juhul tagastati teade `KANDIDAADID, mitte kinnitatud leiud`.  
Leitud kandidaadid tuleb käsitsi üle vaadata.  

---

### 7. Seleta KOLM asja: miks lukustusfail käib gitti; miks ehitus ei tohi iga hoiatuse peal peatuda; ja miks muster annab KANDIDAADID.
1. **Miks lukustusfail käib gitti?**  
   Failis `package-lock.json` salvestatakse sõltuvuste täpsed versioonid.  
   Käsuga `npm ci` paigaldatakse samad versioonid ka teises arvutis.  
   Nii saadakse sama sõltuvuste puu arenduses ja ehitamisel.  
2. **Miks ehitus ei tohi iga hoiatuse peal peatuda?**  
   Kõik nõrkused ei ole sama raskusega.  
   Väiksemad nõrkused tuleb üle vaadata, kuid nende tõttu ei peatata automaatselt ehitust.  
   Ehitus peatatakse raske või kriitilise nõrkuse korral.  
3. **Miks muster annab KANDIDAADID?**  
   Muster leiab koodist kindlad sõned ja konstruktsioonid.  
   Leitud koht ei pruugi olla turvaviga.  
   Seetõttu tuleb iga kandidaat käsitsi üle vaadata.  

---

### 8. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.
Kontrollimiseks käivitati käsk `node materials/check-dependencies.js`.  
Kõik 28 kontrolli läbiti edukalt.  
Tüübikontrolliks käivitati käsk `npx tsc --project jsconfig.json`.  
Tüübivigu ei leitud.  
Lisaks kontrolliti ühe tööriista paigaldamist, pakettide hindamist, auditi tulemusi, logi puhastamist ja AI-koodi kandidaate.  
`git add -A && git commit -m "C12 Ex5 — sõltuvused, logi ja AI-kood"`
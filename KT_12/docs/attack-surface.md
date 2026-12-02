## Ülesanne 1 - Rünnakupind ja süstimine

### 1. Loetle haavatava serveri sisendikohad: marsruut, allikas, väärtus ja märgi, millised jõuavad muutmata vastusesse või andmetesse.
Haavatava serveri kuus sisendkohta kaardistati massiivi `INPUTS` abil.  
Massiivis märgiti iga sisendi marsruut, allikas, välja nimi ja tunnus `forgotten`.  
Kontrollimisel tuvastati kuus sisendkohta viiel erineval marsruudil.

| Marsruut            | Allikas      | Väärtus    | Tulemus                                                 |
| ------------------- | ------------ | ---------- | ------------------------------------------------------- |
| `GET /search`       | `query`      | `q`        | Jõuab muutmata kujul HTML-vastusesse                    |
| `POST /comments`    | `body`       | `text`     | Salvestatakse muutmata kujul andmetesse                 |
| `GET /comments`     | `stored row` | `comments` | Jõuab salvestatud reast muutmata kujul HTML-väljundisse |
| `POST /api/orders`  | `body`       | `seatId`   | Salvestatakse muutmata kujul tellimuse andmetesse       |
| `POST /api/orders`  | `cookie`     | `session`  | Ei jõua muutmata kujul vastusesse ega andmetesse        |
| `POST /api/session` | `body`       | `password` | Ei jõua muutmata kujul vastusesse ega andmetesse        |

Massiivis `INPUTS` märgiti tunnusega `forgotten: true` neli väärtust: `q`, `text`, `comments` ja `seatId`.  
Salvestatud kommentaari väljastamine näitas, et varem salvestatud kasutaja sisend võib hiljem muutmata kujul veebilehele jõuda.

---
### 2. Otsusta, mis on usaldusväärne - ja põhjenda, miks andmebaas ei ole.
Usaldusväärseks märgiti ainult koodis määratud muutumatud konstandid (`constant in code`).  
Seda kontrollitakse funktsiooniga `isTrusted`, mis tagastab `true` ainult selle allika puhul.  
Välised sisendid ja andmebaasist loetud väärtused käsitleti mitteusaldusväärsetena.  
Andmebaasi ei saa automaatselt usaldada, sest sinna salvestatud andmed võivad pärineda kasutaja sisendist ja sisaldada pahatahtlikku sisu.  
Seetõttu tuleb andmebaasist loetud väärtusi kontrollida ja sobivalt töödelda ka enne nende uuesti kasutamist või veebilehele väljastamist.

---
### 3. Pane kirja neli SQL-i süstimise katset peale loengu 9 oma (üks kommentaariga) ja mida iga üks teeb.
Massiivi `ATTEMPTS` lisati neli SQL-i süstimise katset, mis erinevad loengu 9 näitest `' OR '1'='1`.  
Esimeses katses `admin\\' OR 1=1 --` kasutatakse tagurpidi kaldkriipsu, mis võib muuta järgneva jutumärgi tõlgendamist sõltuvalt SQL-andmebaasi mootorist ja seadistusest.  
Selle katse eesmärk on mõjutada sõne lõppu, muuta tingimus tõeseks ja kommenteerida ülejäänud päringuosa välja.  
Katse `' UNION SELECT 1, username, password FROM users --` ühendab päringu tulemusega teise päringu tulemused ja proovib lugeda teise tabeli andmeid.  
Katse `'; DROP TABLE comments; --` lõpetab esimese SQL-lause ja proovib kustutada tabeli `comments`.  
Katse `1' AND SLEEP(5) --` tekitab ajapõhise viivituse, mille abil saab kontrollida päringu käivitumist.  
Katsete tegelik mõju sõltub SQL-andmebaasi mootorist, päringu struktuurist ja kasutatavatest seadistustest.

---
### 4. Kirjuta valge nimekiri sortimisväljadele ja proovi temast mööda minna.
Funktsioonis `fromWhitelist` kontrollitakse, kas sisestatud väärtus leidub lubatud väärtuste massiivis.  
Kontrollnäidetes kasutati lubatud sortimisväljade loendit `['start', 'name', 'price']` ja vaikeväärtust `start`.  
Lubatud välja korral tagastatakse kasutaja sisestatud väärtus.  
Tundmatu või pahatahtliku väärtuse korral tagastatakse vaikeväärtus.  
Kontrollimisel tagastas `fromWhitelist('price', ['start', 'name', 'price'], 'start')` väärtuse `price`.  
Kontrollimisel tagastas `fromWhitelist('password_hash', ['start', 'name', 'price'], 'start')` vaikeväärtuse `start`.  
Sisend `price; DROP TABLE ticket` ei läbinud valget nimekirja ja asendati vaikeväärtusega `start`.

---
### 5. VIHJE: kui su vastus on „ma escape'in", pead teadma KÕIKI erijuhte.
Üksikute erimärkide käsitsi põgenemine ei taga kaitset kõigi parserite, kodeeringute ja sisendikontekstide korral.  
Sama sisendit võidakse tõlgendada erinevalt SQL-is, shellis, HTML-is ja JSON-is.  
SQL-i puhul kasutatakse parameetriseeritud päringuid ning dünaamiliste identifikaatorite puhul ranget valget nimekirja.  
HTML-i puhul kasutatakse väljundkontekstile vastavat kodeerimist või kuvatakse kasutaja sisend `textContent` abil, mitte `innerHTML` kaudu.  
Selles projektis kasutatakse HTML-väljundi jaoks funktsiooni `escapeHtml`.  
Shellikäskude puhul välditakse shelli kasutamist ning käsu argumendid edastatakse eraldi.  
Seetõttu tuleb valida kaitse vastavalt sellele, milline parser kasutaja sisendit töötleb.

---
### 6. Loetle shelli metamärgid ja kirjuta kontroll, mis nad üles leiab.
Massiivis `SHELL_METACHARS` loetletakse märgid `;`, `&`, `|`, `` ` ``, `$`, `(`, `)`, `<`, `>`, reavahetus, `*`, `?`, `[`, `]`, `~`, `!`, `"` ja `'`.  
Funktsioon `needsShell` kontrollib, kas käsus esineb mõni loendis olev märk.  
Lisaks kontrollitakse käsuasenduse süntaksit `$()` ja levinud käsutõlkide nimesid `sh`, `bash`, `zsh`, `cmd` ja `powershell`.  
Kui sisend sisaldab kontrollitavat märki või mustrit, tagastatakse `true`.  
Shelli kaudu käivitamise asemel eelistatakse `execFile` meetodit, mille puhul antakse käsk ja argumendid eraldi.

---
### 7. Tee tabel KUUEST kohast: kus, mis parser, mis lahendus.
Massiivis `FAMILY` kirjeldati kuut sisendi tõlgendamise konteksti, nende parsereid ja vastavaid kaitsemeetmeid.  
Tabel kajastab projekti koodis määratud üldist süstimise kaitsemeetmete loendit.

| Kus     | Mis parser         | Mis lahendus                               |
| ------- | ------------------ | ------------------------------------------ |
| SQL     | andmebaasimootor   | Parameetriseeritud päring                  |
| shell   | käsutõlk           | `execFile` ja argumendimassiiv             |
| HTML    | veebibrauser       | `textContent`, mitte `innerHTML`           |
| JSON    | JSON-parser        | `JSON.parse` ja turvaline serialiseerimine |
| logLine | logianalüsaator    | Eemaldada reavahetused ja juhtmärgid       |
| NoSQL   | dokumendiandmebaas | Teisendada sisend skalaariks               |

Kõik kuus rida pärinevad massiivist `FAMILY` ja neid saab otsida funktsiooniga `fix`.  
Tabelis kirjeldatud kuus konteksti on üldised süstimise käsitlemise näited, mitte kuus eraldi parserit selles Expressi serveris.  
Tegelikus serveris kasutatakse päringu keha töötlemiseks `express.urlencoded()` ja `express.json()` vahendustarkvara, küpsise väärtuse lugemiseks funktsiooni `readCookie()` ning HTML-väljundi kaitseks funktsiooni `escapeHtml`.  
SQL-i, shelli, logirea ja NoSQL-i töötlemise komponente selles serveris esitatud kood ei sisalda.

---
### 8. Seleta KOLM asja: miks „meie andmebaas" ei ole usaldusväärne; miks identifikaator ei ole parameetriseeritav; ja miks käsu süstimine on hullem kui SQL-i oma.
Andmebaas ei ole usaldusväärne, sest sinna salvestatud andmed võivad pärineda varasemast välisest sisendist ja sisaldada pahatahtlikku sisu.  
Salvestatud pahatahtlik väärtus võib muutuda ohtlikuks uuesti andmebaasist lugemisel ja veebilehele väljastamisel.  
SQL-i parameetrid asendavad andmeväärtusi, kuid mitte tabeli- ega veerunimesid, sest identifikaatorid määravad päringu struktuuri.  
Seetõttu kontrollitakse dünaamilisi identifikaatoreid lubatud väärtuste valge nimekirja abil.  
Käsu süstimine võib olla eriti ohtlik, sest süstitud käsk võib käivituda serveri operatsioonisüsteemis rakenduse protsessi õigustega.  
SQL-i süstimine mõjutab andmebaasi võimalusi ja andmeid, käsu süstimine võib aga anda ligipääsu ka serveri failidele ning võimaldada süsteemikäskude käivitamist.

---
### 9. Kirjuta docs/attack-surface.md.
Failis `docs/attack-surface.md` kirjeldati ülesande tulemusi.  
OWASP Top 10:2025 nimekirjas on esimesel kohal katkine ligipääsu kontroll, mitte süstimine.  
Kontrollimiseks käivitati käsk `node materials/check-injection.js`.  
Kontrollimisel leiti 6 sisendkohta, millest 4 jõuavad muutmata kujul vastusesse või andmetesse:  
- rünnakupind: 6 kohta, mõõdetult unustatud 4.  
Kõik 37 kontrolli läbiti edukalt.  
## Ülesanne 4 - Päised, sagedus ja saladused

### 1. Loe mõlema serveri vastusepäised ja võrdle neid.
Serverid käivitati käsuga `node materials/vulnerable-server.js`.  
Vastusepäiste lugemiseks kasutati järgmisi käske:  
- `curl -i http://localhost:3121/health`
- `curl -i http://localhost:3122/health`

| Päis                      | Haavatav server | Parandatud server                                                                  |
| ------------------------- | --------------- | ---------------------------------------------------------------------------------- |
| HTTP olekukood            | 200 OK          | 200 OK                                                                             |
| Content-Security-Policy   | Puudub          | `default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'` |
| Strict-Transport-Security | Puudub          | `max-age=31536000; includeSubDomains`                                              |
| X-Content-Type-Options    | Puudub          | `nosniff`                                                                          |
| Referrer-Policy           | Puudub          | `strict-origin-when-cross-origin`                                                  |
| Permissions-Policy        | Puudub          | `camera=(), microphone=(), geolocation=()`                                         |
| X-Frame-Options           | Puudub          | `DENY`                                                                             |
| X-Powered-By              | `Express`       | Puudub                                                                             |

Haavatava serveri vastuses puudusid kõik kuus turvapäist.  
Parandatud serveri vastuses olid kõik kuus turvapäist olemas.  
Mõlemad serverid tagastasid vastuse `{"ok":true}`.  
---

### 2. Vaata, mida haavatav server enda kohta ise ütleb.
Haavatava serveri vastuses leiti päis `X-Powered-By: Express`.  
Selle päise kaudu avaldatakse kasutatava raamistiku nimi.  
Parandatud serveris eemaldati päis käsuga `app.disable('x-powered-by')`.  
Kontrolli tulemus: `X-Powered-By: haavatav „Express“, parandatud „null“`.  
Massiivis `REMOVE` määrati kaks päist, mida ei tohiks vastuses olla: `X-Powered-By` ja `Server`.   

---

### 3. Saada kuus vale parooli mõlemale ja võrdle kuuendat olekukoodi.
Käivitati käsk `node materials/check-headers.js`.  
Mõlemale serverile saadeti kuus vale parooliga POST-päringut marsruudi `/api/session` kaudu.  
Haavatavas serveris sageduspiirang puudus.  
Parandatud serveris lubati viis katset 15 minuti jooksul.  
Haavatava serveri kuues päring tagastas olekukoodi `401`.  
Parandatud serveri kuues päring tagastas olekukoodi `429`.  
Kontrolli tulemus: `kuues vale parool: haavatav 401, parandatud 429`.    

---

### 4. Kirjuta libisev aken ja kontrolli, et minut hiljem on jälle vaba.
Loodi funktsioon `makeRateLimiter`, mis salvestab päringute ajad iga võtme kohta eraldi.  
Kontrollimiseks määrati kolm lubatud päringut 60 sekundi jooksul.  
Aja muutmiseks kasutati testkella.  

| Päring            | allowed | retryAfter (s) |
| ----------------- | ------- | -------------- |
| 1                 | true    | 0              |
| 2                 | true    | 0              |
| 3                 | true    | 0              |
| 4                 | false   | 60             |
| 30 sekundi pärast | false   | 30             |
| 61 sekundi pärast | true    | 0              |

Esimesed kolm päringut lubati ja neljas blokeeriti.  
30 sekundi pärast oli päring endiselt blokeeritud.  
61 sekundi pärast oli päring jälle lubatud.    

---

### 5. VIHJE: üks piir kõigele on kas kasutu või tüütu. Vaata suurusjärke.
Objektis `LIMITS` määrati kolm erinevat sageduspiirangut.  

| Tegevus       | Päringute arv | Ajavahemik | Mille järgi       |
| ------------- | ------------- | ---------- | ----------------- |
| Sirvimine     | 300           | 1 min      | IP                |
| Sisselogimine | 5             | 15 min     | IP + kasutajanimi |
| Ost           | 10            | 1 min      | Sessioon          |

Sisselogimise piirang on rangem kui sirvimise piirang.  
Funktsiooniga `lockMs` kontrolliti konto lukustamise aega erineva katsete arvu korral.  

| Katsete arv | Lukustamise aeg (min) |
| ----------- | --------------------- |
| 4           | 0                     |
| 5           | 1                     |
| 6           | 2                     |
| 7           | 4                     |
| 8           | 8                     |
| 9           | 16                    |
| 10          | 32                    |
| 11          | 60                    |
| 50          | 60                    |

Kontrollimisel suurenes lukustamise aeg pärast iga järgmist ebaõnnestunud katset kuni 60 minutini.  
Maksimaalset lukustamise aega ei ületatud.  
Liiga pikk lukustamine võimaldaks takistada teise kasutaja sisselogimist.   

---

### 6. Kirjuta .env.example generaator: sama kuju, VÄÄRTUSTETA.
Loodi funktsioon `makeExample`, mis koostab keskkonnamuutujate näidisfaili.  
Kontrollimiseks kasutati kuut keskkonnamuutujat koos testväärtustega.  

| Muutuja     | Sisend        | Väljund     |
| ----------- | ------------- | ----------- |
| DB_HOST     | localhost     | localhost   |
| DB_PORT     | 5432          | 5432        |
| DB_PASSWORD | test-password | Tühi        |
| API_KEY     | test-key      | Tühi        |
| JWT_SECRET  | test-secret   | Tühi        |
| NODE_ENV    | development   | development |

Saladusi sisaldavate muutujate väärtused eemaldati.  
Mittesalajased väärtused jäid alles.  
Massiivis `NEVER_IN_GIT` kirjeldati andmeid, mida ei tohi Git-i lisada.  
1. `.env` ja tegelike väärtustega keskkonnafailid.  
2. Paroolid.  
3. API-võtmed.  
4. Privaatsed võtmed.  
5. Ligipääsumärgid ja muud saladused.  
Git-i lisatud saladus võib jääda kommitite ajalukku ka pärast faili kustutamist.    

---

### 7. Tee nii, et puuduv saladus kukutab käivituse ja NIMETAB puuduva.
Loodi funktsioon `requireSecrets`, mis kontrollib kohustuslike keskkonnamuutujate olemasolu.  
Funktsiooni kontrolliti kolmel juhul.  

| Katse                    | Tulemus                                |
| ------------------------ | -------------------------------------- |
| Mõlemad saladused olemas | Configuration OK                       |
| JWT_SECRET puudub        | Error: Puuduvad saladused: JWT_SECRET  |
| DB_PASSWORD on tühi      | Error: Puuduvad saladused: DB_PASSWORD |

Puuduva või tühja väärtuse korral lõpetati protsess veaga.  
Veateates nimetati puuduv saladus.  
Funktsiooni kontrolliti eraldi Node.js protsessis.   

---

### 8. Tee tabel KUUEST päisest: mida iga üks välistab.
Failis `materials/headers-table.js` on kirjeldatud kuus turvapäist.  
Nende seadistamiseks loodi funktsioon `securityHeaders`.  
| Päis                      | Mida välistab                                                      |
| ------------------------- | ------------------------------------------------------------------ |
| Content-Security-Policy   | Keelatud allikatest ressursside laadimise ja skriptide käivitamise |
| Strict-Transport-Security | HTTP kasutamise pärast HSTS-i jõustumist                           |
| X-Content-Type-Options    | Sisutüübi automaatse äraarvamise                                   |
| Referrer-Policy           | Täieliku URL-i saatmise võõrale saidile                            |
| Permissions-Policy        | Kaamera, mikrofoni ja asukoha kasutamise                           |
| X-Frame-Options           | Lehe kuvamise teise lehe raamis                                    |

---

### 9. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.
Kontrollimiseks käivitati käsk `node materials/check-headers.js`.  
Kõik 33 kontrolli läbiti edukalt.  
Tüübikontrolliks käivitati käsk `npx tsc --project jsconfig.json`.  
Tüübivigu ei leitud.  
Lisaks kontrolliti serverite vastusepäiseid, libisevat akent, lukustamise aega ja saladuste kontrolli.  
`git add -A && git commit -m "C12 Ex4 — päised, sagedus ja saladused"`
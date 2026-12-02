## Ülesanne 4 — Objektihoidla ja saladused

### 1. Käivita Azurite ja loo kolm konteinerit: privaatne, blob, konteiner.
Azurite käivitati Dockeris konteinerina `piletikassa-azurite`.  
Blob-teenus töötab aadressil `http://127.0.0.1:10000/devstoreaccount1`.  
Kontrolli käigus loodi kolm erineva ligipääsutasemega konteinerit: `private`, `blob` ja `container`.  

---

### 2. Päri igast anonüümselt üks fail ja pane HTTP kood kirja.

| Ligipääsutase | HTTP kood | Tulemus  |
| ------------- | --------: | -------- |
| Private       |       403 | Keelatud |
| Blob          |       200 | Lubatud  |
| Container     |       200 | Lubatud  |

Privaatse konteineri failidele anonüümselt ligi ei pääse.  
Tasemetel `blob` ja `container` on faili lugemine lubatud.  

---

### 3. Päri ka LOETELU ja vaata, kus ta läbi läheb.

| Ligipääsutase | HTTP kood | Failide loetelu |
| ------------- | --------: | --------------- |
| Blob          |       403 | Keelatud        |
| Container     |       200 | Lubatud         |

Taseme `blob` korral peab faili nimi olema teada.  
Taseme `container` korral saab anonüümne kasutaja ka failide loetelu.  

---

### 4. Tee SAS-märgid: kehtiv, aegunud, ainult lugemisõigusega ja kirjutusõigusega.

| Katse                       | HTTP kood | Tulemus              |
| --------------------------- | --------: | -------------------- |
| Kehtiv SAS                  |       200 | Lugemine lubatud     |
| Aegunud SAS                 |       403 | Ligipääs keelatud    |
| Lugemismärgiga kirjutamine  |       403 | Kirjutamine keelatud |
| Kirjutusmärgiga kirjutamine |       201 | Fail loodud          |

SAS-märgi õigused ja kehtivusaeg määratakse vastavalt tegevusele.  

| Tegevus                   | Õigused | Kehtivusaeg |
| ------------------------- | ------- | ----------: |
| Allalaadimine             | `r`     |       5 min |
| 5 MB faili üleslaadimine  | `cw`    |       5 min |
| 50 MB faili üleslaadimine | `cw`    |      20 min |

---

### 5. VIHJE: aegunud märgi teeb algusaja nihutamine minevikku.
Aegunud SAS-märgi kontrollimiseks kasutati minevikku nihutatud kehtivusaega.  
Tund aega tagasi aegunud märk andis vastuseks HTTP 403.  

---

### 6. Kirjuta salvestustasemed ja arvuta, mis maksab kahe päeva fail.

| Tase    | Minimaalne periood | Salvestushind | Ligipääsuhind | Arveldatud päevad | Trahv |
| ------- | -----------------: | ------------- | ------------- | ----------------: | ----- |
| Hot     |            0 päeva | Kõrgem        | Madalam       |                 2 | Ei    |
| Cool    |           30 päeva | Madalam       | Kõrgem        |                30 | Jah   |
| Cold    |           90 päeva | Veel madalam  | Veel kõrgem   |                90 | Jah   |
| Archive |          180 päeva | Kõige madalam | Kõrge         |               180 | Jah   |

Kahe päeva pärast kustutatud faili eest arvestatakse tasemel `cool` 30 päeva, tasemel `cold` 90 päeva ja tasemel `archive` 180 päeva.  
Tasemel `hot` arvestatakse ainult tegelikku säilitusaega.  
Arhiivitasemel võib faili taastamine võtta tunde.  
Rahalist maksumust ei arvutatud, sest faili suurust ja hinnakirja ei olnud määratud.  

---

### 7. Kirjuta neli ühenduse astet, vali õige Azure sees ja väljas ning kontrolli, et võti EI JÕUA logisse.

| Aste | Ühendusviis         | Saladuste arv |
| ---: | ------------------- | ------------: |
|    1 | Võti lähtekoodis    |             1 |
|    2 | Keskkonnamuutuja    |             1 |
|    3 | Key Vault           |             1 |
|    4 | Hallatud identiteet |             0 |

Azure'i sees valiti hallatud identiteet.  
Väljaspool Azure'i valiti Key Vault või selle puudumisel keskkonnamuutuja.  
Logisse kirjutamisel maskeeriti kõik kontrollitud saladused:  
```text
DefaultEndpointsProtocol=http;AccountName=demo;AccountKey=***;SharedAccessSignature=***;Password=***;ClientSecret=***
```

---

### 8. Tee tabel KUUEST reast: ligipääsuviis ja mida anonüümne temaga saab.

| Ligipääsuviis       | Mida anonüümne kasutaja saab                       |
| ------------------- | -------------------------------------------------- |
| Private             | Ei saa faile lugeda ega loetleda                   |
| Blob                | Saab teadaoleva nimega faili lugeda                |
| Container           | Saab faile lugeda ja loetleda                      |
| Account Key         | Võtmeta puudub ligipääs                            |
| SAS                 | Saab märgiga lubatud tegevusi teha kuni aegumiseni |
| Hallatud identiteet | Autentimata kasutajal puudub ligipääs              |

---

### 9. Seleta KOLM asja: miks LOETELU on vahe; miks SAS on C13 lingist parem; ja miks hallatud identiteet ei tööta sinu sülearvutis.
**1. Miks LOETELU on vahe?**  
Taseme `blob` korral peab faili nimi olema teada.  
Taseme `container` korral saab anonüümne kasutaja kõik failinimed kätte.  
**2. Miks SAS on C13 lingist parem?**  
Firebase'i `getDownloadURL` link ei aegu automaatselt.  
SAS-märgile saab määrata nii kehtivusaja kui ka konkreetsed ligipääsuõigused.  
**3. Miks hallatud identiteet ei tööta sinu sülearvutis?**  
Hallatud identiteet on seotud seda toetava Azure'i ressursiga.  
Kohalikul sülearvutil sellist identiteeti ei ole, mistõttu tuleb kasutada muud autentimisviisi.  

---

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.
Automaatsed testid läbiti edukalt: 33 kontrolli OK.  
JavaScripti süntaksi ja TypeScripti kontroll läbiti vigadeta.  
```bash
git add -A && git commit -m "C14 Ex4 — objektihoidla ja saladused"
```
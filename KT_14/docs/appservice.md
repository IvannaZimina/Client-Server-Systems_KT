## Ülesanne 3 — Majutus ja andmebaas pilves

### 1. Käivita MySQL-i konteiner ja kontrolli, et C09 skeem on paigas.
Käivitati olemasolev Docker-konteiner `piletikassa-mysql`, mis kasutab MySQL 8.4.  
Kontrolliti andmebaasi `piletikassa` olemasolu ja selle tabeleid.  
Andmebaasis on tabelid `event`, `hold`, `orders`, `schema_version`, `seat`, `ticket`, `user` ja `venue`.  
Tabelis `seat` oli 12 rida.  

---

### 2. Jooksuta ette antud lugeja POOLIKUGA: käivitus peab kukkuma kohe.
Seadete lugejale anti `DB_HOST`, kuid jäeti määramata `DB_PASSWORD`.  
Käivitamisel saadi järgmine veateade:  
```text
Starting application...
Error: puuduvad seaded: DB_PASSWORD — käivitus katkeb
```
Rakenduse käivitus katkes kohe ja teadet `Application started` ei väljastatud.  

---

### 3. Kirjuta vahetuse eelvaade: mis muutub tootmises, kui pesad vahetada. Proovi seda kleepuvate seadetega ja ilma.
Funktsiooniga `swapPreview()` kontrolliti tootmispesa seadete muutusi.  
| Seade        | Kleepuvate seadetega | Ilma kleepuvate seadeteta      |
| ------------ | -------------------- | ------------------------------ |
| VERSION      | v1 → v2              | v1 → v2                        |
| DB_HOST      | Ei muutu             | prod.mysql → test.mysql        |
| DB_NAME      | Ei muutu             | piletikassa → piletikassa_test |
| ENVIRONMENT  | Ei muutu             | prod → test                    |
| Muutuste arv | 1                    | 4                              |
Kleepuvate seadetega muutus ainult rakenduse versioon.  

---

### 4. Vaheta ette antud pesamudelis, võrdle tulemust eelvaatega ja vaheta teist korda: vana versioon peab olema tagasi.
Pesade vahetamist kontrolliti ette antud funktsiooniga `makeSlots()`.  
| Olek                    | Tootmispesa versioon | Testpesa versioon | Tootmispesa DB_HOST |
| ----------------------- | -------------------- | ----------------- | ------------------- |
| Enne vahetust           | v1                   | v2                | prod.mysql          |
| Pärast esimest vahetust | v2                   | v1                | prod.mysql          |
| Pärast teist vahetust   | v1                   | v2                | prod.mysql          |
Esimese vahetuse tulemus vastas eelvaatele.  
Teise vahetusega taastati algne versioon ilma uue juurutuseta.  

---

### 5. VIHJE: kui DB_HOST liikus vahetusega kaasa, kirjutab tootmine testbaasi.
Ilma kleepuvate seadeteta muutuks tootmispesa `DB_HOST` väärtuseks `test.mysql`.  
Kleepuvate seadetega jäi tootmispesa ühendatuks tootmisandmebaasiga `prod.mysql`.  

---

### 6. Kirjuta tulemüür ja proovi SAMA võõrast aadressi kahe reeglistikuga.
Funktsiooniga `ipAllowed()` kontrolliti IP-aadresside kuulumist lubatud vahemikesse.  
| IP-aadress   | Reeglistik   | Tulemus          |
| ------------ | ------------ | ---------------- |
| 90.190.10.42 | Kitsas       | LUBATUD (office) |
| 20.50.1.7    | Kitsas       | LUBATUD (app)    |
| 185.20.7.9   | Kitsas       | KEELATUD         |
| 185.20.7.9   | Kõik lubatud | LUBATUD (all)    |
Sama võõras IP-aadress oli kitsa reeglistikuga keelatud, kuid avatud reeglistikuga lubatud.  

---

### 7. Tee tõmmis ja taasta ta UUDE andmebaasi; võrdle ridade arvu ja kontrolli, et originaal jäi puutumata.
MySQL-i andmebaasist loodi `mysqldump` abil tõmmis ja taastati see uude andmebaasi.  
| Mõõdetud näitaja                   | Tulemus |
| ---------------------------------- | ------: |
| Tõmmise suurus                     |    9 kB |
| Tõmmise loomise aeg                |  286 ms |
| Taastamise aeg                     | 1395 ms |
| Ridu originaalis enne taastamist   |      12 |
| Ridu taastatud andmebaasis         |      12 |
| Ridu originaalis pärast taastamist |      12 |
Originaalandmebaasi tabeli `seat` ridade arv ei muutunud.  
Pärast kontrolli eemaldati ajutine andmebaas.  
Katse tehti kohalikus MySQL-i konteineris, mitte Azure'i serveris.  

---

### 8. Tee tabel KUUEST reast: tulemüüri reegel ja mida ta tegelikult teeb.
| Tulemüüri reegel                                | Tegelik mõju                                                    |
| ----------------------------------------------- | --------------------------------------------------------------- |
| Üks IP-aadress                                  | Lubab ühenduse ainult määratud IP-aadressilt.                   |
| IP-aadresside vahemik                           | Lubab ühenduse määratud vahemikku kuuluvatelt aadressidelt.     |
| Lubav reegel puudub                             | Keelab ühenduse aadressilt, millele puudub lubav reegel.        |
| 0.0.0.0–255.255.255.255                         | Lubab ühenduse kõigilt IPv4-aadressidelt.                       |
| Allow Azure services                            | Lubab ühendusi ka teiste Azure'i klientide ressurssidest.       |
| Private Endpoint ja avaliku ligipääsu keelamine | Võimaldab ühenduse privaatvõrgu kaudu ilma avaliku ligipääsuta. |

---

### 9. Seleta KOLM asja: miks kleepuvad seaded on olemas; miks taastamine loob uue serveri; ja miks „luba Azure’i teenused“ laseb sisse ka võõra.
1. **Kleepuvad seaded.**  
   Kleepuvad seaded jäävad pesade vahetamisel oma pessa.  
   Nii ei hakka tootmisrakendus pärast vahetust testandmebaasi kasutama.  
2. **Taastamine uude serverisse.**  
   Uude serverisse taastamine võimaldab kontrollida taastatud andmeid ilma originaali üle kirjutamata.  
   Vajadusel saab rakenduse hiljem taastatud serveriga ühendada.  
3. **Azure'i teenuste lubamine.**  
   See reegel ei piira ligipääsu ainult enda Azure'i ressurssidega.  
   Võrguühendust saavad proovida ka teiste Azure'i klientide ressursid, kuid andmebaasi autentimine on endiselt vajalik.  

---

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.
Automaatses kontrollis läbiti kõik 27 kontrolli.  
JavaScripti süntaksi ja TypeScripti kontrollis vigu ei leitud.  
Kommiti käsk:  
```bash
git add -A && git commit -m "C14 Ex3 — majutus ja andmebaas pilves"
```
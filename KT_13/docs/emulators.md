
## Ülesanne 5 — Funktsioonid ja emulaatorid

### 1. Käivita emulaatorite komplekt ja kontrolli, et Firestore vastab.
Emulaatorid käivitati kettalt `K:` projektiga `demo-piletikassa`.  
Käivitati Authentication, Firestore ja Storage.  
Teenuste kättesaadavust kontrolliti terminalis käsuga `curl`.  
Mõõtmise tulemused:
| Teenus         | Aadress        | Vastus                   |
| -------------- | -------------- | ------------------------ |
| Authentication | 127.0.0.1:9099 | HTTP 200 OK              |
| Firestore      | 127.0.0.1:8085 | HTTP 200 OK              |
| Storage        | 127.0.0.1:9199 | HTTP 501 Not Implemented |
Firestore vastas edukalt.  
Storage'i juurtee ei ole realiseeritud, kuid teenus töötab ja on Emulator Hubis registreeritud.  

---

### 2. Kirjuta päästik: märgidokument sündmuse id-ga samas tehingus, mis atomaarne loendur.
Failis `cloud/functions.js` realiseeriti funktsioonid `applyOnce()` ja `makeTrigger()`.  
Töödeldud sündmuste identifikaatorid salvestatakse kollektsiooni `processedEvents`.  
Enne loenduri muutmist kontrollitakse, kas sündmuse märgidokument on juba olemas.  
Loenduri muutmiseks kasutatakse atomaarset operatsiooni `FieldValue.increment()`.  
Märgi salvestamine ja loenduri muutmine toimuvad samas Firestore'i tehingus.  
Töö ebaõnnestumisel ei salvestata märki ning sündmust saab uuesti töödelda.  

---

### 3. Käivita SAMA sündmus kahe päästiku isendi kaudu ja uus sündmus mõlemas korraga; pane loenduri seis, märkide ja ühenduste arv kirja.
Päästikut kontrolliti käsuga `node materials/check-functions.js`.  
Kasutati kahte päästiku isendit ja kahte erinevat sündmust.  
Esimene sündmus käivitati kolm korda ning teine sündmus käivitati mõlemas isendis korraga.  
Mõõtmise tulemused:
| Näitaja                       |         Tulemus |
| ----------------------------- | --------------: |
| Päästiku käivitused           |               5 |
| Erinevad sündmused            |               2 |
| Päästiku isendid              |               2 |
| Loendur ilma idempotentsuseta | 12 (arvutuslik) |
| Loendur idempotentsusega      |               5 |
| Märgidokumendid               |               2 |
| Ühenduse loomise kutsed       |               2 |
Ilma idempotentsuseta oleks loenduri väärtus `2 + 2 + 2 + 3 + 3 = 12`.  
Märgidokumentide kasutamisel töödeldi mõlemat sündmust ainult üks kord.  
Lisaks kinnitati, et nii sünkroonse kui ka asünkroonse töö ebaõnnestumisel märgidokumenti ei salvestata.  

---

### 4. Proovi luua päästik, mis kirjutab kollektsiooni, mida ta ise kuulab.
Funktsiooniga `isCycle()` kontrollitakse, kas päästik kuulab ja kirjutab samasse kollektsiooni.  
Kontrollimise tulemused:
| Kuulatav tee                 | Kirjutamise tee      | Tsükli oht |
| ---------------------------- | -------------------- | ---------- |
| `events/{id}`                | `events/{id}`        | Jah        |
| `orders/{id}`                | `events/{id}`        | Ei         |
| `events/{id}/seats/{seatId}` | `events/{id}`        | Ei         |
| `events/{id}/seats/{seatId}` | `events/s1/seats/r1` | Jah        |
Samasse kollektsiooni kirjutava päästiku loomisel saadi järgmine veateade:
```text
LÕPUTU TSÜKKEL: päästik kuulab ja kirjutab samasse kollektsiooni events.
```
Päästiku loomine katkestati enne ühenduse loomist.  

---

### 5. VIHJE: sama kiri kolm korda on sama viga teises kuues.
Firebase võib sama sündmuse edastada mitu korda.  
Ilma idempotentsuseta võib korduv sündmus suurendada loendurit mitu korda või põhjustada sama teavituse korduvat saatmist.  
Ainult mälus hoitav sündmuste nimekiri ei ole piisav, sest korduv sündmus võib jõuda teise isendisse.  
Firestore'is salvestatud märgidokument võimaldab tuvastada juba töödeldud sündmuse ka teises isendis.  
Välise teenuse kaudu kirja saatmisel on vaja täiendavat idempotentsuse lahendust, sest Firestore'i tehing ei saa saadetud kirja tagasi võtta.  

---

### 6. Ehita firebase.json portide nimekirja pealt ja võrdle teda emulaatoriga.
Funktsioon `makeFirebaseJson()` moodustab konfiguratsiooni konstandi `EMULATORS` ja ette antud funktsiooni `servicesFor()` põhjal.  
Lisati Firestore'i ja Storage'i reeglifailid, Functions'i lähtekaust, Hostingu avalik kaust ning `SPA_REWRITE`.  
Genereeritud konfiguratsiooni võrreldi Emulator Hubi vastusega aadressil `http://127.0.0.1:4400/emulators`.  
Võrdluse tulemused:
| Teenus         | Genereeritud port | Tegelik port  |
| -------------- | ----------------: | ------------- |
| Authentication |              9099 | 9099          |
| Firestore      |              8085 | 8085          |
| Storage        |              9199 | 9199          |
| Functions      |              5001 | Ei käivitatud |
| Hosting        |              5000 | Ei käivitatud |
| UI             |              4000 | Ei käivitatud |
Kõigi kolme käivitatud teenuse pordid vastasid genereeritud konfiguratsioonile.  
Olemasolevat faili `materials/firebase.json` ei muudetud.  
Konstandis `DATA` määrati ka emulaatori andmete eksportimise ja importimise käsud:
| Tegevus | Käsk                                                |
| ------- | --------------------------------------------------- |
| Eksport | `firebase emulators:export ./emulator-data`         |
| Import  | `firebase emulators:start --import=./emulator-data` |
Käskude väärtusi kontrolliti, kuid andmete tegelikku eksporti ja importi ei tehtud.  

---

### 7. Lisa kahele ette antud erinevusele kolmas, oma päästiku mõõtmisest, ja seleta, miks see loeb.
Konstandis `EMULATOR_DIFFERS` kirjeldati kolme erinevust:
| Omadus            | Emulaator                           | Tootmiskeskkond             |
| ----------------- | ----------------------------------- | --------------------------- |
| Komposiitindeksid | Ei nõuta                            | Vajaduse korral nõutakse    |
| Kvoodid ja hinnad | Tegelikke kulusid ei teki           | Kehtivad kvoodid ja hinnad  |
| Külmkäivitus      | Isendite elutsükkel on lihtsustatud | Võidakse luua uusi isendeid |
Mõõtmise käigus loodi viie käivituse ja kahe isendi korral kaks ühendust.  
Tootmiskeskkonnas võib pärast jõudeolekut või koormuse suurenemisel tekkida uus isend, mis peab ühenduse uuesti looma.  
Külmkäivitust suurendavad suur sõltuvuste puu, rasked algseadistused ja ühenduste loomine käivitamisel.  
Ühenduse laisk loomine ja korduvkasutamine vähendavad tarbetut tööd.  
Külmkäivituse tegelikku kestust pilves ei mõõdetud.  

---

### 8. Tee tabel KUUEST reast: HTTP-päästik ja andmebaasi päästik kõrvuti.
| Omadus          | HTTP-päästik                      | Andmebaasi päästik                    |
| --------------- | --------------------------------- | ------------------------------------- |
| Käivitamine     | HTTP-päring                       | Andmebaasi sündmus                    |
| Käivitamise aeg | Päringu saabumisel                | Pärast andmete muutmist               |
| Sisend          | HTTP-päringu andmed               | Sündmuse andmed                       |
| Tulemus         | HTTP-vastus                       | Järeltegevus                          |
| Sobiv kasutus   | Maksed, välised API-d, äriloogika | Loendurid, teavitused                 |
| Peamine risk    | Tarbetud kutsed ja lisakulud      | Korduvad sündmused ja lõputud tsüklid |

---

### 9. Seleta KOLM asja: miks päästik ei saa halba kirjutust ära hoida; miks sinu mõõtmises lõid viis käivitust kaks ühendust, mitte viis; ja miks lõputu tsükkel on kõige kallim.
1. **Miks päästik ei saa halba kirjutust ära hoida?**  
   Andmebaasi päästik käivitub pärast kirjutamist.  
   Selleks ajaks on andmed juba salvestatud.  
   Vigase kirjutuse ennetamine on turvareeglite ülesanne.  
2. **Miks viis käivitust lõid kaks ühendust, mitte viis?**  
   Ühendus loodi laisalt iga isendi esimesel kutsel.  
   Sama isendi järgmised kutsed kasutasid olemasolevat ühendust.  
   Kuna katses kasutati kahte isendit, loodi kaks ühendust.  
3. **Miks lõputu tsükkel on kõige kallim?**  
   Kui päästiku kirjutus käivitab sama päästiku uuesti, võib tekkida lõputu tsükkel.  
   Iga käivitus võib põhjustada täiendavaid andmebaasioperatsioone ja kulusid.  
   Blaze-plaani korral võivad kulud jätkuvalt suureneda.  
   Riski vähendamiseks tuleb vältida samasse kuulatavasse kollektsiooni kirjutamist ja seadistada eelarvehoiatused.  

---

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.
Automaatsete kontrollide tulemus: **41 kontrolli OK**.  
TypeScripti kontroll läbiti ilma vigadeta.  
Kasutatav kommiti käsk:
```cmd
git add -A && git commit -m "C13 Ex5 — funktsioonid ja emulaatorid"
```

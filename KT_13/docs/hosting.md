
## Ülesanne 4 — Hoidla ja majutus

### 1. Kirjuta sündmuse pildi reeglid: korraldaja Firestore’ist, pildi kontroll alusest, kustutamine eraldi.
Failis `cloud/storage.js` realiseeriti sündmuse piltide turvareeglid.  
Sündmuse korraldaja tuvastatakse Firestore'i dokumendis oleva `organizerId` väärtuse järgi.  
Pildi kontrollimiseks kasutatakse ette antud funktsiooni `isImage()`.  
Lubatud on alla 2 MB suurused failid sisutüüpidega `image/png`, `image/jpeg` ja `image/webp`.  
Sündmuste piltide lugemine on avalik, kuid üleslaadimine, muutmine ja kustutamine on lubatud ainult sündmuse korraldajale.  
Kustutamiseks kasutatakse eraldi reeglit, sest kustutamisel puudub `request.resource`.  

---

### 2. Proovi üleslaadimist neljal viisil: korraldaja, teise sündmuse korraldaja, 3 MB, text/html.
Üleslaadimist kontrolliti käsuga `node materials/check-storage.js`.  
Esimesel käivitamisel tekkis Storage'i emulaatoris ajutiste failide salvestamise viga `ENOENT`.  
Probleem lahendati keskkonnamuutujate `TEMP` ja `TMP` suunamisega kataloogi `C:\FirebaseTemp` ning emulaatorite taaskäivitamisega.  
Mõõtmise tulemused:
| Katse                     | Tulemus | Põhjus                    |
| ------------------------- | ------- | ------------------------- |
| Korraldaja, image/png     | ALLOWED | Lubatud kasutaja ja fail  |
| Teise sündmuse korraldaja | DENIED  | Võõras sündmus            |
| 3 MB                      | DENIED  | Lubatud suuruse ületamine |
| text/html                 | DENIED  | Keelatud sisutüüp         |
Kõik neli katset andsid oodatud tulemuse.  

---

### 3. Proovi ka võõrasse kausta, teele, mille juurde keegi ei mõelnud, ning oma ja võõra sündmuse pildi kustutamist.
Automaatsete kontrollidega kinnitati järgmised tulemused:
| Katse                                       | Tulemus |
| ------------------------------------------- | ------- |
| Üleslaadimine oma kausta                    | ALLOWED |
| Üleslaadimine võõrasse kausta               | DENIED  |
| Üleslaadimine teele `random/place/file.png` | DENIED  |
| Oma sündmuse pildi kustutamine              | ALLOWED |
| Võõra sündmuse pildi kustutamine            | DENIED  |
Kasutajal on ligipääs ainult oma isiklikule kaustale.  
Kõik määramata hoidlateed on vaikimisi keelatud.  
Funktsioonide `safePath()` ja `fromExtension()` kontrollimisel saadi järgmised tulemused:
| Algne failinimi        | Tulemus               |
| ---------------------- | --------------------- |
| `../../etc/passwd.png` | `users/k1/abc123.png` |
| `evil.exe`             | `users/k1/x.bin`      |
| `Minu Kaanepilt.PNG`   | `png`                 |
| `photo.jpeg`           | `jpeg`                |
| `file`                 | `bin`                 |
Algne failinimi säilitatakse ainult metaandmetes ning seda ei kasutata otse hoidlatee moodustamiseks.  

---

### 4. Jäta contentType ära ja pane kirja, mis vastuse sa said.
Funktsioon `uploadEventImage()` ühendab faili tee, sisutüübi ja metaandmed.  
Kasutati sama faili ja sama kasutajat, kuid teisel katsel jäeti `contentType` määramata.  
Mõõtmise tulemused:
| Katse                    | Tulemus |
| ------------------------ | ------- |
| `contentType: image/png` | ALLOWED |
| `contentType` puudub     | DENIED  |
Ilma määratud sisutüübita kasutatakse selles katses vaikimisi tüüpi `application/octet-stream`, mis ei vasta lubatud pilditüüpidele.  

---

### 5. VIHJE: veateade räägib õigusest ka siis, kui põhjus oli sisutüüp.
Ligipääsu keelamine ei tähenda alati kasutaja õiguste puudumist.  
Üleslaadimine keelatakse ka siis, kui faili suurus või sisutüüp ei vasta reeglitele.  
`contentType` tuleb kliendilt ja seda saab võltsida.  
Faili kontrollimine toimub kahes etapis:
- **ENNE:** turvareegel kontrollib kasutaja õigusi, faili suurust ja sisutüüpi.
- **PÄRAST:** päästik kontrollib faili tegelikku sisu ja eemaldab sobimatu faili.
Selles ülesandes kirjeldati päästiku tööd, kuid päästikut ennast ei realiseeritud.  

---

### 6. Võta getDownloadURL link ja päri ta SISSE LOGIMATA; pane HTTP kood kirja.
Funktsiooniga `getDownloadURL()` saadud link sisaldas parameetrit `token`.  
Lingile tehti päring funktsiooniga `fetch()` ilma sisse logimata.  
Mõõdetud tulemus: **HTTP 200**.  
Faili allalaadimine õnnestus ilma kasutaja autentimiseta.  

---

### 7. Ekspordi ette antud cacheHeader ja SPA_REWRITE ka cloud/storage.js-ist.
Ette antud funktsioon `cacheHeader` ja konstant `SPA_REWRITE` eksporditi failist `cloud/storage.js`.  
Vahemälupäiste kontrollimisel saadi järgmised tulemused:
| Fail                 | Cache-Control                       |
| -------------------- | ----------------------------------- |
| `app.a1b2c3d4.js`    | public, max-age=31536000, immutable |
| `style.12345678.css` | public, max-age=31536000, immutable |
| `index.html`         | no-cache                            |
| `logo.png`           | public, max-age=3600                |
| `photo.webp`         | public, max-age=3600                |
Räsiga failide vahemälu kehtivusaeg on üks aasta ja tavalistel staatilistel failidel üks tund.  
HTML-faili puhul tuleb vahemälus oleva vastuse kehtivust enne taaskasutamist kontrollida.  
Konstant `SPA_REWRITE` suunab olemasoleva staatilise failita marsruudid faili `/index.html`.  
Firebase Hosting pakub HTTPS-i, CDN-i, kohandatud domeene, vahemälupäiseid ja eelvaatekanaleid.  
Hosting ei asenda andmebaasi ega püsivat Node.js või WebSocket serverit.  
Konstandis `DEPLOY` määrati järgmised käsud:
| Tegevus         | Käsk                                                      |
| --------------- | --------------------------------------------------------- |
| Juurutamine     | `firebase deploy --only hosting`                          |
| Eelvaade        | `firebase hosting:channel:deploy preview`                 |
| Tagasipööramine | `firebase hosting:clone SITE_ID:@VERSION_ID SITE_ID:live` |
Käskude väärtusi kontrolliti terminalis, kuid tegelikku juurutamist ei tehtud.  

---

### 8. Tee tabel KUUEST reast: getDownloadURL ja allkirjastatud URL kõrvuti.
| Omadus                     | getDownloadURL             | Allkirjastatud URL          |
| -------------------------- | -------------------------- | --------------------------- |
| Loomine                    | Firebase Storage SDK kaudu | Serveris                    |
| Ligipääsu alus             | Ligipääsumärk ehk token    | Krüptograafiline allkiri    |
| Kehtivusaeg                | Ei aegu automaatselt       | Aegub määratud ajal         |
| Autentimine allalaadimisel | Ei ole vajalik             | Ei ole vajalik              |
| Ligipääsu lõpetamine       | Märgi tühistamine          | Kehtivusaja lõppemine       |
| Kasutusala                 | Avalikud sündmuste pildid  | Privaatsed arved ja piletid |

Funktsiooni `pickLinkKind()` kontrollimisel saadi järgmised tulemused:
| Avalik fail | Link peab aeguma | Valitud link        |
| ----------- | ---------------- | ------------------- |
| Jah         | Ei               | getDownloadURL      |
| Jah         | Jah              | signed URL (server) |
| Ei          | Ei               | signed URL (server) |
| Ei          | Jah              | signed URL (server) |
Privaatsete failide või aeguma pidavate linkide jaoks valitakse serveris loodav allkirjastatud URL.  
Allkirjastatud URL-i tegelikku loomist selles ülesandes ei mõõdetud.  

---

### 9. Seleta KOLM asja: miks kontroll kolis reeglisse; miks link ise on ligipääs; ja miks allkirjastatud URL aegub, aga allalaadimislink mitte.
1. **Miks kontroll kolis reeglisse?**  
   Fail liigub kliendist otse hoidlasse ilma rakenduse serverita.  
   Kliendipoolsest kontrollist saab mööda minna, mistõttu tuleb kasutaja õigusi, faili suurust ja sisutüüpi kontrollida hoidla turvareeglites.  
2. **Miks link ise on ligipääs?**  
   Allalaadimislink sisaldab ligipääsumärki, mille abil saab faili alla laadida ilma autentimiseta.  
   Seda kinnitas autentimata päringu tulemus HTTP 200.  
   Seetõttu tuleb privaatse faili allalaadimislinki käsitleda saladusena.  
3. **Miks allkirjastatud URL aegub, aga allalaadimislink mitte?**  
   Allkirjastatud URL sisaldab krüptograafilise allkirjaga seotud kehtivusaega.  
   Funktsiooniga `getDownloadURL()` saadud lingi ligipääsumärgil puudub automaatne aegumisaeg.  
   Link kehtib seni, kuni märk tühistatakse või fail eemaldatakse.  

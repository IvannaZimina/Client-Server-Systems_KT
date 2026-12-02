
## Ülesanne 3 — Firestore ja turvareeglid

### 1. Pane peale „kõik lubatud“ ja proovi teda SISSE LOGIMATA kliendiga.
Failis `cloud/rules.js` realiseeriti reeglikomplekt `ALL_ALLOWED`.  
Kõikide dokumentide lugemine ja kirjutamine lubati järgmise reegliga:
```javascript
match /{document=**} {
  allow read, write: if true;
}
```
Reeglid paigaldati Firestore'i emulaatorisse ning tehti päringud sisse logimata kliendiga.  
Saadi järgmine tulemus:
```text
„kõik lubatud“: sisse logimata lugemine ALLOWED, kirjutamine ALLOWED
```
Sisse logimata klient sai dokumenti lugeda ja võõrasse profiili kirjutada.  
Selline reegel ei kontrolli kasutaja identiteeti ega ligipääsuõigusi.  
Tootmiskeskkonnas ei tohi sellist reeglit kasutada.  

---

### 2. Pane peale „ainult sisselogitud“ ja proovi teda ANONÜÜMSE kasutajaga.
Failis `cloud/rules.js` realiseeriti reeglikomplekt `ONLY_SIGNED_IN`.  
Lugemine ja kirjutamine lubati ainult autentitud kasutajatele:
```javascript
match /{document=**} {
  allow read, write: if request.auth != null;
}
```
Reegleid kontrolliti anonüümse ja sisse logimata kliendiga.  
Saadi järgmine tulemus:
```text
„if request.auth != null“: ANONÜÜMNE kirjutas võõrasse: ALLOWED
```
Anonüümne kasutaja sai kirjutada võõrasse profiili.  
Sisse logimata kasutaja kirjutamine keelati.  
Anonüümsel kasutajal on päris UID ja ID-märk, mistõttu tingimus `request.auth != null` on tõene.  
Ainult autentimise kontrollist ei piisa, sest dokumentide omanikku ei kontrollita.  

---

### 3. Kirjuta sündmuse ja kohtade reeglid; profiil ja ost tulevad alusest.
Failis `cloud/rules.js` realiseeriti sündmuste ja kohtade reeglid `EVENT_RULES`.  
Profiilide ja ostude reeglid võeti ette antud failist `materials/rules-base.js`.  
Täielik reeglikomplekt moodustati funktsiooniga `ticketsRules()`:
```javascript
export const TICKETS = ticketsRules(EVENT_RULES);
```
Sündmuste lugemine on avalik.  
Autentitud kasutaja saab luua sündmuse ainult enda nimele.  
Sündmust saab muuta selle korraldaja või süsteemihaldur.  
Korraldaja ei saa muutmise käigus muuta sündmuse `organizerId` väärtust.  
Korraldaja ei ole globaalne roll, vaid seos konkreetse sündmusega.  
Kohtade kirjutamisel kontrollitakse korraldajat sündmuse dokumendist:
```javascript
get(
  /databases/$(db)/documents/events/$(id)
).data.organizerId == request.auth.uid
```
Profiili saab lugeda ja muuta ainult selle omanik.  
Ostu saab lugeda ja luua ainult selle omanik.  
Olemasoleva ostu muutmine ja kustutamine on keelatud.  
Automaatsete kontrollidega kinnitati, et korraldaja saab muuta oma sündmust ja selle kohti, kuid ei saa muuta võõrast sündmust ega selle kohti.  
Süsteemihaldur saab muuta ka teiste kasutajate sündmusi.  

---

### 4. Mõõda sama päring kaks korda: kõigi ostude peale ja oma ostude peale.
Kõigepealt käivitati ette antud kontrollfail:
```cmd
node materials/check-rules.js
```
Saadi järgmine tulemus:
```text
päring KÕIGI ostude peale: DENIED  |  OMA ostude peale: ALLOWED
```
Täiendavaks mõõtmiseks lisati Firestore'i kolm ostu.  
Kaks ostu kuulusid kasutajale `k1` ja üks kasutajale `k2`.  
Kasutajaga `k1` tehti päring ilma filtrita:
```javascript
getDocs(collection(c.db, 'orders'))
```
Seejärel tehti sama päring omaniku filtriga:
```javascript
getDocs(
  query(
    collection(c.db, 'orders'),
    where('userId', '==', 'k1')
  )
)
```
Saadi järgmised tulemused:
```text
Total documents: 3
Without filter: permission-denied
With filter: 2
Own documents: [ 'o1', 'o2' ]
```
| Päring     | Tulemus | Tagastatud dokumente  |
| ---------- | ------- | --------------------- |
| Kõik ostud | DENIED  | 0, päring ebaõnnestus |
| Oma ostud  | ALLOWED | 2                     |
Filtrita päring ebaõnnestus tervikuna.  
Omaniku filtriga päring tagastas ainult kasutaja enda ostud.  
Lisaks kontrolliti funktsiooni `queryMatchesRule`.  
Filtrita päring ja võõraste ostude päring tagastasid `ok: false`.  
Oma ostude filtriga päring tagastas `ok: true`.  

---

### 5. VIHJE: alamkollektsioon vajab OMA plokki — ülemine reegel ei laiene.
Firestore'i emulaatorisse lisati sündmus `events/s1` ja koht `events/s1/seats/r1n1`.  
Kõigepealt paigaldati reegel, mis lubas lugeda ainult sündmuse dokumenti:
```javascript
match /events/{id} {
  allow read: if true;
}
```
Seejärel prooviti lugeda sündmust ja selle alamkollektsioonis olevat kohta.  
Pärast seda paigaldati täielik reeglikomplekt `TICKETS`, milles kohtadel on eraldi `match`-plokk.  
Saadi järgmised tulemused:
```text
Event without seats rule: ALLOWED true
Seat without seats rule: DENIED permission-denied
Seat with seats rule: ALLOWED true
```
| Dokument             | Alamkollektsiooni reegel | Tulemus |
| -------------------- | ------------------------ | ------- |
| events/s1            | Puudub                   | ALLOWED |
| events/s1/seats/r1n1 | Puudub                   | DENIED  |
| events/s1/seats/r1n1 | Olemas                   | ALLOWED |
Sündmuse lugemise reegel ei laienenud automaatselt kohtade alamkollektsioonile.  
Koha lugemine õnnestus alles pärast eraldi reegli lisamist.  
Funktsiooniga `uncoveredBlocks` kontrolliti ka reeglite plokkide katvust.  
Leiti järgmised neli plokki:
```text
/users/{uid}
/orders/{id}
/events/{id}
/events/{id}/seats/{seatId}
```
Ilma testitud teedeta leiti neli katmata plokki.  
Ainult profiili ploki katmisel jäi kolm katmata plokki.  
Kõigi nelja ploki katmisel tagastati tühi nimekiri.  

---

### 6. Lisa ette antud alusele kuulaja: muutuste arv, fromCache ja veatee.
Failis `cloud/rules.js` realiseeriti funktsioon `makeDataLayer`.  
Ette antud failist `materials/data-layer-base.js` kasutati funktsioone `makeOrderStore` ja `myOrdersQuery`.  
Olemasolevatele funktsioonidele `myOrders` ja `buy` lisati meetod `listenMyOrders`.  
Kuulaja realiseerimiseks kasutati Firestore'i meetodit `onSnapshot()`.  
Kuulaja tagastab järgmised andmed:
| Väli        | Tähendus                              |
| ----------- | ------------------------------------- |
| all         | Kõik päringule vastavad dokumendid    |
| changeCount | Muutunud dokumentide arv              |
| fromCache   | Kas andmed saadi vahemälust           |
| err         | Vea kood ebaõnnestunud päringu korral |
Enne kuulaja käivitamist lisati üks ost.  
Pärast esimese teate saamist lisati teine ost.  
Saadi järgmised tulemused:
```text
Message: {"all":[{"userId":"k1","eventId":"s1","seats":1,"state":"pending","id":"sKY11ehJqtF1HniqSdQG"}],"changeCount":1,"fromCache":true}
Message: {"all":[{"userId":"k1","eventId":"s1","seats":1,"state":"pending","id":"sKY11ehJqtF1HniqSdQG"},{"userId":"k1","eventId":"s2","seats":2,"state":"pending","id":"v8RkKsF8Q8ieST7M7ode"}],"changeCount":1,"fromCache":false}
```
| Teade             | Dokumente | Muutusi | fromCache |
| ----------------- | --------: | ------: | --------- |
| Esimene teade     |         1 |       1 | true      |
| Pärast teist ostu |         2 |       1 | false     |
Esimene teade sisaldas kogu päringu hetkeseisu ja saadi vahemälust.  
Teine teade sisaldas kahte dokumenti, kuid muutunud oli ainult üks dokument.  
Teise teate andmed saadi serverist.  
Keelatud päringu korral tagastatakse veatee kaudu `err: permission-denied`.  
Veatee toimimine kinnitati automaatse kontrolliga.  

---

### 7. Lõpeta kuulaja, tee veel üks ost ja vaata, mitu teadet tuli juurde.
Kuulaja lõpetamiseks kasutati meetodi `onSnapshot()` tagastatud funktsiooni `stop()`.  
Pärast kuulaja lõpetamist lisati kolmas ost.  
Seejärel oodati 800 millisekundit ja kontrolliti teadete arvu.  
Saadi järgmised tulemused:
```text
Messages before stop: 2
Messages after stop: 2
New messages after stop: 0
Documents in database: 3
```
| Mõõdetud näitaja               | Tulemus |
| ------------------------------ | ------: |
| Teateid enne lõpetamist        |       2 |
| Teateid pärast lõpetamist      |       2 |
| Uusi teateid pärast lõpetamist |       0 |
| Dokumente andmebaasis          |       3 |
Pärast kuulaja lõpetamist ei saadud enam uusi teateid.  
Kolmas ost salvestati edukalt andmebaasi.  
Kuulaja lõpetamine ei kustuta andmeid, vaid lõpetab nende muutuste jälgimise.  

---

### 8. Tee tabel KUUEST reast: reegel, lubatud juht ja keelatud juht.
Koostati kuue reegli tabel lubatud ja keelatud juhtudega.  
| Reegel                           | Lubatud juht                         | Keelatud juht                                           |
| -------------------------------- | ------------------------------------ | ------------------------------------------------------- |
| Profiili lugemine ja kirjutamine | Kasutaja kasutab oma profiili        | Kasutaja muudab võõrast profiili                        |
| Sündmuse loomine                 | Kasutaja loob sündmuse enda nimele   | Kasutaja loob sündmuse teise kasutaja nimele            |
| Sündmuse muutmine                | Korraldaja muudab oma sündmust       | Teise sündmuse korraldaja muudab võõrast sündmust       |
| Kohtade kirjutamine              | Korraldaja lisab oma sündmusele koha | Teise sündmuse korraldaja lisab võõrale sündmusele koha |
| Ostu lugemine                    | Kasutaja loeb oma ostu               | Kasutaja loeb võõrast ostu                              |
| Ostu loomine ja muutmine         | Kasutaja loob enda nimele uue ostu   | Kasutaja muudab olemasoleva ostu summat                 |
Lisaks realiseeriti funktsioon `testCases`, mis koostab viis omaniku ligipääsu kontrollimise testijuhtu.  
Profiili `users/k1` jaoks saadi järgmised testijuhud:
| Tegevus | UID  | Oodatav tulemus |
| ------- | ---- | --------------- |
| read    | k1   | ALLOWED         |
| write   | k1   | ALLOWED         |
| read    | k2   | DENIED          |
| write   | k2   | DENIED          |
| read    | null | DENIED          |
Kokku koostati kaks lubatud ja kolm keelatud testijuhtu.  
Need testijuhud sobivad omaniku ligipääsul põhineva profiilireegli kontrollimiseks.  

---

### 9. Seleta KOLM asja: mitu dokumenti andis sinu mõõtmises filtrita päring ja miks; miks alamkollektsioon vajab oma plokki; ja miks lõpetamata kuulaja on korraga mäluleke ja arve.
1. **Mitu dokumenti andis filtrita päring ja miks?**  
   Filtrita päring ei tagastanud ühtegi dokumenti, vaid lõpetas töö veaga `permission-denied`.  
   Andmebaasis oli kolm ostu, millest kaks kuulusid päringu teinud kasutajale.  
   Firestore'i turvareegel ei filtreeri päringu tulemusi.  
   Kui päring võib tagastada keelatud dokumente, keelatakse kogu päring.  
   Omaniku filtriga päring tagastas kaks lubatud dokumenti.  
2. **Miks alamkollektsioon vajab oma plokki?**  
   Firestore'i reeglid kehtivad ainult määratud dokumenditeele.  
   Sündmuse dokumendi reegel ei laiene automaatselt kohtade alamkollektsioonile.  
   Seetõttu lisati eraldi plokk `/events/{id}/seats/{seatId}`.  
   Mõõtmise käigus keelati koha lugemine ilma selle plokita ja lubati pärast ploki lisamist.  
3. **Miks lõpetamata kuulaja on korraga mäluleke ja arve?**  
   Aktiivne kuulaja hoiab alles ühenduse, andmed ja tagasikutsefunktsiooni.  
   Kui kuulajat ei lõpetata, võib see jätkata tööd ka pärast kasutajaliidese sulgemist.  
   Esimene serverist saadud hetkeseis sisaldab kõiki päringule vastavaid dokumente.  
   Järgnevad dokumentide muutused võivad põhjustada täiendavaid tasulisi lugemisi.  
   Lõpetamata kuulajad võivad suurendada nii mälukasutust kui ka Firestore'i lugemiste arvu.  
   Mõõtmise käigus ei saadud pärast kuulaja lõpetamist ühtegi uut teadet.  
   Emulaatoris tegelikku rahalist maksumust ei mõõdetud.  
Kõik automaatsed kontrollid läbiti edukalt:
```text
43 kontrolli OK
```
TypeScripti kontroll läbiti samuti ilma vigadeta.  


## Ülesanne 1 — Platvorm teenusena ja kaks SDK-d

### 1. Käivita emulaatorid ja kontrolli, et Auth, Firestore ja Storage vastavad.
Paigaldati vajalikud Firebase'i paketid: `firebase`, `firebase-admin` ja `firebase-tools`.  
Kasutati Node.js versiooni 24.22.3, Java versiooni 25.0.2 ja Firebase CLI versiooni 15.37.0.  
Emulaatorite käivitamisel tekkis probleem failitee täpitähtedega.  
Probleem lahendati virtuaalse ketta K: loomisega.  
Kasutati järgmisi käske:
```cmd
subst K: "%CD%"
cd /d K:\
npx firebase emulators:start --only auth,firestore,storage --project demo-piletikassa --config materials/firebase.json
```
Emulaatorid käivitati edukalt.  
Teises terminalis kontrolliti teenuste kättesaadavust:
```cmd
curl http://127.0.0.1:4400/emulators
curl -i http://127.0.0.1:9099/
curl -i "http://127.0.0.1:8085/v1/projects/demo-piletikassa/databases/(default)/documents/events"
curl -i "http://127.0.0.1:9199/v0/b/demo-piletikassa.appspot.com/o"
netstat -ano | findstr ":9099 :8085 :9199 :4400"
```
| Teenus         | Aadress        | Tulemus |
| -------------- | -------------- | ------- |
| Authentication | 127.0.0.1:9099 | 200 OK  |
| Firestore      | 127.0.0.1:8085 | 200 OK  |
| Storage        | 127.0.0.1:9199 | 200 OK  |
Kõik kolm emulaatorit vastasid päringutele.  
Kõik vajalikud pordid olid olekus `LISTENING`.  

---

### 2. Sama kirjutus võõrasse dokumenti kahe SDK-ga on ette mõõdetud: tsiteeri ette antud proovijooksu rida „SAMA kirjutus võõrasse dokumenti“.
Käivitati ette antud kontrollfail:
```cmd
node materials/check-db.js
```
Saadi järgmine tulemus:
```text
SAMA kirjutus võõrasse dokumenti:  kliendi SDK DENIED  |  Admin SDK ALLOWED
```
Kliendi SDK puhul kontrolliti turvareeglitega dokumendi omanikku.  
Võõrasse dokumenti kirjutamine keelati.  
Admin SDK puhul oli sama kirjutamine lubatud, sest Admin SDK ei läbi Firestore'i turvareegleid.  

---

### 3. Arvuta, mitu lugemist teeb üks kuulaja saja dokumendi peal päevas, ja võrdle seda Spark-plaani kvoodiga.
Üks kuulaja loeb alguses 100 dokumenti.  
Iga dokument muutub 60 korda tunnis.  
Päevane lugemiste arv arvutati järgmiselt:
```text
100 + 100 × 60 × 24 = 144 100
```
Spark-plaani päevane kvoot on 50 000 lugemist.  
Kvooti ületati 94 100 lugemise võrra ehk ligikaudu 2,88 korda.  
Funktsioone `readsPerDay` ja `fitsSpark` kontrolliti erinevate väärtustega.  
| Kuulajaid | Dokumente | Muudatusi tunnis dokumendi kohta | Lugemisi päevas | Mahub kvooti |
| --------: | --------: | -------------------------------: | --------------: | ------------ |
|         1 |       100 |                               60 |         144 100 | Ei           |
|         1 |        10 |                                2 |             490 | Jah          |
|        10 |       100 |                               60 |       1 441 000 | Ei           |
Kontrolliti ka kvoodi piirväärtusi.  
| Lugemisi | fitsSpark |
| -------: | --------- |
|   49 999 | true      |
|   50 000 | true      |
|   50 001 | false     |
Juba üks aktiivne kuulaja võib ületada kogu päevase tasuta kvoodi.  

---

### 4. Kirjuta makeAdminGuard ja mõõda, mida ta teeb võõra küsijaga.
Failis `cloud/db.js` realiseeriti funktsioon `makeAdminGuard`.  
Funktsioonis kontrollitakse dokumendi olemasolu, küsija ID-d ja rolli.  
Dokumendi lugemine lubatakse omanikule või tõestatud administraatorile.  
Võõrale küsijale tagastatakse vastus `404`.  
Kontrollfaili käivitamisel saadi järgmine tulemus:
```text
SAMA dokument Admin SDK-ga: kaitseta LOETUD | kaitsega omanik ALLOWED | võõras 404
```
| Kontroll                 | Tulemus |
| ------------------------ | ------- |
| Admin SDK ilma kaitseta  | LOETUD  |
| Omanik                   | ALLOWED |
| Võõras kasutaja          | 404     |
| Tõestatud administraator | ALLOWED |
| Olematu dokument         | 404     |
Admin SDK puhul tuleb ligipääsuõigusi kontrollida serveripoolses koodis.  

---

### 5. Proovi ka massilist omistamist: hind ja seis muudatuse sees kaasa.
Funktsioonis `modify` kontrollitakse muudetavaid välju lubatud väljade nimekirja alusel.  
Dokumendi omanikul lubati muuta välja `seats`.  
Seejärel prooviti muuta korraga kohtade arvu, hinda ja tellimuse seisu:
```javascript
change: { seats: 3, cost: 0, state: 'paid' },
allowedFields: ['seats']
```
Saadi järgmine tulemus:
```text
massiline omistamine (hind ja seis kaasa): 400 — keelatud välju 2
```
Keelatud väljad olid `cost` ja `state`.  
Kui muudatus sisaldab keelatud välju, lükatakse kogu muudatus tagasi.  
Dokumendi muutmiseks kasutati Firestore'i transaktsiooni.  
Võõral kasutajal keelati ka lubatud välja muutmine.  

---

### 6. Tee tabel KUUEST reast: kliendi ja Admin SDK erinevused kõrvuti; üks rida on sinu makeAdminGuard-i mõõtmine.
| Omadus                         | Kliendi SDK                   | Admin SDK                    |
| ------------------------------ | ----------------------------- | ---------------------------- |
| Pakett                         | firebase                      | firebase-admin               |
| Kasutuskoht                    | Brauseris, kasutaja nimel     | Serveris, teenusekonto nimel |
| Ligipääsu kontroll             | Firestore'i turvareeglid      | Serveripoolne kontroll       |
| Võti                           | Avalik apiKey                 | Salajane teenusekonto JSON   |
| Võõrasse dokumenti kirjutamine | DENIED                        | ALLOWED                      |
| Võõra dokumendi lugemine       | Turvareeglite alusel keelatud | makeAdminGuard tagastas 404  |
Kliendi SDK ja Admin SDK kasutavad erinevaid turvamudeleid.  
Admin SDK puhul ei piisa Firestore'i turvareeglitest.  

---

### 7. Seleta KOLM asja: miks sinu makeAdminGuard andis võõrale 404, mitte 403; miks ta keelas ka omanikul hinna ja seisu muutmise; ja miks 50 000 lugemist päevas ei ole palju.
1. **Miks tagastati 404, mitte 403?**  
   Vastusega `404` ei avaldata võõrale kasutajale dokumendi olemasolu.  
   Vastus on sama nii olematu dokumendi kui ka võõra dokumendi puhul.  
   Nii vähendatakse IDOR-i ja dokumentide ID-de äraarvamise ohtu.  
2. **Miks keelati ka omanikul hinna ja seisu muutmine?**  
   Dokumendi omanikul ei ole õigust muuta kõiki dokumendi välju.  
   Hind ja tellimuse seis peavad olema serveri kontrolli all.  
   Vastasel juhul saaks kasutaja ise määrata hinnaks nulli või märkida tellimuse tasutuks.  
   Massilise omistamise vältimiseks kontrollitakse lubatud väljade nimekirja.  
3. **Miks 50 000 lugemist päevas ei ole palju?**  
   Kuulaja loeb dokumente nii esimesel ühendamisel kui ka dokumentide muutumisel.  
   Üks kuulaja saja dokumendi peal võib teha 144 100 lugemist päevas.  
   Kasutajate ja muudatuste arvu kasvades suureneb ka lugemiste arv.  
   Seetõttu tuleb jälgida päringute arvu ja platvormi kvoote.  
Kõik automaatsed kontrollid läbiti edukalt:
```text
35 kontrolli OK
```

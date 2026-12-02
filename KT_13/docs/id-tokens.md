## Ülesanne 2 — Autentimine ja ID-märgid

### 1. Loo kasutaja ja loe ID-märgi keskmine osa lahti — ilma ühegi võtmeta.
Firebase Authenticationi emulaatoris loodi kasutaja `mari@piletikassa.ee`.  
Meetodiga `getIdToken()` saadi kasutaja ID-märk.  
Märk jagati kolmeks osaks ning selle keskmine osa dekodeeriti Base64URL-vormingust.  
Saadi järgmine tulemus:
```text
JWT parts: 3
Header: { alg: 'none', typ: 'JWT' }
Payload: {
  email: 'mari@piletikassa.ee',
  email_verified: false,
  auth_time: 1796235466,
  user_id: 'ejvWN26a4uvIpgeVG1UpC27XY0W2',
  firebase: { identities: { email: [Array] }, sign_in_provider: 'password' },
  iat: 1796235466,
  exp: 1796239066,
  aud: 'demo-piletikassa',
  iss: 'https://securetoken.google.com/demo-piletikassa',
  sub: 'ejvWN26a4uvIpgeVG1UpC27XY0W2'
}
```
ID-märgi sisu lugemiseks ei olnud vaja ühtegi võtit.  
Märgi kehtivusaeg arvutati väljade `exp` ja `iat` põhjal:
```text
1796239066 - 1796235466 = 3600 sekundit = 1 tund
```
ID-märgi sisu on loetav, kuid ainult sisu lugemine ei tõesta märgi kehtivust.  

---

### 2. Kontrolli märki Admin SDK-ga; proovi ka rikutud märki.
ID-märgi kontrollimiseks kasutati Admin SDK meetodit `verifyIdToken()`.  
Kontrollitud märgist saadud UID vastas loodud kasutaja UID-le:
```text
Verified UID: ejvWN26a4uvIpgeVG1UpC27XY0W2
UID matches: true
```
Seejärel kontrolliti kehtivat märki ja vigast märki `prugi.prugi.prugi`.  
Saadi järgmine tulemus:
```text
Valid token : ALLOWED yLns55AOx9ZCNrUHHfEzdsfZREwg
Invalid token : REJECTED auth/argument-error
```
Kehtiv märk võeti vastu ja vigane märk lükati tagasi.  
Emulaatoris kasutatakse allkirjastamata märke, mille päises on `alg: none`.  
Seetõttu ei kontrollitud selles katses krüptograafilist allkirja.  
Tootmiskeskkonnas kontrollib Admin SDK ka märgi allkirja, väljastajat, sihtrühma ja kehtivusaega.  

---

### 3. Vana ja värske märgi roll pärast setCustomUserClaims on ette mõõdetud: tsiteeri ette antud proovijooksu rida „VANAS märgis on roll“.
Käivitati ette antud kontrollfail:
```cmd
node materials/check-auth.js
```
Saadi järgmine tulemus:
```text
roll seatud „admin“; VANAS märgis on roll: (puudub)
```
Lisaks võrreldi vana märki, vahemälust saadud märki ja sunnitult värskendatud märki.  
Saadi järgmised tulemused:
```text
Old token role: undefined
Cached token role: undefined
Refreshed token role: admin
Old and cached tokens equal: true
Old and refreshed tokens equal: false
```
| Märk             | Roll      |
| ---------------- | --------- |
| Vana märk        | undefined |
| getIdToken()     | undefined |
| getIdToken(true) | admin     |
Rolli muutmine ei muuda juba väljastatud ID-märki.  
Meetod `getIdToken(true)` sunnib klienti uut märki hankima.  
Vana märk võib kehtida kuni ühe tunni jooksul.  
Uued kohandatud nõuded jõustuvad alles järgmises märgis.  

---

### 4. Logi sisse anonüümselt ja vaata, mis on tema uid ja pakkuja.
Anonüümseks sisselogimiseks kasutati meetodit `signInAnonymously()`.  
Saadud ID-märki kontrolliti Admin SDK-ga.  
Saadi järgmised tulemused:
```text
UID: AQeHVmcd5YbB8fyMt1mxMjVcG19f
Provider: anonymous
Is anonymous: true
Auth is not null: true
isStrongEnough: { ok: false, reason: 'anonüümne kasutaja' }
```
Anonüümsel kasutajal on päris UID ja ID-märk.  
Tema autentimise pakkuja on `anonymous`.  
Anonüümne kasutaja ei ole sama mis sisse logimata kasutaja.  
Funktsioon `isStrongEnough` tuvastas anonüümse kasutaja ja tagastas `ok: false`.  
Anonüümse konto sidumiseks päris kontoga saab kasutada meetodit `linkWithCredential()`, mis säilitab sama UID.  

---

### 5. Kirjuta vahevara (kasutaja on ALATI olemas) ja otsus, mis loeb märgi viga, pakkujat, e-posti kinnitust ja rolli.
Failis `cloud/auth.js` realiseeriti funktsioonid `makeAuth`, `isStrongEnough` ja `requireAccess`.  
Vahevara `makeAuth` loeb ID-märgi päringu `Authorization` päisest.  
Märki kontrollitakse Admin SDK meetodiga `verifyIdToken()`.  
Päringule lisatakse alati väli `user`.  
Märgi puudumisel või vea korral on selle väärtus `null`, mitte `undefined`.  
Vigase märgi korral salvestatakse vea põhjus väljale `authError`.  
Kasutaja roll, pakkuja ja e-posti kinnituse olek loetakse kontrollitud märgist.  
Rolli puudumisel kasutatakse vaikimisi rolli `user`.  
Funktsioon `requireAccess` kontrollib märgi viga, kasutaja olemasolu, pakkujat, e-posti kinnitust ja rolli.  
| Olukord                                    | Tulemus  | Põhjus                        |
| ------------------------------------------ | -------- | ----------------------------- |
| Märk puudub                                | 401      | kasutaja ei ole sisse logitud |
| Vigane märk                                | 401      | märk ei kehti                 |
| Anonüümne kasutaja                         | 403      | anonüümne kasutaja            |
| Kinnitamata e-post, kui kinnitus on nõutud | 403      | e-post ei ole kinnitatud      |
| Vale roll                                  | 403      | puudub vajalik roll           |
| Kinnitatud e-post ja vajalik roll          | ok: true | Ligipääs lubatud              |
Vigase märgi täpset veateadet kliendile ei tagastata.  
Autentimine tuvastab kasutaja, kuid ligipääsuõigusi kontrollitakse serveripoolses koodis.  

---

### 6. Kirjuta setRole nii, et ta EI KUSTUTA teisi nõudeid, ja mõõda: kasutajal on enne favouriteColour, siis vahetad rolli.
Failis `cloud/auth.js` realiseeriti funktsioon `setRole`.  
Lubatud globaalsed rollid on `user` ja `admin`.  
Tundmatu rolli korral visatakse `RangeError`.  
Roll `organizer` ei ole globaalne roll, sest korraldaja on seotud konkreetse sündmusega.  
Enne rolli muutmist loetakse kasutaja olemasolevad kohandatud nõuded.  
Rolli muutmiseks kasutatakse järgmist lahendust:
```javascript
const user = await adminAuth.getUser(uid);
const claims = user.customClaims ?? {};
await adminAuth.setCustomUserClaims(uid, {
  ...claims,
  role,
});
```
Kontrollfaili käivitamisel saadi järgmine tulemus:
```text
sinu setRole pärast nõudeid { role: user, favouriteColour: sinine }: role admin, favouriteColour sinine
```
| Kohandatud nõue | Enne   | Pärast |
| --------------- | ------ | ------ |
| role            | user   | admin  |
| favouriteColour | sinine | sinine |
Roll muudeti edukalt ning ülejäänud nõuded säilitati.  
Kohandatud nõuete kogumaht on kuni 1000 baiti.  
Reserveeritud väljad on `iss`, `aud`, `sub`, `exp`, `iat`, `auth_time` ja `firebase`.  

---

### 7. Tee tabel VIIEST reast: pakkuja, mille külge ta seob, tema oma risk.
Failis `cloud/auth.js` kirjeldati viis autentimise pakkujat ja nende riskid.  
| Pakkuja    | Mille külge seob | Risk                                                     |
| ---------- | ---------------- | -------------------------------------------------------- |
| password   | E-postiga        | Nõrk või korduvkasutatud parool                          |
| google.com | Google kontoga   | Sõltuvus Google konto turvalisusest                      |
| github.com | GitHub kontoga   | Sõltuvus GitHub konto turvalisusest                      |
| phone      | Telefoninumbriga | SIM-kaardi ülevõtmine ja numbri kaotamine                |
| anonymous  | Seadmega         | Seadme või kohalike andmete kaotamisel võib konto kaduda |
Igal autentimise pakkujal on oma riskid.  
Anonüümse konto puhul on oluline siduda konto päris kontoga enne ostu sooritamist.  

---

### 8. Seleta KOLM asja: miks sinu setRole säilitas teised nõuded; miks anonüümne läbib reegli auth != null; ja mida checkRevoked juurde annab.
1. **Miks setRole säilitas teised nõuded?**  
   Meetod `setCustomUserClaims()` kirjutab kõik olemasolevad kohandatud nõuded üle.  
   Seetõttu loetakse enne muutmist kasutaja olemasolevad nõuded.  
   Operaatoriga `...claims` kopeeritakse kõik varasemad väärtused ja muudetakse ainult rolli.  
   Nii säilitati ka väli `favouriteColour`.  
2. **Miks anonüümne läbib reegli auth != null?**  
   Anonüümne kasutaja on Firebase Authenticationis autentitud kasutaja.  
   Tal on päris UID ja ID-märk.  
   Seetõttu on `request.auth != null` tema puhul tõene.  
   Anonüümse kasutaja eristamiseks tuleb kontrollida ka autentimise pakkujat `firebase.sign_in_provider`.  
3. **Mida checkRevoked juurde annab?**  
   Tavaline `verifyIdToken()` kontrollib märgi kehtivust, kuid ei kontrolli vaikimisi selle tühistamist.  
   Parameetriga `checkRevoked = true` kontrollitakse lisaks, kas märk on tühistatud või kasutajakonto keelatud.  
   See nõuab täiendavat päringut Firebase Authenticationi teenusele.  
   Funktsioonis `makeAuth` saab selle kontrolli vajaduse korral sisse lülitada.  
   Selles katses märgi tühistamist eraldi ei mõõdetud.  
Kõik automaatsed kontrollid läbiti edukalt:
```text
35 kontrolli OK
```
TypeScripti kontroll läbiti samuti ilma vigadeta.  

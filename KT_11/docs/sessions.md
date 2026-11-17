## C11 Ülesanne 2 — sessioonid ja küpsiste turve

### 1. Kirjuta hoidla nii, et aegunud sessioon EI OLE loetav.
Sessioonide hoidlas kasutatakse andmete salvestamiseks `Map`-andmestruktuuri.
Sessiooni lugemisel kontrollitakse selle kehtivust.
Aegunud sessioon kustutatakse hoidlast ja tagastatakse `null`.
Aegumist kontrollitakse lugemise ajal, mitte ainult perioodilise koristamise käigus.

---

### 2. Kontrolli, et logi-kõikjalt-välja tapab ainult SELLE kasutaja omad.
Funktsioon `deleteUser()` eemaldab kõik etteantud kasutaja sessioonid.
Teiste kasutajate sessioonid jäävad alles.
Kontrollimisel eemaldati kasutaja `k1` kaks sessiooni ja kasutaja `k2` sessioon jäi alles.

---

### 3. Genereeri 2000 id-d ja veendu, et nad on kõik erinevad.
Sessiooni ID genereeritakse `crypto.randomBytes(32)` abil.
Genereeritud ID on 256-bitine ja Base64URL-vormingus 43 märki pikk.
2000 genereeritud ID-d olid kõik erinevad.

---

### 4. Kirjuta bindSignIn ja vaata, kas vana id enam töötab.
Funktsioon `bindSignIn()` eemaldab enne sisselogimist vana sessiooni ID.
Seejärel luuakse uus ID, mis seotakse sisseloginud kasutajaga.
Vana ID ei ole pärast sisselogimist enam loetav.

---

### 5. VIHJE: kui sisselogimine ei vaheta id-d, saab ta ohvrile ette anda.
Sisselogimisel genereeritakse alati uus sessiooni ID.
Vana ID eemaldatakse hoidlast, et vältida sessiooni fikseerimise rünnet.
Uus sessioon seotakse autentitud kasutajaga.

---

### 6. Ehita küpsiserida ja kontrolli iga atribuudi olemasolu.
Küpsise nimi on `__Host-session`.
Küpsiserida sisaldab atribuute `Path=/`, `Max-Age`, `SameSite=Lax`, `HttpOnly` ja `Secure`.
Atribuut `Domain` jäetakse meelega määramata.
Väljalogimisel kasutatakse sama küpsise nime ja atribuute, kuid `Max-Age=0`.

---

### 7. Tee tabel KUUEST atribuudist: mida iga üks VÄLISTAB.
| Atribuut      | Mida see välistab või piirab                     |
| ------------- | ------------------------------------------------ |
| HttpOnly      | JavaScript ei saa küpsist lugeda.                |
| Secure        | Küpsist ei saadeta tavalise HTTP-ühenduse kaudu. |
| SameSite=Lax  | Piirab küpsise saatmist saidiüleste päringutega. |
| Path=/        | Küpsis kehtib kogu veebisaidi tee ulatuses.      |
| Max-Age       | Piirab küpsise kehtivusaega.                     |
| Domain puudub | Küpsis ei laiene alamdomeenidele.                |

---

### 8. Seleta KOLM asja: miks HttpOnly on XSS-i vastu ainus, mis loeb; miks väljalogimise küpsis peab kandma SAMU atribuute; ja miks __Host- eesliide jõustub brauseris, mitte sinu koodis.
`HttpOnly` takistab JavaScriptil küpsise lugemist ja vähendab XSS-ründe korral sessiooni ID varastamise võimalust.
Väljalogimise küpsisel peavad olema samad atribuudid nagu algsel küpsisel, et brauser kustutaks õige küpsise.
`__Host-` eesliite nõudeid kontrollib brauser: küpsisel peab olema `Secure`, `Path=/` ja puuduma `Domain`.
Rakenduse kood saab küpsiserida koostada, kuid eesliite reeglite jõustamine toimub brauseris.

---

## Oodatav tulemus

### Küpsis, mis päriselt kaitseb
`__Host-session=...; Path=/; Max-Age=43200; SameSite=Lax; HttpOnly; Secure`
`Domain` puudub meelega.

### MÕÕDETUD: SameSite vaatab SAITI
`http://localhost:3000` ja `http://localhost:5173` — sama sait.
`http://piletikassa.ee` ja `https://piletikassa.ee` — erinev sait.
Port ei muuda saidi määratlust, kuid skeemi erinevus muudab saidi erinevaks.

### Kaks aegumist
| Aegumise liik         |     Kestus | Millal sessioon aegub                 |
| --------------------- | ---------: | ------------------------------------- |
| Absoluutne aegumine   |   12 tundi | Aegub sõltumata kasutaja tegevusest.  |
| Tegevusetuse aegumine | 30 minutit | Aegub pärast 30 minutit tegevusetust. |

Aegumist kontrollitakse sessiooni lugemisel.
Ainult absoluutse aegumise kasutamisel jääks varastatud küpsis kehtima kogu 12 tunni jooksul ka siis, kui kasutaja sessiooni enam ei kasuta.

### Kontrollide tulemus
`node materials/check-session.js` — 32 kontrolli OK.
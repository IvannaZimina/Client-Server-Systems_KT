# Ülesanne 6 - konto elutsükkel

### 1. Vaheta parool ja kontrolli, mitu sessiooni tapeti.
Vale vana parooli korral tagastati `403` ning parooli ja sessioone ei muudetud.
Õige vana parooli korral vahetati parool edukalt ja lõpetati kõik teised sessioonid.
Kontrollis tagastati lõpetatud sessioonide arvuks 3.
Praegune sessioon asendati uuega, seega ei pidanud kasutaja ise uuesti sisse logima.

---

### 2. Kasuta taastamiseks Ex4 hoidlat — ära kirjuta sama masinavärki uuesti.
Konto taastamisel kasutati Ex4 ühekordsete märkide hoidlat `makeStore`.
Taastemärgi kehtivusaeg oli 10 minutit, sisselogimislingi 15 minuti asemel.
Märk oli juhuslik, ühekordne ja pärast kasutamist või aegumist kehtetu.
Uue taastamistaotluse korral tühistati sama konto varasemad kehtivad märgid.
Vastus taastamistaotlusele oli alati sama, et vältida konto olemasolu avaldamist.

---

### 3. Mõõda TOTP-i aken: sama, eelmine ja ÜLE-eelmine ajaaken.
TOTP-kood koosnes kuuest numbrist ja kehtis 30-sekundilise ajavahemiku jooksul.
Sama ajavahemiku jooksul genereeriti sama kood.
Praeguse ajaakna kood läbis kontrolli.
Eelmise ajaakna kood läbis kontrolli, et arvestada kellade ebatäpsusega.
Kaks ajavahemikku vana kood lükati tagasi.

---

### 4. Kasuta sama TOTP-koodi kaks korda ja vaata, mis juhtub.
Kasutatud kood märgiti kasutaja ja koodi alusel kasutatuks.
Sama kasutaja ei saanud sama koodi teist korda kasutada ka kehtiva ajaakna jooksul.
Teise kasutaja puhul jäi sama kood eraldi arvestatuks.

---

### 5. VIHJE: kui parooli vahetus jätab vanad sessioonid alles, ei aita ta.
Parooli vahetamisel kontrolliti alati vana parooli.
Vale vana parooli korral muudatusi ei tehtud.
Õige vana parooli korral salvestati uus parooliräsi ja lõpetati teised sessioonid.
Praegune sessioon asendati uuega.

---

### 6. Kirjuta suunamine ja kontrolli neli teed, sh see, mis algab kahe kaldkriipsuga.
Sisselogimise oleku kontrollimiseks kasutati serveri päringut `GET /api/me`.
HttpOnly-küpsis ei olnud JavaScriptile nähtav.
Sisselogitud kasutaja suunati ohutule tagasiteele, sisselogimata kasutaja suunati sisselogimislehele.
Kontrollitud teed:
- `/orders/42` – ohutu suhteline tee.
- `https://kuri.ee` – ohtlik absoluutne URL.
- `//kuri.ee` – ohtlik absoluutne URL.
- `/\kuri.ee` – ohtlik tee, sest brauser võib käsitleda seda kujul `//kuri.ee`.
Ohtliku tagasitee korral kasutati vaikeväärtust `/`.

---

### 7. Tee tabel VIIEST reast: mis kustutatakse, mis anonümiseeritakse, mis jääb.

| Andmed                      | Tegevus                 | Tulemus                         |
| --------------------------- | ----------------------- | ------------------------------- |
| Sessioonid                  | Kustutatakse esimesena  | Kõik sessioonid lõpetatakse     |
| Konto isikuandmed           | Kustutatakse            | Isikuandmed eemaldatakse        |
| Ostudega seotud isikuandmed | Anonümiseeritakse       | Isikut ei saa tehinguga siduda  |
| Ostude summad               | Säilitatakse            | Tehingu summa jääb alles        |
| Ostudeta konto andmed       | Kustutatakse täielikult | Konto saab täielikult kustutada |

---

### 8. Seleta KOLM asja: miks vana parool küsitakse alati; miks TOTP-i aken on rünnakuaken; ja miks sessioonid kustutatakse ESIMESENA.
Vana parooli küsimine aitab vältida olukorda, kus kaaperdatud aktiivse sessiooni abil saab konto parooli muuta ilma tegeliku kasutaja teadmata.
TOTP-i ajaaken on kompromiss turvalisuse ja kellade ebatäpsuse vahel. Mida rohkem ajaaknaid aktsepteeritakse, seda suurem on ründaja võimalus kehtivat koodi ära kasutada.
Sessioonid kustutatakse esimesena, sest vanad sessioonid võimaldaksid pärast konto kustutamise alustamist või parooli vahetamist endiselt kontole ligi pääseda.

---

### 9. Kirjuta docs/lifecycle.md.
Fail `docs/lifecycle.md` koostati konto elutsükli, parooli vahetamise, taastamise, TOTP-i, suunamise ja konto kustutamise kirjeldamiseks.
Kontrollkäsk `node materials/check-lifecycle.js` andis tulemuseks `41 kontrolli OK`.

---

## Oodatav tulemus

### MÕÕDETUD: parooli vahetus
Vale vana parool → `403`, midagi ei muutunud.
Õige vana parool → vahetus õnnestus, kõik teised sessioonid lõpetati.
Lõpetatud sessioone → `3`.
Praegune sessioon asendati uuega.

### MÕÕDETUD: taastamine
Taastemärgi kehtivusaeg → 10 minutit.
Märk oli ühekordne.
Aegunud või uuesti kasutatud märk lükati tagasi.
Uus taotlus tühistas varasemad kehtivad märgid.

### MÕÕDETUD: TOTP
Praegune ajaaken → lubatud.
Eelmine ajaaken → lubatud.
Üle-eelmine ajaaken → tagasi lükatud.
Kasutatud kood → sama kasutaja jaoks uuesti tagasi lükatud.

### MÕÕDETUD: avatud suunamine
`/orders/42` → ohutu.
`https://kuri.ee` → EI ole ohutu.
`//kuri.ee` → EI ole ohutu.
`/\kuri.ee` → EI ole ohutu.
Ohtlik tagasitee → `/`.

### Kustutamine
Sessioonid → kustutatakse ESIMESENA.
Isikuandmed → kustutatakse või anonümiseeritakse.
Ostu summa → JÄÄB.
Ostudega kontot ei saa täielikult kustutada.
Ostudeta konto saab täielikult kustutada.

Kustutamine on plaan, mitte üks DELETE: järjekord ja eraldatud
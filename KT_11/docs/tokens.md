# C11 — Ülesanne 3 - JWT ja väline autentimine

### 1. Kirjuta kontroll ette antud sign-i vastu; jooksuta korras märk läbi.
`sign()` funktsiooni abil loodi JWT HS256 algoritmiga.
Märk sisaldas kasutaja tunnust, rolli, väljastajat (`iss`), aegumisaega (`exp`) ja kordumatut tunnust (`jti`).
`verifyToken()` kontrollis päist, allkirja, väljastajat ja aegumisaega.
Kehtiva märgi kontroll õnnestus.

---

### 2. Ehita „alg: none“ märk ja vaata, kas sinu kontroll võtab ta vastu.
Päise algoritm muudeti väärtuseks `none` ja allkiri eemaldati.
Kontroll lükkas märgi tagasi veaga `algorithm`.
Lubatud algoritm määrati koodis, mitte JWT päise põhjal.

---

### 3. Muuda kehas roll adminiks ja jooksuta uuesti.
JWT sisu muudeti nii, et kasutaja rolliks sai `admin`.
Algne allkiri enam muudetud sisule ei vastanud.
Märk lükati tagasi veaga `signature`.

---

### 4. Tühista märk nimekirjas ja kontrolli, kas ta ON VEEL kehtiv.
Märgi `jti` lisati tühistatud märkide nimekirja.
`isRevoked()` tuvastas märgi tühistatuna.
`verifyToken()` kontrollis endiselt allkirja kehtivust, sest tühistamine on serveripoolne omadus.
Aegunud kirjed eemaldati nimekirjast funktsiooniga `cleanup()`.

---

### 5. VIHJE: kui kontroll usub päise algoritmi, on ta juba katki.
Kontrollis kasutati ainult koodis määratud algoritmi `HS256`.
Päises oleva algoritmi muutmine ei võimaldanud kontrollist mööda pääseda.
`alg: none` märk lükati tagasi.

---

### 6. Kasuta sama värskendusmärki KAKS korda ja vaata, mis ahelaga juhtub.
Esimesel kasutamisel väljastati uus värskendusmärk samas ahelas.
Sama märgi korduskasutamine tuvastati võimaliku vargusena.
Kogu märgiahel tühistati.
Ka ahela uus märk ei olnud pärast tühistamist enam kasutatav.

---

### 7. Tee tabel KUUEST reast: sessioon versus märk kuue omaduse kaupa.

| Omadus          | Sessioon                              | JWT                                                        |
| --------------- | ------------------------------------- | ---------------------------------------------------------- |
| Andmete asukoht | Serveris                              | Märgi sees                                                 |
| Olek            | Server salvestab sessiooni            | Server ei pea märki salvestama                             |
| Kontrollimine   | Sessiooni ID ja serveripoolne kirje   | Allkiri ja märgi sisu                                      |
| Tühistamine     | Sessiooni saab serveris kustutada     | Vajab serveripoolset tühistamisnimekirja                   |
| Aegumine        | Server kontrollib sessiooni kehtivust | Märgis on aegumisaeg `exp`                                 |
| Kasutamine      | Sobib serveripoolseks autentimiseks   | Sobib hajutatud süsteemides autentimisandmete edastamiseks |

---

### 8. Seleta KOLM asja: miks lühike aegumine ei lahenda tühistamist; miks ilma PKCE-ta on state kohustuslik (login CSRF); ja miks PKCE ei ole ainult mobiilile.
Lühike aegumisaeg piirab märgi kasutamise kestust, kuid ei võimalda seda kohe tühistada.
Enne aegumisaja saabumist võib varastatud märk endiselt kehtida.
Seetõttu on vaja serveripoolset tühistamisnimekirja.
`state` väärtus kaitseb sisselogimise CSRF-ründe eest, sidudes autentimise alguse ja tagasipöördumise sama päringuga.
PKCE seob autoriseerimiskoodi konkreetse kliendi loodud verifier'iga.
Ilma õige verifier'ita ei saa lekkinud autoriseerimiskoodi kasutada.
PKCE sobib ka veebirakendustele, sest kaitseb autoriseerimiskoodi varguse ja väärkasutuse eest.

---

### 9. Kirjuta docs/tokens.md.
Koostati fail `docs/tokens.md`, kuhu lisati JWT kontrollimise, rünnakute, värskendusmärkide, sessioonide ja PKCE tulemused.
Testimine: `node materials/check-tokens.js` — **36 kontrolli OK**.

---

## Oodatav tulemus

### MÕÕDETUD: kolm rünnakut
`alg: none`, allkiri eemaldatud → ALGORITM ei klapi  
Roll muudetud `admin`-iks → ALLKIRI ei klapi  
Vale saladus → ALLKIRI ei klapi

### Värskendusmärk on ÜHEKORDNE
Esimene kasutus → OK, uus märk, sama ahel  
SAMA märk teist korda → VARGUS: kogu ahel tühistatakse  
Seejärel ka uus märk → ei tööta

### PKCE
Vale verifier → EI KLAPI, lekkinud kood on kasutu

Tühistatud märk jääb allkirja järgi kehtivaks — tühistamine on SERVERI omadus.
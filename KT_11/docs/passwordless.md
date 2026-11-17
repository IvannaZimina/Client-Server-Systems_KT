# C11 — Ülesanne 4 - paroolideta: link ja passkey

### 1. Genereeri 1000 märki ja veendu, et nad on kõik erinevad.
Genereeriti 1000 juhuslikku 256-bitist märki.
Kõik 1000 märki olid erinevad.
Märgid kodeeriti Base64URL-vormingus.

---

### 2. Salvesta hoidlasse RÄSI ja kontrolli, et märki ennast seal ei ole.
Märgi salvestamiseks arvutati SHA-256 räsi.
Hoidlasse salvestati räsi, e-posti aadress, aegumisaeg ja kasutamise olek.
Algset märki hoidlasse ei salvestatud.

---

### 3. Lunasta sama märk KAKS korda ja vaata, mis teine kord vastab.
Esimesel kasutamisel lunastati märk edukalt.
Teisel kasutamisel tagastati `already used`.
Märk oli ühekordne.

---

### 4. Keri kell 15 minutit edasi ja proovi uuesti.
Pärast 15 minuti möödumist tagastati `expired`.
Märgi kehtivusaeg oli 15 minutit.

---

### 5. VIHJE: e-kiri jääb postkasti alles ka pärast klikki.
Korduskasutuse võimalus välistati märgi ühekordse kasutamisega.
Tundmatu ja aegunud märgi korral tagastati vastavalt `unknown` ja `expired`.
Kasutati mõlemal juhul sama vastust: `Kui aadress on registreeritud, saadetakse sellele sisselogimislink.`
E-posti aadressi registreeritust ei avaldatud.

---

### 6. Registreeri võlts-autentijaga passkey ja salvesta AVALIK võti.
Passkey registreerimisel kontrolliti WebAuthn-i tüüpi, väljakutset, lähtekohta ja `rpId` väärtust.
Kontrolliti kasutaja kohalolekut ja tuvastamist.
Serverile salvestamiseks tagastati avalik P-256 võti.
Privaatvõti jäi autentijasse.

---

### 7. Logi sisse ja kontrolli allkirja päris avaliku võtmega.
Sisselogimisel kontrolliti päris ECDSA allkirja funktsiooniga `crypto.verify()`.
Allkirja kontrollimiseks kasutati autentija avalikku võtit.
Allkirjastatud andmed sisaldasid `authData` ja `SHA-256(clientDataJSON)`.
Kehtiv sisselogimine õnnestus.

---

### 8. Proovi kuut rünnakut: rikutud allkiri, vale lähtekoht, vale rpId, teine seade, püütud allkiri uue väljakutsega, kloonitud autentija.
Rikutud allkiri lükati tagasi veaga `allkiri ei klapi`.
Vale lähtekoht lükati tagasi veaga `lähtekoht`.
Vale `rpId` lükati tagasi veaga `rpId ei klapi`.
Teise seadme allkiri lükati tagasi veaga `allkiri ei klapi`.
Uue väljakutsega kasutatud püütud allkiri lükati tagasi veaga `väljakutse ei klapi`.
Kloonitud autentija tuvastati, sest loendur ei kasvanud.
Kõik kuus rünnakut lükati tagasi.

---

### 9. Tee tabel: kolm meetodit × andmeleke ja püük.

| Meetod         | Andmeleke                                                                                | Püük                                                                    |
| -------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Parool         | Lekkinud parooli saab kasutada ka teistel saitidel, kui see kordub                       | Võltslehel saab kasutaja parooli sisestada                              |
| Maagiline link | Serveris hoitakse räsi, kuid lingi lekkimine võimaldab seda enne kasutamist ära kasutada | Võltsleht võib kasutaja e-kirja kaudu saadud lingi kätte saada          |
| Passkey        | Serveris hoitakse ainult avalikku võtit                                                  | Brauser seob võtme domeeniga ja võltsitud domeenil seda kasutada ei saa |


## Oodatav tulemus

### MÕÕDETUD: kuus rünnakut passkey vastu
RIKUTUD allkiri → allkiri ei klapi  
Püügisait (vale lähtekoht) → lähtekoht  
Vale `rpId` (`kuri.ee`) → rpId ei klapi  
TEISE SEADME allkiri → allkiri ei klapi  
Püütud allkiri uue väljakutsega → väljakutse ei klapi  
Kloonitud autentija → loendur ei kasvanud

### Maagiline link
1000 märki → kõik erinevad, igaüks 256 bitti  
Sama märk uuesti → `already used`  
15 minutit hiljem → `expired`

Püügisaidil kirjutab kasutaja parooli ise. Passkey ei tule kaasa.
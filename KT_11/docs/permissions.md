# C11 — Ülesanne 5 - vahevara, rollid ja IDOR

### 1. Kirjuta vahevara, mis lisab kasutaja päringule ka anonüümsena.
Loodi vahevara `makeAuth()`, mis loeb küpsisest sessiooni ID ja leiab selle põhjal kasutaja.
Sisselogitud kasutajale lisati päringusse kasutaja ID ja roll.
Anonüümse või tundmatu sessiooni korral määrati `p.user = null`.

---

### 2. Eralda 401 ja 403 ning kontrolli mõlemat.
Funktsioon `requireSignIn()` tagastab sisselogimata kasutajale vastuse `401`.
Funktsioon `requirePermission()` tagastab sisselogitud kasutajale vajaliku õiguse puudumisel `403`.
Lubatud õiguse korral kontroll läbitakse.
Testidega kontrolliti mõlemat olukorda.

---

### 3. Ehita kaks korraldajat ja lase ühel teise sündmust muuta.
Loodi kaks korraldajat: Mari ja Jaan.
Mõlemale määrati roll `organizer`, kuid erinevad sündmuste omanikud.
Mari sai muuta enda sündmust, kuid Jaani sündmuse muutmine keelati.

---

### 4. Vaata, mida ROLLIKONTROLL üksi selle kohta ütleb.
Rollikontrolli funktsioon `may()` kontrollib ainult kasutaja rolli õigusi.
Mõlemal korraldajal oli õigus `event:update_own`.
Seetõttu lubas rollikontroll mõlemal juhul tegevuse, kuid ei kontrollinud sündmuse omanikku.
Objektipõhine kontroll `mayWithObject()` tagastas võõra sündmuse korral `404`.

---

### 5. VIHJE: anonüümne kasutaja on päringus null, mitte puuduv väli.
Anonüümse kasutaja väärtuseks määrati alati `null`.
Tundmatu sessiooni korral määrati samuti `null`.
Päringu kasutaja väli oli olemas ka sisselogimata kasutaja puhul.

---

### 6. Kirjuta avalike marsruutide nimekiri ja tee kõik muu kaitstuks.
Loodi avalike marsruutide nimekiri `PUBLIC`.
Funktsioon `protectedByDefault()` lubab ilma sisselogimiseta ainult nimekirjas olevaid marsruute.
Kõik teised marsruudid on vaikimisi kaitstud.
Uus marsruut `/api/reports` tagastas anonüümsele kasutajale `401`.

---

### 7. Kontrolli, et VALE MEETOD samal teel ei ole avalik.
Funktsioon `isPublic()` kontrollib nii HTTP-meetodit kui ka marsruudi teed.
`GET /api/events/42` oli avalik.
`DELETE /api/events/42` oli kaitstud.
Samuti ei sobinud avaliku marsruudiga erineva pikkusega tee.

---

### 8. Tee tabel KUUEST olukorrast: mis kood ja mida ta kliendile ütleb.

| Olukord                                        | HTTP-kood | Vastus kliendile  |
| ---------------------------------------------- | --------: | ----------------- |
| Sisselogimata kasutaja avab kaitstud marsruudi |       401 | Logi sisse        |
| Sisselogitud kasutajal puudub vajalik õigus    |       403 | Ligipääs keelatud |
| Kasutaja muudab enda sündmust                  |  200 / OK | Tegevus lubatud   |
| Kasutaja muudab võõrast sündmust               |       404 | Objekti ei leitud |
| Kasutaja avab olematu objekti                  |       404 | Objekti ei leitud |
| Anonüümne kasutaja avab avaliku marsruudi      |  200 / OK | Ligipääs lubatud  |

---

### 9. Seleta KOLM asja: miks võõras objekt annab 404; miks roll ei ole õigus; ja miks peidetud nupp ei ole turve.
Võõra objekti korral tagastatakse `404`, et mitte avaldada teiste kasutajate objektide olemasolu ega võimaldada nende loendamist.
Roll ei ole konkreetne õigus, vaid määrab kasutajale võimalike õiguste hulga.
Objekti muutmisel tuleb lisaks rollile kontrollida ka objekti omanikku.
Peidetud nupp ei ole turvameede, sest päringut saab saata otse serverile.
Tegelik ligipääsu kontroll tehakse alati serveris.

---

## Oodatav tulemus

### MÕÕDETUD: IDOR
Mari, OMA sündmus → OK, base `owner`  
Mari, JAANI sündmus → `404`  
Admin, Jaani sündmus → OK, base `all`  
Rollikontroll üksi → MÕLEMAL juhul „tohib“

### Vaikimisi keelatud
`GET /api/events/42` → avalik (muster klapib)  
`DELETE /api/events/42` → KAITSTUD (vale meetod)  
`GET /api/reports` → KAITSTUD (ei ole nimekirjas)

Omandi otsustab andmebaas, mitte õiguste tabel.
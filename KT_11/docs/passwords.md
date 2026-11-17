## C11 Ex1 — paroolid ja sisselogimine

### 1. Mõõda scrypt astmetel 2^12 kuni 2^17 ja pane ajad kirja.
Mõõtmised tehti kohalikus keskkonnas järgmiste tulemustega:

| scrypt aste |    Aeg |
| ----------- | -----: |
| 2^12        |   9 ms |
| 2^13        |  19 ms |
| 2^14        |  37 ms |
| 2^15        | 149 ms |
| 2^16        | 293 ms |
| 2^17        | 305 ms |

### 2. Vali suurim aste, mis jääb sihi sisse, ja põhjenda valik ühe lausega.
Valiti N = 2^15, sest selle mõõdetud aeg oli 149 ms ja jäi 250 ms sihi sisse, kuid järgmise astme aeg oli 293 ms.

### 3. Kontrolli, et sama parool annab KAKS ERI räsi (sool).
Sama parooli kahel korral räsimisel saadi erinevad räsi väärtused, sest iga räsimise jaoks genereeriti juhuslik sool.
Mõlemad räsi väärtused sobisid algse parooli kontrollimiseks.

### 4. Vaata, mis juhtub, kui räsis ei ole seadeid kirjas.
Räsis salvestatakse algoritm, töömahutegur N, parameetrid r ja p, sool ning räsi väärtus.
Nende andmete puudumisel ei ole võimalik teada, milliste parameetritega parool algselt räsiti.
Seetõttu ei saa räsi usaldusväärselt kontrollida ega vajadusel samu seadeid taastada.

### 5. VIHJE: kui iga aste ei kahekordista aega, mõõdad sa midagi muud.
Mõõtmised näitasid üldist aja kasvu koos töömahuteguri suurenemisega.
Kõik astmed ei kahekordistanud aega täpselt, sest mõõtmistulemusi mõjutavad ka masina koormus ja muud keskkonnategurid.

### 6. Kirjuta signInNaive, mis väljub KOHE, kui kasutajat ei ole.
Funktsioonis signInNaive lõpetatakse sisselogimine kohe, kui kasutajat ei leita.
Sellisel juhul parooli räsi ei kontrollita ja tagastatakse sama veateade nagu vale parooli korral.

### 7. Mõõda mõlemat kahe aadressiga; õigel jääb suhe alla poolteise.
Õige sisselogimise korral kulus olemasoleva kasutaja kontrollimiseks 77 ms ja puuduva kasutaja kontrollimiseks 74 ms.
Aegade suhe oli 1,04.
Naiivse lahenduse korral kulus puuduva kasutaja kontrollimiseks 0 ms, samal ajal kui õige lahenduse korral kulus 74 ms.
Seega võimaldab naiivne lahendus kasutaja olemasolu aja põhjal ära arvata.

### 8. Tee tabel KUUEST mõõtmisest: neli scrypti astet ja kaks bcrypti.
Mõõtmised tehti kolme katse mediaanina.

| Algoritm | Parameeter |    Aeg |
| -------- | ---------: | -----: |
| scrypt   |       2^13 |  18 ms |
| scrypt   |       2^14 |  37 ms |
| scrypt   |       2^15 |  85 ms |
| scrypt   |       2^16 | 290 ms |
| bcrypt   |    cost 10 | 126 ms |
| bcrypt   |    cost 12 | 232 ms |

### 9. Seleta KOLM asja: miks SHA-256 ei sobi; miks ühtne teade üksi ei piisa; ja mida see tabel EI tohi öelda teekide võrdlusena.
SHA-256 ei sobi paroolide salvestamiseks, sest see on liiga kiire ja võimaldab ründajal proovida väga palju paroole lühikese ajaga.
Ühtne veateade üksi ei taga turvalisust, sest erinev kontrollimise aeg võib paljastada kasutaja olemasolu.
Selle vältimiseks tehakse puuduva kasutaja korral fiktiivse räsi kontroll, et mõlema sisselogimise ajakulu oleks võimalikult sarnane.
Mõõtmistabel näitab ainult selle masina ja kasutatud parameetrite tulemusi ega tõesta algoritmide või teekide üldist paremust.
Räsi võrdlemisel kasutatakse `timingSafeEqual` meetodit, et vähendada võrdlemise ajastusest tulenevat infot.
Testid ei suuda kontrollida, kas kasutatakse `timingSafeEqual` meetodit või tavalist sõnevõrdlust, sest mõlemal juhul võib vastus olla identne ja test jääb roheliseks.
Selle omaduse kontrollimiseks tuleb lugeda koodi, mitte ainult teste käivitada.

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.
Muudatused salvestatakse versioonihaldusse eraldi C11 Ex1 commit'ina.

## Oodatav tulemus

### MÕÕDETUD: scrypt selle masina peal
N = 2^12 — 9 ms  
N = 2^13 — 19 ms  
N = 2^14 — 37 ms  
N = 2^15 — 149 ms  
N = 2^16 — 293 ms  
N = 2^17 — 305 ms  

Valitud töömahutegur on N = 2^15, mille mõõdetud aeg jäi 250 ms sihi sisse.

### MÕÕDETUD: ajaleke, kaks teostust kõrvuti
| Teostus     | Olemasolev kasutaja | Puuduv kasutaja |
| ----------- | ------------------: | --------------: |
| signIn      |               77 ms |           74 ms |
| signInNaive |                   — |            0 ms |

Õige lahenduse aegade suhe oli 1,04.
Naiivne lahendus paljastab kasutaja olemasolu, sest puuduva kasutaja korral lõpetatakse töö kohe.

### Üks omadus, mida test EI SUUDA jõustada
`timingSafeEqual` kasutamine võrreldes tavalise sõnevõrdlusega.
Test võib jääda roheliseks, sest mõlemal juhul tagastatakse sama vastus.
Erinevus ilmneb võrdlemise ajas.
Seda omadust kontrollitakse koodi lugemise, mitte ainult testide käivitamise abil.

Puuduv kasutaja peab vastama sama kiiresti kui olemasolev kasutaja.
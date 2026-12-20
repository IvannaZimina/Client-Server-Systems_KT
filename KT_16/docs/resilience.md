
## Ülesanne 3 — Töökindlus ja tõrgetega toimetulek

### 1. Kirjuta sulgeja: uute keeld, pooleliolevate ootamine, ülempiir.

Loodi funktsioon `makeShutdown()`, mis võimaldab serveri järkjärgulist seiskamist.  
Seiskamise ajal lõpetatakse uute ühenduste vastuvõtmine ja oodatakse pooleliolevate päringute lõpetamist.  
Ootamise ülempiiriks määrati 3000 ms.  
Pärast päringute lõpetamist suletakse sõltuvused.  

---

### 2. Alusta pikk päring ja käivita sulgemine tema ajal.

Käivitati 300 ms kestusega päring ning selle töötlemise ajal alustati serveri seiskamist.  
Pooleliolev päring lõpetati edukalt ja tagastati vastus `ready 2`.  
Sulgeja ootas 221 ms ning pooleli jäi 0 päringut.  

---

### 3. Mõõda, mis saab LAHTISE ühenduse uuest päringust.

Olemasoleva keep-alive ühenduse kaudu saadeti seiskamise ajal uus päring.  
Server tagastas HTTP-koodi 503 koos vastusega `Server seiskub`.  
Uut päringut ei võetud töötlemiseks vastu.  

---

### 4. Mõõda, mis saab UUEST ühendusest — ja seleta vahe.

Seiskamise ajal prooviti luua serveriga uus ühendus.  
Ühenduse loomine ebaõnnestus ja tulemuseks saadi `not connected`.  
Olemasolev ühendus jõudis rakenduse vahevarani, kuid uut ühendust server enam vastu ei võtnud.  

---

### 5. VIHJE: server.close() lõpetab kuulamise, mitte ainult uue töö.

Funktsiooni `server.close()` käivitamisel lõpetati uute ühenduste vastuvõtmine.  
Juba töötavatel päringutel võimaldati lõpetada oma töö.  
Olemasoleva ühenduse kaudu saabunud uued päringud peatati vahevaras.  

---

### 6. Kirjuta kaitselüliti ja mõõda NELJANDA kutse kestus.

Loodi funktsioon `makeCircuitBreaker()`.  
Kaitselüliti avamise piiriks määrati kolm järjestikust ebaõnnestunud kutset ning taastumise ooteajaks 500 ms.  

| Kutse | Mõõdetud kestus | Tulemus                      |
| ----- | --------------: | ---------------------------- |
| 1     |          124 ms | Sõltuvuse viga               |
| 2     |          125 ms | Sõltuvuse viga               |
| 3     |          128 ms | Sõltuvuse viga, lüliti avati |
| 4     |            0 ms | Kohene keeldumine            |

Pärast kolmandat viga läks kaitselüliti olekusse `open`.  
Neljanda kutse korral ei pöördutud enam sõltuvuse poole ning tagastati veakood `OPEN`.  

---

### 7. Lülita soovituste teenus välja ja vaata, mida leht näitab.

Funktsiooni `partiallyWorking()` abil simuleeriti soovituste teenuse tõrget.  
Soovituste andmed puudusid, kuid sündmuste ja hindade andmed olid olemas.  
Leht jäi kuvatavaks ning puuduvaks osaks märgiti `recommendations`.  
Kõigi osade puudumise korral ei olnud leht kuvatav.  

---

### 8. Tee tabel KUUEST reast: sõltuvus, tema tõrge ja mida leht siis näitab.

| Sõltuvus          | Tõrge                           | Lehe käitumine                            |
| ----------------- | ------------------------------- | ----------------------------------------- |
| Soovituste teenus | Teenus ei vasta                 | Leht kuvatakse ilma soovitusteta          |
| Sündmuste teenus  | Sündmuste andmed puuduvad       | Kuvatakse teade sündmuste puudumise kohta |
| Hindade teenus    | Hinnad ei ole kättesaadavad     | Kuvatakse sündmused ilma hindadeta        |
| Pilditeenus       | Pilte ei saa laadida            | Kuvatakse asenduspildid                   |
| Arvustuste teenus | Arvustused ei ole kättesaadavad | Leht kuvatakse ilma arvustusteta          |
| Makseteenus       | Makset ei saa töödelda          | Kuvatakse ostuinfo ja maksetõrke teade    |

Tabelis kirjeldati võimalikke osalise töö lahendusi.  
Automaatses kontrollis katsetati soovituste puudumist ja kõigi osade puudumist.  

---

### 9. Seleta KOLM asja: miks lahtise ühenduse päring ja uus ühendus saavad eri vastuse; miks avatud lüliti vastab kohe; ja miks osaline töö on parem kui veateade.

**Olemasolev ja uus ühendus.**  
Olemasoleva ühenduse kaudu saabunud päring jõuab rakenduse vahevarani, mis tagastab koodi 503.  
Uue ühenduse loomine ebaõnnestub, sest server on lõpetanud ühenduste vastuvõtmise.  

**Avatud kaitselüliti.**  
Avatud kaitselüliti ei saada päringut mittetöötavale sõltuvusele.  
Seetõttu tagastatakse viga kohe, ilma sõltuvuse vastust ootamata.  

**Osaline töö.**  
Ühe mittekriitilise sõltuvuse tõrge ei pea muutma kogu rakendust kasutuskõlbmatuks.  
Kasutajale kuvatakse kättesaadav teave ning puuduvad osad jäetakse välja või asendatakse sobiva teatega.  

---

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.

Kontrollkäsk: `node materials/check-resilience.js`.  
Tulemus: 16 kontrolli OK.  

Kommiti sõnum: `C16 Ex3 — töökindlus ja tõrgetega toimetulek`.

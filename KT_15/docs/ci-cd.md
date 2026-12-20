
## Ülesanne 4 — CI/CD ja saladused

### 1. Kirjuta toru, mis peatub esimese punase sammu peal.

Failis `deploy/ci.js` realiseeriti funktsioon `runPipeline()`.  
Toru koosneb kuuest sammust: checkout, lint, testid, ehitus, audit ja juurutamine.  
Esimese ebaõnnestunud sammu korral peatatakse järgmiste sammude täitmine.  

---

### 2. Loenda, mitu sammu jäi vahele — sealhulgas juurutamine.

| Toru seisund   | Käivitatud samme | Vahele jäetud samme |
| -------------- | ---------------: | ------------------: |
| Kõik rohelised |                6 |                   0 |
| Testid punased |                3 |                   3 |

Testide ebaõnnestumise korral jäid ehitus, audit ja juurutamine vahele.  

---

### 3. Kirjuta juurutamise värav: haru, testid, keskkond, kinnitus.

Juurutamise tingimused realiseeriti funktsioonis `doesDeploy()`.  

| Haru       | Testid    | Keskkond   | Kinnitus | Juurutamine |
| ---------- | --------- | ---------- | -------- | ----------- |
| add-search | Rohelised | Production | Puudub   | Ei          |
| main       | Punased   | Production | Puudub   | Ei          |
| main       | Rohelised | Production | Puudub   | Ei          |
| main       | Rohelised | Production | Olemas   | Jah         |
| main       | Rohelised | Staging    | Puudub   | Jah         |

Tootmiskeskkonda juurutamiseks peavad testid olema edukad, haru peab olema main ja kinnitus peab olema antud.  

---

### 4. Kontrolli ette antud töövoogu neljal struktuursel nõudel.

| Nõue                    | Tulemus |
| ----------------------- | ------- |
| needs: build            | Olemas  |
| if: main-haru tingimus  | Olemas  |
| environment: production | Olemas  |
| Saladuste kasutamine    | Olemas  |

Etteantud töövoog läbis kõik neli struktuurset kontrolli.  
Pärast needs ja environment eemaldamist tuvastati kaks viga.  

---

### 5. VIHJE: kui juurutus jookseb ilma needs-ita, ei oota ta teste ära.

Töövoo kontroll tuvastas needs: build puudumise.  
Ilma selle sõltuvuseta võib juurutamise töö käivituda enne ehituse ja testide lõppu.  

---

### 6. Ehita kujutis, kuhu ENV paneb saladuse, ja loe ta kujutise kihtide ajaloost välja; ehita sama kujutis ILMA saladuseta ja käivita ta nii, et saladus tuleb käivitusel.

Ehitati kaks Docker-kujutist: üks testimiseks mõeldud saladusega ja teine ilma saladuseta.  

| Kujutis            | docker history näeb saladust | docker inspect näeb saladust |
| ------------------ | ---------------------------- | ---------------------------- |
| Saladusega kujutis | Jah                          | Jah                          |
| Puhas kujutis      | Ei                           | Ei                           |

Puhta kujutise käivitamisel anti rakendusele vajalikud keskkonnamuutujad.  

| Rakenduse seadistus   | Tulemus |
| --------------------- | ------- |
| DB_URL olemas         | true    |
| SESSION_SECRET olemas | true    |

Katse kinnitas, et saladust ei pea rakenduse tööks Docker-kujutisse lisama.  

---

### 7. Kirjuta funktsioonilipud: sama kasutaja peab saama ALATI sama vastuse ja tähtaja ületanud lipud tulevad nimekirjana välja.

Funktsioonilippude otsused arvutati kasutaja ID ja lipu nime põhjal SHA-256 räsiga.  

| Kontroll                         | Tulemus      |
| -------------------------------- | ------------ |
| Kasutajaid kokku                 | 1000         |
| Funktsioonilipu määratud osakaal | 10%          |
| Funktsiooniga kasutajaid         | 93           |
| Tegelik osakaal                  | 9,3%         |
| Sama kasutaja korduv kontroll    | Sama tulemus |
| Tähtaja ületanud lipud           | 2            |

Tähtaja ületanud funktsioonilippude juures kuvati nende omanikud.  
Sama kasutaja sai korduvatel väljakutsetel alati sama vastuse.  

---

### 8. Tee tabel KUUEST reast: saladuse koht ja kes teda näeb.

| Saladuse koht                  | Kes seda näeb                                        |
| ------------------------------ | ---------------------------------------------------- |
| Git-hoidla                     | Hoidlale ja Git-ajaloole ligipääsejad                |
| Dockerfile ENV                 | Kujutisele ligipääsejad                              |
| Dockerfile ARG                 | Ehituse andmetele ligipääsejad                       |
| Kohalik .env                   | Kohalikule failile ligipääsejad                      |
| CI/CD saladuste hoidla         | Volitatud töövood ja kasutajad vastavalt õigustele   |
| Käivitusaegne keskkonnamuutuja | Rakendus ja konteineri haldamise õigustega kasutajad |

---

### 9. Seleta KOLM asja: miks CI on värav, mitte raport; miks ARG on sama halb kui ENV; ja miks hoidlast lekkinud saladust ei päästa kustutamine.

**CI kui värav**  
CI peab ebaõnnestunud kontrolli korral peatama järgmised sammud.  
Ainult vigadest teatamine ei takista vigase versiooni juurutamist.  

**ARG ja ENV**  
ENV kaudu lisatud saladus salvestatakse kujutise seadistusse.  
ARG kaudu antud saladus võib jääda ehituse ajalukku või metaandmetesse, mistõttu kumbki viis ei sobi saladuste hoidmiseks.  

Dockerfile'i kontrolliga leiti kaks võimalikku saladust: SESSION_SECRET ja NPM_TOKEN.  
PORT ei olnud saladuseks märgitud.  

**Hoidlast lekkinud saladus**  
Faili kustutamine ei eemalda saladust automaatselt Git-ajaloost ega olemasolevatest koopiatest.  
Lekkinud saladus tuleb välja vahetada ja vana saladus tühistada.  

---

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.

Kõik 33 automaatset kontrolli läbiti edukalt.  

Kommiti sõnum: `C15 Ex4 — CI/CD ja saladused`.  

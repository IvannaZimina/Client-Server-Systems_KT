
## Ülesanne 5 — Migratsioonid ja tagasipööramine

### 1. Käivita MySQL ja loo katse jaoks OMA andmebaas.

Käivitati olemasolev MySQL 8.4 konteiner piletikassa-mysql pordil 3309.  
Kontrollfailiga loodi eraldi testandmebaas piletikassa_deploy.  
Olemasolevat andmebaasi piletikassa ei muudetud.  

---

### 2. Võta ette antud rakendaja (C09 Ex1 muster) ja lisa talle tagasipööramine.

Failis `deploy/migration.js` kasutati etteantud migratsioonide rakendajat failist `materials/applier.js`.  
Rakendajale lisati funktsioon rollback(), mis käivitab migratsiooni tagasipööramise ja eemaldab vastava versiooni tabelist schema_version.  

---

### 3. Jooksuta ta KAKS korda ja võrdle, mitu migratsiooni rakendus.

| Käivitus | Rakendatud migratsioone | Vahele jäetud migratsioone |
| -------- | ----------------------: | -------------------------: |
| Esimene  |                       2 |                          0 |
| Teine    |                       0 |                          2 |

Teisel käivitamisel uusi migratsioone ei rakendatud.  
Tulemus kinnitas migratsioonide idempotentsust.  

---

### 4. Lisa andmed ja kontrolli, et nad on alles.

Tabelisse customer lisati klient Mari.  
Kontrollpäring tagastas ühe kliendi kirje.  
Andmete olemasolu kinnitati automaatse kontrolliga.  

---

### 5. VIHJE: tagasipööramine, mis versioonirida alles jätab, ei lase migratsiooni uuesti rakendada.

Tagasipööramisel eemaldati migratsiooni versioon tabelist schema_version.  
Pärast versioonirea eemaldamist sai migratsiooni uuesti rakendada.  

---

### 6. Tee LAIENDAV muudatus ja kontrolli vana päringut; nimeta siis veerg ümber ja vaata, MILLISE veaga ta kukub.

| Skeemimuudatus                       | Vana kood          | Uus kood        |
| ------------------------------------ | ------------------ | --------------- |
| ADD COLUMN phone NULL                | WORKS              | WORKS           |
| RENAME COLUMN email TO email_address | ER_BAD_FIELD_ERROR | Ei kontrollitud |

Uue nullable-veeru lisamine ei katkestanud vana ega uue koodi tööd.  
Veeru ümbernimetamisel ei leidnud vana päring enam veergu email.  
Pärast algse veerunime taastamist töötas vana päring uuesti.  

---

### 7. Täida uus veerg, pööra migratsioon tagasi ja rakenda uuesti.

| Tegevus                         | Telefoni väärtus |
| ------------------------------- | ---------------- |
| Veeru täitmine                  | 5123456          |
| Migratsiooni tagasipööramine    | Veerg eemaldatud |
| Migratsiooni uuesti rakendamine | null             |

Pärast migratsiooni uuesti rakendamist taastati veeru struktuur, kuid varasem väärtus ei taastunud.  

---

### 8. Tee tabel KUUEST reast: muudatus ja kas ta on juurutuse ajal ohutu.

| Muudatus                                 | Juurutuse ajal ohutu |
| ---------------------------------------- | -------------------- |
| CREATE TABLE                             | Jah                  |
| ADD COLUMN NULL                          | Jah                  |
| ADD COLUMN NOT NULL ilma vaikeväärtuseta | Ei                   |
| RENAME COLUMN                            | Ei                   |
| DROP COLUMN                              | Ei                   |
| DROP TABLE                               | Ei                   |

Ohutust hinnati vana ja uue koodiversiooni skeemiga ühilduvuse põhjal.  

---

### 9. Seleta KOLM asja: miks idempotentsus on kohustuslik; miks ümbernimetamine on ohtlik; ja miks koodi rollback ei tühista migratsiooni.

**Idempotentsus**  
Juurutamist võib käivitada mitu korda.  
Idempotentsus tagab, et juba rakendatud migratsiooni uuesti ei käivitata.  

**Ümbernimetamine**  
Vana rakenduse kood kasutab olemasolevaid veerunimesid.  
Veeru ümbernimetamine võib põhjustada vana päringu kohese ebaõnnestumise.  

**Koodi rollback**  
Koodi tagasipööramine taastab rakenduse varasema versiooni, kuid ei muuda automaatselt andmebaasi skeemi.  
Kustutatud andmeid ei taastata ainult migratsiooni tagasipööramisega.  

---

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.

Kõik 24 automaatset kontrolli läbiti edukalt.  
Pärast kontrollide lõpetamist eemaldati testandmebaas piletikassa_deploy.  

Kommiti sõnum: `C15 Ex5 — migratsioonid ja tagasipööramine`.  

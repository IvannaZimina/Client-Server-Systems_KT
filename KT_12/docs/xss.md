## Ülesanne 2 - XSS ja sisuturbepoliitika

### 1. Käivita vulnerable-server.js ja saada sama skript mõlemale.
Käivitati käsk `node materials/check-xss.js`.  
Funktsiooniga `start()` käivitati haavatav ja parandatud server.  
Mõlemale serverile saadeti sama skript marsruudi `GET /search` kaudu.   

---

### 2. Võrdle peegeldatud vastust: mis tuli tagasi kummaltki.
Haavatav server tagastas skripti muutmata kujul.  
Parandatud server tagastas skripti põgendatud tekstina.  
Kontrolli tulemus: `peegeldatud XSS: haavatav SÜSTITUD | parandatud blokeeritud`.  

---

### 3. Salvesta kommentaar ja loe teda mõlemast serverist.
Kommentaar salvestati marsruudi `POST /comments` kaudu.  
Kommentaari loeti mõlemast serverist marsruudi `GET /comments` kaudu.  
Haavatav server tagastas kommentaari skriptina ja parandatud server tekstina.  
Kontrolli tulemus: `salvestatud XSS: sama rida andmebaasis, kaks eri väljundit`.   

---

### 4. Pane sama väärtus teksti, atribuuti, URL-i ja skripti; pane kirja, kus ta läbi läks.
Funktsioonis `escapeFor` töödeldakse väärtust vastavalt väljundi kontekstile.  
Teksti ja atribuudi puhul kasutatakse funktsiooni `escapeHtml`.  
URL-i puhul kontrollitakse skeemi funktsiooniga `isSafeUrl`.  
Keelatud URL asendatakse märgiga `#`.  
Skripti puhul kasutatakse funktsiooni `JSON.stringify` ja asendatakse HTML-i erimärgid Unicode'i kujuga.  
Tundmatu konteksti korral tagastatakse viga.  

| Kontekst | Kaitse                                    |
| -------- | ----------------------------------------- |
| Tekst    | `escapeHtml`                              |
| Atribuut | `escapeHtml`                              |
| URL      | `isSafeUrl` ja `escapeHtml`               |
| Skript   | `JSON.stringify` ja erimärkide asendamine |

---

### 5. VIHJE: kui mõlemad vastused on ühesugused, ei ole sa veel parandanud.
Haavatavas serveris väljastatakse kasutaja sisend muutmata kujul.  
Parandatud serveris kasutatakse väljundi põgendamist.  
Salvestatud väärtust ei muudeta, kuid serverite väljundid on erinevad.  

---

### 6. Pane kirja, kust Piletikassa leht laeb skripte, stiile, pilte ja andmeid, ja tuleta sellest CSP; kirjuta hindaja, mis leiab unsafe-inline üles.
Massiivis `PAGE` kirjeldatud ressursside põhjal koostatakse CSP funktsiooniga `cspFor`.  

| Ressurss | Allikas       | CSP                  |
| -------- | ------------- | -------------------- |
| Skriptid | Sama päritolu | `script-src 'self'`  |
| Stiilid  | Sama päritolu | `style-src 'self'`   |
| Pildid   | Sama päritolu | `img-src 'self'`     |
| Andmed   | Sama päritolu | `connect-src 'self'` |

Vaikimisi keelatakse kõik ressursid direktiiviga `default-src 'none'`.  
Funktsiooniga `gradeCsp` kontrollitakse CSP-d.  
Kui poliitikas kasutatakse `unsafe-inline`, lisatakse hoiatus ja tagastatakse `ok: false`.  

---

### 7. Tee tabel KUUEST reast: kolm XSS-i liiki ja kolm nende omadust.
Massiivis `KINDS` kirjeldati kolme XSS-i liiki ja nende omadusi.  

| Liik või omadus | Kirjeldus                                               |
| --------------- | ------------------------------------------------------- |
| Peegeldatud XSS | Sisend jõuab otse serveri vastusesse                    |
| Salvestatud XSS | Sisend salvestatakse andmetesse                         |
| DOM-põhine XSS  | Sisendit töödeldakse brauseris                          |
| Kus             | Serveri vastuses, salvestatud andmetes või brauseris    |
| Kellele         | Ühele kasutajale või kõigile kasutajatele               |
| Kui kaua        | Üks päring, kuni kustutamiseni või lehe kasutamise ajal |

---

### 8. Seleta KOLM asja: miks textContent on tugevam kui põgendamine; miks põgendatakse väljundis, mitte sisendis; ja miks nonce peab olema iga vastuse jaoks uus.
1. **Miks textContent on tugevam kui põgendamine?**  
   `textContent` kuvab väärtuse tekstina ega tõlgenda seda HTML-koodina.  
   Põgendamisel tuleb arvestada väljundi kontekstiga ja kõigi erimärkidega.  
2. **Miks põgendatakse väljundis, mitte sisendis?**  
   Sisendis kontrollitakse andmete kuju ning salvestatakse algne väärtus.  
   Põgendamine tehakse väljundis, sest sama väärtust võidakse kasutada erinevates kontekstides.  
3. **Miks nonce peab olema iga vastuse jaoks uus?**  
   Nonce luuakse iga vastuse jaoks uuesti, et varasema vastuse nonce'i ei saaks uuesti kasutada.   

---

### 9. Kirjuta docs/xss.md.
Failis `docs/xss.md` kirjeldati ülesande tulemusi.  
Kontrollimiseks käivitati käsk `node materials/check-xss.js`.  
Kõik 47 kontrolli läbiti edukalt.  
Tüübikontrolliks käivitati käsk `npx tsc --project jsconfig.json`.  
Tüübivigu ei leitud.  

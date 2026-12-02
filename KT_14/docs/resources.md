## Ülesanne 2 — Konto, ressursirühmad ja CLI

### 1. Aktiveeri Azure for Students ja kontrolli CLI-ga, et tellimus on aktiivne.
Azure for Students konto aktiveeriti ülikooli kasutajakontoga.  
Azure CLI paigaldati ja kontrolliti aktiivset tellimust käsuga `az account show --query "{name:name,state:state}" --output table`.  
| Näitaja            | Tulemus            |
| ------------------ | ------------------ |
| Azure CLI versioon | 2.94.0             |
| Tellimus           | Azure for Students |
| Olek               | Enabled            |
| Krediit            | 100 USD            |
| Krediidi kehtivus  | 12 kuud            |
| Pangakaart         | Ei ole vajalik     |
| Kulud              | 0.00 USD           |

---

### 2. Loo viis ressurssi ühte rühma ja kustuta neist neli käsitsi.
Funktsiooniga `makeGroup()` loodi viie ressursiga kohalik ressursirühma mudel.  
Pärast nelja ressursi käsitsi kustutamist jäi alles üks ressurss: `appi-piletikassa-prod`.  
Pilves võib selline unustatud ressurss jätkuvalt kulusid tekitada.  

---

### 3. Loo needsamad uuesti ja kustuta seekord RÜHM; võrdle, mis jäi alles.
Kohalikus mudelis loodi samad viis ressurssi uuesti ja kustutati kogu ressursirühm.  
| Kustutamisviis            | Alguses | Kustutatud | Alles |
| ------------------------- | ------: | ---------: | ----: |
| Käsitsi                   |       5 |          4 |     1 |
| Ressursirühma kustutamine |       5 |          5 |     0 |
Ressursirühma kustutamisel ei jäänud ühtegi ressurssi alles.  

---

### 4. Kirjuta nimereeglid nelja tüübi jaoks ja proovi neid üheksa nimega.
Nimereeglid realiseeriti nelja ressursitüübi jaoks: `storageAccount`, `resourceGroup`, `webApp` ja `keyVault`.  
Funktsioon `checkName()` kontrollib nime pikkust, lubatud märke ja ressursitüübi eritingimusi.  
Üheksa nimekatse tulemused:
- Läbis: 4.
- Ei läbinud: 5.

---

### 5. VIHJE: salvestuskonto nimi on osa domeenist — sealt tulevad tema piirid.
Salvestuskonto nimi on osa avalikust domeenist, näiteks `stpiletikassaprodneu.blob.core.windows.net`.  
Nimi peab olema globaalselt unikaalne, sisaldama 3–24 märki ning koosnema ainult väikestest ladina tähtedest ja numbritest.  

---

### 6. Kirjuta nimegeneraator ja kontrolli, et mõlemad kujud läbivad reeglid.
Funktsioon `makeName()` genereerib nime ressursitüübi, projekti, keskkonna ja piirkonna põhjal.  
Kasutati projekti `piletikassa`, keskkonda `prod` ja piirkonda `north-europe` (`neu`).  
| Ressursitüüp    | Genereeritud nimi          | Tulemus |
| --------------- | -------------------------- | ------- |
| Storage Account | `stpiletikassaprodneu`     | OK      |
| Resource Group  | `rg-piletikassa-prod-neu`  | OK      |
| Web App         | `app-piletikassa-prod-neu` | OK      |
| Key Vault       | `kv-piletikassa-prod-neu`  | OK      |
Kõik neli genereeritud nime läbisid kohaliku nimereeglite kontrolli.  

---

### 7. Kirjuta register, mis näitab, mida tähendab „globaalselt unikaalne“.
Funktsiooniga `makeRegistry()` loodi nimede register, milles oli juba nimi `piletikassa`.  
| Katse | Nimi              | Vaba |
| ----- | ----------------- | ---- |
| 1     | `piletikassa`     | Ei   |
| 2     | `piletikassa2026` | Jah  |
| 3     | `piletikassa2026` | Ei   |
Pärast vaba nime registreerimist ei saa sama nime uuesti registreerida.  
Katse tehti kohalikus mudelis, mitte Azure'i tegelikus nimeregistris.  

---

### 8. Tee tabel KUUEST reast: tüüp, pikkus, lubatud märgid, globaalsus.
| Ressursitüüp            | Pikkus | Lubatud märgid                          | Globaalne                 |
| ----------------------- | ------ | --------------------------------------- | ------------------------- |
| Storage Account         | 3–24   | Väiketähed, numbrid                     | Jah                       |
| Resource Group          | 1–90   | Tähed, numbrid, `_`, `-`, `.`, `(`, `)` | Ei, tellimuse piires      |
| Web App                 | 2–60   | Tähed, numbrid, `-`                     | Jah                       |
| Key Vault               | 3–24   | Tähed, numbrid, `-`                     | Jah                       |
| Virtual Machine (Linux) | 1–64   | Tähed, numbrid, `-`                     | Ei, ressursirühma piires  |
| Storage Container       | 3–63   | Väiketähed, numbrid, `-`                | Ei, salvestuskonto piires |
Esimese nelja ressursitüübi nimereeglid realiseeriti koodis.  
Viimased kaks on täiendavad võrdlusnäited.  

---

### 9. Seleta KOLM asja: miks rühm on kustutamise ühik; miks salvestuskonto reeglid on kitsaimad; ja miks saladus ei tohi minna käsureale.
**1. Miks rühm on kustutamise ühik?**  
Ressursirühma kustutamisel kustutatakse ka sellesse kuuluvad ressursid.  
Nii väheneb oht, et mõni unustatud ressurss jääb tööle ja tekitab kulusid.  
**2. Miks salvestuskonto reeglid on kitsaimad?**  
Salvestuskonto nimi on osa avalikust domeenist ja peab olema globaalselt unikaalne.  
Seetõttu on lubatud ainult väiketähed ja numbrid ning nime pikkus on piiratud.  
**3. Miks saladus ei tohi minna käsureale?**  
Käsureale kirjutatud saladus võib jääda käsuajalukku, logidesse või olla nähtav protsesside argumentides.  
Seadete edastamiseks saab kasutada faili `@secret.json`, mida ei lisata Git-hoidlasse.  

---

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.
Kõik 27 automaatset kontrolli läbiti edukalt.  
JavaScripti süntaksikontroll ja TypeScripti kontroll ei andnud vigu.  
Funktsiooniga `azCmd()` genereeriti viis Azure CLI käsku.  
Ressursirühma kustutamiseks genereeriti käsk:
```cmd
az group delete --name rg-piletikassa-prod-neu --yes --no-wait
```
Käsku ei käivitatud, sest katse tehti kohalikus mudelis.  
Pärast tegelikku kustutamist tuleb kontrollida, et ressursirühma enam ei ole.  
Kommiti käsk:
```cmd
git add -A && git commit -m "C14 Ex2 — konto, ressursirühmad ja CLI"
```
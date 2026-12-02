## Ülesanne 3 - CSRF ja sisendi valideerimine

### 1. Saada võõralt lähtekohalt POST ohvri küpsisega mõlemale serverile.
Käivitati käsk `node materials/check-csrf.js`.  
Mõlemale serverile saadeti POST-päring marsruudi `/api/orders` kaudu.  
Päringusse lisati sessiooni küpsis ja võõras lähtekoht.  
CSRF-märki päringusse ei lisatud.   

---

### 2. Võrdle olekukoode ja vaata, mitu ostu tekkis.
Haavatav server tagastas olekukoodi `201` ja parandatud server olekukoodi `403`.  
Haavatavas serveris loodi üks ost.  
Parandatud serveris ilma CSRF-märgita ostu ei loodud.  
Kehtiva CSRF-märgiga päring tagastas olekukoodi `201`.  
Kontrolli tulemus: `võõralt saidilt POST: haavatav 201, parandatud 403`.  

---

### 3. Proovi CSRF-märki TEISE sessiooniga ja pärast kahte saladuse vahetust.
Funktsiooniga `makeSecretRing` loodi saladuse vahetamise lahendus.  
CSRF-märk seotakse konkreetse sessiooniga.  
Teise sessiooni märki ei lubata kasutada.  
Pärast esimest saladuse vahetust kehtib eelmise perioodi märk veel ühe perioodi jooksul.  
Pärast teist saladuse vahetust vana märk enam ei kehti.  

---

### 4. Proovi keelu loendist mööda minna neljal viisil.
Funktsioonis `denyList` kontrollitakse keelatud sõnede olemasolu.  
Massiivis `BYPASSES` kirjeldati nelja võimalust keelu loendist mööda minna.  

| Katse                             | Põhjus                         |
| --------------------------------- | ------------------------------ |
| `<ScRiPt>`                        | Suur- ja väiketähtede muutmine |
| `<img src=x onerror=alert(1)>`    | Teise HTML-elemendi kasutamine |
| `..%2f..%2f`                      | URL-kodeeringu kasutamine      |
| `<script type="text/javascript">` | HTML-atribuudi lisamine        |

Keelu loend ei arvesta kõigi võimalike sisenditega.  

---

### 5. VIHJE: kui su GET muudab olekut, ei aita SameSite=Lax sind üldse.
SameSite=Lax lubab küpsise saatmist võõralt saidilt GET-navigeerimise korral.  
Seetõttu ei tohi GET-päringuga muuta serveri andmeid.  
Olekut muutvate päringute puhul kasutatakse CSRF-märki.  

---

### 6. Kirjuta valideerija, mis tagastab PUHASTATUD keha, mitte tõeväärtuse.
Loodi funktsioon `validate`, mis kontrollib sisendit etteantud skeemi järgi.  
Enne valideerimist normaliseeritakse sõned NFC-kujule ja eemaldatakse liigsed tühikud.  
Vajadusel teisendatakse sõne arvuks.  
Kontrollitakse andmetüüpe, kohustuslikke välju, väärtuste piire ja lubatud väärtusi.  
Funktsioon tagastab kontrolli tulemuse `ok`, puhastatud keha `clean` ja vigade loendi `errors`.  

---

### 7. Kontrolli, et tundmatu väli EI JÕUA väljundisse.
Valideerimisel töödeldakse ainult skeemis kirjeldatud välju.  
Näiteks välja `role` ei ole skeemis määratud.  
Seetõttu ei lisata väärtust `role: 'admin'` puhastatud väljundisse.  

---

### 8. Tee tabel KUUEST reast: meetod ja SameSite, kas piisab ja miks.
Funktsiooniga `sameSiteEnough` kontrollitakse HTTP-meetodit ja SameSite seadistust.  

| Meetod | SameSite | Kas piisab? | Põhjus                                            |
| ------ | -------- | ----------- | ------------------------------------------------- |
| GET    | Strict   | Jah         | Võõralt saidilt ei saadeta küpsist                |
| GET    | Lax      | Ei          | GET-navigeerimine on lubatud                      |
| GET    | None     | Ei          | Küpsise saatmine on lubatud                       |
| POST   | Strict   | Jah         | Võõralt saidilt ei saadeta küpsist                |
| POST   | Lax      | Jah         | Võõralt saidilt POST-päringuga küpsist ei saadeta |
| POST   | None     | Ei          | Küpsise saatmine on lubatud                       |

Tabelis käsitletakse võõralt saidilt saadetud päringuid.  
Olekut muutvate päringute puhul kasutatakse lisaks CSRF-märki.  

---

### 9. Kirjuta isPrivateAddress(ip): IPv4 ja IPv6 sisevõrgu vahemikud, ka 0.0.0.0/8; ::ffff: kujul aadress on IPv4.
Loodi funktsioon `isPrivateAddress`, mis kontrollib IPv4 ja IPv6 aadresse.  
IPv4 puhul kontrollitakse sisevõrgu, loopback- ja link-local-aadresse.  
IPv6 puhul kontrollitakse määramata aadressi, loopback-, unique local- ja link-local-aadresse.  
IPv4-mapped IPv6 aadress teisendatakse IPv4 aadressiks ja kontrollitakse uuesti.  

| IP versioon | Aadressivahemik  |
| ----------- | ---------------- |
| IPv4        | `0.0.0.0/8`      |
| IPv4        | `10.0.0.0/8`     |
| IPv4        | `127.0.0.0/8`    |
| IPv4        | `169.254.0.0/16` |
| IPv4        | `172.16.0.0/12`  |
| IPv4        | `192.168.0.0/16` |
| IPv6        | `::`             |
| IPv6        | `::1`            |
| IPv6        | `fc00::/7`       |
| IPv6        | `fe80::/10`      |
| IPv6        | `::ffff:0:0/96`  |

Viimase vahemiku puhul kontrollitakse aadressis olevat IPv4 väärtust.  

---

### 10. Kontrolli URL-is IP-d või KÕIKI aadresse, milleks nimi lahendub; tagasta aadress, millele ühendus läheb.
Loodi funktsioon `isAllowedExternalUrl`, mis kontrollib URL-i skeemi ja IP-aadressi.  
Lubatakse ainult HTTP ja HTTPS skeemid.  
Kui URL sisaldab IP-aadressi, kontrollitakse seda otse.  
Kui URL sisaldab domeeninime, lahendatakse nimi DNS-i abil üks kord.  
Kontrollitakse kõiki leitud IP-aadresse.  
Kui vähemalt üks aadress kuulub sisevõrku, lükatakse URL tagasi.  
Lubatud URL-i korral tagastatakse kontrollitud IP-aadress.  

---

### 11. Proovi http://0.0.0.0:PORT/ ja http://[::ffff:127.0.0.1]:PORT/ sisemise teenuse vastu enne ja pärast kontrolli.
Sisemine HTTP-server käivitati pordil 3000.  
Enne URL-i kontrolli kasutati järgmisi käske:  
- `curl --noproxy "*" http://127.0.0.1:3000/`
- `curl --noproxy "*" http://0.0.0.0:3000/`
- `curl --noproxy "*" "http://[::ffff:127.0.0.1]:3000/"`

| Aadress                   | Enne kontrolli         | Pärast kontrolli |
| ------------------------- | ---------------------- | ---------------- |
| `127.0.0.1:3000`          | Internal service OK    | Ei testitud      |
| `0.0.0.0:3000`            | Ühenduse viga (curl 7) | Request blocked  |
| `[::ffff:127.0.0.1]:3000` | Internal service OK    | Request blocked  |

Windowsis ei õnnestunud luua ühendust aadressiga `0.0.0.0`.  
IPv4-mapped IPv6 aadressi kaudu õnnestus ühendus sisemise serveriga.  
Seejärel kontrolliti mõlemat aadressi funktsiooniga `isAllowedExternalUrl`.  
Mõlema aadressi puhul tagastati `ok: false`.  
Kontrolli tulemus: `Sisevõrgu aadress ei ole lubatud`.  
Pärast kontrolli HTTP-päringuid ei saadetud.  

---

### 12. Seleta KOLM asja: miks keelu loend ei tööta; miks GET ei tohi olekut muuta; ja miks 169.254.169.254 on ohtlikum kui localhost.
1. **Miks keelu loend ei tööta?**  
   Kõiki keelatud väärtusi ja nende erinevaid kujusid ei ole võimalik ette teada.  
   Seetõttu kontrollitakse sisendit lubatud väärtuste ja skeemi järgi.  
2. **Miks GET ei tohi olekut muuta?**  
   SameSite=Lax lubab küpsise saatmist võõralt saidilt GET-navigeerimise korral.  
   Kui GET muudab andmeid, võib tekkida CSRF-i oht.  
3. **Miks 169.254.169.254 on ohtlikum kui localhost?**  
   Pilveteenustes kasutatakse aadressi `169.254.169.254` metaandmete teenuse jaoks.  
   Selle kaudu võivad olla kättesaadavad serveri andmed ja ajutised ligipääsuandmed.  
   Seetõttu tuleb ka see aadress väliste URL-ide kontrollimisel keelata.  

---

### 13. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.
Kontrollimiseks käivitati käsk `node materials/check-csrf.js`.  
Kõik 73 kontrolli läbiti edukalt.  
Tüübikontrolliks käivitati käsk `npx tsc --project jsconfig.json`.  
Tüübivigu ei leitud.  
`git add -A && git commit -m "C12 Ex3 — CSRF ja valideerimine"`
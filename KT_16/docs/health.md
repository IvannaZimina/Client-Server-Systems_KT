
## Ülesanne 1 — Avalik rakendus ja logi

### 1. Kirjuta withLimit(): iga sõltuvuse kontroll saab oma ooteaja piiri. Ajalõpu annab withTimeout().

Loodi funktsioon `withLimit()`, mis lisab igale sõltuvuse kontrollile eraldi ajalimiidi.  
Ajalõpu määramiseks kasutati etteantud funktsiooni `withTimeout()`.  
Kontrolli ajalimiidiks määrati 400 ms.  

---

### 2. Mõõda mõlemat otspunkti terve, keelduva ja vaikiva andmebaasiga — piirita ja piiriga.

Kontrolliti kolme andmebaasi seisundit: terve, keelduv ja vaikiv.  
Andmebaasi käitumist simuleeriti kolme kohaliku TCP-pordiga.  
Kõigis kuues katses tagastas elusoleku kontroll seisundi `alive`.  
Valmisoleku kontrolli mõõdetud tulemused on esitatud punktis 8.  

---

### 3. Kontrolli, et vaikiva andmebaasiga annab /health/ready õigel ajal 503 ja nimetab, KES vaikib.

Ilma ajalimiidita ei saadud vaikiva andmebaasiga 1500 ms jooksul vastust.  
400 ms ajalimiidiga tagastati vastus 405 ms jooksul.  
Vastuse kood oli 503 ning andmebaasi seisund oli `db: broken`.  

---

### 4. Kirjuta logija, mis annab JSON-rea koos päringu id-ga.

Loodi funktsioon `makeLogger()`, mis väljastab logikirjed JSON-vormingus.  
Kohustuslikud väljad on `at`, `level`, `message` ja `requestId`.  
Kuupäev ja kellaaeg salvestatakse ISO-vormingus.  

---

### 5. VIHJE: kui /health/ready ei märka, et andmebaas kukkus või taastus, algas sinu kontroll ainult üks kord.

Sõltuvuste seisundit kontrolliti iga valmisoleku kontrolli ajal uuesti.  
Pärast andmebaasi tõrget tagastati kood 503 ning pärast taastumist uuesti kood 200.  
Andmebaasi seisund ei mõjutanud protsessi elusoleku kontrolli.  

---

### 6. Eemalda logijas tundlikud väljad — ka PESASTATUD objektidest — ja vaata, mis reast alles jäi.

Tundlike väljade eemaldamine realiseeriti logija sees rekursiivselt.  
Kontrolliti, et kaitse töötab ka pesastatud objektides.  

| Väli          | Väärtus logis  |
| ------------- | -------------- |
| password      | `[eemaldatud]` |
| authorization | `[eemaldatud]` |
| card          | `[eemaldatud]` |
| email         | `[eemaldatud]` |
| token         | `[eemaldatud]` |
| user-agent    | curl/8         |

Kasutaja identifikaator ja muud lubatud väljad säilitati.  

---

### 7. Kontrolli, et tasemest allpool olev rida EI JÕUA logisse.

Logimise tasemeks määrati `info`.  
Tasemega `debug` logikirjet ei salvestatud ning logisse jäi ainult üks kirje.  
Arenduskeskkonnas kasutatakse taset `debug` ja tootmiskeskkonnas taset `info`.  

---

### 8. Tee tabel KUUEST reast: kolm andmebaasi, piirita ja piiriga — kood, aeg ja mida koormusjaotur teada saab.

| Andmebaas | Ajalimiit | Kood | Mõõdetud aeg                      | Koormusjaoturi otsus     |
| --------- | --------- | ---: | --------------------------------- | ------------------------ |
| Terve     | Puudub    |  200 | 7 ms                              | Jätka liikluse suunamist |
| Terve     | 400 ms    |  200 | 2 ms                              | Jätka liikluse suunamist |
| Keeldub   | Puudub    |  503 | 1 ms                              | Võta liiklusest välja    |
| Keeldub   | 400 ms    |  503 | 0 ms                              | Võta liiklusest välja    |
| Vaikib    | Puudub    |    — | 1500 ms jooksul vastust ei tulnud | Oota ajalõppu            |
| Vaikib    | 400 ms    |  503 | 405 ms                            | Võta liiklusest välja    |

0 ms tähistab millisekundini ümardatud mõõtmistulemust.  
Kõigis katsetes jäi rakendus elusaks.  

---

### 9. Seleta KOLM asja: miks piir käib iga kontrolli, mitte kogu vastuse ümber; miks päringu id on kohustuslik; ja miks kasutaja id jääb logisse, aga e-post ja parool mitte.

**Iga sõltuvuse ajalimiit.**  
Eraldi ajalimiit võimaldab tuvastada konkreetse sõltuvuse, mis ei vasta.  
Kogu vastuse ajalimiit ei pruugi näidata, milline sõltuvus põhjustas tõrke.  

**Päringu identifikaator.**  
Päringu identifikaator võimaldab ühendada sama päringuga seotud logikirjed.  
Ilma identifikaatorita on mitme samaaegse päringu uurimine keerulisem.  

**Tundlikud andmed.**  
Kasutaja identifikaator võimaldab uurida konkreetse kasutajaga seotud tõrkeid ilma e-posti või parooli logimata.  
Kasutaja identifikaator võib samuti olla isikuandmeks ning logide ligipääsu tuleb piirata.  

---

### 10. KOMMIT: tee kommit slaidil „Kommitid“ antud käsuga.

Kontrollkäsk: `node materials/check-log.js`.  
Tulemus: 24 kontrolli OK.  

Kommiti sõnum: `C16 Ex1 — avalik rakendus ja logi`.

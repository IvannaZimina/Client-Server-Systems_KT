// C13 Ex6 — ETTE ANTUD proovijooks.  node check-choice.js
import * as V from '../cloud/choice.js';

let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 60000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

// ── 1. ★★ HIND ON ARHITEKTUURI OMADUS ───────────────────────────────────
on('★ seitse hinnarida on kirjas', Object.keys(V.COST).length, 7);
on('★★★ loetakse DOKUMENTE, mitte päringuid',
   V.COST.firestore_read.includes('ISE dokument'), true);
on('★★ pakktoiming EI ole odavam',
   V.COST.firestore_write.includes('EI ole odavam'), true);
on('★★ hoidla juures üllatab ALLALAADIMINE',
   V.COST.storage.includes('ALLALAADIMINE'), true);
on('★★ kuulaja esimene teade toob KÕIK dokumendid',
   V.COST.listener.includes('kõik dokumendid'), true);

const big = V.readCost({ docCount: 50, timesPerDay: 1000, pricePerMillion: 0.36 });
on('★ 50 dokumenti tuhat korda päevas = 50 000 lugemist', big.perDay, 50_000);
on('★ kuus 1,5 miljonit', big.perMonth, 1_500_000);
on('★★ ja hinnaga 0,36 € miljoni lugemise eest on see alla euro kuus', big.eurPerMonth, 0.54);
on('★★★ tühi päring maksab ühe lugemise — tuhat tühja päringut on tuhat lugemist',
   V.readCost({ docCount: 0, timesPerDay: 1000 }).perDay, 1000);

// ── 2. ★★★ MODELLEERIMISOTSUS ON HINNAOTSUS ─────────────────────────────
const comparison = V.cheaperChoice({ docCount: 100, timesPerDay: 1000 });
console.log(`   sama arv 100 dokumendist kokku: ${comparison.aggregation} lugemist kuus; ` +
            `loendurina ühes dokumendis: ${comparison.counterInDoc}; ` +
            `vahe ${comparison.diff}`);
console.log(`   ★ loendur on ${Math.round(comparison.aggregation / comparison.counterInDoc)} ` +
            `korda odavam — soovitus: ${comparison.advice}`);
on('★★★ sajast dokumendist kokku lugemine maksab sada korda rohkem',
   comparison.aggregation / comparison.counterInDoc, 100);
on('★★ ja soovitus tuleb ARVUST, mitte arvamusest',
   comparison.advice, 'counter in document');
on('★ väikese vahe juures kumbki sobib',
   V.cheaperChoice({ docCount: 2, timesPerDay: 10 }).advice, 'either fits');

// ── 3. ★★★ EELARVE HOIATUS EI OLE PIIR ──────────────────────────────────
on('★★★ eelarve EI PEATA teenust', V.BUDGET.doesNotDo.includes('ei peata'), true);
on('★★ päris piirang tuleb ISE ehitada — arvelduse väljalülitamine',
   V.BUDGET.realLimit.includes('arvelduse'), true);
on('★★ Blaze vajab eelarvet', V.needsBudget('Blaze').needs, true);
on('★★ Spark on ISE piir', V.needsBudget('Spark').needs, false);
on('   ja põhjendus ütleb, miks', V.needsBudget('Spark').reason.includes('kvoodi'), true);

// ── 4. MILLAL SOBIB, MILLAL MITTE ───────────────────────────────────────
// ★ Mitu olukorda ja mis järjekorras, on sinu otsus; kontroll vaatab, et
//   kumbki nimekiri on olemas ja koosneb lausetest.
const sentences = (list) => Array.isArray(list) && list.length > 0 &&
  list.every((x) => typeof x === 'string' && x.trim().length > 0);
on('★ sobivad olukorrad on nimekiri lausetest', sentences(V.FITS), true);
on('★ mittesobivad olukorrad on nimekiri lausetest', sentences(V.BAD_FOR), true);
on('★★ ja aruandlus on mittesobivate hulgas (C10 Ex4)',
   Array.isArray(V.BAD_FOR) && V.BAD_FOR.some((x) => String(x).toLowerCase().includes('aruandlus')),
   true);

// ── 5. ★★ TARNIJALUKK EI OLE ANDMETES ───────────────────────────────────
on('★ lukk on kolmes kohas', Object.keys(V.LOCK).length, 3);
on('★★★ turvareeglid EI PORTEERU', V.LOCK.securityRules.includes('EI PORTEERU'), true);
on('★★ ja paroolid liiguvad ainult räsidena', V.LOCK.auth.includes('RÄSID'), true);

const all = V.lockLevel({ usesRules: true, usesListeners: true, usesAuth: true });
const none = V.lockLevel({ usesRules: false, usesListeners: false, usesAuth: false });
console.log(`   kolm platvormi omadust kasutusel: lukk ${all.level}; ` +
            `mitte ühtegi: lukk ${none.level}`);
on('★★ kõik kolm -> väga kõrge', [all.points, all.level], [3, 'very high']);
on('★ mitte ühtegi -> madal', [none.points, none.level], [0, 'low']);
on('★ reeglid ja kuulajad -> kõrge',
   V.lockLevel({ usesRules: true, usesListeners: true, usesAuth: false }).level,
   'high');

// ── 6. ★★ SUPABASE: SAMA IDEE, TEINE ANDMEMUDEL ─────────────────────────
on('★ võrreldakse kuut mõõdet', Object.keys(V.COMPARISON).length, 6);
on('★★★ vahe ALGAB andmemudelist', V.COMPARISON.model.supabase.includes('relatsiooniline'), true);
on('★★ ja sellest tuleb päringute vahe',
   [V.COMPARISON.queries.firebase.includes('ei JOIN'),
    V.COMPARISON.queries.supabase.includes('JOIN')], [true, true]);
on('★★★ RLS on SAMA MÕTE mis reeglid, aga SQL-is',
   V.COMPARISON.rules.supabase.includes('RLS'), true);
on('★★ ise majutada saab ainult ühte',
   V.COMPARISON.hosting.supabase.includes('ise majutatud'), true);

on('★ ise majutamise nõue otsustab ära', V.suitableBaaS({ needsSelfHosting: true }), 'Supabase');
on('★★ aruanded viivad Supabase juurde', V.suitableBaaS({ needsReports: true }), 'Supabase');
on('★★ reaalaeg Firebase juurde', V.suitableBaaS({ needsRealtime: true }), 'Firebase');
on('★ ilma nõueteta kumbki sobib', V.suitableBaaS({}), 'either fits');

// ── 7. ★★ VÄLJUMISTEE ON OSA VALIKUST ───────────────────────────────────
on('★ väljumistee on viis rida', V.EXIT_PATH.length, 5);
on('★★★ ja kõige kallim ei ole andmed, vaid KOOD',
   V.EXIT_PATH[4].includes('KOOD'), true);
on('★★ andmed on lihtne osa — eksport on mõlemal',
   V.EXIT_PATH[0].includes('eksport'), true);

console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);

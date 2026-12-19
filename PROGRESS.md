# PROGRESS.md — Recipe Book PWA

> **Aggiorna questo file alla fine di ogni sessione dev**
> **All'inizio della sessione successiva, leggi QUESTO file prima di qualsiasi altra cosa**
> **Deploy solo con `npm run deploy`:** carica prima su GitHub (commit + push obbligatori, `main` allineato in fast-forward), poi Worker + Pages con l’hash del commit. Mai deploy Cloudflare di codice non presente su GitHub.
> **Ultimo stato (2026-12-04):** `main` = `no-accounts-pin` = `ca13b35`, deployato.
> **2026-09-24:** PR #1 (split view, share, sezioni, Wayback, YouTube-Gemini, deploy GitHub-first) → **merge su `main`** (`972936c`).

---

## Indice moduli

| Modulo | Sezione principale | Stato |
|--------|-------------------|-------|
| **OAuth Dropbox PKCE** | «Sessione init» | ✅ Localhost verified |
| **Dropbox schema + Zustand** | «Sessione init» | ✅ Localhost verified |
| **Recipe CRUD (manual add)** | «Sessione 2» | ✅ Localhost verified |
| **Web Scraper (AllRecipes)** | «Sessione 3» + «9» + «11» + «12» + «16» | ✅ Dosi generali + resa g/ml ≠ porzioni + fallback Wayback se il sito blocca |
| **Sezioni ricetta (componenti)** | «Sessione 16» + «18» | ✅ Pan di Spagna / Crema… su ingredienti e passi (scraper, Gemini, form, scheda) + gruppi dall’HTML se il JSON-LD è piatto |
| **Riordino trascinando** | «Sessione 18» | ✅ Ingredienti e passi: maniglia ⋮⋮ (mouse + touch + frecce), rispetta le sezioni |
| **Gemini recipe recognition** | «Sessione 3+» | ✅ Cascata in scraper |
| **FatSecret integration** | — | ❌ Rimosso · DB locale + override utente |
| **Calorie / nutrizione** | «Sessione 19» + «26» | ✅ Solo macro per porzione (USDA, calcolate nel browser), visibili a tutti · diario pasti/avanzi/PIN Coach rimossi |
| **YouTube transcript parser** | «Sessione 5» + «17» | ✅ Sottotitoli (web → Android) + **Gemini guarda il video** se mancano |
| **Shopping list feature** | «Sessione 3» + «12» | 🗑️ Rimossa in «Sessione 19» |
| **Grafica Stitch (redesign)** | «Sessione 25» | ✅ Palette terracotta/salvia, Fraunces + Geologica, icone Material Symbols; Home bento, Ricette (Dettaglio/Caselle), Impostazioni a righe |
| **Multi-user + RBAC** | «Sessione 7» + «10» | 🗑️ Rimosso in «Sessione 19» (niente account, PIN di famiglia) |
| **PWA + offline sync** | «Sessione 6» + «8» | ✅ Build + SW verificati (`dist/sw.js`) |
| **Foto → Gemini Vision** | «Sessione 8» | ✅ Import da foto |
| **Foto ricetta (upload)** | «Sessione 12» | ✅ Scatta / carica / URL → Dropbox `/recipes/images` |
| **Split view desktop** | «Sessione 13» | ✅ Due ricette affiancate (`?split=`) ≥1024px |
| **Form ricetta desktop** | «Sessione 13» | ✅ Layout largo, sticky Salva, foto + meta, ingredienti/passi a 2 col |
| **Share ricette tra account** | «Sessione 14» | 🗑️ Rimosso in «Sessione 19» (tutti vedono tutto) |
| **Schermo sempre acceso** | «Sessione 15» + «19» | ✅ Wake Lock + toggle Impostazioni (device-local), riacquisizione e stato reale |
| **Invite link monouso** | «Sessione 8» + «10» | 🗑️ Rimosso in «Sessione 19» |
| **Deploy prod** | «Sessione 10» + «12»–«17» | ✅ Cloudflare + repo GitHub |
| **Accesso senza account + PIN** | «Sessione 19» | ✅ Lettura libera; modifiche/import/IA con `EDIT_PIN` |
| **Export PDF ricetta** | «Sessione 19» + «20» | ✅ Design moderno (font del sito, foto, 2 colonne, schede conservazione); foto esterne via proxy |
| **Import da PDF** | «Sessione 19» | ✅ Gemini legge il PDF (max 10 MB) |
| **Come conservarla** | «Sessione 20» | ✅ Gemini in background al salvataggio; sezione in scheda + PDF |
| **Snippet riusabili** | «Biblioteca codice critico» (fine file) | ✅ Pattern da copiare in altri progetti |

---

## Sessione 26 — 2026-12-04 — Valori nutrizionali per porzione (e marcia indietro sul resto)

Giornata di prove: molte funzioni aggiunte e poi tolte su richiesta. **Stato finale (`ca13b35`, deployato Worker + Pages il 2026-12-04):**

| Cosa | Stato |
|------|-------|
| `NutritionSection.jsx` — macro per porzione calcolate dagli ingredienti (USDA), visibili a tutti senza PIN | ✅ Resta |
| `utils/macroCore.js` + `data/nutrienti.json` | ✅ **Generati** da `skills/piano-macro/scripts/build-web.mjs` (fonte unica `core.mjs`). `skills/` è escluso via `.git/info/exclude`: non è su GitHub |
| «Ho mangiato questa», «Ho pesato» (grammi reali, porzioni venute/mangiate), «Quanto ne mangi?» a peso | 🗑️ Tolti |
| Avanzi in frigo (`AvanziList.jsx`, `/api/pasti/avanzi/*`) | 🗑️ Tolti (`5b3d6a3`) |
| PIN Coach separato (`COACH_PIN`, `/api/auth/coach-unlock`, `requireCoach`), Impostazioni → Area personale | 🗑️ Tolti (`ca13b35`); secret `COACH_PIN` cancellato |
| `/api/pasti` (Dropbox `/users/pasti.json`) | 🗑️ Route rimossa; il file su Dropbox è ancora lì, non usato |

Motivo: l’alimentazione si segna tutta nell’app FatSecret; il ricettario mostra solo i macro. Smoke test prod ok (62 ricette, `/api/pasti` e `coach-unlock` → 404).

**Aperti:** prova su telefono (grafica nuova, preferite, timer, diario, backup, macro) mai fatta dall’utente; eventuale pulizia di `/users/pasti.json` su Dropbox.

---

## Sessione 25 — 2026-11-25 / 11-28 — Grafica dal progetto Stitch «Recipe Book Redesign» + prompt IA

- Fonte: progetto Stitch `5513621119285765258` (schermate Home, Ricette caselle, Ricette dettaglio, Impostazioni).
- **Tema globale** (`tailwind.config.js`): token Stitch (`primary` #A6331B, `secondary` #45664E, `surface-*`, `outline-*`, scala testi `display-lg`…`label-sm`); `stone` e `teal` rimappati sui neutri caldi / verde salvia, così le pagine non ridisegnate (form, import, Cosa cucino, dettaglio) prendono lo stesso stile. Font Fraunces + Geologica + Source Code Pro; icone Material Symbols (`components/ui/Icon.jsx`). Bottoni a pillola, card con ombra morbida (`index.css`).
- **Navbar** a pillola + lucchetto; **tab bar** mobile con icone.
- **Home**: in evidenza (16:9) + «Inizia da qui» 2×2 + «Preferite di casa»; ricerca → `/recipes`.
- **Ricette**: ricerca e filtri lato client sull’indice; chip «Cosa cucino» con gli ingredienti più usati (`rankByIngredients`); due viste desktop salvate per dispositivo (`authStore.recipesView`): *Dettaglio* (colonna con ricerca/dispensa/elenco + anteprima o caselle) e *Caselle* (griglia + anteprima in linea `?anteprima=<id>`). Telefono: sempre caselle, tocco → scheda completa.
- **Impostazioni**: rail categorie + «Stato rapido», righe orizzontali, nuova riga «Visualizzazione ricette».
- **Ricette, vista Dettaglio** (`1901aee`): nella colonna laterale le preferite al posto dell’elenco completo.
- **Anteprima ricetta** (`5cfc504`): ingredienti e passi divisi per sezioni, ingredienti completi.
- Anteprima locale con dati veri: `API_PROXY_TARGET=<WORKER_URL> npx vite` (proxy `/api` configurabile in `vite.config.js`).
- **Prompt IA rivisti (2026-11-28)**: «Come cuocerla» ha il campo `induction` (solo padella/bollitura/vapore/grill: tempi, livelli 1-9, pentole) e livelli induzione nella temperatura; prompt spostato in `worker/src/lib/cookingPrompt.js`. «Come conservarla»: riso 1 giorno / pasta 2-3, frigo ≤4 °C, entro 2 ore, avviso botulino per sott’olio fatti in casa; `STORAGE_PROMPT_VERSION` nella firma (i vecchi consigli si rifanno al prossimo salvataggio o con «Rigenera»). `cookingDetect`: tempo preso dopo la temperatura, «180°» a fine frase, «1 ora». Prova a secco dei prompt: `node scripts/check-ai-prompts.mjs` (serve `GEMINI_API_KEY` in `worker/.dev.vars`; non scrive nulla).

Deploy: `8345e4d`, `1901aee`, `5cfc504` (solo Pages), `15fb400` (Worker + Pages, 2026-11-28). Prompt IA **non verificati** con Gemini reale (in locale manca `GEMINI_API_KEY`).

## Sessione 24 — 2026-11-23 — Mobile: zoom sui campi, modalità cucina rimossa

| Problema | Fix |
|----------|-----|
| iPhone zoomava sul campo in scrittura (campi `text-sm` < 16px: URL immagine, trascrizione YouTube…) | `index.css`: su schermi touch tutti input/textarea/select ≥ 16px (`max(16px, 1em) !important`) |
| Con la tastiera aperta barra in basso + Salva/Annulla impilati coprivano quasi tutto lo schermo | `body:has(…:focus)` nasconde `.mobile-tabbar` e `.form-sticky-actions` sotto 640px; Salva/Annulla su una riga |
| Banner offline sotto la notch | `top` con `env(safe-area-inset-top)` |
| Modalità cucina | **Rimossa** su richiesta (`CookingMode.jsx` cancellato); timer nei passi e diario restano |

## Sessione 23 — 2026-11-22 — Ricerca, preferite, cosa cucino, timer, modalità cucina, diario, backup, doppioni

| Funzione | Dove | Note |
|----------|------|------|
| Ricerca anche negli ingredienti | `worker/src/routes/recipes.js` (`matchesQuery`) | Parole in AND, senza accenti, singolare/plurale. L'indice ora ha `ingredientNames`, `sourceUrl`, `totalTime`, `lastCookedAt`, `iv: 2`; le righe vecchie si aggiornano da sole a `GET /api/recipes`, 20 per richiesta (limite subrequest Cloudflare) |
| Preferite | `store/favoritesStore.js`, `FavoriteButton.jsx` | **Per dispositivo** (localStorage, niente PIN). Stellina in scheda/elenco, filtro `?preferite=1`, riga in Home; incluse nel backup |
| Cosa cucino? | `pages/WhatToCook.jsx` (`/cosa-cucino`), `utils/ingredientMatch.js`, `POST /api/gemini/what-to-cook` | Confronto locale immediato (dispensa base esclusa dai mancanti) + «Chiedi all'IA» (PIN) che sceglie solo tra gli id del ricettario |
| Timer nei passi | `utils/stepTimers.js`, `StepInstruction.jsx`, `store/timerStore.js`, `components/common/TimerDock.jsx` | «20 minuti», «1 ora e 30 minuti», «10-15 min» (limite inferiore), «un'ora e mezza», «mezz'ora», «25'». Più timer, persistiti con ora di fine; suono WebAudio + vibrazione + notifica (se permessa) finché non si preme Ferma |
| ~~Modalità cucina~~ (rimossa in «Sessione 24») | `CookingMode.jsx` | Un passo alla volta, testo grande, swipe/frecce, ingredienti spuntabili, Wake Lock propria, «indietro» Android la chiude; «Fatto!» apre il diario |
| Diario | `DiarySection.jsx`, `POST/DELETE /api/recipes/:id/diary` | Data, voto 1-5, nota, foto. Il PUT del form conserva `diary` |
| Backup + ripristino | `utils/backup.js`, `components/common/BackupSection.jsx`, `POST /api/recipes/restore` | Il backup si crea **nel browser** (JSON con ricette + foto in data URL); il ripristino va una ricetta alla volta, mantiene gli id, salta le esistenti o le sovrascrive su conferma, ricarica le foto proprie se non esistono più |
| Avviso doppioni | `utils/duplicates.js`, `ImportRecipe.jsx` | Stesso URL (normalizzato, YouTube per id video) già all'incolla; titolo simile (Jaccard ≥ 0,75) dopo l'estrazione |

Test: worker con Dropbox simulato in memoria (ricerca, backfill, diario, PUT, restore, PIN) + logica frontend (timer, cosa cucino, doppioni). UI non provata in browser.

## Sessione 22 — 2026-11-22 — Sezioni nel form

### Bug corretti
| Bug | Fix |
|-----|-----|
| Nome sezione: impossibile scrivere spazi (il campo mostrava il nome già `trim`) | Il campo mostra il nome così come scritto; pulizia solo al salvataggio (`finalizeSections`) |
| Nome sezione svuotato → la sezione spariva; nome uguale a quello della sezione accanto → le due si fondevano mentre scrivevi | Nel form ogni sezione ha un id interno `sid` (`withSectionIds`, mai salvato: il worker lo scarta); raggruppamento per `groupKey` |
| Impossibile spostare un ingrediente/passo fuori dalle sezioni quando tutta la lista è in sezioni | Durante il trascinamento compare la zona «Rilascia qui per togliere…» in fondo; frecce ↑/↓ all'inizio/fine lista tolgono dalla sezione; «Togli titolo» → «Togli sezione» (anche per sezioni senza nome) |
| Gruppo senza sezione dopo una sezione sembrava farne parte in scheda/PDF | Etichetta «Altri ingredienti» / «Altri passi» |

## Sessione 21 — 2026-11-22 — Audit ed estrazione testo (import da sito)

### Metodo
Replay del parser sulle 37 pagine sorgente delle ricette importate + confronto numeri (fonte → parser → ricetta salvata) + casi sintetici. Ingredienti già solidi (268/269 righe ok).

### Bug corretti
| Bug | Fix |
|-----|-----|
| Decimali distrutti: «1,5 cm» → «,5 cm» → Gemini «0,5 cm» (Zuppa di lenticchie) | `cleanInstructionText` fa solo pulizia HTML; i marcatori foto sono tolti da `stripPhotoMarkers` |
| Regola marcatori foto cancellava numeri veri («5 o 6 minuti», «in 4.», «2 e mescola») e ne lasciava altri («zucca 8 in modo») | `stripPhotoMarkers(steps)`: rimuove numeri isolati solo se formano la sequenza 1,2,3… sull'intero procedimento (≥3), anche consecutivi («10 11 ,»); «(foto 3)»/«(2)» rimossi |
| `<strong>20</strong> minuti` → «minuti»; contenitori con «step» nella classe svuotati | Rimossi solo elementi-marcatore per classe (`gz-`, `num`, `marker`, `badge`, `circle`, `foto`…) e `<sup>N</sup>` |
| Entità HTML con nome non decodificate (`&frac12;`, `&egrave;`, `&rsquo;`, `&deg;`…) | Tabella entità + doppia decodifica |
| «1 ½ cucchiaio» → qty 1 + «½…» nel nome; «Pangrattato q.b. per impanare» non riconosciuto | Frazioni unicode miste → decimale; q.b. a metà riga → q.b. + nota |
| Riscrittura passi Gemini senza vincolo sui numeri (persi «520 g» Parigina) | Prompt «regole di fedeltà» + `missingNumbers()`: se manca un numero dell'originale si scarta la riscrittura |
| Estrazione parziale: draft Gemini riscritto 2 volte ed etichettato «html» | `draftMethod` traccia l'estrattore reale |
| Euristica (siti senza JSON-LD): WP Recipe Maker spezzato in «300», «g», «farina»; il controllo qualità lo accettava | `<li>` intero prima degli `<span>`; qualità: ≥2 frammenti → non accettabile → Gemini |
| Testo per Gemini: primo `<article>` (spesso «ricette correlate»), taglio a 14k | Blocco con più indizi di ricetta, nav/footer/aside tolti, 30k caratteri centrati su «Ingredienti» |
| «Dosi per: 15 pezzi» → 15 porzioni senza spiegazione | Nota «Resa: 15 pezzi» |
| Note con «Scopri la ricetta…», passi «Seguimi su Instagram / LEGGI ANCHE» | `stripPromoSentences` (per paragrafo, solo code/frasi promo) + `isPromoStep` (non tocca «Scoprite la pentola», «Seguite il procedimento») |

Verifica: 29 test mirati ok; replay su 37 pagine reali: porzioni invariate, numeri con unità persi 2 → 0, solo differenze attese (marcatori, decimali, promo).
Dati già salvati: 12 ricette con correzioni (Zuppa 1,5 cm, marcatori Hummus di zucca/Pasta alla Norma, Pesto 260→4 porzioni, ½ Hummus di funghi, note promo, «Resa: N pezzi», passo promo Peperoni) — applicate con script e PIN.

---

## Sessione 20 — 2026-11-21 — «Come conservarla» (frigo, congelatore, ambiente)

### Segnalazione
Quando si salva una ricetta, Gemini deve dire come conservarla e per quanto (frigo, congelatore…), in una sezione della pagina ricetta.

### Soluzione
- `worker/src/lib/storageAdvice.js`: prompt prudente (linee guida EFSA/Ministero della Salute: cotti 2-3 gg, pesce/uova crude/creme 1-2, ambiente max 2 h, riso/pasta riscaldati una volta), JSON `{room, fridge, freezer{thaw}, reheat, tips[], warning}` normalizzato, `sig` = SHA-256 di titolo+ingredienti+passi.
- `POST /api/recipes` e `PUT` (se `sig` cambia): generazione **in background** con `executionCtx.waitUntil` → il salvataggio non rallenta; prima di scrivere rilegge la ricetta e salva solo se il contenuto non è cambiato nel frattempo. Il `PUT` conserva `storage` se la firma è uguale (porzioni/tag/foto non la cambiano).
- `POST /api/gemini/storage {recipeId}` (PIN): genera subito (ricette vecchie / «Rigenera»).
- Frontend `StorageSection.jsx`: tra Preparazione e «Come cuocerla», chip «Conservazione» nel menu della scheda; 3 schede (Frigorifero, Congelatore, Temperatura ambiente; «Sconsigliato» se non adatto), riscaldare, consigli, avvertenza, nota «indicazioni dell'IA». Dopo un salvataggio (updatedAt < 90 s, niente storage) ricontrolla ogni 4 s per ~30 s. Incluso nel PDF.

### PDF ridisegnato (stessa sessione)
- Foto mancante nel PDF per **40 ricette su 48**: immagini su siti esterni senza CORS. Nuovo `GET /api/media/proxy?url=` sul Worker: serve solo URL già usati come `imageUrl` di una ricetta (non è un proxy aperto), solo `image/*`, max 10 MB, cache 1 giorno.
- Nuovo layout: foto a tutta larghezza ritagliata (cover) o banda colorata se manca, font del sito incorporati (Fraunces SemiBold + Outfit Regular/Medium/SemiBold in `frontend/public/fonts`, licenza OFL inclusa, precache PWA), chip per porzioni/tempi/difficoltà, ingredienti in riquadro a 2 colonne con quantità allineate e sezioni, passi con numeri in cerchio, avvertenza + 3 schede di conservazione, «Come cuocerla» con il metodo della ricetta in testa (stessa regola dell'app), fonte cliccabile, piè di pagina con numero pagina. Fallback Helvetica se i font non si caricano.

Test: flusso worker con Gemini simulato (normalizzazione, firma stabile su porzioni, salvataggio in background, nessuna rigenerazione se valido); PDF renderizzato. Non testato con Gemini reale (serve PIN).

---

## Sessione 19 — 2026-11-16 — Niente account: lettura libera + PIN di famiglia, bug fix

### Segnalazione
Eliminare gli utenti: chi apre il sito vede tutto senza autenticarsi. Modifiche protette da un unico PIN di famiglia. Rimuovere la lista della spesa. Controllare il sito e correggere i bug.

### Soluzione
- **Worker:** `familyMiddleware` (Dropbox famiglia + ruolo `viewer`/`editor`) e `requireEditor`. `POST /api/auth/unlock {pin}` → JWT `{role:'editor', pv}` valido 1 anno; `pv` = impronta di `EDIT_PIN`, quindi cambiare il PIN invalida tutti i token. Lettura ricette/foto/nutrizione libera; create/update/delete, upload foto, scraper, YouTube, Gemini (costa quota), alimenti custom e nome app richiedono il PIN.
- Rimossi: route `users`, `shopping-list`, login/inviti/password/recupero, share tra account, ricette private, `lib/password.js`, `scripts/reset-owner-password.mjs`.
- **Frontend:** niente login. `AppLayout` (sempre accessibile), `UnlockDialog` (PIN), `RequireEdit` per `/recipes/new|import|:id/edit`, pulsante lucchetto in navbar, Impostazioni ridotte (PIN, home, schermo, nome app). Le azioni protette nella scheda ricetta chiedono il PIN al bisogno.

### Bug corretti
| Bug | Fix |
|-----|-----|
| **Sicurezza:** `POST /api/auth/setup/dropbox` e `/setup/import-refresh` pubblici → chiunque poteva sostituire il Dropbox di famiglia | Endpoint rimossi; Dropbox solo da secret |
| **Sicurezza/costi:** `POST /api/health/test-gemini` pubblico | Rimosso |
| Token Dropbox revocato in anticipo restava in cache fino a ~4 h → sito rotto | `onAuthFailure` svuota la cache; le route usano il client condiviso |
| Home: «ricetta a caso» cambiava da sola quando arrivava la lista dal server | Mantiene la scelta se la ricetta esiste ancora |
| Home: usava la lista filtrata dall'ultima ricerca in /recipes | Home carica sempre la lista completa |
| Home: «Più vecchia» ordinava per `updatedAt` | Usa `createdAt` (ora anche nell'indice) |
| Ricetta cancellata ancora visibile dalla cache locale | Cache usata solo se offline, non su 404 |
| Eliminazione: si tornava all'elenco prima dell'esito, errori invisibili | Attende la risposta e mostra l'errore |
| Import da foto: foto > ~5,5 MB rifiutate dal Worker (limite base64) | Compressione a 2000 px prima dell'invio |
| Id ricetta non validati prima del path Dropbox | Regex sugli id |
| Dosi mostrate con il punto (0.5) | Decimali con virgola (0,5) |

### File modificati
Worker: `middleware/auth.js`, `lib/editPin.js` (**nuovo**), `lib/rbac.js`, `lib/users.js`, `lib/familyDropbox.js`, `lib/dropboxClient.js`, `routes/{auth,recipes,gemini,nutrition,media,scrapers,youtube,settings,health}.js`, `index.js`; eliminati `routes/{users,shopping}.js`, `lib/password.js`.
Frontend: `App.jsx`, `store/authStore.js`, `services/{api,auth,recipes}.js`, `components/common/{AppLayout,RequireEdit,UnlockDialog}.jsx` (**nuovi**), `Navbar`, `MobileTabBar`, `RecipeDetailPane`, `RecipeForm`, `RecipeList`, `SplitRecipePicker`, pagine `Home`, `Recipes`, `Settings`, `ImportRecipe`, `NotFound`; eliminati Login/Setup/Invite/ChangePassword/DropboxCallback/ShoppingList e relativi store/servizi.

### Aggiunte (stessa sessione, seconda richiesta)
- **Tolte le kcal:** rimossi pannello nutrizione, route `/api/nutrition`, `lib/nutrition/*`, calcolo automatico al salvataggio e kcal in elenco/Home. I vecchi `nutritionInfo` restano nei file finché la ricetta non viene modificata.
- **Foto da smartphone:** Importa aveva un solo input con `capture` → su Android si apriva solo la fotocamera (niente galleria): ora «Scatta foto» + «Scegli foto o PDF». `accept="image/*"` (prima erano escluse HEIC/HEIF e file con type vuoto), messaggio chiaro se il browser non decodifica HEIC. Nel form l'anteprima `data:` finiva in `imageUrl` e, se l'upload falliva, veniva salvata su Dropbox e nella bozza localStorage → ora anteprima solo locale. `<img>` nascosto dopo un URL rotto restava nascosto anche con la foto nuova → `key`.
- **Import PDF:** `POST /api/gemini/from-photo` accetta `application/pdf` (max ~10 MB) → Gemini estrae la ricetta.
- **Export PDF:** `utils/recipePdf.js` (jsPDF 4, import dinamico): foto, porzioni scelte, ingredienti/passi con sezioni, metodi di cottura, fonte, piè di pagina. Su smartphone `navigator.share` con file, altrimenti download. Font standard = Windows-1252: caratteri tipografici mappati, emoji rimosse.

### «Come cuocerla» e schermo acceso (terza richiesta)
Verifica sui consigli già salvati in produzione (8 ricette): il metodo «consigliato» era sbagliato in 3 casi su 8 (Mini burger: ricetta in friggitrice → consigliato forno; Babaganoush: forno statico 220 °C → friggitrice; Melanzane gratinate: griglia + forno ventilato → friggitrice) e per i Pancake veniva proposta la «bollitura a 100 °C».

| Causa | Fix |
|-------|-----|
| Il «consigliato» lo sceglieva Gemini, non la ricetta | `cookingDetect.js` (stesso file in worker e frontend): metodo principale = passo con temperatura/tempo (a parità vince il più tardi; titolo vince sempre); `recommended` forzato su quello |
| Toccando un'icona il metodo richiesto diventava «consigliato» (merge con `preferred` del modello) | In focus si aggiorna solo quella guida; il consigliato non cambia; il riassunto generale resta |
| Regex: «bollicine»/«brodo bollente»/«bollore» → bollitura; «carta forno» → forno; «grigliare»/«bistecchiera» non riconosciuti; «lessatele» no | Pattern rivisti + false friends rimossi prima del match |
| Temperatura/tempo del metodo della ricetta «arrotondati» dal modello, modalità statico/ventilato persa | Copiati dal testo (anche «statica/ventilata») sia nel salvataggio sia in visualizzazione |
| Prompt senza regole di conversione | Conversioni forno statico/ventilato/friggitrice, metodi inadatti → «sconsigliato» con motivo, temperatura al cuore per carne/pesce |

UI: badge «consigliato» calcolato dal testo anche sulle guide vecchie; se la guida salvata consigliava un altro metodo compare l'invito ad «Aggiorna tutti».

**Schermo acceso** — simulazione Wake Lock (jsdom): la versione precedente non riacquisiva il blocco se il sistema lo rilasciava con l'app aperta (schermo che si spegne mentre si cucina) e non riprovava dopo un rifiuto; Impostazioni diceva «Attivo» anche se il blocco era negato. Ora: riacquisizione su `release` visibile, `visibilitychange`, `pageshow` e al primo tocco; stato reale (`active`/`error`) in Impostazioni con il motivo del rifiuto.

**Deploy:** richiede il secret `EDIT_PIN` (`cd worker && npx wrangler secret put EDIT_PIN`). Dati utenti/liste spesa su Dropbox lasciati intatti (non più usati).

---

## Sessione init — 2026-09-08 — Setup Boilerplate + OAuth Dropbox

### Segnalazione
Monorepo non esiste; partire da zero. Implementare struttura completa + OAuth PKCE Dropbox.

### File modificati

| File | Azione |
|------|--------|
| package.json (root) | **Nuovo** |
| .gitignore | **Nuovo** |
| worker/package.json | **Nuovo** |
| worker/wrangler.toml | **Nuovo** |
| worker/src/index.js | **Nuovo** |
| worker/src/routes/auth.js | **Nuovo** |
| worker/src/routes/health.js | **Nuovo** |
| worker/src/middleware/auth.js | **Nuovo** |
| worker/src/middleware/errorHandler.js | **Nuovo** |
| worker/src/lib/dropboxClient.js | **Nuovo** |
| worker/.dev.vars.example | **Nuovo** |
| frontend/package.json | **Nuovo** |
| frontend/vite.config.js | **Nuovo** |
| frontend/index.html | **Nuovo** |
| frontend/src/main.jsx | **Nuovo** |
| frontend/src/App.jsx | **Nuovo** |
| frontend/src/services/auth.js | **Nuovo** |
| frontend/src/utils/pkce.js | **Nuovo** |
| frontend/src/store/authStore.js | **Nuovo** |
| frontend/src/hooks/useAuth.js | **Nuovo** |
| frontend/src/pages/Login.jsx | **Nuovo** |
| frontend/src/pages/Home.jsx | **Nuovo** poi **Modificato** (usa Navbar) |
| frontend/src/pages/DropboxCallback.jsx | **Nuovo** |
| frontend/src/pages/NotFound.jsx | **Nuovo** |
| frontend/src/components/common/Navbar.jsx | **Nuovo** (estratto da Home) |
| CODE_MANIFEST.json | **Modificato** (RTF → JSON valido) |
| frontend/src/styles/index.css | **Nuovo** |
| frontend/.env.example | **Nuovo** |
| frontend/public/manifest.json | **Nuovo** |

**Deploy:** ✅ Localhost verified (2026-09-08)

### Test locale (2026-09-08)

| Check | Esito |
|-------|-------|
| `npm install` (workspace root) | ✅ 248 packages |
| Vite `http://localhost:5173` | ✅ Login page render |
| Wrangler `http://localhost:8787` | ✅ Ready |
| `GET /api/health` (worker + Vite proxy) | ✅ `{ status: "ok" }` |
| `GET /api/auth/authorize` PKCE URL | ✅ Dropbox authorize URL (S256, offline, scopes) |
| Login → redirect Dropbox | ✅ PKCE + Worker authorize + browser redirect |
| AuthGuard `/` senza JWT | ✅ Redirect `/login` |
| `/dropbox-callback` senza `code` | ✅ Redirect `/login?error=missing_code` |
| `POST /api/auth/exchange` (code fake) | ✅ 400 `Token exchange failed` |
| Login Dropbox reale (Chrome → Home) | ✅ `POST /api/auth/exchange` 200 |
| Cartella `/Apps/Recipe Book/` | ✅ Creata al re-login dopo permessi file |

**Blocco attuale:** nessuno sul flusso OAuth locale. Folder init ok dopo `files.content.read/write` + `files.metadata.read/write`.

---

## Sessione 2 — 2026-09-08 — Recipe CRUD (manual add)

### Segnalazione
OAuth e cartelle Dropbox ok; serviva CRUD ricette (add/edit/delete/list) su schema JSON Dropbox.

### Soluzione
Worker `GET/POST/PUT/DELETE /api/recipes` con JWT + header `X-Dropbox-Token`. Persistenza in `/recipes/recipe-{id}.json` + indice `/recipes/recipes-index.json`. Frontend: form manuale, lista, dettaglio, ricerca.

#### File modificati

| File | Azione |
|------|--------|
| `worker/src/routes/recipes.js` | **Nuovo** |
| `worker/src/lib/rbac.js` | **Nuovo** |
| `worker/src/middleware/auth.js` | **Modificato** (richiede `X-Dropbox-Token`) |
| `worker/src/index.js` | **Modificato** (mount recipes + CORS header) |
| `worker/src/lib/dropboxClient.js` | **Modificato** (upload mode `.tag`) |
| `frontend/src/services/api.js` | **Nuovo** |
| `frontend/src/services/recipes.js` | **Nuovo** |
| `frontend/src/store/recipeStore.js` | **Nuovo** |
| `frontend/src/hooks/useRecipes.js` | **Nuovo** |
| `frontend/src/components/recipe/RecipeForm.jsx` | **Nuovo** |
| `frontend/src/components/recipe/RecipeList.jsx` | **Nuovo** |
| `frontend/src/pages/Recipes.jsx` | **Nuovo** |
| `frontend/src/pages/AddRecipe.jsx` | **Nuovo** |
| `frontend/src/pages/RecipeDetail.jsx` | **Nuovo** |
| `frontend/src/pages/Home.jsx` | **Modificato** (lista + add manuale) |
| `frontend/src/App.jsx` | **Modificato** (route ricette) |
| `frontend/src/components/auth/AuthGuard.jsx` | **Modificato** (layout + Outlet) |
| `frontend/src/components/common/Navbar.jsx` | **Modificato** (link Home/Ricette) |
| `frontend/src/styles/index.css` | **Modificato** (`text-on-surface` → `text-gray-900`) |

**Deploy:** ✅ Localhost verified (CRUD + token refresh)

### Test locale

| Check | Esito |
|-------|-------|
| `GET /api/recipes` senza JWT | ✅ 401 |
| `GET /api/recipes` loggato (Chrome) | ✅ 200 |
| Add recipe UI → Dropbox | ✅ `POST /api/recipes` 201 |
| Token refresh automatico | ✅ `POST /api/auth/refresh` 200 |
| Flash ricetta precedente | ✅ Fixato (clear selectedRecipe) |

---

## Sessione 3 — 2026-09-09 — Web Scraper + Shopping List

### Segnalazione
Dopo CRUD manuale: import da URL e lista spesa.

### Soluzione
- Scraper Worker: fetch HTML → JSON-LD Recipe (schema.org) + fallback euristico (AllRecipes / Giallozafferano / BBC-like)
- UI `/recipes/import`: estrai → form precompilato → salva
- Shopping list Dropbox `/shopping-lists/shopping-list-{userId}.json` + UI `/shopping-list` + “+ Lista spesa” da dettaglio ricetta

#### File modificati

| File | Azione |
|------|--------|
| `worker/src/lib/scrapers/_base.js` | **Nuovo** |
| `worker/src/lib/scrapers/jsonld.js` | **Nuovo** |
| `worker/src/lib/scrapers/heuristic.js` | **Nuovo** |
| `worker/src/lib/scrapers/index.js` | **Nuovo** |
| `worker/src/routes/scrapers.js` | **Nuovo** |
| `worker/src/routes/shopping.js` | **Nuovo** |
| `worker/src/index.js` | **Modificato** |
| `frontend/src/pages/ImportRecipe.jsx` | **Nuovo** |
| `frontend/src/pages/ShoppingList.jsx` | **Nuovo** |
| `frontend/src/services/scraper.js` | **Nuovo** |
| `frontend/src/services/shoppingList.js` | **Nuovo** |
| `frontend/src/store/shoppingListStore.js` | **Nuovo** |
| `frontend/src/hooks/useShoppingList.js` | **Nuovo** |
| `frontend/src/App.jsx` / `Navbar` / `Home` / `Recipes` / `RecipeDetail` | **Modificato** |

**Deploy:** ⏳ Localhost ready — da testare in Chrome

---

## Prossimi Passi

- [x] CRUD ricette + Dropbox sync
- [x] Import URL (scraper) + lista spesa
- [ ] In Chrome: importa un URL AllRecipes/Giallozafferano e verifica salvataggio
- [ ] In Chrome: aggiungi ingredienti alla lista spesa
- [x] Cascata scraper auto: HTML → Gemini testo → screenshot+Vision (quality gate)
- [x] Calorie: DB locale IT + override utente (per 100 g su Dropbox) + totale manuale — **no FatSecret**
- [x] YouTube transcript parser (captions + Gemini, fallback trascrizione manuale)
- [x] PWA offline: service worker, cache ricette/lista, banner offline, install prompt
- [x] Deploy Cloudflare Worker + Pages (`recipe-book-ap1.pages.dev`)
- [ ] Push GitHub (login non completato)
- [ ] Owner: impostare frase di recupero in Impostazioni
- [ ] Material Design 3 UI

---

## Sessione 7 — 2026-09-09 — Multi-account famiglia (RBAC)

### Segnalazione
Un Dropbox famiglia + login user/password; ruoli owner/admin/member; inviti.  
Il vecchio modello (OAuth Dropbox **per utente** + header `X-Dropbox-Token` dal browser) non va bene per una famiglia: gli invitati non devono collegare Dropbox.

### Architettura (verificata)

```
Browser: login user/pw → JWT { userId, role }
Worker:  JWT + FAMILY_DROPBOX_REFRESH_TOKEN → legge/scrive Dropbox App folder
Dropbox: /users/users.json, /users/family-settings.json, /recipes/...
```

Stesso Dropbox già usato in sessione init (cartella App → Recipe Book): le ricette esistenti restano.

### Soluzione implementata

| Pezzo | Dettaglio |
|-------|-----------|
| Auth | `POST /api/auth/login`, `change-password`, setup Dropbox + owner |
| Dropbox | Solo server (`familyDropbox.js`); niente token Dropbox nel JWT/browser |
| Ruoli | `owner` / `admin` / `member` in `rbac.js` |
| Ricette | Ogni utente vede **solo le sue**; owner/admin vedono e modificano **tutte** (sezioni per utente); orfane → owner |
| Inviti | Link monouso 7g + copia messaggio (WhatsApp/SMS); niente email automatica |
| Settings | Nome famiglia + etichetta personale + gestione utenti |
| UX setup | `/setup`, import refresh token, script `scripts/set-family-dropbox-token.mjs` |

### Bootstrap locale (fatto)

1. `/setup` → OAuth Dropbox (stessa app) **oppure** incolla refresh token  
2. Copia in `worker/.dev.vars`:
   ```bash
   FAMILY_DROPBOX_REFRESH_TOKEN=sl.......
   ```
   oppure: `node scripts/set-family-dropbox-token.mjs 'FAMILY_DROPBOX_REFRESH_TOKEN=…'`
3. **Riavvia il worker** (wrangler rilegge `.dev.vars`)
4. `/setup/owner` → crea username/password owner  
5. Login quotidiano su `/login` → Impostazioni per invitare

**Stato runtime (2026-09-09):**  
`GET /api/auth/status` → `dropboxConfigured: true`, `hasUsers: true`, `familyAppName: "Ricettario"`, `needsSetup: false`.

### File principali

| File | Azione |
|------|--------|
| `worker/src/lib/password.js` | **Nuovo** — PBKDF2 hash |
| `worker/src/lib/jwt.js` | **Nuovo** — HS256 JWT app user |
| `worker/src/lib/users.js` | **Nuovo** — `users.json` + family settings |
| `worker/src/lib/familyDropbox.js` | **Nuovo** — refresh token famiglia |
| `worker/src/lib/mail.js` | **Rimosso** (Sessione 10 — niente Resend) |
| `worker/src/lib/rbac.js` | **Modificato** — owner/admin/member; view = solo proprie / staff tutte |
| `worker/src/middleware/auth.js` | **Modificato** — JWT + inject Dropbox server |
| `worker/src/routes/auth.js` | **Riscritto** — login/setup/import-refresh |
| `worker/src/routes/users.js` | **Nuovo** — invite, roles, preferences |
| `worker/src/routes/settings.js` | **Nuovo** — `familyAppName` |
| `worker/src/routes/recipes.js` | **Modificato** — author + ownership |
| `worker/src/index.js` | **Modificato** — mount users/settings; CORS senza `X-Dropbox-Token` |
| `worker/.dev.vars.example` | **Modificato** — `FAMILY_DROPBOX_*` (no Resend) |
| `scripts/set-family-dropbox-token.mjs` | **Nuovo** — scrive token in `.dev.vars` |
| `frontend/src/store/authStore.js` | **Modificato** — solo JWT/user (no Dropbox client) |
| `frontend/src/services/auth.js` | **Modificato** — login/setup/import |
| `frontend/src/services/api.js` | **Modificato** — solo `Authorization` |
| `frontend/src/services/users.js` | **Nuovo** |
| `frontend/src/hooks/useAuth.js` | **Modificato** |
| `frontend/src/pages/Login.jsx` | **Modificato** — user/pw |
| `frontend/src/pages/Setup.jsx` | **Nuovo** |
| `frontend/src/pages/SetupOwner.jsx` | **Nuovo** |
| `frontend/src/pages/ChangePassword.jsx` | **Nuovo** |
| `frontend/src/pages/Settings.jsx` | **Nuovo** — inviti + nomi |
| `frontend/src/pages/DropboxCallback.jsx` | **Modificato** — solo family setup |
| `frontend/src/components/auth/AuthGuard.jsx` | **Modificato** — force change password |
| `frontend/src/components/common/Navbar.jsx` | **Modificato** — brand da `appLabel` / `familyAppName` |
| `frontend/src/components/recipe/RecipeForm.jsx` | **Modificato** — checkbox privata |
| `frontend/src/services/dropboxToken.js` | **Rimosso** |

### Snippet utili (riferimento)

**Worker — resolve Dropbox famiglia** (`familyDropbox.js`):

```js
export function getConfiguredFamilyRefreshToken(env) {
  return (
    cache().refreshToken ||
    (typeof env?.FAMILY_DROPBOX_REFRESH_TOKEN === 'string' &&
    env.FAMILY_DROPBOX_REFRESH_TOKEN.trim()
      ? env.FAMILY_DROPBOX_REFRESH_TOKEN.trim()
      : null)
  )
}
```

**RBAC — lettura ricette** (`rbac.js`):

```js
export function canViewRecipe(user, recipe) {
  if (!recipe) return false
  if (isStaff(user)) return true
  return isRecipeAuthor(user, recipe) // member: solo le proprie
}

export function canEditRecipe(user, recipe) {
  if (!recipe) return false
  if (isStaff(user)) return true
  return isRecipeAuthor(user, recipe)
}
```

**Env locale** (`worker/.dev.vars` — non commitare):

```bash
# ... DROPBOX_APP_KEY / SECRET / JWT_SECRET ...
FAMILY_DROPBOX_REFRESH_TOKEN=sl.B.......   # obbligatorio dopo setup
# GEMINI_API_KEY=… / GEMINI_API_KEY_2=… (opzionale)
# APP_BASE_URL=http://localhost:5173
```
**API auth rilevanti**

| Method | Path | Note |
|--------|------|------|
| GET | `/api/auth/status` | `needsSetup`, `dropboxConfigured`, `hasUsers` |
| GET | `/api/auth/authorize` | OAuth Dropbox (solo setup/reconnect) |
| POST | `/api/auth/setup/dropbox` | exchange code → refresh + setup ticket |
| POST | `/api/auth/setup/import-refresh` | riusa refresh token esistente |
| POST | `/api/auth/setup/owner` | primo utente `owner` |
| POST | `/api/auth/login` | `{ username, password }` → JWT |
| POST | `/api/auth/change-password` | obbligatorio se `mustChangePassword` |
| GET/PATCH | `/api/users`, `/api/users/invite`, `/me/preferences` | staff / self |
| GET/PUT | `/api/settings` | `familyAppName` (staff) |

### Ruoli (comportamento)

| Ruolo | Ricette | Utenti | Settings famiglia |
|-------|---------|--------|-------------------|
| **owner** | CRUD tutte | Invita, promuove/retira admin, disattiva | Sì + riconnetti Dropbox |
| **admin** | CRUD tutte | Invita member; non rimuove admin | Sì |
| **member** | CRUD solo proprie; legge shared | No | Solo preferenze personali |

### Errori tipici

| Messaggio | Causa | Fix |
|-----------|-------|-----|
| `Dropbox famiglia non configurato` | Manca `FAMILY_DROPBOX_REFRESH_TOKEN` o worker non riavviato | `/setup` + salva in `.dev.vars` + restart |
| `Owner già presente` | Setup owner ripetuto | Usa `/login` |
| `Account disattivato` | Soft-delete utente | Owner/admin → Riattiva in Impostazioni |

### Cosa non in scope (ancora)
- SSO Google / 2FA  
- Multi-famiglia / multi-tenant  

**Deploy:** ✅ Localhost verified — owner creato, Dropbox famiglia attivo (`Ricettario`)

---

## Sessione 8 — 2026-09-09 — PWA verify + foto Vision + invite link

### Segnalazione
Chiudere i pezzi “quasi fatti”: PWA build/SW, upload foto → Gemini, invite monouso 7 giorni.

### Soluzione

**PWA**
- Icone PNG 192/512 + manifest aggiornato
- `npm run preview:web` (build + preview con proxy `/api`)
- Build verificata: `dist/sw.js` + precache Workbox

**Foto → Gemini Vision**
- `POST /api/gemini/from-photo` `{ imageBase64, mimeType }`
- `parseRecipePhotoWithGemini` in `geminiExtract.js`
- UI Importa: «Carica / scatta foto» → stesso form di revisione

**Invite link monouso**
- `inviteToken` + `inviteExpiresAt` (7g) su `users.json`
- `GET /api/auth/invite/:token`, `POST /api/auth/accept-invite`
- Frontend `/invite/:token` + copia link in Impostazioni
- Niente email automatica (Resend rimosso in Sessione 10)

### File principali
| File | Azione |
|------|--------|
| `frontend/public/icons/icon-192.png`, `icon-512.png` | **Nuovo** |
| `frontend/vite.config.js` | **Modificato** (icone + preview proxy) |
| `package.json` | **Modificato** (`preview:web`) |
| `worker/src/routes/gemini.js` | **Modificato** (`/from-photo`) |
| `worker/src/lib/scrapers/geminiExtract.js` | **Modificato** (`parseRecipePhotoWithGemini`) |
| `worker/src/routes/auth.js` | **Modificato** (invite preview + accept) |
| `worker/src/routes/users.js` | **Modificato** (token 7g) |
| `frontend/src/pages/ImportRecipe.jsx` | **Modificato** (foto) |
| `frontend/src/pages/InviteAccept.jsx` | **Nuovo** |
| `frontend/src/pages/Settings.jsx` | **Modificato** (copia link) |

**Test PWA:** `npm run preview:web` (worker su `:8787` in parallelo) → DevTools Application → Service Worker.

**Deploy:** ✅ Localhost ready (SW in prod build)

---

## Sessione 9 — 2026-09-09 — Fix orfani, import UI, dose scraper

### Segnalazione
- Ricetta in lista ma “non trovata” → impossibile eliminarla  
- Import da URL faceva sembrare attivo anche «Carica / scatta foto»  
- GialloZafferano: `Melanzane (violetta, di Vittoria) 1` senza unità → quantità persa  
- (precedente) dopo add alimento al DB locale il banner «ingredienti esclusi» non spariva

### Soluzione

**Orfani indice**
- DELETE ricetta: toglie sempre dall’indice anche se il file Dropbox manca  
- `deleteFile` ignora `path/not_found`  
- Dettaglio in errore: bottone **Rimuovi dalla lista**

**Import UI**
- Stati separati `urlLoading` / `photoLoading` (niente «Analisi foto…» durante estrazione URL)

**Parser dosi** (`parseIngredientLine`)
- Formato GZ: nome (+ note in parentesi) + numero in coda senza unità  
- Es. `Melanzane (…) 1` → qty `1`; evita falsi positivi tipo `farina 00`

**Nutrizione**
- Dopo «Salva nel DB» (custom 100 g) → ricalcolo automatico ricetta  
- Custom DB prima della cache nel resolve

### File principali
| File | Azione |
|------|--------|
| `worker/src/lib/scrapers/_base.js` | **Modificato** (bare count in coda) |
| `worker/src/lib/dropboxClient.js` | **Modificato** (delete missing = ok) |
| `worker/src/routes/recipes.js` | **Modificato** (delete orfano) |
| `frontend/src/pages/RecipeDetail.jsx` | **Modificato** (Rimuovi dalla lista) |
| `frontend/src/pages/ImportRecipe.jsx` | **Modificato** (loading separati) |
| `worker/src/lib/nutrition/calculate.js` | **Modificato** (custom prima di cache) |
| `frontend/src/pages/RecipeDetail.jsx` | **Modificato** (ricalcolo post-custom) |
| `frontend/src/components/recipe/NutritionPanel.jsx` | **Modificato** |

**Test dose:** reimport `https://ricette.giallozafferano.it/Spaghetti-alla-Norma.html` → Melanzane qty `1`.

**Deploy:** ✅ Localhost ready

---

## Sessione 6 — 2026-09-09 — PWA + offline

### Segnalazione
App installabile + lettura ricette già viste senza rete.

### Soluzione
- `vite-plugin-pwa` (Workbox): precache shell, cache immagini/font, API network-only
- Persist Zustand: indice ricette + cache dettaglio (max 40) + lista spesa
- Fallback offline in `useRecipes` / shopping list
- Banner offline + prompt “Installa Recipe Book”

**Deploy:** ✅ Verificato `vite build` → `dist/sw.js` (vedi Sessione 8)

---

## Sessione 5 — 2026-09-09 — YouTube → ricetta

### Segnalazione
Import da video YouTube (trascrizione + Gemini).

### Soluzione
- `POST /api/youtube/parse-recipe` — video id, captions dalla watch page, Gemini → draft
- Fallback: descrizione video o trascrizione incollata dall’utente
- UI Import: rileva URL YouTube, campo trascrizione opzionale/richiesto
- Anche `/api/scraper/fetch-recipe` instrada automaticamente i link YouTube

**Deploy:** ⏳ Localhost ready — prova un video ricetta su Importa

---

## Sessione 4 — 2026-09-09 — Calorie (DB locale + override)

### Segnalazione
Stima nutrizionale senza API US/UK (FatSecret rimosso).

### Soluzione
- DB statico ~50 ingredienti IT + `POST /api/nutrition/custom` (valori per 100 g → Dropbox `nutrition-cache/custom-db.json`)
- Override totale per porzione sulla ricetta
- UI: Calcola / + Alimento 100 g / Modifica totale; link «Aggiungi» sugli ingredienti skippati
- Cottura: solo metodi comuni (aria, forno, padella, bollire); pannello espandi/chiudi al tap sull’icona

**Deploy:** ⏳ Localhost ready

---

## Sessione 10 — 2026-09-15 — Ownership, deploy Cloudflare, password recovery

### Segnalazione
- Togliere inviti email/Resend; solo condivisione manuale del link
- Ogni utente vede solo le sue ricette; owner/admin vedono tutte
- Staff: assegnare ricetta a un utente in creazione/import/modifica
- Lista ricette staff: tab affiancate «Ricette di {nome}»
- Deploy su Cloudflare (Pages + Worker)
- Ricette locali non visibili in prod (bug URL API)
- Reset password utenti da staff + recupero password (anche owner) senza email

### Soluzione

**Inviti senza email**
- Eliminato `mail.js` / Resend; Settings mostra solo testo da copiare (WhatsApp/SMS)
- Puliti `.dev.vars` / example da chiavi Resend

**Ownership ricette**
- `canViewRecipe`: member solo proprie; staff tutte
- Migrazione orfane → owner al list/get
- Staff: campo **Assegna a** in `RecipeForm` (`assignToUserId`)
- UI Ricette: tab per autore (click → elenco)

**Deploy Cloudflare**
- Worker: `https://recipe-book-worker.petruzzo-massimiliano-b40.workers.dev`
- Pages: `https://recipe-book-ap1.pages.dev`
- Secret Worker da `.dev.vars` + `APP_BASE_URL` / `DROPBOX_REDIRECT_URI` prod
- CORS aggiornato per `recipe-book-ap1.pages.dev` (+ preview)
- GitHub: login non completato (repo non ancora su remote)

**Fix prod API**
- `apiFetch` ora prefissa `VITE_WORKER_URL` (login già lo faceva; recipes/shopping no → 404 Pages)

**Password**
- Staff: `POST /api/users/:id/reset-password` → password temp + `mustChangePassword`
- Utente: frase di recupero in Impostazioni (`POST /api/users/me/recovery`)
- Login: «Password dimenticata?» → `POST /api/auth/recover` (username + frase + nuova pw)
- Settings: Cambia password + Frase di recupero + Reimposta password utenti
- Script: `scripts/reset-owner-password.mjs` (`--list`, `--password`, `--delete-username`)

### File principali
| File | Azione |
|------|--------|
| `worker/src/lib/mail.js` | **Rimosso** |
| `worker/src/lib/rbac.js` | **Modificato** — ownership + `canResetUserPassword` |
| `worker/src/routes/recipes.js` | **Modificato** — migrate author, assignToUserId |
| `worker/src/routes/users.js` | **Modificato** — reset-password, me/recovery |
| `worker/src/routes/auth.js` | **Modificato** — `/recover` |
| `worker/src/index.js` | **Modificato** — CORS Pages |
| `worker/.dev.vars.example` | **Modificato** — no Resend |
| `frontend/src/services/api.js` | **Modificato** — `VITE_WORKER_URL` |
| `frontend/src/services/auth.js` | **Modificato** — `recoverPassword` |
| `frontend/src/services/users.js` | **Modificato** — reset + recovery |
| `frontend/src/pages/Login.jsx` | **Modificato** — recupero password |
| `frontend/src/pages/Settings.jsx` | **Modificato** — pw, recovery, reset utenti, invito copia |
| `frontend/src/pages/Recipes.jsx` | **Modificato** — tab per autore |
| `frontend/src/components/recipe/RecipeForm.jsx` | **Modificato** — Assegna a |
| `scripts/reset-owner-password.mjs` | **Nuovo** |

### URL produzione
| Servizio | URL |
|----------|-----|
| App (Pages) | https://recipe-book-ap1.pages.dev |
| API (Worker) | https://recipe-book-worker.petruzzo-massimiliano-b40.workers.dev |

### Todo / note
- [x] Login GitHub + push repo remoto → https://github.com/petruzzomassimiliano-maker/recipe-book
- [ ] In Dropbox App: redirect URI `https://recipe-book-ap1.pages.dev/dropbox-callback`
- [ ] Owner: impostare **frase di recupero** in Impostazioni e salvarla offline
- [ ] Material Design 3 UI ancora pending

**Deploy:** ✅ Cloudflare Worker + Pages (2026-09-15)

---

## Sessione 11 — 2026-09-15 — Parser ingredienti (regola generale)

### Segnalazione
Import: dose lasciata nel nome, es. `piselli 300 g freschi o surgelati` → Qty/Unità vuoti.

### Soluzione — regola generale (`parseIngredientLine`)
1. Se la riga **inizia** con quantità[+unità] → quella è la dose; resto = nome (`300 g di farina`).
2. Altrimenti, se compare **nome + qty + unità** → spezza lì; testo dopo l’unità → **notes** (`piselli 300 g freschi o surgelati`).
3. Casi speciali invariati: `q.b.`, quantità in lettere, conteggio senza unità in coda (`Uova 4`), evita falso positivo `farina 00`.

**Rescue AI:** `refineIngredientFields` ri-applica il parser se Gemini lascia la dose dentro `name`.

### File
| File | Azione |
|------|--------|
| `worker/src/lib/scrapers/_base.js` | **Modificato** — pattern generale + `refineIngredientFields` |
| `worker/src/lib/scrapers/geminiExtract.js` | **Modificato** — refine post-AI |

### Test rapidi
- `piselli 300 g freschi o surgelati` → name `piselli`, qty `300`, unit `g`, notes `freschi o surgelati`
- `Farina Manitoba 200 g`, `zucchero 1 cucchiaio raso`, `farina 00` (qty null) ok

**Deploy:** ✅ Worker Cloudflare aggiornato (reimport per ricette già salvate)

---

## Sessione 12 — 2026-09-16 — Mobile UX, resa vs porzioni, foto ricetta, GitHub

### Segnalazione
- Ottimizzare UI smartphone (Home, Ricette, Spesa, dettaglio, Impostazioni) con linee guida touch
- Giallozafferano «Dosi per: 850 grammi» importato come 850 porzioni
- Aggiungere foto ricetta anche da fotocamera / file, non solo URL
- README + repo su GitHub

### Soluzione

**Mobile UX (HIG / Material touch targets 44–48px)**
- Tab bar inferiore (`MobileTabBar`), safe-area, padding pagine
- Ricette: lista densa mobile + griglia desktop, cerca sticky, chip autori
- Spesa: riga intera tappabile, add sticky, sezione Presi richiudibile
- Dettaglio: titolo sotto foto (no overlay), jump Ingredienti/Preparazione, checkbox ingredienti
- Impostazioni: chip navigazione sezioni, azioni utenti più comode

**Resa ≠ porzioni**
- `resolveRecipeYield`: se HTML/JSON-LD indica g/ml/kg → `Resa: …` in notes, servings default 4
- Es. Hummus GZ `recipeYield:850` + «850 grammi» → 4 porzioni + nota resa

**Upload foto ricetta**
- `POST /api/media` (auth) → Dropbox `/recipes/images/{uuid}.jpg`
- `GET /api/media/:file` pubblico (UUID) per `<img src>`
- Form: Scatta / Carica / URL + compressione client-side

**GitHub**
- Remote: https://github.com/petruzzomassimiliano-maker/recipe-book
- `README.md` di progetto

### File principali
| File | Azione |
|------|--------|
| `frontend/src/components/common/MobileTabBar.jsx` | **Nuovo** |
| `frontend/src/pages/ShoppingList.jsx` | **Modificato** — checklist mobile |
| `frontend/src/pages/RecipeDetail.jsx` | **Modificato** — layout cucina |
| `frontend/src/pages/Recipes.jsx` / `RecipeList.jsx` | **Modificato** — lista/griglia |
| `frontend/src/pages/Settings.jsx` | **Modificato** — jump sezioni |
| `frontend/src/components/recipe/RecipeForm.jsx` | **Modificato** — upload foto |
| `frontend/src/services/media.js` | **Nuovo** |
| `worker/src/routes/media.js` | **Nuovo** |
| `worker/src/lib/dropboxClient.js` | **Modificato** — upload/download binary |
| `worker/src/lib/scrapers/_base.js` / `jsonld.js` / `geminiExtract.js` | **Modificato** — yield |
| `README.md` | **Nuovo** |
| `PROGRESS.md` | **Modificato** — questa sessione |

### URL
| Servizio | URL |
|----------|-----|
| GitHub | https://github.com/petruzzomassimiliano-maker/recipe-book |
| App | https://recipe-book-ap1.pages.dev |
| API | https://recipe-book-worker.petruzzo-massimiliano-b40.workers.dev |

### Todo / note
- [ ] Confermare redirect Dropbox prod se non già fatto
- [ ] Owner: frase di recupero offline
- [ ] Material Design 3 formale ancora opzionale

**Deploy:** ✅ Worker + Pages + push GitHub (2026-09-16)

---

## Sessione 13 — 2026-09-16 — Split view desktop + form ricetta ridisegnato

### Segnalazione
- Confrontare due ricette affiancate solo su desktop
- Nella split view: X per chiudere accanto a «Cambia ricetta»
- Ridisegnare tutta la pagina Nuova/Modifica ricetta per desktop (linee guida form)

### Soluzione

**Split view (≥1024px)**
- URL: `/recipes/:id?split=pick|:otherId`
- Due pannelli indipendenti (`useRecipeById` — non condividono `selectedRecipe`)
- Picker ricerca ricette; Scambia / Cambia / ✕ Chiudi
- Sotto lg: param `split` ignorato (vista singola)

**Form desktop (Carbon / NNG / form lunghi)**
- Contenitore `max-w-6xl`; barra sticky titolo + Salva / Annulla
- Dettagli: titolo/meta a sinistra, anteprima foto a destra
- Ingredienti | Passi affiancati su `xl`
- Ingredienti: riga unica Nome · Qty · Unità · ✕ + intestazioni colonna
- Note + checkbox privata; mobile resta a colonna singola

### Branch
`cursor/desktop-recipe-form-and-split-view` (commit form + split)

### File principali
| File | Azione |
|------|--------|
| `frontend/src/hooks/useRecipeById.js` | **Nuovo** — load per pannello + `useIsDesktopSplit` |
| `frontend/src/components/recipe/RecipeDetailPane.jsx` | **Nuovo** — contenuto scheda ricetta |
| `frontend/src/components/recipe/SplitRecipePicker.jsx` | **Nuovo** — scelta seconda ricetta |
| `frontend/src/pages/RecipeDetail.jsx` | **Modificato** — orchestrazione split |
| `frontend/src/components/recipe/RecipeForm.jsx` | **Modificato** — layout desktop completo |
| `frontend/src/pages/AddRecipe.jsx` | **Modificato** — `max-w-6xl`, titolo in sticky bar |
| `PROGRESS.md` | **Modificato** — questa sessione |

### Fix follow-up
- Import usava `max-w-3xl` e schiacciava il form desktop → allineato a Edit (`lg:max-w-6xl` + `pageTitle`)
- Ripristinato **Ingredienti | Passi a 2 colonne su `lg+`** (Nuova / Modifica / Import condividono `RecipeForm`); mobile resta in colonna
- Griglia riga ingredienti esplicita (niente `display:contents`) per evitare nomi verticali
- Deploy Cloud Agent: il secret `CLOUDFLARE_API_TOKEN` in realtà è una **Global API Key** → wrangler va con `CLOUDFLARE_EMAIL` + `CLOUDFLARE_API_KEY` (non Bearer token)

### Todo / note
- [ ] Confermare redirect Dropbox prod se non già fatto
- [ ] Owner: frase di recupero offline
- [ ] Merge branch `cursor/desktop-recipe-form-and-split-view` → `main` + push
- [ ] Material Design 3 formale ancora opzionale
- [ ] (Opzionale) creare un vero API Token Cloudflare Pages:Edit e sostituire la Global API Key nei secret

**Deploy:** ✅ Pages production `recipe-book-ap1.pages.dev` (bundle `index-lK9ZDsZP.js`) — 2026-09-16 21:33 UTC

---

## Sessione 14 — 2026-09-18 — Condivisione ricette tra account

### Segnalazione
Condividere una ricetta da un account a un altro: resta del proprietario, ma l’altra persona la vede nella sua lista.

### Soluzione
- Campo `metadata.sharedWithUserIds` (+ mirror sull’index)
- Indice inverso `/recipes/recipe-shares.json` (userId → [recipeId]) per liste affidabili
- `canViewRecipe`: staff **oppure** autore **oppure** in `sharedWithUserIds` (se non privata)
- `PUT /api/recipes/:id/share` — sostituisce la lista destinatari (ownership invariata)
- `GET /api/users/peers` — membri famiglia per il picker (qualsiasi utente loggato)
- Lista/API espongono anche `sharedWith: [{ id, displayName }]`
- UI: pulsante **Condividi** in scheda; badge con nomi
- Destinatario: sola lettura (niente Modifica / Elimina / IA)
- Tab **Condivise** sul account destinatario

### Fix follow-up (stessa sessione)
1. **Visibilità destinatario** — reverse share map + riparazione sync all’apertura ricetta; tab «Condivise»
2. **Stato chiaro** — owner vede «Condivisa con Mimma»; sul account mamma «Condivisa da {autore}» + riquadro in scheda
3. **Tab staff/owner su un familiare** — prima mostrava solo ricette *autoriali* di quella persona → le condivise restavano solo sotto «Tue». Ora il tab (es. Batti) = **sue ricette + ricevute in condivisione** (come vede lei in Condivise), con nota «Vista di … + N ricevute…»

### File principali
| File | Azione |
|------|--------|
| `worker/src/lib/rbac.js` | **Modificato** — view via share |
| `worker/src/routes/recipes.js` | **Modificato** — share, share-map, `sharedWith` in list/get |
| `worker/src/routes/users.js` | **Modificato** — `/peers` (+ username) |
| `frontend/src/components/recipe/RecipeSharePanel.jsx` | **Nuovo** |
| `frontend/src/components/recipe/RecipeDetailPane.jsx` | **Modificato** — Condividi + banner stato |
| `frontend/src/components/recipe/RecipeList.jsx` | **Modificato** — badge nomi |
| `frontend/src/pages/Recipes.jsx` | **Modificato** — tab Condivise + tab persona con share-in |
| `frontend/src/services/recipes.js` / `users.js` | **Modificato** |
| `frontend/src/store/recipeStore.js` | **Modificato** — `sharedWith` in index shape |

### Todo / note
- [ ] Confermare redirect Dropbox prod se non già fatto
- [ ] Owner: frase di recupero offline
- [ ] Merge branch `cursor/desktop-recipe-form-and-split-view` → `main` + push
- [ ] Material Design 3 formale ancora opzionale
- [ ] (Opzionale) API Token Cloudflare Pages:Edit al posto della Global API Key nei secret

**Deploy:** ✅ Worker + Pages production `recipe-book-ap1.pages.dev` — 2026-09-18

---

## Sessione 15 — 2026-09-24 — Schermo sempre acceso

### Segnalazione
Toggle per tenere lo schermo acceso (utile in cucina).

### Soluzione (minimale, senza backend)
- Preferenza **solo dispositivo** (`localStorage` via zustand persist) — non va su Dropbox
- Screen Wake Lock API; controller montato in `AuthGuard` (solo da loggati)
- Toggle in **Impostazioni → Schermo**; se il browser non supporta, disabilitato con messaggio
- Ri-acquisizione automatica quando l’app torna in primo piano

### File
| File | Azione |
|------|--------|
| `frontend/src/store/keepAwakeStore.js` | **Nuovo** |
| `frontend/src/components/common/KeepAwakeController.jsx` | **Nuovo** |
| `frontend/src/components/auth/AuthGuard.jsx` | **Modificato** — monta controller |
| `frontend/src/pages/Settings.jsx` | **Modificato** — sezione Schermo |
| `PROGRESS.md` | **Modificato** |

**Deploy:** ✅ Pages production `recipe-book-ap1.pages.dev` (bundle `index-M7EXZFpV.js`) — 2026-09-24

---

## Sessione 16 — 2026-09-24 — Sezioni ricetta (componenti) + import da siti che bloccano

### Segnalazione
1. Ricette come [Wedding cake Perugina](https://www.perugina.com/it/ricette/wedding-cake-cioccolato) dividono ingredienti e procedimento per **componente** (Pan di Spagna, Crema al burro al cioccolato, Bagna…): l’app deve mantenere questa struttura se presente.
2. Quel link non veniva importato.

### Diagnosi
- **Download:** Akamai risponde **403** allo user-agent `RecipeBookBot`. Con header da browser risponde 200 **da una VM**, ma **dalla rete Cloudflare è 403 in ogni caso** (verificato con Worker probe temporaneo). Anche Jina Reader è bloccato. **Wayback Machine** (`id_` = HTML originale) funziona anche da Cloudflare.
- **Dati sporchi nel JSON-LD Perugina:**
  - `recipeIngredient` è **una stringa unica** con intestazioni `Pan di spagna:\n\n\n\t300 g farina…`
  - `recipeInstructions` è un array di **frammenti spezzati sulle virgole** (`"…insieme al burro"`, `"lasciatelo raffreddare\n\tMontate…"`)
- Pipeline esistente perdeva qualsiasi campo extra: `improveStepsReadability`, `mergeListFragments`, `polishStepsWithGemini`, `normalizeRecipe`, `setStep` nel form.

### Soluzione
**Modello dati (retro-compatibile)** — campo opzionale `section` su ingredienti e passi; **salvato solo se valorizzato** → le ricette esistenti e i siti senza sezioni restano identici (nessuna chiave `section`).

**Download (Worker)** — `downloadRecipeHtml`:
1. header da browser (Chrome) → 2. vecchio UA bot → 3. **Wayback** `available` + `…/web/{ts}id_/{url}`
- pagine “muro anti-bot” con 200 (Access Denied / captcha) trattate come fallite
- se viene da Wayback: `fetchedVia: 'wayback'` + avviso nel form con la data dello snapshot
- se tutto fallisce: messaggio che suggerisce «Oppure da foto» / inserimento manuale

**Parsing sezioni** — nuovo `worker/src/lib/scrapers/sections.js`:
- stringa multi-riga con intestazioni `Header:` (ingredienti e passi)
- intestazioni come elementi dell’array (`"Per la crema:"`)
- `HowToSection.name` → `section`
- frammenti su virgole → ricuciti con `", "` se ≥30% iniziano in minuscolo
- un passo tipo `Setacciate a parte:\n• farina` **non** diventa sezione (serve riga vuota/indentata dopo l’header)

**Pipeline** — `readableSteps` conserva `section` e **non unisce mai frammenti di sezioni diverse**; `polishStepsWithGemini` salta la riscrittura AI se ci sono sezioni (userebbe una lista piatta); schema Gemini con `section` opzionale (testo, screenshot, foto, YouTube).

**UI**
- Scheda: sottotitoli per componente su Ingredienti e Preparazione; numerazione passi continua
- Form (Nuova / Modifica / Import): **+ Sezione**, titolo sezione modificabile, **+ Ingrediente / + Passo** nella sezione, «Togli titolo»; senza sezioni il form è identico a prima

### Verifiche
| Check | Esito |
|-------|-------|
| Parser su HTML reale Perugina | ✅ 5 componenti ingredienti (26 righe), 6 componenti procedimento, qualità OK senza Gemini |
| Regressioni: ricetta piatta, HowToSection, header in array, “Setacciate a parte:”, no merge cross-sezione | ✅ assert Node |
| Flusso completo con 403 simulato → Wayback + avviso; bloccato senza archivio → errore 502 chiaro | ✅ |
| GialloZafferano carbonara (diretto, nessuna chiave `section`) | ✅ invariato |
| **Scraper reale su rete Cloudflare** (probe temporaneo, poi eliminato) | ✅ via Wayback, sezioni corrette |
| `vite build` frontend | ✅ |

### File
| File | Azione |
|------|--------|
| `worker/src/lib/scrapers/sections.js` | **Nuovo** — parsing sezioni |
| `worker/src/lib/scrapers/jsonld.js` | **Modificato** — usa sections.js |
| `worker/src/lib/scrapers/readableSteps.js` | **Modificato** — section-aware |
| `worker/src/lib/scrapers/geminiExtract.js` | **Modificato** — schema + normalize + polish |
| `worker/src/lib/scrapers/index.js` | **Modificato** — download a cascata + Wayback |
| `worker/src/routes/recipes.js` | **Modificato** — `sectionField` in `normalizeRecipe` |
| `frontend/src/utils/recipeSections.js` | **Nuovo** — run/rinomina/inserisci |
| `frontend/src/utils/groupSteps.js` | **Modificato** — no merge cross-sezione |
| `frontend/src/components/recipe/RecipeDetailPane.jsx` | **Modificato** — visualizzazione per componente |
| `frontend/src/components/recipe/RecipeForm.jsx` | **Modificato** — editor sezioni |

### Todo / note
- [ ] Wayback può essere più vecchio della pagina live: l’avviso lo segnala
- [ ] Siti bloccati **senza** snapshot Wayback: resta l’import da foto (screenshot)
- [ ] Merge branch `cursor/desktop-recipe-form-and-split-view` → `main`

**Deploy:** ✅ Worker + Pages production — 2026-09-24

---

## Sessione 17 — 2026-09-24 — YouTube senza transcript: lo crea Gemini

### Segnalazione
Alcuni video YouTube non restituiscono il transcript. Richiesta: far sì che l’app lo generi (idea da un `PROGRESS.md` di un altro progetto — repo `en-writing-coach` privato, non accessibile da questa sessione: implementata la soluzione standard equivalente).

### Diagnosi
1. **Sottotitoli che esistono ma arrivano vuoti:** le tracce sono nella pagina (`captionTracks`), ma l’URL `timedtext` dal server risponde **200 con 0 byte** (YouTube ora richiede un PO token). L’app diceva “nessuna trascrizione” anche con sottotitoli presenti.
2. **Muro anti-bot per IP:** per molti video (es. “Fatto in Casa da Benedetta”) pagina e API interne (ANDROID, IOS, ANDROID_VR, MWEB, TVHTML5) rispondono `LOGIN_REQUIRED — Accedi per confermare di non essere un bot`: niente titolo, niente descrizione, niente sottotitoli → l’app si fermava con “YouTube non raggiungibile”.
3. **Gemini accetta URL YouTube pubblici** come `fileData`: il video lo scarica Google (non il nostro Worker), quindi il muro anti-bot non conta.

### Soluzione — cascata in `parseRecipeFromYoutube`
1. Trascrizione **incollata** dall’utente
2. Sottotitoli dalla **pagina web**
3. Sottotitoli dal client **ANDROID** innertube (`20.10.38`, URL scaricabili senza PO token) — funziona per molti video, anche da Cloudflare
4. **Gemini guarda e ascolta il video** (audio + testo a schermo) → ricetta JSON diretta
   - `mediaResolution: MEDIA_RESOLUTION_LOW` per stare nei limiti gratuiti
   - video > 45 min: analisi dei primi 45 min (`videoMetadata.endOffset`) con avviso
5. Sola **descrizione** del video
6. Altrimenti `YOUTUBE_TRANSCRIPT_REQUIRED` (il form mostra il campo trascrizione) con il motivo del fallimento IA

Metadati: pagina → Android → **oEmbed** (titolo/canale sempre disponibili). Video privato/rimosso (oEmbed 401/404) → errore chiaro `YOUTUBE_VIDEO_UNAVAILABLE`, senza sprecare chiamate Gemini. Il muro anti-bot (`LOGIN_REQUIRED`) **non** viene trattato come “video privato”.

UI: durante l’import YouTube compare «Se il video non ha sottotitoli l’IA lo guarda e lo ascolta: può servire fino a un minuto.»; avviso nel form: «Nessun sottotitolo: ricetta ricavata dall’IA guardando e ascoltando il video».

### Verifiche
| Check | Esito |
|-------|-------|
| Sottotitoli web vuoti → client Android (locale + **rete Cloudflare**) | ✅ testo completo |
| Formato XML 3 (`<p><s>…</s></p>`) | ✅ |
| Video bot-wall: metadati via oEmbed | ✅ |
| **Gemini video reale con chiavi di produzione** (versione Worker di prova **non deployata**, stessi secret) — “Torta di mele semplice” Benedetta | ✅ 53 s, 8 ingredienti con dosi, 15 passi, temperature forno |
| Rami con stub: video IA, trascrizione manuale, IA fallita → richiesta trascrizione, video non disponibile → nessuna chiamata Gemini | ✅ |
| Produzione: nuova versione al 100%, route di test assente (404) | ✅ |

### File
| File | Azione |
|------|--------|
| `worker/src/lib/youtube/transcript.js` | **Modificato** — Android innertube, oEmbed, XML 3, `transcriptSource` |
| `worker/src/lib/youtube/parseRecipe.js` | **Riscritto** — cascata + Gemini video |
| `worker/src/lib/geminiClient.js` | **Modificato** — opzione `generationConfig` extra |
| `frontend/src/pages/ImportRecipe.jsx` | **Modificato** — messaggio attesa analisi video |

### Todo / note
- [ ] Quota gratuita Gemini video: ~8 h di video al giorno; un video = 1 chiamata
- [ ] Il client Android può cambiare versione minima: se smette, aggiornare `ANDROID_CLIENT_VERSION` (Gemini resta comunque il fallback)
- [ ] La versione di prova `c717072d` del Worker resta nello storico versioni (non riceve traffico; la route di test richiede un token casuale mai pubblicato)

**Deploy:** ✅ Worker + Pages production — 2026-09-24

---

## Sessione 18 — 2026-10-06 — Sezioni dall’HTML (Tavolartegusto) + riordino trascinando

### Segnalazione
1. `https://www.tavolartegusto.it/ricetta/pancake-salati/`: l’import non individua le sezioni degli ingredienti («Impasto base pancake salati», «Per farcire»).
2. Poter spostare ingredienti in alto/in basso **trascinandoli**.

### Diagnosi
- Il JSON-LD del sito ha `recipeIngredient` **piatto** (14 righe, nessun titolo). I gruppi esistono solo nell’HTML: `<p class="li-subtitle">Per farcire:</p><ul><li>…</li></ul>`.
- Stesso schema su WP Recipe Maker (`<h4 class="wprm-recipe-group-name">…</h4><ul>`), es. RecipeTinEats: anche lì il JSON-LD è piatto.
- Primo tentativo (scansione “greedy” in ordine) **sbagliato** sulle Lasagne di Tavolartegusto: “50 gr di farina” (sfoglia) agganciava l’identica riga della besciamella e saltava tutto il ragù → serve un **allineamento globale** che rispetti l’ordine.

### Soluzione
**Worker** (`sections.js` → usato da `jsonld.js` solo se il JSON-LD non ha già sezioni):
1. `htmlListGroups(html)`: trova ogni “titolo breve seguito da `<ul>/<ol>`” (`p`, `h2–h6`, `strong`, `b`, `span`, `div`, `dt`); titolo ≤ 60 caratteri, ≤ 12 parole, non inizia con un numero; toglie “:” e parentesi finali; “Ingredienti” / “Ingredienti per 4 persone” = nessuna sezione.
2. `applyHtmlIngredientSections(ingredients, html)`: allinea ingredienti JSON-LD ↔ righe HTML con **LCS pesato** (punteggio = % parole dell’ingrediente presenti nella riga, soglia 0,6). Applica solo se **≥ 2 sezioni con nome** e **≥ 60 %** degli ingredienti abbinati; i non abbinati ereditano la sezione precedente. Altrimenti restituisce l’input invariato (nessuna chiave `section`).

**Frontend** (`RecipeForm.jsx` + nuovo `hooks/useDragReorder.js`):
- Maniglia ⋮⋮ a sinistra di ogni ingrediente (mobile e desktop) e di ogni passo.
- Pointer Events (mouse, touch, penna) con `touch-action: none` **solo sulla maniglia**: il resto della riga resta scorrevole/modificabile.
- La riga segue il dito; una **linea colorata** indica dove cadrà; scroll automatico vicino ai bordi (zone che coprono header sticky e barra azioni mobile).
- **Sezioni:** al confine tra due sezioni ci sono due posizioni distinte: sopra il titolo = fine della sezione precedente, sotto il titolo = inizio della successiva. L’elemento prende la sezione di dove viene lasciato.
- Tastiera: focus sulla maniglia + ↑/↓ (al confine prima cambia sezione, poi posizione); Esc annulla il trascinamento.

### Verifiche
| Check | Esito |
|-------|-------|
| Pancake salati (Tavolartegusto) | ✅ 7 × «Impasto base pancake salati» + 7 × «Per farcire» |
| Lasagne alla bolognese (Tavolartegusto) | ✅ Sfoglia all’uovo / Ragù alla bolognese / Besciamella / Per completare |
| RecipeTinEats Lasagna (WPRM) | ✅ Ragu Bolognese / Cheese Sauce / Lasagna |
| Perugina wedding cake (sezioni già nel JSON-LD) | ✅ invariata |
| GialloZafferano Carbonara, Tiramisù; Misya; ricettedellanonna (piatte) | ✅ nessuna `section` aggiunta |
| `moveItem` / `moveItemByStep` (unit) | ✅ |
| Browser reale (Chrome, pagina di prova locale con il form vero): trascinamento mouse desktop, touch mobile 390 px, cross-sezione nei due versi, frecce tastiera, digitazione dopo il drag, salvataggio con sezioni | ✅ |
| `npm run build` | ✅ |

### File
| File | Azione |
|------|--------|
| `worker/src/lib/scrapers/sections.js` | **Modificato** — `htmlListGroups`, `applyHtmlIngredientSections` |
| `worker/src/lib/scrapers/jsonld.js` | **Modificato** — applica i gruppi HTML agli ingredienti |
| `frontend/src/hooks/useDragReorder.js` | **Nuovo** — riordino pointer/touch/tastiera, section-aware |
| `frontend/src/utils/recipeSections.js` | **Modificato** — `moveItem`, `moveItemByStep` |
| `frontend/src/components/recipe/RecipeForm.jsx` | **Modificato** — `DragHandle`, `DropLine`, maniglie su ingredienti e passi |

### Fix follow-up (2026-10-07) — righe ingrediente lette male
Parser `parseIngredientLine` (`worker/src/lib/scrapers/_base.js`), usato da JSON-LD, euristico e Gemini:

| Riga sorgente | Prima | Ora |
|---------------|-------|-----|
| `5 – 6 pomodorini` | 5 · «– 6 pomodorini» | **"5-6"** · pomodorini |
| `2 cucchiaini abbondanti di lievito…` | nome «abbondanti di lievito…» | lievito… · nota «abbondanti» (anche rasi/colmi/scarsi) |
| `200 gr di farina '00` / `farina ‘0` | «farina '00» | farina 00 / farina 0 |
| `Savoiardi (circa 42 pezzi) 350 g` | 42 pezzi · «Savoiardi (circa» | 350 g · Savoiardi · nota «circa 42 pezzi» |
| `scorza di 1 limone`, `Uova 2 grandi` | «1 l · imone», «2 g · andi» (bug: unità senza confine di parola) | scorza di limone ×1 · Uova ×2 nota «grandi» |
| `Zucchine 2 medie (circa 400 g)` | 400 g · «Zucchine 2 medie (circa» | 2 · Zucchine · «medie; circa 400 g» |
| `1 kg / 2 lb beef`, `60g / 4 tbsp butter` | nome «/ 2 lb beef» | 1 kg · beef · nota «2 lb» |
| `1 1/2 cups (tightly packed) mozzarella (, shred)` | non letta | 1.5 cups · mozzarella · note |
| `200 burro` (Perugina scrive senza unità) | 200 · burro | **200 g** se la ricetta usa già grammi e l’ingrediente non è contabile (`inferMissingGrams`) |

- Nuove unità: bicchiere, tazza/tazzina, manciata, cup/cups, lbs.
- Note tra parentesi: gestione **bilanciata** (parentesi annidate, iniziali e finali; via la virgola WPRM “(, …)”).
- Intervalli salvati come testo `"5-6"` (già ammesso dal backend): **scalano** con le porzioni (`scaleIngredients.js` → `10-12`) e nel calcolo nutrizionale valgono la **media** (`nutrition/scale.js`).
- Verifica: 70 righe di confronto vecchio/nuovo — 32 cambiate, tutte in meglio, nessuna peggiorata; pagine Tavolartegusto, GialloZafferano, Perugina, RecipeTinEats ricontrollate (sezioni invariate).
- Limite: Tavolartegusto Lasagne ha nel JSON-LD la riga unita «2 uova intere grandi sale q.b.» (errore del sito): resta una riga sola.

### Todo / note
- [ ] I passi Tavolartegusto hanno `HowToStep.name` (“Come fare…”, “cottura…”): non usati come sezioni (un titolo per ogni singolo passo sarebbe rumore)
- [ ] Il parser euristico (siti senza JSON-LD) non usa ancora `htmlListGroups`

---

## Biblioteca codice critico (riuso in altri progetti)

> Snippet **stabili e battuti in produzione** su Recipe Book. Copia/adatta; non dipendono dal dominio “ricette” se non dove indicato.
> File sorgente completi restano nel repo — qui solo il cuore.

### 1) API client con JWT + base URL Worker (Vite)

`frontend/src/services/api.js`

```js
const WORKER_URL = (import.meta.env.VITE_WORKER_URL || '').replace(/\/$/, '')

function apiUrl(path) {
  if (!path.startsWith('/')) return `${WORKER_URL}/${path}`
  return `${WORKER_URL}${path}`
}

export async function apiFetch(path, options = {}) {
  const { jwt } = useAuthStore.getState() // o il tuo store
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}),
    ...options.headers
  }
  const res = await fetch(apiUrl(path), { ...options, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || data.message || `HTTP ${res.status}`)
  return data
}
```

**Prod build:**  
`VITE_WORKER_URL=https://….workers.dev VITE_APP_ENV=production npm run build`

**Deploy Pages (Global API Key, non Bearer token):**  
`CLOUDFLARE_EMAIL=… CLOUDFLARE_API_KEY=… npx wrangler pages deploy dist --project-name=… --branch=main`

---

### 2) RBAC: autore vs staff vs “condiviso con” (ownership invariata)

`worker/src/lib/rbac.js` — pattern generico “risorsa + sharedWithUserIds”

```js
export function sharedWithUserIds(resource) {
  const raw = resource?.metadata?.sharedWithUserIds ?? resource?.sharedWithUserIds
  if (!Array.isArray(raw)) return []
  return raw.map((id) => String(id || '').trim().replace(/^user-/, '')).filter(Boolean)
}

export function canViewResource(user, resource) {
  if (!resource) return false
  if (isStaff(user)) return true
  if (isAuthor(user, resource)) return true
  if (resource?.metadata?.isPrivate || resource?.isPrivate) return false
  return sharedWithUserIds(resource).includes(String(user.userId))
}

// Edit/delete: tipicamente SOLO autore o staff (i destinatari del share = sola lettura)
export function canEditResource(user, resource) {
  if (!resource) return false
  if (isStaff(user)) return true
  return isAuthor(user, resource)
}
```

**Regola prodotto:** `assignToUserId` = cambia ownership; `sharedWithUserIds` = solo view. Non mescolarli.

---

### 3) Indice inverso share (liste affidabili anche se l’index è stale)

`worker/src/routes/recipes.js` — file tipo `/…/resource-shares.json`: `{ [userId]: [resourceId, …] }`

```js
async function syncShareMapForResource(client, resourceId, userIds) {
  const map = await loadShareMap(client) // {} se manca
  const id = String(resourceId)
  const targets = new Set(normalizeIds(userIds))

  for (const [uid, list] of Object.entries(map)) {
    if (!Array.isArray(list)) { delete map[uid]; continue }
    const next = list.filter((rid) => rid !== id)
    if (next.length) map[uid] = next
    else delete map[uid]
  }
  for (const uid of targets) {
    const list = Array.isArray(map[uid]) ? [...map[uid]] : []
    if (!list.includes(id)) list.push(id)
    map[uid] = list
  }
  await saveShareMap(client, map)
  return map
}
```

In **GET lista**, unisci `sharedWithUserIds` dall’index **e** dalla share-map prima di filtrare con `canView*`.

Endpoint tipico: `PUT /api/resources/:id/share` body `{ userIds: string[] }` → aggiorna metadata + index + share-map.

---

### 4) UI staff: tab persona = proprie + ricevute in share

`frontend/src/pages/Recipes.jsx` — quando l’admin apre il tab di un altro utente

```js
function recipesForPerson(allRecipes, personUserId) {
  const pid = String(personUserId)
  const out = []
  const seen = new Set()
  for (const r of allRecipes || []) {
    if (!r?.id || seen.has(r.id)) continue
    const own = isOwnRecipe(r, pid)
    const sharedIn = isSharedWithViewer(r, pid) // in sharedWithUserIds, non autore
    if (!own && !sharedIn) continue
    seen.add(r.id)
    out.push(r)
  }
  // proprie prima, poi ricevute
  out.sort((a, b) => Number(isOwnRecipe(b, pid)) - Number(isOwnRecipe(a, pid)) /* + titolo */)
  return out
}
```

**Bug tipico evitato:** filtrare solo per `author === persona` → le risorse condivise restano invisibili nel tab altrui (anche se il destinatario le vede nel suo account).

Passa `perspectiveUserId` alla lista per i badge (“Condivisa da X” come li vedrebbe quella persona).

---

### 5) Schermo sempre acceso (Wake Lock) — device-local

**Store** `frontend/src/store/keepAwakeStore.js`:

```js
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useKeepAwakeStore = create(
  persist(
    (set) => ({
      enabled: false,
      setEnabled: (enabled) => set({ enabled: Boolean(enabled) })
    }),
    { name: 'app-keep-awake', partialize: (s) => ({ enabled: s.enabled }) }
  )
)
```

**Controller** (montare **una volta** nello shell autenticato):

```js
useEffect(() => {
  if (!enabled || !('wakeLock' in navigator)) {
    lockRef.current?.release().catch(() => {})
    lockRef.current = null
    return
  }
  let cancelled = false
  const acquire = async () => {
    if (cancelled || document.visibilityState !== 'visible') return
    try {
      const lock = await navigator.wakeLock.request('screen')
      if (cancelled) { lock.release().catch(() => {}); return }
      lockRef.current = lock
    } catch (e) { console.warn('[keepAwake]', e) }
  }
  acquire()
  const onVis = () => { if (document.visibilityState === 'visible') acquire() }
  document.addEventListener('visibilitychange', onVis)
  return () => {
    cancelled = true
    document.removeEventListener('visibilitychange', onVis)
    lockRef.current?.release().catch(() => {})
    lockRef.current = null
  }
}, [enabled])
```

**Note:** HTTPS obbligatorio; in background il lock si rilascia → ri-acquire su `visibilitychange`; preferenza **non** sincronizzare sul server (ogni device ha la sua).

---

### 6) Form desktop 2 colonne Ingredienti | Passi (Tailwind)

```jsx
{/* mobile: 1 col · lg+: 2 col */}
<div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
  <section>…ingredienti…</section>
  <section>…passi…</section>
</div>
```

Righe ingredienti desktop: **griglia esplicita** (evitare `display:contents` → nomi verticali):

```jsx
<div className="hidden md:grid grid-cols-[minmax(0,1fr)_5.5rem_6.5rem_2.75rem] gap-2.5 items-center">
  <input className="input-field min-w-0 !w-full" /* nome */ />
  <input /* qty */ />
  <input /* unità */ />
  <button type="button" /* rimuovi */ />
</div>
```

---

### 7) Download robusto da Worker: browser headers → bot UA → Wayback

`worker/src/lib/scrapers/index.js` — utile per qualsiasi scraper su Cloudflare (i CDN tipo Akamai/Incapsula bloccano spesso gli IP datacenter).

```js
const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'it-IT,it;q=0.9,en;q=0.8',
  'Sec-Fetch-Dest': 'document', 'Sec-Fetch-Mode': 'navigate', 'Sec-Fetch-Site': 'none',
  'Sec-Fetch-User': '?1', 'Upgrade-Insecure-Requests': '1'
}

const BLOCK_PAGE_RE =
  /(access denied|temporarily unavailable|attention required|are you a robot|captcha|request unsuccessful|incapsula incident|bot detection)/i

function looksBlockedHtml(html) {            // alcuni muri anti-bot rispondono 200
  if (!html) return true
  if (/application\/ld\+json/i.test(html)) return false
  return html.length < 80000 && BLOCK_PAGE_RE.test(html)
}

async function fetchFromWayback(url) {
  const avail = await fetch(`https://archive.org/wayback/available?url=${encodeURIComponent(url)}`)
  const snap = (await avail.json().catch(() => null))?.archived_snapshots?.closest
  if (!snap?.available || String(snap.status) !== '200') return null
  // `id_` = HTML originale senza toolbar Wayback
  const res = await fetch(`https://web.archive.org/web/${snap.timestamp}id_/${url}`, { redirect: 'follow' })
  if (!res.ok) return null
  const html = await res.text()
  return looksBlockedHtml(html) ? null : { html, timestamp: String(snap.timestamp) }
}

async function downloadHtml(url) {
  for (const headers of [BROWSER_HEADERS, BOT_HEADERS]) {
    try {
      const res = await fetch(url, { headers, redirect: 'follow' })
      if (res.ok) {
        const html = await res.text()
        if (!looksBlockedHtml(html)) return { html, via: 'direct' }
      }
    } catch { /* prova il prossimo */ }
  }
  const archived = await fetchFromWayback(url)
  if (archived) return { html: archived.html, via: 'wayback', archivedAt: archived.timestamp }
  throw Object.assign(new Error('Il sito blocca il download e non esiste una copia archiviata'), { status: 502 })
}
```

**Testare dalla rete Cloudflare (non dal PC):** gli header da browser possono funzionare in locale e fallire in produzione. Deploy di un Worker probe temporaneo → `curl` → `wrangler delete --name … --force`.

---

### 8) Sezioni / componenti (JSON-LD sporco → gruppi)

`worker/src/lib/scrapers/sections.js` — riconosce `Header:` senza confonderlo con `Setacciate a parte:` + elenco.

```js
function headerBody(trimmed) {
  if (!/[:：]$/.test(trimmed)) return null
  const body = trimmed.replace(/[:：]$/, '').trim()
  if (body.length < 2 || body.length > 60) return null
  if (body.split(/\s+/).length > 8) return null
  if (/^\d/.test(body)) return null
  return body
}

// Ingredienti: header se senza cifre o seguito da riga vuota/indentata.
// Passi: header SOLO se seguito da riga vuota/indentata.
function isHeaderLine(raw, nextRaw, mode) {
  if (/^[\t ]/.test(raw || '')) return false
  const body = headerBody(String(raw).trim())
  if (!body) return false
  const nextBreaks = nextRaw == null || !nextRaw.trim() || /^[\t ]/.test(nextRaw)
  return mode === 'ingredients' ? nextBreaks || !/\d/.test(body) : nextBreaks
}

export function splitSectionedText(text, { mode = 'ingredients', initialSection = '' } = {}) {
  const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n')
  const out = []
  let section = initialSection
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    if (!trimmed) continue
    if (isHeaderLine(lines[i], lines[i + 1], mode)) { section = cleanSectionName(trimmed); continue }
    out.push({ section, text: trimmed.replace(/^[-•*]\s+/, '') })
  }
  return out
}

// CMS che spezzano un testo sulle virgole in tanti elementi → ricucire
function joinInstructionFragments(items) {
  const nonEmpty = items.map(String).filter((s) => s.trim())
  const lower = nonEmpty.filter((s) => /^[a-zà-ÿ]/.test(s.trim())).length
  return nonEmpty.join(lower / nonEmpty.length >= 0.3 ? ', ' : '\n')
}

// Chiave presente solo se valorizzata → dati vecchi invariati
export function withSection(item, section) {
  const name = cleanSectionName(section)
  if (!name) { const { section: _drop, ...rest } = item; return rest }
  return { ...item, section: name }
}
```

Salvataggio (Worker):

```js
function sectionField(item) {
  const section = String(item?.section || '').replace(/\s+/g, ' ').trim().slice(0, 80)
  return section ? { section } : {}
}
// ingredients.map((i, idx) => ({ id, name, quantity, unit, notes, nutritionId, ...sectionField(i) }))
```

**Regola d’oro pipeline:** ogni trasformazione di liste (leggibilità, merge elenchi, rewrite AI) deve (a) **copiare** `section` e (b) **non unire** elementi con sezioni diverse. Il rewrite AI che restituisce una lista piatta va saltato se ci sono sezioni.

---

### 9) UI: lista piatta + “run” di sezione (React)

`frontend/src/utils/recipeSections.js` — niente struttura annidata: una sezione = elementi consecutivi con lo stesso nome. Semplice da salvare, ordinare e scalare.

```js
export const sectionOf = (item) => String(item?.section || '').trim()

export function groupBySection(items) {
  const groups = []
  ;(items || []).forEach((item, index) => {
    const section = sectionOf(item)
    const last = groups[groups.length - 1]
    if (last && last.section === section) last.entries.push({ item, index })
    else groups.push({ section, startIndex: index, entries: [{ item, index }] })
  })
  return groups
}

export const isRunStart = (items, i) => i === 0 || sectionOf(items[i]) !== sectionOf(items[i - 1])

export function runEndIndex(items, start) {
  const s = sectionOf(items[start]); let end = start
  while (end + 1 < items.length && sectionOf(items[end + 1]) === s) end += 1
  return end
}

export function renameRun(items, start, name) {        // '' = togli titolo
  const end = runEndIndex(items, start)
  return items.map((it, i) => (i < start || i > end ? it : name.trim() ? { ...it, section: name } : (({ section, ...r }) => r)(it)))
}

export function insertIntoRun(items, start, newItem) { // aggiunge in fondo alla sezione
  const end = runEndIndex(items, start)
  const next = [...items]
  next.splice(end + 1, 0, sectionOf(items[start]) ? { ...newItem, section: sectionOf(items[start]) } : newItem)
  return next
}
```

Render (scheda):

```jsx
{groupBySection(items).map((g) => (
  <div key={g.startIndex}>
    {g.section ? <h3 className="text-[13px] font-semibold uppercase tracking-wide text-primary/90">{g.section}</h3> : null}
    <ul>{g.entries.map(({ item }) => <li key={item.id}>{item.name}</li>)}</ul>
  </div>
))}
```

Form: header di sezione solo **all’inizio di ogni run** e solo se la lista ha almeno una sezione → senza sezioni l’editor resta identico. Attenzione agli update: `{ ...row, instruction }` (non `{ instruction }`, che cancella la sezione).

---

### 10) YouTube: sottotitoli robusti + Gemini che guarda il video

`worker/src/lib/youtube/transcript.js` + `parseRecipe.js` — riusabile per riassunti, note, quiz da video.

**a) Sottotitoli senza PO token (client Android innertube):**

```js
const ANDROID_CLIENT_VERSION = '20.10.38'
const ANDROID_UA = `com.google.android.youtube/${ANDROID_CLIENT_VERSION} (Linux; U; Android 11) gzip`

async function fetchAndroidPlayer(videoId) {
  const res = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': ANDROID_UA },
    body: JSON.stringify({
      context: { client: { clientName: 'ANDROID', clientVersion: ANDROID_CLIENT_VERSION, androidSdkVersion: 30, hl: 'it', gl: 'IT' } },
      videoId
    })
  })
  return res.ok ? res.json().catch(() => null) : null
}
// tracks = player.captions.playerCaptionsTracklistRenderer.captionTracks
// testo: fetch(track.baseUrl + '&fmt=json3', { headers: { 'User-Agent': ANDROID_UA } }) → events[].segs[].utf8
```

Nota: se `playabilityStatus.status === 'LOGIN_REQUIRED'` con motivo “non sei un bot” è un **muro per IP**, non un video privato.

**b) Metadati sempre disponibili (oEmbed):**

```js
const r = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`)
// 200 → { title, author_name } · 401/404 → video privato/rimosso (non chiamare Gemini)
```

**c) Gemini guarda il video (crea lui la “trascrizione”):**

```js
const videoPart = { fileData: { fileUri: `https://www.youtube.com/watch?v=${videoId}` } }
if (lengthSeconds > 45 * 60) {
  videoPart.videoMetadata = { startOffset: '0s', endOffset: `${45 * 60}s` }  // clip video lunghi
}

const body = {
  contents: [{ role: 'user', parts: [videoPart, { text: 'Guarda e ascolta il video (audio + testo a schermo)… restituisci SOLO JSON {…}' }] }],
  generationConfig: {
    temperature: 0.15,
    responseMimeType: 'application/json',
    mediaResolution: 'MEDIA_RESOLUTION_LOW'   // ~3x meno token: resta nei limiti free tier
  }
}
await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
})
```

- Solo video **pubblici**; free tier ≈ 8 h di video/giorno; ~50 s per un video di 10 min
- Il video lo scarica Google → funziona anche quando il tuo server è bloccato da YouTube
- Ordine consigliato: testo incollato → sottotitoli (web, Android) → **video Gemini** → descrizione → chiedi testo all’utente

**d) Testare con i secret di produzione senza toccare la produzione (Cloudflare):**

```bash
# copia del worker + route di debug protetta da token casuale
npx wrangler versions upload --message "probe (non deployato)"
# → "Version Preview URL: https://<id>-<worker>.<sub>.workers.dev"  (stessi secret, 0% traffico)
curl "https://<id>-<worker>.<sub>.workers.dev/__probe?token=…"
```

---

### 11) Checklist riuso rapido

| Pattern | Dove | Portabile? |
|---------|------|------------|
| `apiFetch` + `VITE_WORKER_URL` | ogni SPA→Worker | sì |
| RBAC author/staff/share | qualsiasi multi-user vault | sì |
| Reverse share map | Dropbox/S3/KV JSON | sì |
| Tab “vista persona” = own+sharedIn | admin dashboard | sì |
| Wake Lock + zustand persist | PWA cucina / kiosk / lettura | sì |
| Grid form 2 col + griglia riga | form lunghi desktop | sì |
| Download browser → bot → Wayback | scraper su Workers / serverless | sì |
| Probe Worker temporaneo per testare egress | debug blocchi CDN | sì (Cloudflare) |
| Sezioni come “run” in lista piatta | ricette, checklist, capitoli, preventivi | sì |
| Sottotitoli YouTube via client Android + oEmbed | qualsiasi app che legge video | sì |
| Gemini `fileData` con URL YouTube (low res + clip) | riassunti/estrazione da video | sì |
| `wrangler versions upload` per test con secret reali | debug prod senza deploy | sì (Cloudflare) |
| Campo opzionale salvato solo se valorizzato | evoluzioni schema senza migrazione | sì |
| Wrangler Pages con Global API Key | `EMAIL`+`API_KEY`, non `API_TOKEN` Bearer | sì (Cloudflare) |
| Gruppi HTML “titolo + lista” allineati con LCS | scraper con JSON-LD piatto | sì |
| Drag & drop pointer events senza librerie | liste riordinabili mobile+desktop | sì |

---

### 12) Gruppi HTML → sezioni su lista JSON-LD piatta (allineamento LCS)

`worker/src/lib/scrapers/sections.js` — perché non “greedy”: righe identiche in gruppi diversi (“50 g farina”, “sale”) farebbero saltare interi gruppi.

```js
// 1) "titolo breve" seguito da <ul>/<ol>  →  [{ section, items[] }]
const re =
  /<(p|h[2-6]|strong|b|span|div|dt)\b[^>]*>((?:(?!<\/?(?:ul|ol|p|div|h[1-6]|li|table)\b)[\s\S]){1,400}?)<\/\1>\s*(?:<br\s*\/?>\s*|<\/(?:strong|b|span|p|div)>\s*)*<(ul|ol)\b[^>]*>([\s\S]*?)<\/\3>/gi

// 2) token per il confronto (minuscolo, senza accenti, senza stopword)
const matchTokens = (t) => normalize(t).split(' ')
  .filter((w) => w.length >= 2 && !STOPWORDS.has(w))
const matchScore = (a, b) => { const s = new Set(b); return a.filter((t) => s.has(t)).length / a.length }

// 3) LCS pesato: massimizza la somma dei punteggi mantenendo l'ordine
const score = (i, j) => { const s = matchScore(ingTokens[i], flat[j].tokens); return s >= 0.6 ? s : 0 }
const dp = Array.from({ length: n + 1 }, () => new Float64Array(m + 1))
for (let i = 1; i <= n; i++)
  for (let j = 1; j <= m; j++) {
    const s = score(i - 1, j - 1)
    dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1], s ? dp[i - 1][j - 1] + s : 0)
  }
const assigned = new Array(n).fill(null)
for (let i = n, j = m; i > 0 && j > 0; ) {
  const s = score(i - 1, j - 1)
  if (s && dp[i][j] === dp[i - 1][j - 1] + s) { assigned[--i] = flat[--j].section }
  else if (dp[i][j] === dp[i - 1][j]) i--
  else j--
}
// 4) applica solo se affidabile, altrimenti lascia l'input com'è
if (new Set(assigned.filter(Boolean)).size < 2 || matchedRatio < 0.6) return list
```

### 13) Riordino trascinando (Pointer Events, touch + mouse + tastiera, senza librerie)

`frontend/src/hooks/useDragReorder.js` + `utils/recipeSections.js`

```js
// Slot di rilascio in coordinate pagina: "prima della riga i" + "dopo la riga i" a fine run,
// così sopra/sotto un titolo di sezione sono due posizioni diverse.
function buildSlots(items, rects) {
  const slots = []
  items.forEach((item, i) => {
    const r = rects[i], section = sectionOf(item)
    slots.push({ insertAt: i, section, y: r.top, row: i, edge: 'before' })
    if (i === items.length - 1 || sectionOf(items[i + 1]) !== section)
      slots.push({ insertAt: i + 1, section, y: r.bottom, row: i, edge: 'after' })
  })
  return slots
}

// pointerdown sulla maniglia (style touch-action:none) → setPointerCapture + snapshot rect
// pointermove → dy = (clientY + scrollY) - startPageY ; slot = il più vicino a (startCenter + dy)
// requestAnimationFrame: scroll automatico vicino ai bordi, ricalcolo dy
// pointerup → onChange(moveItem(items, from, slot.insertAt, slot.section))

export function moveItem(items, from, insertAt, section) {
  const at = insertAt > from ? insertAt - 1 : insertAt
  if (at === from && sectionOf(items[from]) === String(section || '').trim()) return items
  const next = [...items]
  const [item] = next.splice(from, 1)
  next.splice(at, 0, applySection(item, section)) // section vuota → chiave rimossa
  return next
}
```

Uso nel form:

```jsx
const drag = useDragReorder(form.ingredients, (next) => update({ ingredients: next }))
<div ref={drag.rowRef(idx)} style={drag.rowStyle(idx)} className="relative">
  <DropLine edge={drag.indicator(idx)} />        {/* absolute: non sposta il layout misurato */}
  <DragHandle {...drag.handleProps(idx)} label={`Sposta ingrediente ${idx + 1}`} />
  …
</div>
```

Trappole evitate: la linea va in `position:absolute` (un elemento in flusso cambierebbe le misure durante il drag; dentro `space-y-*` anche il margine); z-index della linea > riga trascinata; con due layout (mobile/desktop) nascosti via CSS il focus da tastiera va alla maniglia **visibile** (`offsetParent !== null`).


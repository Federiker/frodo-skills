# Working in Italian

For when the owner works in Italian (SKILL.md, "The language"). Everything the
owner reads is then in Italian: questions, their headers, options and
descriptions, the plan, the preview (`"language": "it"`), what is said while
working, and the report. Not a translated English: write it in Italian, in the
second person singular (*tu*), short and concrete, typographic apostrophes
(`l’idea`), accents on capitals (`È`), no capital letter on every word of a
title. Say *sito*, *pagina*, *caratteri* (the fonts), *colori*, *anteprima*,
*tema chiaro* and *tema scuro*, *indirizzo* (the URL), *privacy*; leave *blog*,
*cookie*, *host*, *menu*, *home* as they are. The recommended option ends with
"(Consigliato)" or "(Consigliata)", to agree with it.

What stays in English: the code, the project's documents, its commits and its
`.claude` skills. Say so once, with question 18. The owner's answers are recorded
in docs/development.md in English.

## The questions' wording

The numbers are `questions.md`'s; what each sets, and which to skip, is there.
The headers fit the tool's twelve characters. Write the options for the subject.

| | Header | Question |
| --- | --- | --- |
| mise | `mise` | Per questo progetto serve mise, che installa le versioni giuste di Bun, Node e degli altri strumenti. Non lo trovo su questo computer: lo installo con `<command>`? — *Sì, installalo (Consigliato)* · *Lo installo io* · *No* |
| subject | (chat) | Di che cosa parlerà il sito? Bastano una o due frasi. |
| 1 | `Nome` | Come si chiama il sito? |
| 2 | `Scopo` | Che cosa deve poter fare chi lo visita? |
| 3 | `Pubblico` | Per chi è, e che cosa sa già dell’argomento? |
| 4 | `Tipo di sito` | Che sito è, soprattutto? — *una pagina sola* · *poche pagine* · *un blog o una rivista* · *una guida* · *un portfolio o un catalogo* |
| 5 | `Pagine` | Quali pagine vuoi, oltre a Home, Privacy e Crediti? |
| 6 | `Home` | Che cosa deve esserci nella pagina iniziale? |
| 7 | `Azione` | Dove deve portare il pulsante principale? |
| 8 | `Materiale` | Che cosa hai già: testi, dati, foto, un logo? |
| 9 | `Direzione` | Quale idea preferisci per l’aspetto del sito? |
| 10 | `Colori` | Quali colori? |
| 11 | `Tema` | Chiaro, scuro o tutti e due? — *tutti e due, come il sistema di chi visita (Consigliato)* · *tutti e due, con un pulsante* · *solo chiaro* · *solo scuro* |
| 12 | `Caratteri` | Quali caratteri? |
| preview | `Anteprima` | Vuoi vedere le proposte in anteprima, nel browser, prima di scegliere? — *Sì, con un’anteprima (Consigliato)* · *Bastano le descrizioni* · *Scegli tu* |
| choice | `Proposta` | Quale proposta sviluppo? |
| 13 | `Forma` | Che forme preferisci, e quanto movimento? |
| 14 | `Immagini` | Da dove vengono le immagini? |
| 15 | `Logo` | Hai un logo? |
| 16 | `Tono` | Con che voce parla il sito? |
| 17 | `Lingue` | In quali lingue è il sito? |
| 18 | `Inglese` | Il codice e i documenti del progetto sono in inglese: britannico o americano? |
| 19 | `Licenza` | Con quale licenza, e a nome di chi? |
| 20 | `Contatti` | Come ti si può contattare dal sito? Qualunque indirizzo metti qui sarà pubblico. |
| 21 | `Indirizzo` | Hai già un dominio? |
| 22 | `Hosting` | Dove sarà ospitato? |
| 23 | `Statistiche` | Vuoi contare le visite? |
| 24 | `Strumenti` | Quali strumenti aggiungo al progetto? (GitHub, LFS, pm2) |
| plan | `Procedo?` | Procedo con questo piano? — *Sì, e alla fine fai il commit (Consigliato)* · *Sì, senza commit* · *Cambia qualcosa* |
| live | `Anteprima` | La pagina iniziale è pronta: vuoi vederla nel browser prima che faccia le altre? — *Sì, mostramela (Consigliato)* · *Vai avanti* |
| verdict | `Giudizio` | Com’è? — *Va bene, continua* · *Qualche modifica* · *Un’altra direzione* |

## The site in Italian

Recommend Italian as the site's default language, alone, with "Italiano e
inglese" second: ask, do not assume. For a site whose default language it is:

- `"locale": "it"` (or `it-CH`), `"language": "Italiano"`. The renderer then gives
  the template's own texts (menu, 404, privacy, credits…) in Italian, and leaves
  the site's text out of typos. Read them once against the site's voice: they
  say *tu* to the visitor, and *Chi siamo* where one person may want *Chi sono*.
- `title`, `description` and `copyright` take `’ “ ”`, never `'` or `"`.
- **Addresses** are the template's English words (`/about/`, `/contact/`, `/guide/`,
  `/faq/`, `/credits/`). For a site in Italian only, offer Italian ones (`/chi-siamo/`,
  `/contatti/`, `/guida/`, `/domande/`, `/crediti/`): rename the page's file or folder in
  `src/pages/[...locale]/`, then change every occurrence of the old path in
  `src/` (`src/site.ts`, the page's `path`, its links, and for the guide
  `src/layouts/GuideLayout.astro` and `src/lib/guides.ts`). `mise run site:check` finds
  a link left behind. With other languages as well, keep the shared ones.
- With `github`, GitHub's own texts stay in English.

As a second language: copy the texts from
`templates/italian/src/strings/%%locale%%/` (without the `@@` lines) into
`src/strings/it/`, then translate the rest, as for any language.

Italian prose for the site: no *Scopri*, *Esplora*, *Benvenuti nel mondo di*,
*a 360 gradi*, *unico nel suo genere*; no calques (*realizzare*, *supportare*,
*esperienza* for everything); dates as `3 febbraio 2027`; numbers with a comma and
no point under ten thousand; `«»` or `“”`, one of the two throughout.

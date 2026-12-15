# Pagina Generale Siti — versione moderna (AGGIORNATA)

## Struttura del progetto

```
index.html                  pagina iniziale (contenitore di tutti i siti)
data/
  index.json                indice delle categorie (key + file)
  components/               un file JSON per ogni categoria
    Animali.json
    Olimpiadi.json
    Animazioni.json
    Motori.json
    Astronomia.json
    Bici.json
    Borsa.json
    Calendario.json
    Calcio.json
    Giochi.json
    Info_Paesi_Stati.json
    Matematica.json
    Natale.json
    Opzioni_Con_Le_Frasi.json
    Pasqua.json
    Password.json
    Pokemon.json
    Random.json
    Salute.json
    Storia.json
    Temperatura.json
    Mappe.json
    Utilita.json
css/                        stili a componenti
  tokens.css                colori, font e misure (tema chiaro e scuro)
  base.css                  reset, bottoni, utilità
  preloader.css  header.css  hero.css  catalog.css  contact.css  footer.css
js/                         moduli JavaScript, uno per funzionalità
  main.js                   avvio
  data.js                   caricamento e ordinamento di data/index.json + un file per categoria
  catalog.js                chip, griglia categorie, progetti, preferiti, recenti
  search.js                 ricerca globale e scorciatoie da tastiera
  hero.js                   statistiche, categorie più grandi
  header.js                 header, menu mobile, link attivo, torna su
  theme.js                  tema chiaro/scuro (segue il sistema)
  preloader.js              preloader breve
  storage.js                preferiti e recenti salvati nel browser
  utils.js                  funzioni condivise
Icons/                      logo chiaro/scuro e avatar
Site/                       tutti i siti (non modificati)
```

## Funzionalità

- **Ricerca globale** su tutti i progetti (ignora accenti e maiuscole), con evidenziazione delle parole trovate. Tasto `/` o `Ctrl+K` per cercare, `Invio` apre il primo risultato, `Esc` svuota.
- **Chip delle categorie** fissi in alto durante lo scroll, con conteggio dei progetti.
- **Preferiti** (stella su ogni progetto) e **aperti di recente**, salvati nel browser.
- **Copia link** di ogni progetto e badge _cartella Site_ / _esterno_.
- **Filtro Cartella Site / Esterni** per vedere dove si trova ogni sito.
- **Preferiti per categoria**: solo le categorie con preferiti, con nomi e ricerca.
- **Filtri nell'indirizzo** (`?cat=Giochi&q=tris`): puoi condividere una categoria o una ricerca.
- **Tema chiaro/scuro** con logo che cambia di conseguenza.
- Responsive da 320px in su, accessibile da tastiera, rispetta "riduci animazioni".

## Aggiungere un progetto

1. Apri il file della categoria in `data/components/` (es. `Giochi.json`).
2. Aggiungi `{ "name": "...", "link": "..." }` nell'array `projects`.
3. Se la categoria è nuova:
   - crea `data/components/NuovaCategoria.json` con `key`, `name`, `icon`, `projects`;
   - aggiungi `{ "key": "NuovaCategoria", "file": "NuovaCategoria.json" }` in `data/index.json`.

> **Nota importante:** la pagina carica i JSON con `fetch`, quindi in locale va aperta con un server (es. Live Server di VS Code), non con doppio clic. **Non esiste più** `data/categories.json`: è stato sostituito da `data/index.json` + la cartella `data/components/`.

---

## Cosa è cambiato rispetto a prima

| Prima                                                                | Ora                                                                                                              |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `data/categories.json` (unico file)                                  | `data/index.json` (indice) + `data/components/<Cat>.json` (un file per categoria)                                |
| `js/data.js` faceva 1 `fetch`                                        | `js/data.js` fa 1 `fetch` per l'indice + 1 per categoria (in parallelo)                                          |
| Per aggiungere un progetto: apri `categories.json`                   | Per aggiungere un progetto: apri `data/components/<Categoria>.json`                                              |
| Per aggiungere una categoria: aggiungi una voce in `categories.json` | Per aggiungere una categoria: crea `<Categoria>.json` in `data/components/` + aggiungi voce in `data/index.json` |

**`catalog.js`, `search.js`, `hero.js`, `header.js`, `theme.js`, `preloader.js`, `storage.js`, `utils.js` non cambiano.**

---

### Guida Utente - Pagina Generale Siti di Nico Maker

## Indice dei Contenuti

1. [Introduzione](#introduzione)
2. [Navigazione del Sito](#navigazione-del-sito)
3. [Header e Menu](#header-e-menu)
4. [Menu Mobile](#menu-mobile)
5. [Sezione Home](#sezione-home)
6. [Esplorazione delle Categorie](#esplorazione-delle-categorie)
7. [Ricerca Categorie](#ricerca-categorie)
8. [Barra di Navigazione Categorie](#barra-di-navigazione-categorie)
9. [Griglia Categorie](#griglia-categorie)
10. [Visualizzazione Progetti](#visualizzazione-progetti)
11. [Ricerca Progetti](#ricerca-progetti)
12. [Accesso ai Progetti](#accesso-ai-progetti)
13. [Sezione Contatti](#sezione-contatti)
14. [Metodi di Contatto](#metodi-di-contatto)
15. [Link Social](#link-social)
16. [Funzionalità Speciali](#funzionalità-speciali)
17. [Preloader Animato](#preloader-animato)
18. [Cursore Personalizzato](#cursore-personalizzato)
19. [Categorie di Progetti](#categorie-di-progetti)
20. [Elenco Completo dei Siti](#elenco-completo-dei-siti)
21. [Compatibilità e Responsive Design](#compatibilità-e-responsive-design)
22. [Risoluzione Problemi](#risoluzione-problemi)
23. [Link Utili](#link-utili)

---

## Introduzione

Benvenuto nella **Pagina Generale Siti** di Nico Maker, un portfolio interattivo che raccoglie e organizza numerosi progetti web sviluppati nel corso del tempo. Questa guida ti aiuterà a navigare facilmente tra tutte le funzionalità del sito e a scoprire i vari progetti disponibili.

Il sito è stato progettato con un'interfaccia moderna e intuitiva, che permette di:

- Esplorare progetti organizzati per categorie tematiche
- Cercare rapidamente categorie o progetti specifici
- Visualizzare dettagli e accedere direttamente ai progetti
- Contattare lo sviluppatore attraverso vari canali

> **Nota tecnica:** i dati dei progetti sono organizzati in **un file JSON per ogni categoria** dentro `data/components/`, con un indice `data/index.json`. Questo rende più facile aggiungere o modificare una categoria senza toccare tutte le altre.

---

## Navigazione del Sito

### Header e Menu

La barra di navigazione principale è sempre visibile nella parte superiore dello schermo e contiene:

- **Logo e Nome**: Cliccando sul logo o sul nome "Nico Maker" si attiva un preloader animato che riporta alla home page
- **Menu di Navigazione**: Contiene i link alle principali sezioni del sito:

- **Home**: La pagina principale con l'introduzione
- **Categorie**: La sezione con tutte le categorie di progetti
- **Contatti**: Informazioni per contattare lo sviluppatore

### Menu Mobile

Su dispositivi mobili o schermi di dimensioni ridotte, il menu principale viene sostituito da un menu hamburger:

1. Clicca sull'icona del menu ☰ nell'angolo in alto a destra
2. Si aprirà un pannello laterale con:

3. Avatar e nome dello sviluppatore
4. Pulsante per cambiare tema
5. Link alle sezioni principali del sito

Per chiudere il menu mobile, clicca sull'icona X o in qualsiasi punto al di fuori del menu.

---

## Sezione Home

La sezione Home è la prima che visualizzerai all'apertura del sito:

Questa sezione contiene:

- **Titolo e Sottotitolo**: Presentazione del portfolio
- **Pulsanti di Azione**:

- "Esplora Progetti": Ti porta direttamente alla sezione Categorie
- "Contattami": Ti porta alla sezione Contatti

- **Immagine Profilo**: Avatar dello sviluppatore con effetti animati
- **Icone Fluttuanti**: Rappresentano le tecnologie utilizzate (HTML, CSS, JavaScript, React)
- **Freccia di Scorrimento**: Cliccando sulla freccia in basso, verrai portato alla sezione Categorie

---

## Esplorazione delle Categorie

La sezione Categorie è il cuore del sito, dove puoi esplorare tutti i progetti organizzati per tema.

### Ricerca Categorie

Nella parte superiore della sezione trovi una barra di ricerca:

- Digita qualsiasi termine per filtrare le categorie in tempo reale
- La ricerca è case-insensitive (non distingue tra maiuscole e minuscole)
- Se nessuna categoria corrisponde alla ricerca, verrà mostrato un messaggio "Nessuna categoria trovata"

### Barra di Navigazione Categorie

Sotto la barra di ricerca si trova una barra di navigazione orizzontale con tutte le categorie:

- Clicca su una categoria per visualizzare immediatamente i progetti correlati
- Puoi scorrere orizzontalmente la barra se ci sono troppe categorie per essere visualizzate contemporaneamente
- La categoria attiva viene evidenziata con un colore di sfondo diverso

### Griglia Categorie

La parte principale della sezione mostra una griglia di card, una per ogni categoria:

Ogni card categoria contiene:

- **Icona**: Rappresentativa della categoria (es. 🎮 per Giochi, 🧮 per Matematica)
- **Nome**: Il nome della categoria
- **Contatore**: Il numero di progetti presenti nella categoria

Cliccando su una card categoria, verrai portato alla visualizzazione dei progetti relativi.

Nella parte inferiore della sezione trovi anche dei contatori che mostrano:

- Il numero totale di categorie
- Il numero totale di progetti nel sito

---

## Visualizzazione Progetti

Quando selezioni una categoria, il sito passa alla visualizzazione dei progetti:

Questa sezione include:

- **Titolo della Categoria**: Mostra la categoria attualmente selezionata
- **Pulsante "Torna alle categorie"**: Ti permette di tornare alla visualizzazione delle categorie
- **Barra di Ricerca Progetti**: Filtra i progetti all'interno della categoria selezionata
- **Griglia Progetti**: Mostra tutti i progetti della categoria

### Ricerca Progetti

La barra di ricerca progetti funziona in modo simile a quella delle categorie:

- Filtra in tempo reale mentre digiti
- Mostra solo i progetti che corrispondono al termine di ricerca
- Se nessun progetto corrisponde, viene mostrato un messaggio "Nessun progetto trovato"

### Accesso ai Progetti

Ogni card progetto contiene:

- **Nome del Progetto**: Il titolo del progetto
- **Pulsante "Visita Progetto"**: Apre il progetto in una nuova scheda del browser

L'intera card è cliccabile e ti porterà direttamente al progetto.

---

## Sezione Contatti

La sezione Contatti ti permette di metterti in comunicazione con lo sviluppatore:

### Metodi di Contatto

Sono disponibili tre metodi principali di contatto, ciascuno con un pulsante di azione rapida:

1. **Email**:

- Indirizzo: [Nicola.marano02@gmail.com](mailto:Nicola.marano02@gmail.com)
- Pulsante "Invia Email": Apre il client di posta predefinito con l'indirizzo già compilato

2. **Telefono**:

- Numero: [+39 333 702 4320](tel:+393337024320)
- Pulsante "Chiama": Avvia una chiamata (su dispositivi mobili) o mostra il numero

3. **WhatsApp**:

- Pulsante "Apri Chat": [Apri chat WhatsApp](https://wa.me/393337024320?text=Ciao%2C%20vorrei%20avere%20maggiori%20informazioni.)

### Link Social

Nella parte inferiore della sezione contatti trovi i link ai profili social e risorse esterne:

- **GitHub Profile**: Profilo GitHub dello sviluppatore
- **GitHub Repository**: Repository del codice sorgente di questo sito
- **Sito Principale**: Link al sito principale dello sviluppatore
- **QR Code**: Codice QR per accedere rapidamente al sito

---

## Funzionalità Speciali

### Preloader Animato

All'apertura del sito e quando clicchi sul logo nell'header, viene mostrato un preloader animato:

Il preloader include:

- Avatar dello sviluppatore con animazione di ingresso
- Logo con rotazione
- Titolo del sito con effetto di scorrimento
- Barra di caricamento animata

### Cursore Personalizzato

Su dispositivi desktop, il sito utilizza un cursore personalizzato composto da:

- Un punto centrale colorato
- Un cerchio più grande che segue il movimento del mouse

Questo cursore si adatta quando passi sopra elementi cliccabili o durante il clic.

---

## Categorie di Progetti

Il portfolio include numerose categorie di progetti, ciascuna con la propria icona distintiva:

| Categoria            | Icona | Descrizione                                              |
| -------------------- | ----- | -------------------------------------------------------- |
| Astronomia           | 🌌    | Progetti dedicati allo spazio e all'osservazione celeste |
| Animali              | 🐶    | Applicazioni per l'interazione di dati di animali        |
| Animazioni           | 🎉    | Animazioni carine                                        |
| Bici                 | 🚲    | Progetti relativi al ciclismo                            |
| Borsa                | 📈    | Strumenti finanziari e di borsa                          |
| Calendario           | 📅    | Applicazioni per la gestione del tempo                   |
| Calcio               | ⚽    | Progetti sportivi legati al calcio                       |
| Giochi               | 🎮    | Applicazioni ludiche interattive                         |
| Info Paesi/Stati     | 🌍    | Informazioni geografiche su paesi e stati                |
| Matematica           | 🧮    | Strumenti di calcolo e applicazioni matematiche          |
| Mappe                | 🗺️    | Applicazioni per la visualizzazione di mappe e dati      |
| Motori               | 🏁    | Progetti e strumenti legati al mondo dei motori          |
| Natale               | 🎄    | Progetti a tema natalizio                                |
| Olimpiadi            | 🏆    | Applicazioni per le olimpiadi                            |
| Opzioni con le Frasi | 💬    | Strumenti per la manipolazione del testo                 |
| Pasqua               | 🐰    | Progetti a tema pasquale                                 |
| Password             | 🔑    | Strumenti per la sicurezza delle password                |
| Pokemon              | 🐉    | Applicazioni sui Pokemon                                 |
| Random               | 🎲    | Generatori casuali di vario tipo                         |
| Salute               | ❤️    | Calcolatori per il benessere e la salute                 |
| Storia               | 📜    | Progetti e applicazioni su eventi e personaggi storici   |
| Temperatura          | 🌡️    | Convertitori e strumenti legati alla temperatura         |
| Utilita'             | 🛠️    | Strumenti utili e di utilizzo generale                   |

## Elenco Completo dei Siti

Per visualizzare l'elenco completo e dettagliato di tutti i siti disponibili, con i relativi codici e link diretti, consulta il file:

**[Visualizza le Categorie dei Siti con i vari codici](Site/Readme.md)**

Questo documento contiene tutti i progetti organizzati per categoria, con link diretti a ciascun progetto e al relativo codice sorgente.

---

## Compatibilità e Responsive Design

Il sito è completamente responsive e si adatta automaticamente a diverse dimensioni di schermo:

### Desktop (>992px)

- Visualizzazione completa con sidebar espansa
- Cursore personalizzato
- Griglia categorie a 4 colonne
- Menu di navigazione orizzontale

### Tablet (768px-992px)

- Layout adattivo con elementi ridimensionati
- Griglia categorie a 3 colonne
- Menu di navigazione orizzontale o menu hamburger

### Smartphone (<768px)

- Menu hamburger per la navigazione
- Griglia categorie a 1-2 colonne
- Elementi impilati verticalmente
- Interfaccia ottimizzata per il touch

Il sito funziona correttamente sui principali browser:

- Chrome
- Firefox
- Safari
- Edge

---

## Risoluzione Problemi

### Problemi Comuni e Soluzioni

| Problema                                       | Possibile Causa                                                                              | Soluzione                                                                                                                                               |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Il preloader rimane visibile                   | Errore di caricamento JavaScript                                                             | Ricarica la pagina (F5 o Ctrl+R)                                                                                                                        |
| I progetti non si aprono                       | Connessione internet instabile                                                               | Verifica la tua connessione e riprova                                                                                                                   |
| La ricerca non mostra risultati                | Termine di ricerca troppo specifico                                                          | Prova con termini più generici                                                                                                                          |
| Menu mobile non si chiude                      | Conflitto JavaScript                                                                         | Ricarica la pagina e riprova                                                                                                                            |
| Immagini non caricate                          | Problemi di cache o connessione                                                              | Svuota la cache del browser o ricarica la pagina                                                                                                        |
| **Categorie vuote o progetti mancanti**        | **File JSON di categoria mancante o non elencato in `index.json`**                           | **Controlla che il file esista in `data/components/` e che sia elencato in `data/index.json`**                                                          |
| **Errore 404 su `data/index.json`**            | **Il file indice non è in `data/`**                                                          | **Sposta `index.json` in `data/index.json`**                                                                                                            |
| **Errore 404 su `data/components/<Cat>.json`** | **Cartella sbagliata (`data/categories/` invece di `data/components/`) o nome file diverso** | **Rinomina la cartella in `data/components/` e verifica che il nome del file corrisponda a quello in `data/index.json` (maiuscole/minuscole comprese)** |
| **Errore 404 su `Utilita.json`**               | **Il file si chiama `Utilità.json` (con accento)**                                           | **Rinomina in `Utilita.json` (senza accento) e aggiorna `data/index.json`**                                                                             |

### Ottimizzazione dell'Esperienza

Per un'esperienza ottimale:

- Utilizza un browser aggiornato
- Abilita JavaScript
- Mantieni una connessione internet stabile
- Su dispositivi mobili, ruota lo schermo in orizzontale per una migliore visualizzazione della griglia progetti

---

## Link Utili

### Accesso al Sito

Puoi accedere al sito attraverso uno dei seguenti link:

- [Pagina Generale Siti (Link Principale)](https://paginageneralesiti.netlify.app/)
- [Pagina Generale Siti (Link Alternativo)](https://nicomaker.github.io/Pagina_Generale_Siti/)

### Altri Link

- [Sito Principale di Nico Maker](https://nicomaker.netlify.app/)
- [Profilo GitHub](https://github.com/NicoMaker)
- [Repository GitHub del Progetto](https://github.com/NicoMaker/Pagina_Generale_Siti)

---

## Tecnologie Utilizzate

Il sito è stato sviluppato utilizzando le seguenti tecnologie:

<p align="left">
  <a href="https://developer.mozilla.org/en-US/docs/Glossary/HTML5" target="_blank" rel="noreferrer">
    <img src="https://raw.githubusercontent.com/danielcranney/readme-generator/main/public/icons/skills/html5-colored.svg" width="36" height="36" alt="HTML5" />
  </a>
  <a href="https://developer.mozilla.org/en-US/docs/Web/CSS" target="_blank" rel="noreferrer">
    <img src="https://raw.githubusercontent.com/danielcranney/readme-generator/main/public/icons/skills/css3-colored.svg" width="36" height="36" alt="CSS3" />
  </a>
  <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript" target="_blank" rel="noreferrer">
    <img src="https://raw.githubusercontent.com/danielcranney/readme-generator/main/public/icons/skills/javascript-colored.svg" width="36" height="36" alt="JavaScript" />
  </a>
</p>

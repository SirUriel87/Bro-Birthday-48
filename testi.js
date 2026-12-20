// ─────────────────────────────────────────────────────────────
//  TUTTI I TESTI DEL BIGLIETTO
//  Modifica solo quello che sta tra le virgolette, salva e ricarica.
//  Se nel testo serve un a capo, scrivi \n
// ─────────────────────────────────────────────────────────────
const TESTI = {
  nome: "Federico",
  anni: 48, // il gioco e la costellazione finale sono disegnati per 48

  // 1. La chiamata
  chiamata: {
    titolo: "Trasmissione\nin arrivo",
    da: "Terra, casa",
    bottone: "Rispondi",
    nota: "Alza il volume: c'è una sorpresa nei suoni",
  },

  // 2. Il diario di bordo ({giorni} e {km} vengono calcolati dagli anni)
  diario: {
    titolo: "Diario di bordo,\ngiorno {giorni}",
    righe: [
      "Il comandante Federico ha completato 48 orbite attorno al Sole: {km} miliardi di chilometri senza mai scendere.",
      "Ma il proiettore stellare di bordo si è spento. Per riaccenderlo servono 48 stelle, una per ogni anno.",
    ],
    istruzioni: [
      "Trascina il dito per pilotare",
      "Il fascio di luce attira le stelle",
      "Ogni asteroide te ne fa perdere due",
      "Raccogli il raggio traente e lo scudo",
    ],
    conIlMouse: "Muovi il mouse per pilotare", // prende il posto della prima riga su PC
    bottone: "Prendi i comandi",
  },

  // 3. Frasi che compaiono durante il gioco, quando si raggiunge quell'anno.
  //    È il posto giusto per i ricordi veri: aggiungi, togli, cambia i numeri.
  tappe: {
    6: "Primo giorno di scuola",
    9: "Nascita del tuo bro cosmico preferito",
    14: "Moto Aprilia spaziale sbloccata",
    16: "Copilota Serena si è aggiunta alla crew",
    35: "Promozione copilota Serena a co-capitano",
    38: "Mascotte di bordo, Alvin, si unisce alla crew",
    45: "Seconda mascotte di bordo, Raj, si unisce alla crew"
  },

  // Quando si raccoglie un potenziamento
  poteri: {
    traente: "Raggio traente attivato",
    scudo: "Scudo alzato: sfonda gli asteroidi",
  },

  // 4. La costellazione
  costellazione: {
    titolo: "Costellazione\ndel Quarantotto",
    testo: "Visibile solo oggi, e solo da qui.",
    bottone: "Accendi il proiettore",
  },

  // 5. Gli auguri proiettati
  auguri: {
    riga: "Buon compleanno,",
    bottone: "Leggi il messaggio",
  },

  // 6. Il messaggio e il regalo
  messaggio: {
    testo: [
      "Quarantotto giri attorno al Sole ma l'avventura continua!",
      "Ogni anno fai vedere le stelle alle coppie di neo sposi e spose e ci illumini con la tua determinazione e creatività...",
      "...ora però stai bono e datti una regolata!",
      "Per rilassarti il cielo te lo portiamo a casa: il tuo regalo è un proiettore di galassie. Spegni la luce, puntalo sul soffitto e la stanza diventa spazio aperto.",
      "Scegli tu la rotta. Noi portiamo i popcorn."
    ],
    firma: "Auguri da Gaspare, Valeria, Serena, Sara e Alessandro",
    bottone: "Esplora il cielo",
    rigioca: "Rigioca la missione",
  },

  // 7. Il cielo da esplorare: cinque costellazioni nascoste
  cielo: {
    istruzioni: "Trascina per girare il cielo, tocca per accendere una supernova",
    trovate: "Costellazioni trovate: {n} su {tot}",
    nomi: {
      brodo: "Il BROdo Cosmico",
      raj: "Il Raj Maggiore",
      bouquet: "Bouquet Stellare",
      peoro: "Il Peoro Maggiore",
      arco: "L'Arco-lizzato",
    },
    fine: "Le hai trovate tutte. Le prossime cercale sul soffitto.",
    indietro: "Torna agli auguri",
  },
};

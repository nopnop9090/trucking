/**
 * Meldungen der Engine an die Oberfläche. Texte wie im Original (docs/original/extracted/trucking_ui.tsv),
 * Zeilenumbrüche der Alert-Boxen als „\n“.
 */
export interface Meldung {
  /** hinweis = Dialogbox (ALERT), bericht = Zeile im Fahrtbericht, ereignis = Ereigniskasten (5 Zeilen) */
  art: 'hinweis' | 'bericht' | 'ereignis';
  text: string;
  /** Knopf der Dialogbox im Original, z. B. „Jammer“ */
  knopf?: string;
}

export function hinweis(text: string, knopf?: string): Meldung {
  return knopf === undefined ? { art: 'hinweis', text } : { art: 'hinweis', text, knopf };
}

export function bericht(text: string): Meldung {
  return { art: 'bericht', text };
}

export function ereignis(zeilen: readonly string[]): Meldung {
  return { art: 'ereignis', text: zeilen.join('\n') };
}

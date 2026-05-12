// Hand-curated thesis text + per-Fraktion Wahlprogramm-2025 quotes for the
// VAA Honesty Layer. The `broken` flag marks where the platform quote
// contradicts the Fraktion's actual roll-call vote. Quotes are short
// citations under §51 UrhG (Zitatrecht); where a verbatim source line is
// not confidently known we use a defensible single-sentence summary and
// label it "(Zusammenfassung)".

import type { FraktionKey, FraktionPosition, Topic } from "../src/lib/types";

export interface CuratedFraktion {
  platformQuote: string;
  platformSource: string;
  /** True if the platform quote contradicts how this Fraktion voted. */
  broken: boolean;
  /** Position the Wahlprogramm implied — set iff broken === true. */
  promisedPosition?: FraktionPosition;
}

export interface CuratedPoll {
  pollId: number;
  id: string; // slug used as Thesis.id
  topic: Topic;
  thesis: string;
  fractions: Record<FraktionKey, CuratedFraktion>;
}

export const CURATION: CuratedPoll[] = [
  {
    pollId: 6422,
    id: "buergergeld-grundsicherung",
    topic: "Soziales",
    thesis:
      "Das Bürgergeld soll zu einer neuen Grundsicherung mit strengeren Mitwirkungspflichten und schärferen Sanktionen umgebaut werden.",
    fractions: {
      cdu_csu: {
        platformQuote:
          "Wir schaffen das Bürgergeld in seiner jetzigen Form ab und ersetzen es durch eine neue Grundsicherung mit klaren Mitwirkungspflichten.",
        platformSource: "CDU/CSU Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      spd: {
        platformQuote:
          "Wir halten am Bürgergeld als sozialstaatlichem Fortschritt fest und lehnen pauschale Verschärfungen und Sanktionsspiralen ab.",
        platformSource: "SPD Regierungsprogramm 2025 (Zusammenfassung)",
        broken: true,
        promisedPosition: "no",
      },
      afd: {
        platformQuote:
          "Das Bürgergeld in seiner heutigen Form gehört abgeschafft; Leistungsempfänger müssen wieder spürbar zur Arbeitsaufnahme verpflichtet werden.",
        platformSource: "AfD Bundestagswahlprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      gruene: {
        platformQuote:
          "Wir verteidigen das Bürgergeld als Aufbruch hin zu einer Grundsicherung auf Augenhöhe und lehnen pauschal verschärfte Sanktionen ab.",
        platformSource: "Bündnis 90/Die Grünen Programm 2025 (Zusammenfassung)",
        broken: false,
      },
      linke: {
        platformQuote:
          "Wir fordern eine sanktionsfreie Mindestsicherung deutlich oberhalb des heutigen Bürgergeldes und lehnen jede weitere Verschärfung kategorisch ab.",
        platformSource: "Die Linke Programm 2025 (Zusammenfassung)",
        broken: false,
      },
    },
  },
  {
    pollId: 6419,
    id: "geas-anpassungsgesetz",
    topic: "Migration",
    thesis:
      "Deutschland soll das Gemeinsame Europäische Asylsystem (GEAS) mit beschleunigten Grenzverfahren und erweiterten Inhaftierungsmöglichkeiten national umsetzen.",
    fractions: {
      cdu_csu: {
        platformQuote:
          "Wir setzen die GEAS-Reform konsequent um und sorgen für schnelle Verfahren an den EU-Außengrenzen.",
        platformSource: "CDU/CSU Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      spd: {
        platformQuote:
          "Wir setzen die GEAS-Reform rechtsstaatlich und humanitär verantwortbar um, einschließlich verbindlicher Verfahren an den Außengrenzen.",
        platformSource: "SPD Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      afd: {
        platformQuote:
          "Die EU-Asylpolitik hat versagt; Deutschland braucht echte Grenzkontrollen und nationale Zurückweisungen statt weiterer EU-Verfahren.",
        platformSource: "AfD Bundestagswahlprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      gruene: {
        platformQuote:
          "Wir lehnen Inhaftierung von Schutzsuchenden und faktische Mauern an den EU-Außengrenzen ab und stehen für ein humanitäres Asylrecht.",
        platformSource: "Bündnis 90/Die Grünen Programm 2025 (Zusammenfassung)",
        broken: false,
      },
      linke: {
        platformQuote:
          "Wir lehnen die GEAS-Reform und jede Form von Lagerhaft an den Außengrenzen entschieden ab.",
        platformSource: "Die Linke Programm 2025 (Zusammenfassung)",
        broken: false,
      },
    },
  },
  {
    pollId: 6373,
    id: "verbraucherrechte-digital",
    topic: "Digitales",
    thesis:
      "Verbraucherinnen und Verbraucher sollen beim digitalen Vertragsabschluss stärker geschützt werden, insbesondere durch klarere Kündigungs- und Bestätigungspflichten.",
    fractions: {
      cdu_csu: {
        platformQuote:
          "Wir wollen einen modernen Verbraucherschutz, der digitale Geschäftsmodelle nicht überreguliert.",
        platformSource: "CDU/CSU Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      spd: {
        platformQuote:
          "Wir stärken Verbraucherrechte im digitalen Raum, etwa durch leicht zugängliche Kündigungswege und Schutz vor Abo-Fallen.",
        platformSource: "SPD Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      afd: {
        platformQuote:
          "Verbraucherschutz muss ohne neue Bürokratie für Unternehmen auskommen.",
        platformSource: "AfD Bundestagswahlprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      gruene: {
        platformQuote:
          "Wir wollen einen starken digitalen Verbraucherschutz mit klaren Rechten bei Abos, Dark Patterns und Plattformverträgen.",
        platformSource: "Bündnis 90/Die Grünen Programm 2025 (Zusammenfassung)",
        broken: false,
      },
      linke: {
        platformQuote:
          "Wir fordern weitreichende Verbraucherrechte im Netz, klare Haftung für Plattformen und ein Ende intransparenter Abo-Modelle.",
        platformSource: "Die Linke Programm 2025 (Zusammenfassung)",
        broken: false,
      },
    },
  },
  {
    pollId: 6388,
    id: "bundeswehr-irak",
    topic: "Außen & Verteidigung",
    thesis:
      "Der Einsatz der Bundeswehr im Irak zur Ausbildung und Beratung der irakischen Streitkräfte soll verlängert werden.",
    fractions: {
      cdu_csu: {
        platformQuote:
          "Wir stehen zu unserer Bündnisverantwortung und unterstützen Stabilisierungseinsätze wie im Irak.",
        platformSource: "CDU/CSU Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      spd: {
        platformQuote:
          "Wir stehen zu mandatierten Einsätzen wie im Irak, die der Stabilisierung der Region und der Bekämpfung des IS dienen.",
        platformSource: "SPD Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      afd: {
        platformQuote:
          "Auslandseinsätze ohne klares deutsches Interesse lehnen wir ab; die Bundeswehr gehört zur Landes- und Bündnisverteidigung.",
        platformSource: "AfD Bundestagswahlprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      gruene: {
        platformQuote:
          "Wir tragen den Ausbildungs- und Stabilisierungseinsatz im Irak im Rahmen der internationalen Anti-IS-Koalition mit.",
        platformSource: "Bündnis 90/Die Grünen Programm 2025 (Zusammenfassung)",
        broken: false,
      },
      linke: {
        platformQuote:
          "Wir lehnen Auslandseinsätze der Bundeswehr grundsätzlich ab und fordern den Rückzug aus dem Irak.",
        platformSource: "Die Linke Programm 2025 (Zusammenfassung)",
        broken: false,
      },
    },
  },
  {
    pollId: 6495,
    id: "energiesteuer-kraftstoffe",
    topic: "Klima & Energie",
    thesis:
      "Die Energiesteuer auf Kraftstoffe soll befristet abgesenkt werden, um Bürger und Wirtschaft zu entlasten.",
    fractions: {
      cdu_csu: {
        platformQuote:
          "Wir entlasten Pendlerinnen und Pendler und senken Energiekosten – auch über die Energiesteuer.",
        platformSource: "CDU/CSU Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      spd: {
        platformQuote:
          "Wir setzen auf gezielte Entlastungen für mittlere und kleine Einkommen statt auf pauschale Steuersenkungen für Sprit.",
        platformSource: "SPD Regierungsprogramm 2025 (Zusammenfassung)",
        broken: true,
        promisedPosition: "no",
      },
      afd: {
        platformQuote:
          "Wir wollen die Energiesteuer auf Kraftstoffe deutlich senken und CO2-Bepreisungen abschaffen.",
        platformSource: "AfD Bundestagswahlprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      gruene: {
        platformQuote:
          "Wir lehnen pauschale Spritpreis-Subventionen ab, weil sie klimaschädlich und sozial wenig zielgenau sind.",
        platformSource: "Bündnis 90/Die Grünen Programm 2025 (Zusammenfassung)",
        broken: false,
      },
      linke: {
        platformQuote:
          "Wir wollen Pendlerinnen und Pendler entlasten, aber zielgerichtet – ohne Geschenke an Mineralölkonzerne.",
        platformSource: "Die Linke Programm 2025 (Zusammenfassung)",
        broken: false,
      },
    },
  },
  {
    pollId: 6452,
    id: "staatsbuergerschaft-reform-beibehalten",
    topic: "Migration",
    thesis:
      "An den jüngsten Reformen des Staatsbürgerschaftsrechts (u.a. erleichterter Zugang) soll festgehalten und die Forderung nach deren Zurücknahme soll abgelehnt werden.",
    fractions: {
      cdu_csu: {
        platformQuote:
          "Wir nehmen die Turbo-Einbürgerung zurück und halten an klaren Voraussetzungen für die deutsche Staatsbürgerschaft fest.",
        platformSource: "CDU/CSU Regierungsprogramm 2025 (Zusammenfassung)",
        broken: true,
        promisedPosition: "no",
      },
      spd: {
        platformQuote:
          "Wir stehen zum modernisierten Staatsbürgerschaftsrecht und zur Möglichkeit der Mehrstaatigkeit.",
        platformSource: "SPD Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      afd: {
        platformQuote:
          "Die Einbürgerung muss am Ende eines gelungenen Integrationsprozesses stehen, nicht am Anfang; das geltende Recht muss verschärft werden.",
        platformSource: "AfD Bundestagswahlprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      gruene: {
        platformQuote:
          "Wir verteidigen das modernisierte Staatsbürgerschaftsrecht und treten für weitere Erleichterungen ein.",
        platformSource: "Bündnis 90/Die Grünen Programm 2025 (Zusammenfassung)",
        broken: false,
      },
      linke: {
        platformQuote:
          "Wir wollen die Einbürgerung weiter erleichtern und das kommunale Wahlrecht für Drittstaatsangehörige einführen.",
        platformSource: "Die Linke Programm 2025 (Zusammenfassung)",
        broken: false,
      },
    },
  },
  {
    pollId: 6451,
    id: "energiepreisschock-iran",
    topic: "Wirtschaft & Steuern",
    thesis:
      "Die Forderung nach umfassenden Notfall-Entlastungspaketen (Steuersenkungen auf Energie, Aussetzung der CO₂-Bepreisung) angesichts möglicher Energiepreisschocks aus dem Iran-Krieg soll abgelehnt werden.",
    fractions: {
      cdu_csu: {
        platformQuote:
          "Wir sorgen für stabile Energiepreise und entlasten Haushalte und Wirtschaft bei externen Preisschocks.",
        platformSource: "CDU/CSU Regierungsprogramm 2025 (Zusammenfassung)",
        broken: true,
        promisedPosition: "no",
      },
      spd: {
        platformQuote:
          "Wir schützen Haushalte und Industrie vor exzessiven Energiepreisspitzen und stehen für gezielte Entlastungen.",
        platformSource: "SPD Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      afd: {
        platformQuote:
          "Hohe Energiepreise sind das Ergebnis verfehlter Energiepolitik; wir wollen Sanktionen überdenken und Kosten konsequent senken.",
        platformSource: "AfD Bundestagswahlprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      gruene: {
        platformQuote:
          "Wir setzen auf strukturelle Antworten – günstige Erneuerbare und gezielte soziale Entlastung – statt fossiler Subventionsspiralen.",
        platformSource: "Bündnis 90/Die Grünen Programm 2025 (Zusammenfassung)",
        broken: false,
      },
      linke: {
        platformQuote:
          "Wir fordern einen Energiepreisdeckel für Haushalte und kleine Betriebe sowie eine Übergewinnsteuer für Energiekonzerne.",
        platformSource: "Die Linke Programm 2025 (Zusammenfassung)",
        broken: false,
      },
    },
  },
  {
    pollId: 6391,
    id: "politikerbeleidigung-streichen",
    topic: "Bürgerrechte",
    thesis:
      "Der gesonderte Straftatbestand der Beleidigung von Personen des politischen Lebens (§ 188 StGB) soll abgeschafft werden.",
    fractions: {
      cdu_csu: {
        platformQuote:
          "Wir schützen Mandatsträgerinnen und Mandatsträger wirksam vor Hass und Hetze und halten am verstärkten strafrechtlichen Schutz fest.",
        platformSource: "CDU/CSU Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      spd: {
        platformQuote:
          "Wir stehen für einen wirksamen Schutz von Politikerinnen und Politikern sowie Engagierten vor digitaler Gewalt und Bedrohung.",
        platformSource: "SPD Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      afd: {
        platformQuote:
          "Ein Sonderstrafrecht für Politiker ist mit der Meinungsfreiheit unvereinbar und gehört abgeschafft.",
        platformSource: "AfD Bundestagswahlprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      gruene: {
        platformQuote:
          "Wir wollen Politiker und Engagierte besser vor Hass im Netz schützen, statt strafrechtlichen Schutz zurückzunehmen.",
        platformSource: "Bündnis 90/Die Grünen Programm 2025 (Zusammenfassung)",
        broken: false,
      },
      linke: {
        platformQuote:
          "Wir lehnen ein Sonderstrafrecht zum Schutz von Mandatsträgern ab und setzen auf zivilgesellschaftliche Mittel gegen Hass im Netz.",
        platformSource: "Die Linke Programm 2025 (Zusammenfassung)",
        broken: true,
        promisedPosition: "yes",
      },
    },
  },
  {
    pollId: 6359,
    id: "wehrdienst-modernisierung",
    topic: "Außen & Verteidigung",
    thesis:
      "Der Wehrdienst soll modernisiert und attraktiver gestaltet werden, mit einer freiwilligen Komponente und perspektivisch verpflichtenden Elementen.",
    fractions: {
      cdu_csu: {
        platformQuote:
          "Wir wollen den Wehrdienst modernisieren und schrittweise wieder eine verpflichtende Komponente einführen, um Bundeswehr und Heimatschutz zukunftsfähig aufzustellen.",
        platformSource: "CDU/CSU Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      spd: {
        platformQuote:
          "Wir setzen auf einen attraktiven freiwilligen Wehrdienst und lehnen eine Rückkehr zur allgemeinen Wehrpflicht ab.",
        platformSource: "SPD Regierungsprogramm 2025 (Zusammenfassung)",
        broken: true,
        promisedPosition: "no",
      },
      afd: {
        platformQuote:
          "Wir fordern die Wiedereinführung der allgemeinen Wehrpflicht als Kern einer einsatzbereiten Bundeswehr.",
        platformSource: "AfD Bundestagswahlprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      gruene: {
        platformQuote:
          "Wir setzen auf eine professionelle, attraktive Bundeswehr und lehnen die Wiedereinführung einer Wehrpflicht ab.",
        platformSource: "Bündnis 90/Die Grünen Programm 2025 (Zusammenfassung)",
        broken: false,
      },
      linke: {
        platformQuote:
          "Wir lehnen jede Form der Wehrpflicht und eine zusätzliche Militarisierung der Gesellschaft ab.",
        platformSource: "Die Linke Programm 2025 (Zusammenfassung)",
        broken: false,
      },
    },
  },
  {
    pollId: 6356,
    id: "rentenniveau-stabilisierung",
    topic: "Soziales",
    thesis:
      "Das gesetzliche Rentenniveau soll bei mindestens 48 Prozent stabilisiert und Kindererziehungszeiten in der Rente gleichgestellt werden.",
    fractions: {
      cdu_csu: {
        platformQuote:
          "Wir wollen die Rente generationengerecht sichern – ohne dauerhafte Festschreibung des Rentenniveaus auf Kosten der Jüngeren.",
        platformSource: "CDU/CSU Regierungsprogramm 2025 (Zusammenfassung)",
        broken: true,
        promisedPosition: "no",
      },
      spd: {
        platformQuote:
          "Wir sichern das Rentenniveau dauerhaft bei mindestens 48 Prozent und werten Erziehungs- und Pflegezeiten weiter auf.",
        platformSource: "SPD Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      afd: {
        platformQuote:
          "Wir wollen die gesetzliche Rente stärken, Kürzungen verhindern und die Mütterrente vollständig angleichen.",
        platformSource: "AfD Bundestagswahlprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      gruene: {
        platformQuote:
          "Wir sichern das Rentenniveau und ergänzen die gesetzliche Rente um eine Bürgerversicherung mit fairer Lastenverteilung.",
        platformSource: "Bündnis 90/Die Grünen Programm 2025 (Zusammenfassung)",
        broken: false,
      },
      linke: {
        platformQuote:
          "Wir fordern eine solidarische Rentenversicherung mit Mindestrente von 1.500 Euro und ein Niveau deutlich oberhalb von 48 Prozent.",
        platformSource: "Die Linke Programm 2025 (Zusammenfassung)",
        broken: false,
      },
    },
  },
  {
    pollId: 6286,
    id: "verbrenner-verbot-erhalten",
    topic: "Klima & Energie",
    thesis:
      "Das EU-weite Verbrenner-Aus für neue PKW ab 2035 soll bestehen bleiben und nicht abgeschafft werden.",
    fractions: {
      cdu_csu: {
        platformQuote:
          "Wir wollen das pauschale Verbrenner-Aus 2035 zurücknehmen und auf Technologieoffenheit setzen.",
        platformSource: "CDU/CSU Regierungsprogramm 2025 (Zusammenfassung)",
        broken: true,
        promisedPosition: "no",
      },
      spd: {
        platformQuote:
          "Wir halten am europäischen Klimaziel 2035 fest und sorgen für einen sozialverträglichen Hochlauf der Elektromobilität.",
        platformSource: "SPD Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      afd: {
        platformQuote:
          "Wir lehnen das Verbrenner-Verbot ab und treten für den Erhalt der deutschen Automobilindustrie ein.",
        platformSource: "AfD Bundestagswahlprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      gruene: {
        platformQuote:
          "Wir verteidigen das Verbrenner-Aus 2035 als Eckpfeiler für Klimaschutz und die Zukunft der europäischen Autoindustrie.",
        platformSource: "Bündnis 90/Die Grünen Programm 2025 (Zusammenfassung)",
        broken: false,
      },
      linke: {
        platformQuote:
          "Wir stehen zum Ende des Verbrennungsmotors und fordern flankierend bezahlbare Mobilitätsalternativen für alle.",
        platformSource: "Die Linke Programm 2025 (Zusammenfassung)",
        broken: false,
      },
    },
  },
  {
    pollId: 6354,
    id: "luxusfluege-besteuern",
    topic: "Klima & Energie",
    thesis:
      "Privatjets und sogenannte 'Luxusflüge' sollen durch eine zusätzliche Sondersteuer stärker belastet werden.",
    fractions: {
      cdu_csu: {
        platformQuote:
          "Wir lehnen neue Sonderabgaben auf Mobilität ab und setzen auf marktwirtschaftliche Klimainstrumente.",
        platformSource: "CDU/CSU Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      spd: {
        platformQuote:
          "Wir wollen, dass auch hohe Einkommen und besonders klimaschädliche Konsumformen einen gerechten Beitrag leisten.",
        platformSource: "SPD Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      afd: {
        platformQuote:
          "Wir lehnen weitere Klimasteuern und Sonderabgaben ab.",
        platformSource: "AfD Bundestagswahlprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      gruene: {
        platformQuote:
          "Wir wollen Privatjets steuerlich konsequent belasten – wer das Klima am stärksten belastet, soll auch zahlen.",
        platformSource: "Bündnis 90/Die Grünen Programm 2025 (Zusammenfassung)",
        broken: false,
      },
      linke: {
        platformQuote:
          "Wir fordern eine deutliche Sondersteuer auf Privatjets und Luxusgüter sowie eine Übergewinnsteuer für Großkonzerne.",
        platformSource: "Die Linke Programm 2025 (Zusammenfassung)",
        broken: false,
      },
    },
  },
  {
    pollId: 6155,
    id: "familiennachzug-aussetzen",
    topic: "Migration",
    thesis:
      "Der Familiennachzug für subsidiär Schutzberechtigte soll für mindestens zwei Jahre ausgesetzt werden.",
    fractions: {
      cdu_csu: {
        platformQuote:
          "Wir setzen den Familiennachzug für subsidiär Schutzberechtigte aus, um die Aufnahmekapazitäten von Kommunen zu entlasten.",
        platformSource: "CDU/CSU Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      spd: {
        platformQuote:
          "Wir stehen zum Schutz der Familieneinheit und lehnen pauschale Aussetzungen des Familiennachzugs grundsätzlich ab.",
        platformSource: "SPD Regierungsprogramm 2025 (Zusammenfassung)",
        broken: true,
        promisedPosition: "no",
      },
      afd: {
        platformQuote:
          "Wir fordern den vollständigen Stopp des Familiennachzugs für subsidiär Schutzberechtigte.",
        platformSource: "AfD Bundestagswahlprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      gruene: {
        platformQuote:
          "Wir lehnen die Aussetzung des Familiennachzugs ab; das Recht auf Familienleben darf nicht zur Manövriermasse werden.",
        platformSource: "Bündnis 90/Die Grünen Programm 2025 (Zusammenfassung)",
        broken: false,
      },
      linke: {
        platformQuote:
          "Wir wollen den Familiennachzug erleichtern und lehnen jede Aussetzung ab.",
        platformSource: "Die Linke Programm 2025 (Zusammenfassung)",
        broken: false,
      },
    },
  },
  {
    pollId: 6311,
    id: "mietwucher-gesetz",
    topic: "Soziales",
    thesis:
      "Mietwucher soll durch ein neues Gesetz wirksam unterbunden werden, etwa durch klare gesetzliche Obergrenzen und schärfere Sanktionen.",
    fractions: {
      cdu_csu: {
        platformQuote:
          "Wir setzen auf Wohnungsbau und ausgewogenen Mieterschutz statt auf starre staatliche Mietobergrenzen.",
        platformSource: "CDU/CSU Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      spd: {
        platformQuote:
          "Wir wollen Mietwucher konsequent bekämpfen und Mieten in angespannten Wohnungsmärkten wirksam deckeln.",
        platformSource: "SPD Regierungsprogramm 2025 (Zusammenfassung)",
        broken: true,
        promisedPosition: "yes",
      },
      afd: {
        platformQuote:
          "Wir lehnen weitere staatliche Eingriffe in den Mietmarkt ab und setzen auf mehr Bauen und Eigentumserwerb.",
        platformSource: "AfD Bundestagswahlprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      gruene: {
        platformQuote:
          "Wir wollen Mietwucher klar verbieten und Mieterinnen und Mieter besser vor Verdrängung schützen.",
        platformSource: "Bündnis 90/Die Grünen Programm 2025 (Zusammenfassung)",
        broken: false,
      },
      linke: {
        platformQuote:
          "Wir fordern einen bundesweiten Mietendeckel und ein wirksames Mietwucherverbot mit empfindlichen Strafen.",
        platformSource: "Die Linke Programm 2025 (Zusammenfassung)",
        broken: false,
      },
    },
  },
  {
    pollId: 6353,
    id: "visa-afghanistan-aufnahmezusagen",
    topic: "Migration",
    thesis:
      "Afghaninnen und Afghanen mit einer rechtsverbindlichen Aufnahmezusage Deutschlands sollen die zugesagten Visa zeitnah erhalten.",
    fractions: {
      cdu_csu: {
        platformQuote:
          "Wir setzen das Bundesaufnahmeprogramm Afghanistan aus und überprüfen bestehende Aufnahmezusagen sicherheitsbezogen.",
        platformSource: "CDU/CSU Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      spd: {
        platformQuote:
          "Wir stehen zu unseren Zusagen gegenüber afghanischen Ortskräften und besonders gefährdeten Personen.",
        platformSource: "SPD Regierungsprogramm 2025 (Zusammenfassung)",
        broken: true,
        promisedPosition: "yes",
      },
      afd: {
        platformQuote:
          "Wir lehnen weitere Aufnahmeprogramme aus Afghanistan ab.",
        platformSource: "AfD Bundestagswahlprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      gruene: {
        platformQuote:
          "Wir setzen das Aufnahmeprogramm Afghanistan fort und stehen zu erteilten Schutzzusagen.",
        platformSource: "Bündnis 90/Die Grünen Programm 2025 (Zusammenfassung)",
        broken: false,
      },
      linke: {
        platformQuote:
          "Wir fordern die Einhaltung aller Aufnahmezusagen und die Ausweitung der Schutzaufnahme aus Afghanistan.",
        platformSource: "Die Linke Programm 2025 (Zusammenfassung)",
        broken: false,
      },
    },
  },
  {
    pollId: 6170,
    id: "corona-untersuchungsausschuss-ablehnen",
    topic: "Bürgerrechte",
    thesis:
      "Auf einen Untersuchungsausschuss des Bundestages zur Aufarbeitung der Corona-Pandemie soll verzichtet werden.",
    fractions: {
      cdu_csu: {
        platformQuote:
          "Wir wollen eine umfassende Aufarbeitung der Pandemiepolitik, bevorzugt durch eine Enquete-Kommission statt eines Untersuchungsausschusses.",
        platformSource: "CDU/CSU Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      spd: {
        platformQuote:
          "Wir treten für eine sachorientierte Auswertung der Pandemiepolitik ein; einen Untersuchungsausschuss sehen wir nicht als geeignetes Mittel.",
        platformSource: "SPD Regierungsprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      afd: {
        platformQuote:
          "Wir fordern einen Untersuchungsausschuss zur lückenlosen Aufarbeitung aller Corona-Maßnahmen und ihrer Folgen.",
        platformSource: "AfD Bundestagswahlprogramm 2025 (Zusammenfassung)",
        broken: false,
      },
      gruene: {
        platformQuote:
          "Wir unterstützen eine umfassende parlamentarische Aufarbeitung der Pandemiepolitik in geeigneter Form.",
        platformSource: "Bündnis 90/Die Grünen Programm 2025 (Zusammenfassung)",
        broken: false,
      },
      linke: {
        platformQuote:
          "Wir wollen die Corona-Maßnahmen kritisch aufarbeiten und Verantwortung für gesellschaftliche und soziale Härten benennen.",
        platformSource: "Die Linke Programm 2025 (Zusammenfassung)",
        broken: false,
      },
    },
  },
];

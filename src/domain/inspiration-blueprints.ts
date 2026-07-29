import { InspirationBlueprintsSchema } from "./schemas";

const ALL_WEATHER = ["sunny", "cloudy", "rainy", "windy", "cold", "hot"];
const FULL_ACCESS = {
  strollerSuitable: true,
  lowSensory: true,
  stepFree: true
};

export const INSPIRATION_BLUEPRINTS = InspirationBlueprintsSchema.parse([
  {
    schemaVersion: "1.0.0",
    id: "drei-farben-mission",
    locale: "de-DE",
    title: "Drei-Farben-Mission",
    teaser:
      "Eine Farbe auswählen, drei sichere Fundstücke entdecken und gemeinsam den schönsten Farbton küren.",
    ageMinMonths: 24,
    ageMaxMonths: 72,
    durationMinutes: 10,
    prepMinutes: 0,
    setting: "either",
    childEnergy: "low",
    caregiverEffort: "low",
    estimatedCostEur: 0,
    requiresCar: false,
    themes: ["creative", "learning", "mindfulness"],
    developmentGoals: ["language", "cognitive"],
    materialsRequired: [],
    weatherFit: ALL_WEATHER,
    accessibility: FULL_ACCESS,
    steps: [
      { id: "farbe-waehlen", text: "Wähle eine Farbe, die ihr gerade beide gut sehen könnt." },
      { id: "drei-entdeckungen", text: "Findet nacheinander drei Dinge in dieser Farbe. Zeigt darauf, statt etwas abzureißen oder hochzuklettern." },
      { id: "favorit", text: "Wählt gemeinsam einen Favoriten und beschreibt, ob der Farbton hell, dunkel, warm oder kühl wirkt." }
    ],
    parentPrompts: [
      { kind: "say", text: "Welche Stelle hat fast genau dieselbe Farbe?" },
      { kind: "do", text: "Zeige zuerst selbst auf ein sicheres Beispiel in Augenhöhe." }
    ],
    safety: {
      level: "low",
      supervision: "within_reach",
      hazards: ["falls_slips"],
      mitigations: [
        "Bleibt auf einer freien, ebenen Fläche und zeigt nur auf gut erreichbare Dinge.",
        "Kein Klettern, Hinauslehnen oder Betreten von Verkehrsflächen."
      ],
      stopConditions: [
        "Der Weg wird rutschig, unübersichtlich oder führt in einen unsicheren Bereich.",
        "Das Kind möchte nicht mehr suchen oder wird unruhig."
      ]
    },
    provenance: {
      kind: "editorial_blueprint",
      collection: "microactivity-finder-v1",
      sourceId: "drei-farben-mission",
      editorialStatus: "approved",
      reviewedAt: "2026-07-30T00:00:00.000Z"
    }
  },
  {
    schemaVersion: "1.0.0",
    id: "laut-leise-landkarte",
    locale: "de-DE",
    title: "Laut-Leise-Landkarte",
    teaser:
      "Drei Geräusche sammeln, ihre Richtung zeigen und zum Abschluss den leisesten Klang finden.",
    ageMinMonths: 24,
    ageMaxMonths: 72,
    durationMinutes: 10,
    prepMinutes: 0,
    setting: "either",
    childEnergy: "low",
    caregiverEffort: "low",
    estimatedCostEur: 0,
    requiresCar: false,
    themes: ["learning", "mindfulness"],
    developmentGoals: ["language", "sensory", "cognitive"],
    materialsRequired: [],
    weatherFit: ALL_WEATHER,
    accessibility: FULL_ACCESS,
    steps: [
      { id: "ankommen", text: "Bleibt an einem ruhigen, sicheren Platz stehen oder sitzen und hört zehn Sekunden lang zu." },
      { id: "richtungen", text: "Zeigt nacheinander in die Richtung von drei Geräuschen, ohne ihnen hinterherzulaufen." },
      { id: "leise-krone", text: "Bestimmt gemeinsam das leiseste Geräusch und ahmt es einmal ganz sanft nach." }
    ],
    parentPrompts: [
      { kind: "say", text: "Kam das Geräusch von nah oder von weiter weg?" },
      { kind: "do", text: "Mach eine kurze Pause, sobald die Umgebung zu laut wird." }
    ],
    safety: {
      level: "low",
      supervision: "within_reach",
      hazards: ["sensory_overload"],
      mitigations: [
        "Wählt einen übersichtlichen Platz abseits von Verkehr, Lautsprechern und Menschenmengen.",
        "Haltet die Runde bewusst leise und kurz."
      ],
      stopConditions: [
        "Ein Geräusch erschreckt oder überfordert das Kind.",
        "Die Umgebung wird hektisch oder unübersichtlich."
      ]
    },
    provenance: {
      kind: "editorial_blueprint",
      collection: "microactivity-finder-v1",
      sourceId: "laut-leise-landkarte",
      editorialStatus: "approved",
      reviewedAt: "2026-07-30T00:00:00.000Z"
    }
  },
  {
    schemaVersion: "1.0.0",
    id: "tierbewegungs-blitze",
    locale: "de-DE",
    title: "Drei Tierbewegungs-Blitze",
    teaser:
      "Drei kurze Bewegungsbilder nacheinander ausprobieren und mit einem ruhigen Lieblingsbild enden.",
    ageMinMonths: 24,
    ageMaxMonths: 72,
    durationMinutes: 10,
    prepMinutes: 0,
    setting: "either",
    childEnergy: "high",
    caregiverEffort: "low",
    estimatedCostEur: 0,
    requiresCar: false,
    themes: ["movement", "creative"],
    developmentGoals: ["gross_motor", "language"],
    materialsRequired: [],
    weatherFit: ALL_WEATHER,
    accessibility: FULL_ACCESS,
    steps: [
      { id: "platz-pruefen", text: "Prüfe zuerst eine freie, ebene Fläche, auf der niemand angerempelt wird." },
      { id: "drei-bewegungen", text: "Probiert je zwanzig Sekunden lang eine langsame Schnecke, einen großen Bären und einen flatternden Schmetterling." },
      { id: "ruhiges-finale", text: "Wählt eine Bewegung aus und wiederholt sie zum Abschluss extra langsam." }
    ],
    parentPrompts: [
      { kind: "say", text: "Wie klein oder wie groß kann deine Bewegung werden?" },
      { kind: "do", text: "Mach jede Bewegung zuerst langsam vor und bleib in Griffweite." }
    ],
    safety: {
      level: "low",
      supervision: "within_reach",
      hazards: ["falls_slips"],
      mitigations: [
        "Nur auf trockenem, ebenem Untergrund und mit Abstand zu Möbeln, Kanten und Wegen bewegen.",
        "Bewegungen bleiben langsam; kein Springen, Rennen oder Klettern."
      ],
      stopConditions: [
        "Der Untergrund wird rutschig oder der freie Abstand reicht nicht mehr.",
        "Das Kind verliert wiederholt das Gleichgewicht oder möchte aufhören."
      ]
    },
    provenance: {
      kind: "editorial_blueprint",
      collection: "microactivity-finder-v1",
      sourceId: "tierbewegungs-blitze",
      editorialStatus: "approved",
      reviewedAt: "2026-07-30T00:00:00.000Z"
    }
  },
  {
    schemaVersion: "1.0.0",
    id: "zimmer-inselpfad",
    locale: "de-DE",
    title: "Zimmer-Inselpfad",
    teaser:
      "Sichere Stellen im Zimmer werden zu Inseln, zwischen denen ihr langsam und aufmerksam wechselt.",
    ageMinMonths: 24,
    ageMaxMonths: 72,
    durationMinutes: 15,
    prepMinutes: 3,
    setting: "indoor",
    childEnergy: "medium",
    caregiverEffort: "medium",
    estimatedCostEur: 0,
    requiresCar: false,
    themes: ["movement", "creative"],
    developmentGoals: ["gross_motor", "cognitive"],
    materialsRequired: [],
    weatherFit: ALL_WEATHER,
    accessibility: FULL_ACCESS,
    steps: [
      { id: "inseln-festlegen", text: "Lege drei freie, rutschfeste Stellen am Boden als Inseln fest und räume den Weg dazwischen frei." },
      { id: "inselwechsel", text: "Wechselt langsam von Insel zu Insel: einmal auf Zehenspitzen, einmal seitwärts und einmal in großen Schritten." },
      { id: "lieblingsweg", text: "Das Kind wählt den angenehmsten Weg, den ihr gemeinsam ein letztes Mal ruhig geht." }
    ],
    parentPrompts: [
      { kind: "say", text: "Welche Insel fühlt sich heute am sichersten an?" },
      { kind: "do", text: "Geh direkt daneben und biete bei jedem Wechsel deine Hand an." }
    ],
    safety: {
      level: "medium",
      supervision: "within_reach",
      hazards: ["falls_slips"],
      mitigations: [
        "Wege vollständig freiräumen und nur rutschfeste Bodenflächen nutzen.",
        "Kein Springen und keine Möbel als Inseln verwenden."
      ],
      stopConditions: [
        "Eine Bodenstelle rutscht, wackelt oder liegt zu nah an einer Kante.",
        "Das Kind wird zu schnell oder lehnt die angebotene Unterstützung ab."
      ]
    },
    provenance: {
      kind: "editorial_blueprint",
      collection: "microactivity-finder-v1",
      sourceId: "zimmer-inselpfad",
      editorialStatus: "approved",
      reviewedAt: "2026-07-30T00:00:00.000Z"
    }
  },
  {
    schemaVersion: "1.0.0",
    id: "fensterrahmen-atelier",
    locale: "de-DE",
    title: "Fensterrahmen-Atelier",
    teaser:
      "Vom sicheren Standplatz aus Formen draußen entdecken und als kleine Bildfolge festhalten.",
    ageMinMonths: 24,
    ageMaxMonths: 72,
    durationMinutes: 18,
    prepMinutes: 2,
    setting: "indoor",
    childEnergy: "low",
    caregiverEffort: "low",
    estimatedCostEur: 1,
    requiresCar: false,
    themes: ["creative", "learning", "mindfulness"],
    developmentGoals: ["fine_motor", "language", "cognitive"],
    materialsRequired: ["paper", "pens"],
    weatherFit: ALL_WEATHER,
    accessibility: FULL_ACCESS,
    steps: [
      { id: "sicherer-blick", text: "Setzt euch mit Abstand an einen sicheren Platz, von dem aus ihr nach draußen schauen könnt." },
      { id: "formen-finden", text: "Sucht nacheinander einen Kreis, eine Linie und eine große Farbfläche." },
      { id: "bildfolge", text: "Malt die drei Entdeckungen als einfache Zeichen nebeneinander und gebt dem Bild gemeinsam einen Titel." }
    ],
    parentPrompts: [
      { kind: "say", text: "Welche Form würdest du mit nur einer Linie malen?" },
      { kind: "do", text: "Lege Papier und Stifte auf eine stabile, gut erreichbare Fläche." }
    ],
    safety: {
      level: "low",
      supervision: "within_reach",
      hazards: ["falls_slips"],
      mitigations: [
        "Fenster geschlossen lassen und einen Sitzplatz mit Abstand zu Fensterbank, Kabeln und Kanten wählen.",
        "Nur altersgeeignete, intakte Stifte verwenden."
      ],
      stopConditions: [
        "Das Kind beginnt zu klettern, sich hinauszulehnen oder an das Fenster zu drücken.",
        "Stifte oder Sitzplatz sind nicht mehr sicher nutzbar."
      ]
    },
    provenance: {
      kind: "editorial_blueprint",
      collection: "microactivity-finder-v1",
      sourceId: "fensterrahmen-atelier",
      editorialStatus: "approved",
      reviewedAt: "2026-07-30T00:00:00.000Z"
    }
  },
  {
    schemaVersion: "1.0.0",
    id: "mini-museum-zuhause",
    locale: "de-DE",
    title: "Mini-Museum für Alltagsdinge",
    teaser:
      "Drei große, sichere Alltagsgegenstände auswählen, ordnen und wie kleine Museumsstücke betrachten.",
    ageMinMonths: 24,
    ageMaxMonths: 72,
    durationMinutes: 12,
    prepMinutes: 2,
    setting: "indoor",
    childEnergy: "low",
    caregiverEffort: "low",
    estimatedCostEur: 0,
    requiresCar: false,
    themes: ["creative", "learning", "social"],
    developmentGoals: ["language", "cognitive", "social_emotional"],
    materialsRequired: [],
    weatherFit: ALL_WEATHER,
    accessibility: FULL_ACCESS,
    steps: [
      { id: "auswahl", text: "Wähle drei große, leichte und unzerbrechliche Alltagsgegenstände ohne lose Kleinteile aus." },
      { id: "ordnung", text: "Ordnet sie gemeinsam nach Farbe, Form oder Größe auf einer freien Fläche an." },
      { id: "museumssatz", text: "Sagt zu jedem Gegenstand einen Satz: Was kann er, wie fühlt er sich an oder woran erinnert er?" }
    ],
    parentPrompts: [
      { kind: "say", text: "Welches Stück würdest du ganz vorne zeigen?" },
      { kind: "do", text: "Prüfe jeden Gegenstand selbst, bevor er in die Ausstellung kommt." }
    ],
    safety: {
      level: "medium",
      supervision: "continuous_active",
      hazards: ["choking"],
      mitigations: [
        "Nur große, saubere, leichte und unzerbrechliche Gegenstände ohne Batterien oder ablösbare Teile verwenden.",
        "Gegenstände bleiben auf Bodenhöhe und werden nicht in den Mund genommen."
      ],
      stopConditions: [
        "Ein Teil löst sich, hat eine scharfe Kante oder passt vollständig in den Mund.",
        "Das Kind wirft Gegenstände oder möchte sie in den Mund nehmen."
      ]
    },
    provenance: {
      kind: "editorial_blueprint",
      collection: "microactivity-finder-v1",
      sourceId: "mini-museum-zuhause",
      editorialStatus: "approved",
      reviewedAt: "2026-07-30T00:00:00.000Z"
    }
  },
  {
    schemaVersion: "1.0.0",
    id: "wolken-postkarte",
    locale: "de-DE",
    title: "Wolken-Postkarte",
    teaser:
      "Kurz in den Himmel schauen, eine Wolkenform entdecken und daraus gemeinsam einen Satz erfinden.",
    ageMinMonths: 24,
    ageMaxMonths: 72,
    durationMinutes: 15,
    prepMinutes: 2,
    setting: "outdoor",
    childEnergy: "low",
    caregiverEffort: "low",
    estimatedCostEur: 0,
    requiresCar: false,
    themes: ["nature", "creative", "mindfulness"],
    developmentGoals: ["language", "cognitive", "social_emotional"],
    materialsRequired: [],
    weatherFit: ["sunny", "cloudy", "windy", "cold"],
    accessibility: FULL_ACCESS,
    steps: [
      { id: "platz", text: "Sucht einen sicheren Platz mit freiem Blick nach oben und bleibt dort stehen oder sitzen." },
      { id: "wolkenform", text: "Jede Person zeigt auf eine Wolkenform und sagt, woran sie erinnert." },
      { id: "postkartensatz", text: "Verbindet beide Formen zu einem kurzen Satz, als würdet ihr eine Postkarte aus dem Himmel schicken." }
    ],
    parentPrompts: [
      { kind: "say", text: "Wenn die Wolke reisen könnte: Wohin wäre sie unterwegs?" },
      { kind: "do", text: "Behalte Umgebung und Kind im Blick, während ihr kurz nach oben schaut." }
    ],
    safety: {
      level: "low",
      supervision: "within_reach",
      hazards: ["weather_exposure"],
      mitigations: [
        "Nur bei ruhigem Wetter und mit passender Kleidung starten; direkte Sonne nicht lange ansehen.",
        "An einem übersichtlichen Platz abseits von Verkehr und Gewässern bleiben."
      ],
      stopConditions: [
        "Gewitter, starker Wind, Hitze oder Kälte machen den Aufenthalt unangenehm.",
        "Der Standort wird unübersichtlich oder das Kind möchte weitergehen."
      ]
    },
    provenance: {
      kind: "editorial_blueprint",
      collection: "microactivity-finder-v1",
      sourceId: "wolken-postkarte",
      editorialStatus: "approved",
      reviewedAt: "2026-07-30T00:00:00.000Z"
    }
  },
  {
    schemaVersion: "1.0.0",
    id: "rinden-musterblick",
    locale: "de-DE",
    title: "Rinden-Musterblick",
    teaser:
      "Baumrinde aus respektvollem Abstand betrachten, Linien vergleichen und ein Lieblingsmuster beschreiben.",
    ageMinMonths: 24,
    ageMaxMonths: 72,
    durationMinutes: 18,
    prepMinutes: 2,
    setting: "outdoor",
    childEnergy: "low",
    caregiverEffort: "low",
    estimatedCostEur: 0,
    requiresCar: false,
    themes: ["nature", "learning", "mindfulness"],
    developmentGoals: ["language", "sensory", "cognitive"],
    materialsRequired: [],
    weatherFit: ["sunny", "cloudy", "windy", "cold"],
    accessibility: FULL_ACCESS,
    steps: [
      { id: "baum-waehlen", text: "Wählt zwei gut erreichbare Bäume an einem sicheren, befestigten Weg aus." },
      { id: "muster-vergleichen", text: "Schaut nur: Entdeckt Linien, Flächen und Farben, ohne Rinde abzulösen oder in Spalten zu greifen." },
      { id: "musterwort", text: "Findet für jedes Muster ein Wort und entscheidet, welches heute interessanter aussieht." }
    ],
    parentPrompts: [
      { kind: "say", text: "Sieht das Muster eher glatt, wellig oder wie ein kleines Netz aus?" },
      { kind: "do", text: "Zeige mit Abstand auf Details und lass Tiere sowie Pflanzen ungestört." }
    ],
    safety: {
      level: "low",
      supervision: "within_reach",
      hazards: ["animals", "allergens"],
      mitigations: [
        "Nur schauen; nicht in Rindenspalten greifen, nichts ablösen und Abstand zu Insekten halten.",
        "Bekannte Allergieauslöser meiden und anschließend Hände waschen."
      ],
      stopConditions: [
        "Insekten, Tierkot, Pilze oder reizende Pflanzen befinden sich am gewählten Baum.",
        "Allergische Beschwerden, Hautreizungen oder Unwohlsein treten auf."
      ]
    },
    provenance: {
      kind: "editorial_blueprint",
      collection: "microactivity-finder-v1",
      sourceId: "rinden-musterblick",
      editorialStatus: "approved",
      reviewedAt: "2026-07-30T00:00:00.000Z"
    }
  },
  {
    schemaVersion: "1.0.0",
    id: "wegeformen-mission",
    locale: "de-DE",
    title: "Wegeformen-Mission",
    teaser:
      "Auf einem sicheren Weg drei Formen entdecken und daraus eine kleine Bewegungsfolge machen.",
    ageMinMonths: 24,
    ageMaxMonths: 72,
    durationMinutes: 12,
    prepMinutes: 1,
    setting: "outdoor",
    childEnergy: "medium",
    caregiverEffort: "low",
    estimatedCostEur: 0,
    requiresCar: false,
    themes: ["movement", "learning"],
    developmentGoals: ["gross_motor", "language", "cognitive"],
    materialsRequired: [],
    weatherFit: ["sunny", "cloudy", "windy", "cold"],
    accessibility: FULL_ACCESS,
    steps: [
      { id: "sicherer-weg", text: "Wählt einen breiten, übersichtlichen Fußweg ohne Straßenquerung." },
      { id: "formen-suchen", text: "Findet einen Kreis, eine gerade Linie und eine Ecke in der Umgebung, ohne den Weg zu verlassen." },
      { id: "bewegungsfolge", text: "Geht gemeinsam drei langsame Schritte geradeaus, dreht euch einmal und zeigt auf eure Lieblingsform." }
    ],
    parentPrompts: [
      { kind: "say", text: "Welche Form war am leichtesten zu entdecken?" },
      { kind: "do", text: "Bleib zwischen dem Kind und möglichen Verkehrsflächen." }
    ],
    safety: {
      level: "medium",
      supervision: "within_reach",
      hazards: ["traffic", "falls_slips"],
      mitigations: [
        "Nur auf einem getrennten, übersichtlichen Fußweg ohne Straßenquerung spielen.",
        "Langsam gehen, an Kanten anhalten und das Kind in Griffweite begleiten."
      ],
      stopConditions: [
        "Fahrzeuge, Fahrräder oder dichter Fußverkehr kommen in die Nähe.",
        "Der Boden wird uneben oder rutschig oder das Kind beginnt zu rennen."
      ]
    },
    provenance: {
      kind: "editorial_blueprint",
      collection: "microactivity-finder-v1",
      sourceId: "wegeformen-mission",
      editorialStatus: "approved",
      reviewedAt: "2026-07-30T00:00:00.000Z"
    }
  }
]);

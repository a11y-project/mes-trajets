// Transforme la réponse SIRI Lite de PRIM en une liste simple de départs.

const RER_C = { name: 'RER C', id: 'STIF:Line::C01727:', vehicle: 'train' };
const BUS_189 = { name: 'Bus 189', id: 'STIF:Line::C01210:', vehicle: 'bus' };

// Règles vérifiées dans les horaires théoriques GTFS d'Île-de-France Mobilités (23/12/2026).
// stop : zone d'arrêt de départ ; serves : ce train dessert-il l'autre gare ?
const TVM = { name: 'TVM', id: 'STIF:Line::C01071:', vehicle: 'bus' };

// Arrêts du TVM après Choisy RER, avec la durée prévue en minutes (médiane des horaires GTFS du 23/12/2026).
const TVM_EST = [['Pasteur', 2], ['Marcelin Berthelot', 3], ['Parc Interdépartemental des Sports', 4], ['Pompadour', 6],
  ['Base de Loisirs de Créteil', 8], ['Préfecture du Val-de-Marne', 10], ['La Haye aux Moines', 11], ['Créteil - Université', 12],
  ['Église', 14], ['Hôpital Intercommunal', 15], ['Pont de Créteil', 17], ['Gare de Saint-Maur - Créteil', 19]];
const TVM_OUEST = [['Rouget de Lisle', 2], ['René Panhard', 3], ['Georges Halgoult', 4], ['Victor Basch', 6],
  ['Carrefour de la Résistance', 7], ['Alouettes', 9], ['La Belle Épine', 11], ['Le Cor de Chasse', 13], ['Chevilly-Larue', 14],
  ['Marché International de Rungis', 17], ['Mairie', 19], ['Le Delta', 22], ['Parc Médicis', 23], ['Montjean', 27],
  ['Le Clos la Garenne', 28], ['Le Petit Fresnes', 29], ['Docteur Ténine', 30], ['Berny - Raymond Aron', 32],
  ['Gare de la Croix de Berny', 33]];

const T9 = { name: 'T9', id: 'STIF:Line::C02317:', vehicle: 'tram' };

// Arrêts du T9 après Rouget de Lisle (même source que le TVM).
const T9_NORD = [['Verdun - Hoche', 1], ['Trois Communes', 3], ['Watteau - Rondenay', 6], ['Constant Coquelin', 7],
  ['Camille Groult', 8], ['Mairie de Vitry-sur-Seine', 10], ['Musée MAC VAL', 12], ['Beethoven - Concorde', 14],
  ['Germaine Tailleferre', 16], ['La Briqueterie', 17], ["Cimetière Parisien d'Ivry", 19], ['Châteaudun - Barbès', 20],
  ['Porte de Choisy', 22]];
const T9_SUD = [['Carle - Darthé', 2], ['Four - Peary', 3], ['Christophe Colomb', 5], ['Les Saules', 7], ['Orly - Gaston Viens', 8]];

const BUS_185 = { name: 'Bus 185', id: 'STIF:Line::C01206:', vehicle: 'bus' };

// Arrêts et heures d'arrivée estimées pour un départ donné.
function arrivals(route, departure) {
  let stops = route.stops ?? [];
  // Certains passages s'arrêtent avant le bout de la ligne (Rungis pour le TVM, Christophe Colomb pour le T9).
  for (const short of [/rungis/i, /christophe.colomb/i]) {
    if (!short.test(departure.destination) || /berny|orly/i.test(departure.destination)) continue;
    const end = stops.findIndex(([name]) => short.test(name));
    if (end >= 0) stops = stops.slice(0, end + 1);
  }
  return stops.map(([name, minutes]) => ({ name, time: new Date(Date.parse(departure.time) + minutes * 60_000).toISOString() }));
}

// La clé est ce qui suit le # dans l'adresse de la page.
const ROUTES = {
  '': {
    line: RER_C, from: 'Choisy-le-Roi', to: 'Issy-Val de Seine', ref: 'STIF:StopArea:SP:43110:',
    // Le terminus suffit. Versailles-Chantiers est exclu : ces trains partent vers le sud.
    serves: (destination) => /versailles.ch[âa]teau|rive.gauche|saint.quentin/i.test(destination),
    demo: ['Versailles Château Rive Gauche', 'Saint-Quentin-en-Yvelines'],
  },
  retour: {
    line: RER_C, from: 'Issy-Val de Seine', to: 'Choisy-le-Roi', ref: 'STIF:StopArea:SP:462357:',
    // Certains trains vers le sud passent à Choisy sans s'arrêter : on filtre sur la mission.
    serves: (destination, mission) => (mission ? /^(JUJU|JILL|JUNE)/i.test(mission) : /juvisy/i.test(destination)),
    demo: ['Juvisy', 'Juvisy'],
  },
  austerlitz: {
    line: RER_C, from: 'Choisy-le-Roi', to: 'Paris Austerlitz', ref: 'STIF:StopArea:SP:43110:',
    // Tous les trains partant de Choisy vers le nord s'arrêtent à Austerlitz.
    serves: (destination) =>
      /austerlitz|pontoise|beauchamp|invalides|versailles.ch[âa]teau|rive.gauche|saint.quentin/i.test(destination),
    demo: ['Pontoise', 'Versailles Château Rive Gauche'],
  },
  'austerlitz-retour': {
    line: RER_C, from: 'Paris Austerlitz', to: 'Choisy-le-Roi', ref: 'STIF:StopArea:SP:43072:',
    serves: (destination, mission) =>
      mission ? /^(BOBA|JILL|JUJU|JUNE|MONA|ROMI)/i.test(mission) : /juvisy|massy|rungis/i.test(destination),
    demo: ['Juvisy', 'Massy - Palaiseau'],
  },
  michel: {
    line: RER_C, from: 'Choisy-le-Roi', to: 'Saint-Michel Notre-Dame', ref: 'STIF:StopArea:SP:43110:',
    // Comme pour Austerlitz, sauf les trains dont Austerlitz est le terminus.
    serves: (destination) => /pontoise|beauchamp|invalides|versailles.ch[âa]teau|rive.gauche|saint.quentin/i.test(destination),
    demo: ['Pontoise', 'Versailles Château Rive Gauche'],
  },
  'michel-retour': {
    line: RER_C, from: 'Saint-Michel Notre-Dame', to: 'Choisy-le-Roi', ref: 'STIF:StopArea:SP:44877:',
    serves: (destination, mission) =>
      mission ? /^(BOBA|JILL|JUJU|JUNE|MONA|ROMI)/i.test(mission) : /juvisy|massy|rungis/i.test(destination),
    demo: ['Juvisy', 'Massy - Palaiseau'],
  },
  bfm: {
    line: RER_C, from: 'Choisy-le-Roi', to: 'Bibliothèque François Mitterrand', ref: 'STIF:StopArea:SP:43110:',
    // Tous les trains partant de Choisy vers le nord s'y arrêtent.
    serves: (destination) =>
      /austerlitz|pontoise|beauchamp|invalides|versailles.ch[âa]teau|rive.gauche|saint.quentin/i.test(destination),
    demo: ['Pontoise', 'Gare d\'Austerlitz'],
  },
  'bfm-retour': {
    line: RER_C, from: 'Bibliothèque François Mitterrand', to: 'Choisy-le-Roi', ref: 'STIF:StopArea:SP:45301:',
    serves: (destination, mission) =>
      mission ? /^(BOBA|JILL|JUJU|JUNE|MONA|ROMI)/i.test(mission) : /juvisy|massy|rungis/i.test(destination),
    demo: ['Juvisy', 'Massy - Palaiseau'],
  },
  // Bus : chaque quai ne sert qu'un sens, il n'y a donc rien à filtrer par destination.
  tf1: {
    line: BUS_189, from: 'Issy-Val de Seine', to: 'Le Jour se Lève', ref: 'STIF:StopPoint:Q:27731:',
    serves: () => true,
    demo: ['Porte de Saint-Cloud', 'Porte de Saint-Cloud'],
  },
  'tf1-retour': {
    line: BUS_189, from: 'Abel Gance', to: 'Issy-Val de Seine', ref: 'STIF:StopPoint:Q:28639:',
    serves: () => true,
    demo: ['Clamart Georges Pompidou', 'Clamart Georges Pompidou'],
  },
  tvm: {
    line: TVM, from: 'Choisy-le-Roi RER', to: 'Saint-Maur - Créteil', ref: 'STIF:StopPoint:Q:7769:',
    serves: () => true, stops: TVM_EST,
    demo: ['Gare de Saint-Maur - Créteil', 'Gare de Saint-Maur - Créteil'],
  },
  'tvm-retour': {
    line: TVM, from: 'Choisy-le-Roi RER', to: 'Croix de Berny', ref: 'STIF:StopPoint:Q:36936:',
    serves: () => true, stops: TVM_OUEST,
    demo: ['Gare de la Croix de Berny', 'Marché International de Rungis'],
  },
  t9: {
    line: T9, from: 'Rouget de Lisle', to: 'Porte de Choisy', ref: 'STIF:StopPoint:Q:478986:',
    serves: () => true, stops: T9_NORD,
    demo: ['Porte de Choisy', 'Porte de Choisy'],
  },
  't9-retour': {
    line: T9, from: 'Rouget de Lisle', to: 'Orly - Gaston Viens', ref: 'STIF:StopPoint:Q:478978:',
    serves: () => true, stops: T9_SUD,
    demo: ['Orly - Gaston Viens', 'Christophe Colomb'],
  },
  // Certains 185 s'arrêtent à Louis Aragon : ils ne vont pas jusqu'au bout du trajet.
  b185: {
    line: BUS_185, from: 'Quartier du Port', to: 'Dauphin - Anatole France', ref: 'STIF:StopPoint:Q:21697:',
    serves: (destination) => !/aragon/i.test(destination),
    demo: ["Porte d'Italie", "Porte d'Italie"],
  },
  'b185-retour': {
    line: BUS_185, from: 'Dauphin - Anatole France', to: 'Quartier du Port', ref: 'STIF:StopPoint:Q:427373:',
    serves: (destination) => !/aragon/i.test(destination),
    demo: ['Choisy Sud', 'Choisy Sud'],
  },
};

const text = (field) => (Array.isArray(field) ? field[0]?.value : field?.value) ?? null;

function normalize(payload, route, now = Date.now()) {
  const delivery = payload?.Siri?.ServiceDelivery?.StopMonitoringDelivery?.[0];
  if (!delivery) throw new Error("Réponse inattendue de l'API.");

  return (delivery.MonitoredStopVisit ?? [])
    .map((visit) => {
      const journey = visit.MonitoredVehicleJourney;
      if (journey?.LineRef?.value !== route.line.id) return null;
      const call = journey.MonitoredCall ?? {};

      // RER : sans heure de départ, le train ne repart pas d'ici (terminus).
      // Bus : certains passages ne donnent que l'heure d'arrivée.
      const bus = route.line.vehicle !== 'train'; // bus et tram
      const expected = call.ExpectedDepartureTime ?? (bus ? call.ExpectedArrivalTime : null) ?? null;
      const aimed = call.AimedDepartureTime ?? (bus ? call.AimedArrivalTime : null) ?? null;
      const time = expected ?? aimed;
      if (!time || Date.parse(time) < now - 60_000) return null;

      const destination = text(call.DestinationDisplay) ?? text(journey.DestinationName) ?? 'Destination inconnue';
      const mission = text(journey.JourneyNote);
      if (!route.serves(destination, mission)) return null;

      return {
        id: journey.FramedVehicleJourneyRef?.DatedVehicleJourneyRef ?? `${aimed ?? time}|${destination}`,
        time,
        aimed,
        destination,
        mission,
        platform: text(call.ArrivalPlatformName) ?? text(call.DeparturePlatformName),
        cancelled: call.DepartureStatus === 'cancelled' || (bus && call.ArrivalStatus === 'cancelled'),
        delayed: call.DepartureStatus === 'delayed',
        atStop: call.VehicleAtStop === true,
      };
    })
    .filter(Boolean)
    .sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
}

function demoData(route, now = Date.now()) {
  const at = (min) => new Date(now + min * 60_000).toISOString();
  const train = (min, delay, destination, mission, platform, extra = {}) => ({
    id: `demo-${min}`, time: at(min + delay), aimed: at(min), destination, mission, platform,
    cancelled: false, delayed: delay > 0, atStop: false, ...extra,
  });
  const [a, b] = route.demo;
  const platform = route.line === RER_C ? '1' : null;
  return [
    train(2, 0, a, 'DEMO', platform),
    train(9, 4, b, 'DEMO', platform),
    train(17, 0, a, 'DEMO', platform, { cancelled: true }),
    train(32, 0, b, 'DEMO', null),
  ];
}

export const uniqueSiteCountNote = 'Les totaux décrivent les stations recensées, pas un nombre vérifié de sites uniques.';

export function getPossibleDuplicateDisclosure(stations) {
  const count = stations.filter((station) => station.possibleDuplicateOf != null).length;
  return {
    count,
    text: `${count} correspondances possibles sont signalées dans les détails et restent à confirmer.`,
  };
}

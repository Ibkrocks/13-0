// Nationality → flag-icons code (ISO 3166-1 alpha-2, or gb-xxx for home nations).
const CODES: Record<string, string> = {
  Argentina: 'ar', Australia: 'au', Austria: 'at', Belgium: 'be', Brazil: 'br',
  Bulgaria: 'bg', Cameroon: 'cm', Chile: 'cl', Colombia: 'co', Croatia: 'hr',
  'Czech Republic': 'cz', Denmark: 'dk', Ecuador: 'ec', England: 'gb-eng',
  Finland: 'fi', France: 'fr', Germany: 'de', Ghana: 'gh', Guinea: 'gn',
  Iceland: 'is', Ireland: 'ie', Italy: 'it', 'Ivory Coast': 'ci', Japan: 'jp',
  Mali: 'ml', Mexico: 'mx', Montenegro: 'me', Morocco: 'ma', Netherlands: 'nl',
  Nigeria: 'ng', 'North Macedonia': 'mk', 'Northern Ireland': 'gb-nir',
  Poland: 'pl', Portugal: 'pt', Romania: 'ro', Russia: 'ru', Scotland: 'gb-sct',
  Senegal: 'sn', Serbia: 'rs', 'South Africa': 'za', 'South Korea': 'kr',
  Spain: 'es', Sweden: 'se', Switzerland: 'ch', Togo: 'tg', Turkey: 'tr',
  Ukraine: 'ua', Uruguay: 'uy', Wales: 'gb-wls',
}

export function flagCode(nationality: string): string | null {
  return CODES[nationality] ?? null
}

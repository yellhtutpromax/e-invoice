import { countryDb, cityByCountryCode, stateCodeByCityName } from './data';

export { countryDb, cityByCountryCode, stateCodeByCityName };

export function citiesForCountry(countryCode) {
  if (!Object.hasOwn(countryDb, countryCode)) return [];
  const cities = cityByCountryCode[countryCode];
  return cities?.length ? cities.includes('Other') ? cities : [...cities, 'Other'] : ['Other'];
}

export function defaultCityForCountry(countryCode) {
  const cities = citiesForCountry(countryCode);
  if (countryCode === 'AE' || cities[0] === 'Other') return cities[0] || '';
  return '';
}

export function statesForCountry(countryCode) {
  if (!Object.hasOwn(countryDb, countryCode)) return [];
  if (countryCode === 'AE') return Object.entries(stateCodeByCityName).filter(([name]) => name !== 'Other');
  return [['Other', stateCodeByCityName.Other]];
}

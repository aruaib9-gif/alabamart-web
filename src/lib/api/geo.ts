import { api } from "./client";
import { endpoints } from "./endpoints";

/**
 * Delivery geography.
 *
 * Delivery charges are keyed on the backend's `state_id`, not a state name,
 * so checkout has to use this list rather than a hardcoded array of the 36
 * states. Lagos is split into nine delivery zones ("Lagos State Mainland A",
 * "Lagos State Island A", …) whose `description` holds a comma-separated
 * list of the areas each zone covers. Buyers pick an area, not a zone.
 */

export interface State {
  id: string;
  name: string;
  description: string | null;
}

export interface Country {
  id: string;
  country_name: string;
  description?: string | null;
}

/** One selectable Lagos area, mapped back to the zone that serves it. */
export interface LagosArea {
  area: string;
  stateId: string;
  zoneName: string;
}

export const geo = {
  states: () => api.get<State[]>(endpoints.states, { anonymous: true, revalidate: 3600 }),
  countries: () => api.get<Country[]>(endpoints.countries, { anonymous: true, revalidate: 3600 }),
};

const isLagos = (state: State) => state.name.toLowerCase().includes("lagos");

export function lagosZones(states: State[]): State[] {
  return states.filter(isLagos);
}

export function nonLagosStates(states: State[]): State[] {
  return states.filter((s) => !isLagos(s)).sort((a, b) => a.name.localeCompare(b.name));
}

/** Flattens every Lagos zone's `description` into a sorted list of areas. */
export function lagosAreas(states: State[]): LagosArea[] {
  const areas: LagosArea[] = [];
  for (const zone of lagosZones(states)) {
    if (!zone.description) continue;
    for (const raw of zone.description.split(",")) {
      const area = raw.trim();
      if (area) areas.push({ area, stateId: zone.id, zoneName: zone.name });
    }
  }
  return areas.sort((a, b) => a.area.localeCompare(b.area));
}

export function findState(states: State[], id: string | number): State | undefined {
  return states.find((s) => String(s.id) === String(id));
}

export function findCountry(countries: Country[], id: string | number): Country | undefined {
  return countries.find((c) => String(c.id) === String(id));
}

export const NIGERIA_COUNTRY_NAME = "Nigeria";

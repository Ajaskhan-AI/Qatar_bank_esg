import { generateDataset } from "./generate";
import type { Dataset } from "./types";

export * from "./types";
export { BANK } from "./bank";
export { SECTORS, SECTOR_NAMES, type Sector } from "./sectors";

// Generated once at module load. Deterministic.
export const DATA: Dataset = generateDataset();

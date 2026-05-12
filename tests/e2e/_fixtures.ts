import { mdbDataset } from '../../src/data/mdbs';

const mdbs = mdbDataset.mdbs as unknown as Record<string, { id: number }>;
const ids = Object.keys(mdbs);
export const FIRST_ID = ids.length > 0 ? Number(ids[0]) : undefined;

import data from "../../public/data/mdbs.json" with { type: "json" };
import type { MdbDataset } from "@/lib/types";

export const mdbDataset = data as MdbDataset;

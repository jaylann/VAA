import data from "../../public/data/theses.json" with { type: "json" };
import type { Dataset } from "@/lib/types";

export const dataset = data as Dataset;

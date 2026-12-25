export type Regulator = "ams1117" | "modern"

/** Dropout voltage: how far the input must stay above the output. */
export const DROPOUT: Record<Regulator, number> = { ams1117: 1.1, modern: 0.2 }

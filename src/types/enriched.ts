import type { Bildarchiv } from './app';

export type EnrichedBildarchiv = Bildarchiv & {
  kameraName: string;
};

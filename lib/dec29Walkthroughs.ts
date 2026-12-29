import type { ProblemData } from './problems';
import { smallestDigitsKey } from './dec29/smallestDigitsKey';
import { dateTurnedToBinary } from './dec29/dateTurnedToBinary';
import { smallestBitwisePredecessor } from './dec29/smallestBitwisePredecessor';
import { evenOddDigitBalance } from './dec29/evenOddDigitBalance';
import { lightsToCoverTheRoad } from './dec29/lightsToCoverTheRoad';

/** Dec 29 accepted-pool additions (#3270, #3280, #3314, #3340 on yash3100, plus held POD #3964 for pattern spread). Held unused: #3300 replaces-with-digit-sum, #3530 POD DAG profit. */
export const dec29Walkthroughs: Record<string, ProblemData> = {
  [smallestDigitsKey.slug]: smallestDigitsKey,
  [dateTurnedToBinary.slug]: dateTurnedToBinary,
  [smallestBitwisePredecessor.slug]: smallestBitwisePredecessor,
  [evenOddDigitBalance.slug]: evenOddDigitBalance,
  [lightsToCoverTheRoad.slug]: lightsToCoverTheRoad,
};

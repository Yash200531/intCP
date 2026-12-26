import type { ProblemData } from './problems';
import { divisibleVersusTheRest } from './dec26/divisibleVersusTheRest';
import { keepThatPairSum } from './dec26/keepThatPairSum';
import { longestOneWayRun } from './dec26/longestOneWayRun';
import { mostFrequentWinners } from './dec26/mostFrequentWinners';
import { oddTailOnesFirst } from './dec26/oddTailOnesFirst';

/** Dec 26 accepted-pool additions (#2894, #3038, #3105, #3005, #2864 on yash3100). POD #3842 held unused. */
export const dec26Walkthroughs: Record<string, ProblemData> = {
  [divisibleVersusTheRest.slug]: divisibleVersusTheRest,
  [keepThatPairSum.slug]: keepThatPairSum,
  [longestOneWayRun.slug]: longestOneWayRun,
  [mostFrequentWinners.slug]: mostFrequentWinners,
  [oddTailOnesFirst.slug]: oddTailOnesFirst,
};

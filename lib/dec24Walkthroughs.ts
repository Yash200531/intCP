import type { ProblemData } from './problems';
import { stringPairMirrors } from './dec24/stringPairMirrors';
import { liftBothEnds } from './dec24/liftBothEnds';
import { targetHoursTally } from './dec24/targetHoursTally';
import { halfSumSymmetricIntegers } from './dec24/halfSumSymmetricIntegers';
import { setBitIndexSum } from './dec24/setBitIndexSum';

/** Dec 24 accepted-pool additions (#2744, #2769, #2798, #2843, #2859 on yash3100). */
export const dec24Walkthroughs: Record<string, ProblemData> = {
  [stringPairMirrors.slug]: stringPairMirrors,
  [liftBothEnds.slug]: liftBothEnds,
  [targetHoursTally.slug]: targetHoursTally,
  [halfSumSymmetricIntegers.slug]: halfSumSymmetricIntegers,
  [setBitIndexSum.slug]: setBitIndexSum,
};

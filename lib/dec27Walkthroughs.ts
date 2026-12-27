import type { ProblemData } from './problems';
import { alternatingLightsInACircle } from './dec27/alternatingLightsInACircle';
import { pairTheEndsSmallestAverage } from './dec27/pairTheEndsSmallestAverage';
import { oneStepToDivisibleByThree } from './dec27/oneStepToDivisibleByThree';
import { goodPairsAcrossTwoArrays } from './dec27/goodPairsAcrossTwoArrays';
import { bouncingBallInAQueue } from './dec27/bouncingBallInAQueue';

/** Dec 27 accepted-pool additions (#3206, #3194, #3190, #3162, #3178 on yash3100). POD #3894 and older held candidates stay unused. */
export const dec27Walkthroughs: Record<string, ProblemData> = {
  [alternatingLightsInACircle.slug]: alternatingLightsInACircle,
  [pairTheEndsSmallestAverage.slug]: pairTheEndsSmallestAverage,
  [oneStepToDivisibleByThree.slug]: oneStepToDivisibleByThree,
  [goodPairsAcrossTwoArrays.slug]: goodPairsAcrossTwoArrays,
  [bouncingBallInAQueue.slug]: bouncingBallInAQueue,
};

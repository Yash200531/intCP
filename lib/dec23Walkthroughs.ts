import type { ProblemData } from './problems';
import { bstPairToTarget } from './dec23/bstPairToTarget';
import { commonWordsSmallestSum } from './dec23/commonWordsSmallestSum';
import { meetingPointChains } from './dec23/meetingPointChains';
import { allRootToLeafRoutes } from './dec23/allRootToLeafRoutes';
import { firstFaultyRelease } from './dec23/firstFaultyRelease';

/** Dec 23 accepted-pool additions (#653, #599, #160, #257, #278 on yash3100). */
export const dec23Walkthroughs: Record<string, ProblemData> = {
  [bstPairToTarget.slug]: bstPairToTarget,
  [commonWordsSmallestSum.slug]: commonWordsSmallestSum,
  [meetingPointChains.slug]: meetingPointChains,
  [allRootToLeafRoutes.slug]: allRootToLeafRoutes,
  [firstFaultyRelease.slug]: firstFaultyRelease,
};

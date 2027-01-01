import type { ProblemData } from './problems';
import { liftEachColumnIntoOrder } from './jan1/liftEachColumnIntoOrder';
import { oneStarTwoAnchors } from './jan1/oneStarTwoAnchors';
import { whenProductMeetsLcm } from './jan1/whenProductMeetsLcm';
import { zigzagEveryOtherSkipped } from './jan1/zigzagEveryOtherSkipped';
import { aroundTheCircleBiggestJump } from './jan1/aroundTheCircleBiggestJump';

/** Jan 1 accepted-pool additions (#3402, #3407, #3411, #3417, #3423 on yash3100). POD #278 First Bad Version excluded — already live as First Faulty Release. Held unused: #3396, #3345, POD #3530, #3300, POD #3894, #3842, #2788, #2315, POD #2262, reserve POD #319. */
export const jan1Walkthroughs: Record<string, ProblemData> = {
  [liftEachColumnIntoOrder.slug]: liftEachColumnIntoOrder,
  [oneStarTwoAnchors.slug]: oneStarTwoAnchors,
  [whenProductMeetsLcm.slug]: whenProductMeetsLcm,
  [zigzagEveryOtherSkipped.slug]: zigzagEveryOtherSkipped,
  [aroundTheCircleBiggestJump.slug]: aroundTheCircleBiggestJump,
};

import type { ProblemData } from './problems';
import { distinctLayersDownToK } from './dec31/distinctLayersDownToK';
import { hopAroundTheCircle } from './dec31/hopAroundTheCircle';
import { slowestButtonPress } from './dec31/slowestButtonPress';
import { middleCountsDouble } from './dec31/middleCountsDouble';
import { starCenterInTwoEdges } from './dec31/starCenterInTwoEdges';

/** Dec 31 accepted-pool additions (#3375, #3379, #3386, #3392, POD #1791 on yash3100). Held unused: #3396 minimum operations to make elements distinct (distinct-counting overlaps #3375), #3345 smallest divisible digit product (digit flavour overlaps the Dec 29 batch), POD #3530 DAG profit, #3300 digit-sum replacement, POD #3894 traffic signal, #3842 toggle light bulbs, #2788 split strings, #2315 count asterisks, POD #2262 total appeal, reserve POD #319 bulb switcher. */
export const dec31Walkthroughs: Record<string, ProblemData> = {
  [distinctLayersDownToK.slug]: distinctLayersDownToK,
  [hopAroundTheCircle.slug]: hopAroundTheCircle,
  [slowestButtonPress.slug]: slowestButtonPress,
  [middleCountsDouble.slug]: middleCountsDouble,
  [starCenterInTwoEdges.slug]: starCenterInTwoEdges,
};

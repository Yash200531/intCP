import type { ProblemData } from './problems';
import { twinIncreasingBlocks } from './dec30/twinIncreasingBlocks';
import { bouncingZeroCounter } from './dec30/bouncingZeroCounter';
import { tenDownToOne } from './dec30/tenDownToOne';
import { nextAllOnesNumber } from './dec30/nextAllOnesNumber';
import { kthLonelyString } from './dec30/kthLonelyString';

/** Dec 30 accepted-pool additions (#3349, #3354, #3360, #3370, POD #2053 on yash3100). Held unused: #3345 smallest divisible digit product (digit flavour overlaps the Dec 29 batch), POD #3530 DAG profit, #3300 digit-sum replacement, POD #3894 traffic signal, #3842 toggle light bulbs, #2788 split strings, #2315 count asterisks, POD #2262 total appeal, reserve POD #319 bulb switcher. */
export const dec30Walkthroughs: Record<string, ProblemData> = {
  [twinIncreasingBlocks.slug]: twinIncreasingBlocks,
  [bouncingZeroCounter.slug]: bouncingZeroCounter,
  [tenDownToOne.slug]: tenDownToOne,
  [nextAllOnesNumber.slug]: nextAllOnesNumber,
  [kthLonelyString.slug]: kthLonelyString,
};

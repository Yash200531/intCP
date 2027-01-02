import type { ProblemData } from './problems';
import { eachWindowLooksBack } from './jan2/eachWindowLooksBack';
import { evenTotalEverySplitCounts } from './jan2/evenTotalEverySplitCounts';
import { adjacentDigitsHonestCounts } from './jan2/adjacentDigitsHonestCounts';
import { tallestOddSmallestEven } from './jan2/tallestOddSmallestEven';
import { biggerThanDistanceKN } from './jan2/biggerThanDistanceKN';

/** Jan 2 accepted-pool additions (#3427, #3432, #3438, #3442, #3452 on yash3100, delivered 08:09 IST). POD #1796 Second Largest Digit in a String held as unused reserve (no swap needed — all five pool picks were absent on main with distinct patterns). Held unused carried forward: #3396, #3345, POD #3530, #3300, POD #3894, #3842, #2788, #2315, POD #2262, reserve POD #319, plus POD #1796. */
export const jan2Walkthroughs: Record<string, ProblemData> = {
  [eachWindowLooksBack.slug]: eachWindowLooksBack,
  [evenTotalEverySplitCounts.slug]: evenTotalEverySplitCounts,
  [adjacentDigitsHonestCounts.slug]: adjacentDigitsHonestCounts,
  [tallestOddSmallestEven.slug]: tallestOddSmallestEven,
  [biggerThanDistanceKN.slug]: biggerThanDistanceKN,
};

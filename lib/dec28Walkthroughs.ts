import type { ProblemData } from './problems';
import { cyclicShiftCipher } from './dec28/cyclicShiftCipher';
import { coinGameLastMove } from './dec28/coinGameLastMove';
import { tallestTriangleYouCanBuild } from './dec28/tallestTriangleYouCanBuild';
import { snakeThroughTheMatrix } from './dec28/snakeThroughTheMatrix';
import { multiplyTheSmallestKTimes } from './dec28/multiplyTheSmallestKTimes';

/** Dec 28 accepted-pool additions (#3210, #3222, #3200, #3248, #3264 on yash3100). Reserve POD #3964 and older held candidates stay unused. */
export const dec28Walkthroughs: Record<string, ProblemData> = {
  [cyclicShiftCipher.slug]: cyclicShiftCipher,
  [coinGameLastMove.slug]: coinGameLastMove,
  [tallestTriangleYouCanBuild.slug]: tallestTriangleYouCanBuild,
  [snakeThroughTheMatrix.slug]: snakeThroughTheMatrix,
  [multiplyTheSmallestKTimes.slug]: multiplyTheSmallestKTimes,
};

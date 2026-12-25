import type { ProblemData } from './problems';
import { threeSidesOneTriangle } from './dec25/threeSidesOneTriangle';
import { doubleAndMissingNumber } from './dec25/doubleAndMissingNumber';
import { wordsHoldingTheLetter } from './dec25/wordsHoldingTheLetter';
import { keyboardThatReverses } from './dec25/keyboardThatReverses';
import { fourButtonsHowManyLights } from './dec25/fourButtonsHowManyLights';

/** Dec 25 accepted-pool additions (#3024, #2965, #2942, #2810, POD #672 on yash3100). */
export const dec25Walkthroughs: Record<string, ProblemData> = {
  [threeSidesOneTriangle.slug]: threeSidesOneTriangle,
  [doubleAndMissingNumber.slug]: doubleAndMissingNumber,
  [wordsHoldingTheLetter.slug]: wordsHoldingTheLetter,
  [keyboardThatReverses.slug]: keyboardThatReverses,
  [fourButtonsHowManyLights.slug]: fourButtonsHowManyLights,
};

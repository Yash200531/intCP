import type { ProblemData } from './problems';

/** Dec 22 accepted-pool additions. These are merged into the main catalog in lib/problems.ts. */
export const dailyWalkthroughs: Record<string, ProblemData> = {
  'crossed-diagonal-total': {
    slug: 'crossed-diagonal-total',
    title: 'Crossed Diagonal Total',
    number: 1572,
    difficulty: 'Easy',
    tags: ['Array', 'Matrix'],
    description: 'Add the primary and secondary diagonals of a square matrix, counting their shared center only once.',
    leetcodeUrl: 'https://leetcode.com/problems/matrix-diagonal-sum/',
    solutions: [
      { language: 'java', code: `class Solution {
    public int diagonalSum(int[][] mat) {
        int n = mat.length;
        int sum = 0;
        for (int row = 0; row < n; row++) {
            sum += mat[row][row];
            int otherColumn = n - 1 - row;
            if (otherColumn != row) {
                sum += mat[row][otherColumn];
            }
        }
        return sum;
    }
}` },
      { language: 'cpp', code: `class Solution {
public:
    int diagonalSum(vector<vector<int>>& mat) {
        int n = mat.size();
        int sum = 0;
        for (int row = 0; row < n; row++) {
            sum += mat[row][row];
            int otherColumn = n - 1 - row;
            if (otherColumn != row) {
                sum += mat[row][otherColumn];
            }
        }
        return sum;
    }
};` },
    ],
    sections: [
      { id: 'problem', title: 'Problem Statement', content: `<p>Given an <code>n × n</code> square matrix, add every value on its top-left-to-bottom-right diagonal and every value on its top-right-to-bottom-left diagonal. If both diagonals meet in the same cell, include that cell once.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: mat = [[1,2,3],[4,5,6],[7,8,9]]<br>Output: 25<br>Diagonal values: 1 + 5 + 9 + 3 + 7.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: mat = [[1,1,1,1],[1,1,1,1],[1,1,1,1],[1,1,1,1]]<br>Output: 8</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: mat = [[5]]<br>Output: 5</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li>The matrix is square: <code>n == mat.length == mat[i].length</code>.</li><li><code>1 &lt;= n &lt;= 100</code>.</li><li><code>1 &lt;= mat[i][j] &lt;= 100</code>.</li></ul>` },
      { id: 'intuition', title: 'Intuition', content: `<p>Every row contributes one primary-diagonal cell at column <code>row</code> and one secondary-diagonal cell at column <code>n - 1 - row</code>. So we can scan rows once instead of walking two diagonals separately.</p><p>For an odd-sized matrix, the two column choices are equal in the middle row. A small equality check prevents that center value from being added twice.</p>` },
      { id: 'approach', title: 'Approach: Visit Both Diagonal Cells Per Row', content: `<ol><li>Set <code>sum</code> to 0 and let <code>n</code> be the matrix size.</li><li>For each row <code>r</code>, add <code>mat[r][r]</code>, the primary-diagonal entry.</li><li>Compute the other column as <code>n - 1 - r</code>.</li><li>Add <code>mat[r][n - 1 - r]</code> only when that column differs from <code>r</code>.</li><li>Return the accumulated sum.</li></ol>` },
      { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace the 3 × 3 example:</p><ol><li><strong>Row 0:</strong> primary is <code>mat[0][0] = 1</code>, other column is 2, so add <code>mat[0][2] = 3</code>. Sum = 4.</li><li><strong>Row 1:</strong> both formulas select column 1. Add the center <code>mat[1][1] = 5</code> once. Sum = 9.</li><li><strong>Row 2:</strong> add <code>mat[2][2] = 9</code> and <code>mat[2][0] = 7</code>. Sum = 25.</li></ol><p>The center overlap happens only when <code>n</code> is odd; the same condition is handled by comparing the two column indices.</p>` },
      { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — We inspect at most two cells in each of the <code>n</code> rows.</p><p><strong>Extra space: O(1)</strong> — The running sum and indices use constant space.</p>` },
      { id: 'learnings', title: 'Key Learnings', content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Index by row:</strong> Each diagonal has a direct column formula, so no extra traversal structure is needed.</li><li><strong>Handle overlap explicitly:</strong> Odd matrices share their center; compare coordinates before adding.</li><li><strong>One pass is enough:</strong> Both diagonal contributions can be gathered during the same row loop.</li></ul>` },
      { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Adding both diagonal positions unconditionally double-counts the center of an odd-sized matrix.</li><li>For the secondary diagonal use <code>n - 1 - row</code>, not <code>n - row</code>; the last valid column is <code>n - 1</code>.</li><li>The one-cell matrix is a useful edge case: its only value belongs to both diagonals but must be counted once.</li></ul>` },
    ],
    annotationTarget: { start: 'int otherColumn = n - 1 - row;', end: 'sum += mat[row][otherColumn];', explanation: 'The mirror column moves from the right edge toward the left. Compare it with the row index so the shared center is not added a second time.' },
  },
  'increment-decrement-ledger': {
    slug: 'increment-decrement-ledger',
    title: 'Increment-Decrement Ledger',
    number: 2011,
    difficulty: 'Easy',
    tags: ['Array', 'Simulation'],
    description: 'Simulate a list of four possible increment and decrement operations on a variable that starts at zero.',
    leetcodeUrl: 'https://leetcode.com/problems/final-value-of-variable-after-performing-operations/',
    solutions: [
      { language: 'java', code: `class Solution {
    public int finalValueAfterOperations(String[] operations) {
        int value = 0;
        for (String operation : operations) {
            if (operation.charAt(1) == '+') {
                value++;
            } else {
                value--;
            }
        }
        return value;
    }
}` },
      { language: 'cpp', code: `class Solution {
public:
    int finalValueAfterOperations(vector<string>& operations) {
        int value = 0;
        for (string operation : operations) {
            if (operation[1] == '+') {
                value++;
            } else {
                value--;
            }
        }
        return value;
    }
};` },
    ],
    sections: [
      { id: 'problem', title: 'Problem Statement', content: `<p>A tiny language changes one integer variable <code>X</code>. The variable starts at 0. Each operation is one of <code>++X</code>, <code>X++</code>, <code>--X</code>, or <code>X--</code>, so it either adds one or subtracts one.</p><p>Given the operations in order, return the final value.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: operations = ["--X","X++","X++"]<br>Output: 1<br>Trace: 0 → -1 → 0 → 1.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: operations = ["++X","++X","X++"]<br>Output: 3</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: operations = ["X++","++X","--X","X--"]<br>Output: 0</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= operations.length &lt;= 100</code>.</li><li>Each entry is exactly one of the four listed operations.</li></ul>` },
      { id: 'intuition', title: 'Intuition', content: `<p>The position of the plus or minus signs does not change the effect: both increment forms add one, and both decrement forms subtract one. In every valid operation, the sign is at index 1, so inspecting that character tells us the update.</p><p>Apply each update in order. This is a direct simulation: one pass and a single running integer.</p>` },
      { id: 'approach', title: 'Approach: Simulate the Sign', content: `<ol><li>Start <code>value</code> at 0.</li><li>Visit each operation string once.</li><li>If its middle character is <code>'+'</code>, increment <code>value</code>; otherwise decrement it.</li><li>Return <code>value</code> after the last operation.</li></ol>` },
      { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>For <code>["--X", "X++", "X++"]</code>:</p><ol><li>Start at <code>0</code>.</li><li><code>--X</code> has a minus sign in the middle: value becomes <code>-1</code>.</li><li><code>X++</code> has a plus sign: value becomes <code>0</code>.</li><li>The last <code>X++</code> raises it to <code>1</code>; return 1.</li></ol><p>Prefix and postfix forms are not executed as real language expressions here; they are labels for the same one-step change.</p>` },
      { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(m)</strong> — Each of the <code>m</code> operation strings is checked once.</p><p><strong>Extra space: O(1)</strong> — Only the running value is needed.</p>` },
      { id: 'learnings', title: 'Key Learnings', content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Find the invariant:</strong> The sign is always in the middle, so there is no need to compare four whole strings.</li><li><strong>Simulate in order:</strong> The current value summarizes every operation already processed.</li><li><strong>Keep it simple:</strong> The input guarantees valid operations, so no parser or extra data structure is necessary.</li></ul>` },
      { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Starting from 1 instead of 0 changes every result.</li><li>Checking the first or last character is brittle because both prefix and postfix forms exist; the middle sign handles all four.</li><li>Do not treat <code>++X</code> and <code>X++</code> as two increments—the entire operation changes the variable once.</li></ul>` },
    ],
    annotationTarget: { start: "if (operation.charAt(1) == '+')", end: 'value--;', explanation: 'Every operation puts its sign at index 1. That one character determines whether the running value moves up or down by exactly one.' },
  },
  'position-code-sentence': {
    slug: 'position-code-sentence',
    title: 'Position-Code Sentence',
    number: 1859,
    difficulty: 'Easy',
    tags: ['String', 'Parsing', 'Sorting'],
    description: 'Rebuild a sentence by using the final digit on each shuffled word as its one-based position.',
    leetcodeUrl: 'https://leetcode.com/problems/sorting-the-sentence/',
    solutions: [
      { language: 'java', code: `class Solution {
    public String sortSentence(String s) {
        String[] words = s.split(" ");
        String[] ordered = new String[words.length];
        for (String word : words) {
            int position = word.charAt(word.length() - 1) - '1';
            ordered[position] = word.substring(0, word.length() - 1);
        }
        return String.join(" ", ordered);
    }
}` },
      { language: 'cpp', code: `class Solution {
public:
    string sortSentence(string s) {
        stringstream stream(s);
        vector<string> ordered(9);
        string word;
        int count = 0;
        while (stream >> word) {
            int position = word.back() - '1';
            word.pop_back();
            ordered[position] = word;
            count++;
        }
        string answer = "";
        for (int i = 0; i < count; i++) {
            if (i > 0) answer += " ";
            answer += ordered[i];
        }
        return answer;
    }
};` },
    ],
    sections: [
      { id: 'problem', title: 'Problem Statement', content: `<p>Each word in a shuffled sentence has a digit appended to its end. That digit gives the word's original one-based position. Put the words back in that order and remove the digits.</p><p>The sentence has at most nine words, with exactly one space between words.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "is2 sentence4 This1 a3"<br>Output: "This is a sentence"</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "Myself2 Me1 I4 and3"<br>Output: "Me Myself and I"</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>2 &lt;= s.length &lt;= 200</code>.</li><li>The sentence has 1 to 9 words, separated by one space with no leading or trailing space.</li><li>Letters may be upper- or lowercase; position digits are from 1 through 9.</li></ul>` },
      { id: 'intuition', title: 'Intuition', content: `<p>The words arrive in a random order, but each carries its destination. This is not a comparison sort: read the final digit, place the word directly into that slot, then join the slots from left to right.</p><p>Because positions are unique and bounded by nine, a small output array is enough. Removing the last character recovers the original word.</p>` },
      { id: 'approach', title: 'Approach: Place Words by Their Tags', content: `<ol><li>Split the sentence at its single spaces.</li><li>For each token, read its last character and convert digit <code>1</code> through <code>9</code> to zero-based index <code>0</code> through <code>8</code>.</li><li>Store the token without its final digit in that output slot.</li><li>Join the filled slots with one space and return the result.</li></ol>` },
      { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Input: <code>"is2 sentence4 This1 a3"</code>.</p><ol><li><code>is2</code> has position 2, so place <code>is</code> in slot 2.</li><li><code>sentence4</code> goes to slot 4 as <code>sentence</code>.</li><li><code>This1</code> goes to slot 1; <code>a3</code> goes to slot 3.</li><li>Read the slots in order: <code>This</code>, <code>is</code>, <code>a</code>, <code>sentence</code>. Join them to get <strong>"This is a sentence"</strong>.</li></ol>` },
      { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(L)</strong> — Splitting, placing and joining process the sentence's <code>L</code> characters once.</p><p><strong>Extra space: O(L)</strong> — The output slots hold all words without their trailing digits.</p>` },
      { id: 'learnings', title: 'Key Learnings', content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Use the information already attached:</strong> A direct position tag avoids a comparison sort.</li><li><strong>Convert indexing carefully:</strong> A one-based digit needs a one-step adjustment for a zero-based array.</li><li><strong>Separate payload from metadata:</strong> Keep the word text, but remove its final position marker before returning it.</li></ul>` },
      { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Use the digit as a zero-based index only after subtracting 1.</li><li>Remove just the final digit; letters earlier in the word belong to the answer.</li><li>Join words with exactly one space, without leaving a leading or trailing space.</li></ul>` },
    ],
    annotationTarget: { start: 'int position = word.charAt(word.length() - 1) - \'1\';', end: 'ordered[position] = word.substring(0, word.length() - 1);', explanation: 'The final digit gives the destination slot. Strip that one marker and store the remaining word directly in place.' },
  },
  'longest-sentence-count': {
    slug: 'longest-sentence-count',
    title: 'Longest Sentence Count',
    number: 2114,
    difficulty: 'Easy',
    tags: ['String', 'Counting'],
    description: 'Find which sentence has the most words by counting its spaces and adding one.',
    leetcodeUrl: 'https://leetcode.com/problems/maximum-number-of-words-found-in-sentences/',
    solutions: [
      { language: 'java', code: `class Solution {
    public int mostWordsFound(String[] sentences) {
        int maximum = 0;
        for (String sentence : sentences) {
            int words = 1;
            for (int i = 0; i < sentence.length(); i++) {
                if (sentence.charAt(i) == ' ') {
                    words++;
                }
            }
            maximum = Math.max(maximum, words);
        }
        return maximum;
    }
}` },
      { language: 'cpp', code: `class Solution {
public:
    int mostWordsFound(vector<string>& sentences) {
        int maximum = 0;
        for (const string& sentence : sentences) {
            int words = 1;
            for (char ch : sentence) {
                if (ch == ' ') words++;
            }
            maximum = max(maximum, words);
        }
        return maximum;
    }
};` },
    ],
    sections: [
      { id: 'problem', title: 'Problem Statement', content: `<p>Each string is a sentence whose words are separated by a single space. Return the greatest word count among all the sentences.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: ["alice and bob love leetcode", "i think so too", "this is great thanks very much"]<br>Word counts: 5, 4, 6<br>Output: 6</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: ["please wait", "continue to fight", "continue to win"]<br>Word counts: 2, 3, 3<br>Output: 3</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= sentences.length &lt;= 100</code>.</li><li>Each sentence has length from 1 to 100 and contains lowercase English letters and spaces.</li><li>There are no leading or trailing spaces; words are separated by one space.</li></ul>` },
      { id: 'intuition', title: 'Intuition', content: `<p>In a sentence with no leading or trailing spaces and one space between neighboring words, every space marks a boundary between two words. Therefore word count is <code>spaces + 1</code>.</p><p>Count each sentence independently and keep the largest count seen. We do not need to build arrays of words.</p>` },
      { id: 'approach', title: 'Approach: Count Boundaries', content: `<ol><li>Set <code>maximum</code> to 0.</li><li>For each sentence, start <code>words</code> at 1 because even a sentence with no spaces has one word.</li><li>Scan its characters and increment <code>words</code> for each space.</li><li>Update <code>maximum</code> and return it after all sentences.</li></ol>` },
      { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>For the first example:</p><ol><li><code>"alice and bob love leetcode"</code> has four spaces, so it has 5 words. Maximum = 5.</li><li><code>"i think so too"</code> has three spaces, so it has 4 words. Maximum stays 5.</li><li><code>"this is great thanks very much"</code> has five spaces, so it has 6 words. Maximum becomes 6.</li><li>Return <strong>6</strong>.</li></ol>` },
      { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(T)</strong> — Every character across all sentences is checked once.</p><p><strong>Extra space: O(1)</strong> — We keep only the current count and the maximum.</p>` },
      { id: 'learnings', title: 'Key Learnings', content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Count separators:</strong> Under the spacing guarantee, spaces plus one equals words.</li><li><strong>Keep a running maximum:</strong> Each sentence can be discarded after its count is compared.</li><li><strong>Use the constraints:</strong> No repeated, leading or trailing spaces means no special cleanup is needed.</li></ul>` },
      { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Starting a count at zero misses the first word; initialize each sentence at one.</li><li>Counting only spaces returns one less than the number of words.</li><li>If spacing guarantees changed, repeated spaces would need special handling; here they are explicitly absent.</li></ul>` },
    ],
    annotationTarget: { start: 'int words = 1;', end: 'words++;', explanation: 'A valid sentence begins with a word. Every later space starts one more word, so the count begins at one and grows at each boundary.' },
  },
  'keep-common-letters': {
    slug: 'keep-common-letters',
    title: 'Keep the Common Letters',
    number: 3545,
    difficulty: 'Medium',
    tags: ['String', 'Hash Table', 'Greedy', 'Sorting'],
    description: 'Remove as few characters as possible so no more than k distinct letters remain, deleting the rarest letter groups first.',
    leetcodeUrl: 'https://leetcode.com/problems/minimum-deletions-for-at-most-k-distinct-characters/',
    solutions: [
      { language: 'java', code: `class Solution {
    public int minDeletion(String s, int k) {
        int[] frequency = new int[26];
        for (char ch : s.toCharArray()) {
            frequency[ch - 'a']++;
        }

        List<Integer> counts = new ArrayList<>();
        for (int count : frequency) {
            if (count > 0) counts.add(count);
        }
        Collections.sort(counts);

        int removeGroups = Math.max(0, counts.size() - k);
        int deletions = 0;
        for (int i = 0; i < removeGroups; i++) {
            deletions += counts.get(i);
        }
        return deletions;
    }
}` },
      { language: 'cpp', code: `class Solution {
public:
    int minDeletion(string s, int k) {
        vector<int> frequency(26, 0);
        for (char ch : s) {
            frequency[ch - 'a']++;
        }

        vector<int> counts;
        for (int count : frequency) {
            if (count > 0) counts.push_back(count);
        }
        sort(counts.begin(), counts.end());

        int removeGroups = max(0, (int)counts.size() - k);
        int deletions = 0;
        for (int i = 0; i < removeGroups; i++) {
            deletions += counts[i];
        }
        return deletions;
    }
};` },
    ],
    sections: [
      { id: 'problem', title: 'Problem Statement', content: `<p>Given a lowercase string and a number <code>k</code>, delete characters until the remaining string contains at most <code>k</code> different letters. Return the fewest characters that must be deleted.</p><p>When a letter is removed, all of its copies must go: deleting some copies but keeping that same letter does not reduce the number of distinct letters.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "abc", k = 2<br>Output: 1<br>Remove any one of the three letters.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "aabb", k = 2<br>Output: 0</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "yyyzz", k = 1<br>Output: 2<br>Remove both z characters and keep yyy.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= s.length &lt;= 16</code>.</li><li><code>1 &lt;= k &lt;= 16</code>.</li><li><code>s</code> contains only lowercase English letters.</li></ul>` },
      { id: 'intuition', title: 'Intuition', content: `<p>Suppose the string has <code>d</code> distinct letters. If <code>d &lt;= k</code>, nothing needs to be removed. Otherwise exactly <code>d - k</code> letter groups must disappear.</p><p>To minimize deleted characters, remove the groups with the smallest frequencies. Count each letter, sort the nonzero counts, and add the first <code>d - k</code> counts. This is a frequency-and-greedy solution—not a sliding window—because keeping a letter means keeping its entire group.</p>` },
      { id: 'approach', title: 'Approach: Delete the Rarest Groups', content: `<ol><li>Count occurrences of each of the 26 letters.</li><li>Collect only the positive frequencies and sort them from smallest to largest.</li><li>Compute how many distinct groups must go: <code>max(0, distinct - k)</code>.</li><li>Add that many smallest frequencies to the deletion total.</li><li>Return the total. Removing a complete group is always the cheapest way to reduce the distinct count by one.</li></ol>` },
      { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>For <code>s = "yyyzz"</code> and <code>k = 1</code>:</p><ol><li>Count letters: <code>y → 3</code>, <code>z → 2</code>. There are 2 distinct letters.</li><li>We need to remove <code>2 - 1 = 1</code> group.</li><li>Sort the counts: <code>[2, 3]</code>. The smallest group is the two z characters.</li><li>Delete those 2 characters; <code>yyy</code> remains with one distinct letter. Return <strong>2</strong>.</li></ol><p>If two groups tie for smallest frequency, either one gives the same minimum deletion count.</p>` },
      { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n + σ log σ)</strong> — Count the <code>n</code> characters, then sort at most <code>σ = 26</code> positive letter frequencies.</p><p><strong>Extra space: O(σ)</strong> — The frequency table and list each hold at most 26 counts.</p>` },
      { id: 'learnings', title: 'Key Learnings', content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Delete by groups:</strong> A distinct letter disappears only when all its copies are removed.</li><li><strong>Greedy by cost:</strong> Each removed group reduces the distinct count by one, so choose the smallest deletion cost first.</li><li><strong>Check the no-op case:</strong> If the current distinct count is already at most <code>k</code>, the answer is zero.</li></ul>` },
      { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Deleting a single character from a frequent letter may not reduce the distinct count at all.</li><li>Do not delete the most frequent groups; they cost more characters to remove.</li><li>When <code>k</code> is at least the number of distinct letters, the deletion count must stay zero.</li></ul>` },
    ],
    annotationTarget: { start: 'int removeGroups = Math.max(0, counts.size() - k);', end: 'deletions += counts.get(i);', explanation: 'Each deleted letter group reduces the distinct count by one. Sorting frequencies makes the first required groups the least costly ones to remove.' },
  },
};

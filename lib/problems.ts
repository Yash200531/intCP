export interface ProblemSection {
  id: string;
  title: string;
  content: string; // HTML content
}

export interface CodeSolution {
  language: 'java' | 'cpp';
  code: string;
}

export interface ProblemData {
  slug: string;
  title: string;
  number: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  tags: string[];
  description: string;
  leetcodeUrl: string;
  solutions: CodeSolution[];
  sections: ProblemSection[];
  annotationTarget?: {
    start: string;
    end: string;
    explanation: string;
  };
}

import { dailyWalkthroughs } from './dailyWalkthroughs';
import { dec23Walkthroughs } from './dec23Walkthroughs';
import { dec24Walkthroughs } from './dec24Walkthroughs';
import { dec25Walkthroughs } from './dec25Walkthroughs';
import { dec26Walkthroughs } from './dec26Walkthroughs';
import { dec27Walkthroughs } from './dec27Walkthroughs';
import { dec28Walkthroughs } from './dec28Walkthroughs';
import { dec29Walkthroughs } from './dec29Walkthroughs';
import { dec30Walkthroughs } from './dec30Walkthroughs';
import { dec31Walkthroughs } from './dec31Walkthroughs';
import { jan1Walkthroughs } from './jan1Walkthroughs';
import { jan2Walkthroughs } from './jan2Walkthroughs';

const baseProblems: Record<string, ProblemData> = {
  'target-pair-match': {
    slug: 'target-pair-match',
    title: 'Target Pair Match',
    number: 1,
    difficulty: 'Easy',
    tags: ['Array', 'Hash Table'],
    description: 'Given an array of integers nums and an integer target, return indices of the two numbers that add up to target.',
    leetcodeUrl: 'https://leetcode.com/problems/two-sum/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> map = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int complement = target - nums[i];
            if (map.containsKey(complement)) {
                return new int[] { map.get(complement), i };
            }
            map.put(nums[i], i);
        }
        return new int[] {};
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<int, int> map;
        for (int i = 0; i < nums.size(); i++) {
            int complement = target - nums[i];
            if (map.find(complement) != map.end()) {
                return { map[complement], i };
            }
            map[nums[i]] = i;
        }
        return {};
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given an array of integers <code>nums</code> and an integer <code>target</code>, return indices of the two numbers that add up to <code>target</code>.</p><p>You may assume that each input has exactly one solution, and you may not use the same element twice. You can return the answer in any order.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [2,7,11,15], target = 9<br>Output: [0,1]<br>Explanation: nums[0] + nums[1] = 2 + 7 = 9.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [3,2,4], target = 6<br>Output: [1,2]</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [3,3], target = 6<br>Output: [0,1]</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>2 &lt;= nums.length &lt;= 10⁴</code></li><li><code>-10⁹ &lt;= nums[i] &lt;= 10⁹</code></li><li><code>-10⁹ &lt;= target &lt;= 10⁹</code></li><li>Only one valid answer exists.</li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>The brute-force way checks every pair — that's <code>O(N²)</code> and simple but slow. The key insight is that for any number <code>nums[i]</code>, its complement <code>target - nums[i]</code> must already exist somewhere in the array if a valid pair exists.</p><p>A hash map lets us store each number as we iterate, giving us <code>O(1)</code> lookups for the complement. This turns the problem into a single pass through the array: for each element, check if its complement has already been seen; if yes, return both indices; otherwise, store the current element and continue.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: One-Pass Hash Map',
        content: `<p>We maintain a hash map that records each element's value as the key and its index as the value. As we traverse the array, we compute the complement needed to reach the target.</p><ol><li>Create an empty hash map to store <code>nums[i] → i</code> mappings.</li><li>Loop through the array with index <code>i</code> from 0 to <code>nums.length - 1</code>.</li><li>For each element, compute <code>complement = target - nums[i]</code>.</li><li>If <code>complement</code> already exists in the map, we have found the pair — return <code>[map[complement], i]</code>.</li><li>Otherwise, insert <code>nums[i]</code> with its index <code>i</code> into the map.</li></ol>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — The array is traversed exactly once. Each hash map lookup and insertion runs in O(1) average time.</p><p><strong>Space Complexity: O(N)</strong> — In the worst case, we store almost every element in the hash map before finding the match.</p>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>nums = [2, 7, 11, 15], target = 9</code>:</p><ol><li><strong>i=0, nums[0]=2:</strong> complement = 9 - 2 = 7. Map is empty → 7 not found. Store {2: 0}.</li><li><strong>i=1, nums[1]=7:</strong> complement = 9 - 7 = 2. Check map → 2 exists at index 0! Return <strong>[0, 1]</strong>.</li></ol><p style="margin-top:16px;">Trace on <code>nums = [3, 2, 4], target = 6</code>:</p><ol><li><strong>i=0, nums[0]=3:</strong> complement = 3. Map empty → not found. Store {3: 0}.</li><li><strong>i=1, nums[1]=2:</strong> complement = 4. Not in map. Store {3: 0, 2: 1}.</li><li><strong>i=2, nums[2]=4:</strong> complement = 2. Check map → 2 exists at index 1! Return <strong>[1, 2]</strong>.</li></ol><p style="margin-top:12px;">Notice we check <em>before</em> storing. If we stored first, element at i=0 in [3,3] with target 6 would find itself — returning [0, 0] instead of [0, 1].</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Space–Time Trade-off:</strong> Using a hash map consumes O(N) space but reduces time from O(N²) to O(N) — the most common optimisation pattern in algorithmic problem solving.</li><li><strong>Complement Thinking:</strong> Instead of checking all pairs, reframe the problem as "does my complement exist?" — a strategy that generalises to many array problems.</li><li><strong>One-Pass vs Two-Pass:</strong> Solving in a single pass avoids a separate insertion loop and elegantly handles duplicates by checking before storing the current element.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid #e0e0e0;"><th style="text-align:left;padding:12px 16px;font-weight:600;color:#1d1d1f;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;color:#1d1d1f;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;color:#1d1d1f;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;color:#1d1d1f;font-size:13px;">The Insight</th></tr></thead><tbody><tr style="border-bottom:1px solid #f0f0f0;"><td style="padding:12px 16px;font-weight:500;color:#1d1d1f;">Brute Force</td><td style="padding:12px 16px;"><span style="font-family:var(--font-fragment,var(--font-mono));font-size:12px;background:#f5f5f7;padding:2px 8px;border-radius:4px;color:#1d1d1f;">O(N²)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-fragment,var(--font-mono));font-size:12px;background:#f5f5f7;padding:2px 8px;border-radius:4px;color:#1d1d1f;">O(1)</span></td><td style="padding:12px 16px;color:#333;font-size:13px;">Nested loops check every possible pair.</td></tr><tr style="border-bottom:1px solid #f0f0f0;background:#fafafa;"><td style="padding:12px 16px;font-weight:500;color:#1d1d1f;">Two-Pass Hash Map</td><td style="padding:12px 16px;"><span style="font-family:var(--font-fragment,var(--font-mono));font-size:12px;background:#f5f5f7;padding:2px 8px;border-radius:4px;color:#1d1d1f;">O(N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-fragment,var(--font-mono));font-size:12px;background:#f5f5f7;padding:2px 8px;border-radius:4px;color:#1d1d1f;">O(N)</span></td><td style="padding:12px 16px;color:#333;font-size:13px;">Trades space for speed by mapping values to indices first.</td></tr><tr><td style="padding:12px 16px;font-weight:500;color:#1d1d1f;">One-Pass Hash Map</td><td style="padding:12px 16px;"><span style="font-family:var(--font-fragment,var(--font-mono));font-size:12px;background:rgba(0,102,204,0.06);padding:2px 8px;border-radius:4px;color:#0066cc;font-weight:500;">O(N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-fragment,var(--font-mono));font-size:12px;background:rgba(0,102,204,0.06);padding:2px 8px;border-radius:4px;color:#0066cc;font-weight:500;">O(N)</span></td><td style="padding:12px 16px;color:#0066cc;font-size:13px;font-weight:500;">Optimal. Checks for the complement while building the map simultaneously.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'int complement',
      end: 'map.put(nums[i], i);',
      explanation: 'The core insight: check before you store. Instead of checking all pairs (O(N²)), the hash map lets each element ask: "Has my complement already been seen?" The order matters — you first check if the complement exists, then store the current element to avoid matching an element with itself.',
    },
  },

  'symmetrical-integer-check': {
    slug: 'symmetrical-integer-check',
    title: 'Symmetrical Integer Check',
    number: 9,
    difficulty: 'Easy',
    tags: ['Math'],
    description: 'Given an integer x, return true if x is a palindrome, and false otherwise.',
    leetcodeUrl: 'https://leetcode.com/problems/palindrome-number/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public boolean isPalindrome(int x) {
        if (x < 0 || (x % 10 == 0 && x != 0)) return false;
        int reversed = 0;
        while (x > reversed) {
            reversed = reversed * 10 + x % 10;
            x /= 10;
        }
        return x == reversed || x == reversed / 10;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    bool isPalindrome(int x) {
        if (x < 0 || (x % 10 == 0 && x != 0)) return false;
        int reversed = 0;
        while (x > reversed) {
            reversed = reversed * 10 + x % 10;
            x /= 10;
        }
        return x == reversed || x == reversed / 10;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given an integer <code>x</code>, return <code>true</code> if <code>x</code> is a palindrome, and <code>false</code> otherwise. An integer is a palindrome when it reads the same forward and backward.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: x = 121<br>Output: true<br>Explanation: 121 reads as 121 from left to right and from right to left.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: x = -121<br>Output: false<br>Explanation: From left to right, it reads -121. From right to left it becomes 121-.</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: x = 10<br>Output: false<br>Explanation: Reads 01 from right to left, which is not the same as 10.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>-2³¹ &lt;= x &lt;= 2³¹ - 1</code></li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>The simplest approach converts the number to a string and checks if the string is a palindrome. This works but uses extra space proportional to the number of digits.</p><p>A more elegant way reverses only half of the digits. If the original number is a palindrome, the reversed second half will equal the first half. For example, 1221: the first half is 12 and the reversed second half is 12. This avoids potential overflow from reversing the entire number and uses constant space. Negative numbers and numbers ending in 0 (except 0 itself) can never be palindromes, so we handle those as early exits.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Reverse Half of the Number',
        content: `<p>We extract digits from the end of the number and build a reversed half, comparing it with the remaining first half.</p><ol><li>If <code>x &lt; 0</code> or (<code>x % 10 == 0 && x != 0</code>), return <code>false</code>.</li><li>Initialise <code>reversedHalf = 0</code>.</li><li>While <code>reversedHalf &lt; x</code>, pop the last digit from <code>x</code> and push it onto <code>reversedHalf</code>.</li><li>After the loop, check if <code>x == reversedHalf</code> (even length) or <code>x == reversedHalf / 10</code> (odd length, middle digit dropped).</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Let us trace the algorithm on <code>x = 1221</code>.</p><ol><li><strong>Initial:</strong> x = 1221, reversedHalf = 0.</li><li><strong>Iteration 1:</strong> <code>reversedHalf (0) &lt; x (1221)</code>. Pop last digit: <code>pop = 1221 % 10 = 1</code>. <code>reversedHalf = 0 * 10 + 1 = 1</code>. <code>x = 1221 / 10 = 122</code>.</li><li><strong>Iteration 2:</strong> <code>reversedHalf (1) &lt; x (122)</code>. Pop: <code>pop = 122 % 10 = 2</code>. <code>reversedHalf = 1 * 10 + 2 = 12</code>. <code>x = 122 / 10 = 12</code>.</li><li><strong>Iteration 3:</strong> <code>reversedHalf (12) &lt; x (12)</code> is <strong>false</strong>. Loop exits.</li><li><strong>Check:</strong> <code>x (12) == reversedHalf (12)</code> → true. Return <strong>true</strong>.</li></ol><p style="margin-top:16px;">Now trace on <code>x = 12321</code> (odd number of digits):</p><ol><li><strong>Iteration 1:</strong> reversedHalf = 1, x = 1232.</li><li><strong>Iteration 2:</strong> reversedHalf = 12, x = 123.</li><li><strong>Iteration 3:</strong> reversedHalf = 123, x = 12. Loop exits (123 &gt; 12).</li><li><strong>Check:</strong> <code>x (12) == reversedHalf / 10 (12)</code> → true (middle digit 3 is dropped). Return <strong>true</strong>.</li></ol>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(log₁₀(N))</strong> — We process roughly half the digits of the number. The number of digits is proportional to log₁₀(x).</p><p><strong>Space Complexity: O(1)</strong> — Only a handful of integer variables are used regardless of input size.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Half-Reversal Trick:</strong> Reversing only half the digits avoids integer overflow and is more space-efficient than converting to a string.</li><li><strong>Edge Case Awareness:</strong> Negative numbers and numbers ending in 0 (except 0 itself) can be ruled out immediately with simple checks.</li><li><strong>Odd vs Even Length:</strong> For numbers with an odd number of digits, the middle digit ends up in reversedHalf, so we compare x with reversedHalf / 10.</li></ul>`,
      },
    ],
    annotationTarget: {
      start: 'while (x > reversed)',
      end: 'return x == reversed || x == reversed / 10;',
      explanation: 'We only reverse half the number to avoid overflow. The loop stops when the reversed half is at least as large as the remaining half. For odd-length numbers, the middle digit ends up in reversed, so we also check x == reversed / 10.',
    },
  },

  'valid-palindrome': {
    slug: 'valid-palindrome',
    title: 'Valid Palindrome',
    number: 125,
    difficulty: 'Easy',
    tags: ['Two Pointers', 'String'],
    description: 'Given a string s, return true if it is a palindrome after converting to lowercase and removing non-alphanumeric characters.',
    leetcodeUrl: 'https://leetcode.com/problems/valid-palindrome/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public boolean isPalindrome(String s) {
        int left = 0, right = s.length() - 1;
        while (left < right) {
            while (left < right && !Character.isLetterOrDigit(s.charAt(left))) left++;
            while (left < right && !Character.isLetterOrDigit(s.charAt(right))) right--;
            if (Character.toLowerCase(s.charAt(left)) != Character.toLowerCase(s.charAt(right))) {
                return false;
            }
            left++;
            right--;
        }
        return true;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    bool isPalindrome(string s) {
        int left = 0, right = s.size() - 1;
        while (left < right) {
            while (left < right && !isalnum(s[left])) left++;
            while (left < right && !isalnum(s[right])) right--;
            if (tolower(s[left]) != tolower(s[right])) return false;
            left++;
            right--;
        }
        return true;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>A phrase is a palindrome if, after converting all uppercase letters to lowercase and removing all non-alphanumeric characters, it reads the same forward and backward.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "A man, a plan, a canal: Panama"<br>Output: true<br>Explanation: "amanaplanacanalpanama" is a palindrome.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "race a car"<br>Output: false<br>Explanation: "raceacar" is not a palindrome.</div>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Use two pointers starting from both ends of the string. Skip non-alphanumeric characters and compare lowercase versions of the remaining characters. If all comparisons match, it's a valid palindrome.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Two Pointers',
        content: `<p>Move left and right pointers inward, skipping non-alphanumeric characters, and compare characters case-insensitively at each step.</p><ol><li>Initialize left = 0 and right = s.length - 1.</li><li>Skip non-alphanumeric characters from both ends.</li><li>Compare lowercase characters; return false if mismatch.</li><li>Move pointers inward and repeat.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>s = "A man, a plan, a canal: Panama"</code>:</p><ol><li><strong>left=0 ('A'), right=29 ('a'):</strong> Both alphanumeric. Compare 'a' == 'a' → match. Move inward.</li><li><strong>left=1 (' '), right=28 ('m'):</strong> left is space, skip. left=2 ('m'). Compare 'm' == 'm' → match.</li><li><strong>left=3 ('a'), right=27 ('a'):</strong> Compare 'a' == 'a' → match.</li><li><strong>left=4 ('n'), right=26 ('n'):</strong> Compare 'n' == 'n' → match.</li><li><strong>Continue...</strong> Each pair of valid characters matches as the pointers converge toward the middle.</li><li><strong>Final:</strong> Pointers cross. All pairs matched → return <strong>true</strong>.</li></ol><p style="margin-top:16px;">Trace on <code>s = "race a car"</code>:</p><ol><li><strong>left=0 ('r'), right=9 ('r'):</strong> 'r' == 'r' → match.</li><li><strong>left=1 ('a'), right=8 ('a'):</strong> 'a' == 'a' → match.</li><li><strong>left=2 ('c'), right=7 ('c'):</strong> 'c' == 'c' → match.</li><li><strong>left=3 ('e'), right=6 (skip ' ', then 'a' at 5):</strong> 'e' != 'a' → return <strong>false</strong>.</li></ol>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — Each character is visited at most once by either pointer.</p><p><strong>Space Complexity: O(1)</strong> — Only two pointer variables used, no extra data structures.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Two-Pointer Convergence:</strong> Moving pointers from both ends toward the center is a classic pattern for palindrome checks and sorted array problems.</li><li><strong>Character Filtering In-Place:</strong> Rather than creating a cleaned string (O(N) space), skip invalid characters on the fly for O(1) space.</li><li><strong>Case-Insensitive Comparison:</strong> Always normalize before comparing — a common source of bugs in string problems.</li></ul>`,
      },
    ],
    annotationTarget: {
      start: 'while (left < right && !Character.isLetterOrDigit',
      end: 'right--;',
      explanation: 'The inner while loops skip over non-alphanumeric characters. This means we only compare meaningful characters, ignoring spaces, punctuation, and other symbols.',
    },
  },

  'reverse-string': {
    slug: 'reverse-string',
    title: 'Reverse String',
    number: 344,
    difficulty: 'Easy',
    tags: ['Two Pointers', 'String'],
    description: 'Write a function that reverses a string. The input string is given as an array of characters, and you must do it in-place with O(1) extra memory.',
    leetcodeUrl: 'https://leetcode.com/problems/reverse-string/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public void reverseString(char[] s) {
        int left = 0, right = s.length - 1;
        while (left < right) {
            char temp = s[left];
            s[left] = s[right];
            s[right] = temp;
            left++;
            right--;
        }
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    void reverseString(vector<char>& s) {
        int left = 0, right = s.size() - 1;
        while (left < right) {
            swap(s[left], s[right]);
            left++;
            right--;
        }
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Write a function that reverses a string. The input string is given as an array of characters <code>s</code>. You must do this by modifying the input array in-place with O(1) extra memory.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = ["h","e","l","l","o"]<br>Output: ["o","l","l","e","h"]</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = ["H","a","n","n","a","h"]<br>Output: ["h","a","n","n","a","H"]</div>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Use two pointers at opposite ends of the array. Swap the characters at those positions and move inward until they meet. This reverses the string in-place without extra memory.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Two Pointers Swap',
        content: `<p>Classic two-pointer swap pattern:</p><ol><li>Set left = 0 and right = s.length - 1.</li><li>Swap s[left] and s[right].</li><li>Move left forward and right backward.</li><li>Repeat until left >= right.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>s = ["h","e","l","l","o"]</code>:</p><ol><li><strong>Initial:</strong> left=0, right=4. Array: [h, e, l, l, o]</li><li><strong>Swap 1:</strong> Swap s[0]='h' ↔ s[4]='o'. Array: [<strong>o</strong>, e, l, l, <strong>h</strong>]. left=1, right=3.</li><li><strong>Swap 2:</strong> Swap s[1]='e' ↔ s[3]='l'. Array: [o, <strong>l</strong>, l, <strong>e</strong>, h]. left=2, right=2.</li><li><strong>Done:</strong> left == right (both at index 2). Pointers met — the middle element stays in place.</li><li><strong>Result:</strong> ["o","l","l","e","h"] ✓</li></ol><p style="margin-top:16px;">Each swap places two characters in their final position. After ⌊n/2⌋ swaps, the entire string is reversed.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — We perform N/2 swaps, each in O(1).</p><p><strong>Space Complexity: O(1)</strong> — Only a temporary variable for the swap; no extra array needed.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>In-Place Modification:</strong> The two-pointer swap is the canonical way to reverse a sequence without allocating extra memory.</li><li><strong>Symmetry Exploitation:</strong> Each swap fixes two elements simultaneously, halving the work compared to a naive approach.</li><li><strong>Foundation Pattern:</strong> This exact technique appears in reversing linked lists, rotating arrays, and palindrome construction.</li></ul>`,
      },
    ],
  },

  'binary-signal-streak': {
    slug: 'binary-signal-streak',
    title: 'Binary Signal Streak',
    number: 485,
    difficulty: 'Easy',
    tags: ['Array'],
    description: 'Given a binary array nums, return the maximum number of consecutive 1s in the array.',
    leetcodeUrl: 'https://leetcode.com/problems/max-consecutive-ones/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public int findMaxConsecutiveOnes(int[] nums) {
        int maxCount = 0, count = 0;
        for (int num : nums) {
            if (num == 1) {
                count++;
                maxCount = Math.max(maxCount, count);
            } else {
                count = 0;
            }
        }
        return maxCount;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    int findMaxConsecutiveOnes(vector<int>& nums) {
        int maxCount = 0, count = 0;
        for (int num : nums) {
            if (num == 1) {
                count++;
                maxCount = max(maxCount, count);
            } else {
                count = 0;
            }
        }
        return maxCount;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given a binary array <code>nums</code>, return the maximum number of consecutive <code>1</code>'s in the array.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,1,0,1,1,1]<br>Output: 3<br>Explanation: The first two digits or the last three digits are consecutive 1s. The maximum is 3.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,0,1,1,0,1]<br>Output: 2</div>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Iterate through the array, tracking the current streak of consecutive 1s. Reset the counter when a 0 is encountered, and keep a running maximum of the longest streak seen so far.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Single Pass Counter',
        content: `<p>Maintain a count of the current consecutive 1s and update the maximum whenever count increases.</p><ol><li>Initialize maxCount = 0, count = 0.</li><li>For each element: if 1, increment count and update max; if 0, reset count.</li><li>Return maxCount.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>nums = [1, 1, 0, 1, 1, 1]</code>:</p><ol><li><strong>i=0, nums[0]=1:</strong> count=1, maxCount=1.</li><li><strong>i=1, nums[1]=1:</strong> count=2, maxCount=2.</li><li><strong>i=2, nums[2]=0:</strong> count reset to 0. maxCount stays 2.</li><li><strong>i=3, nums[3]=1:</strong> count=1, maxCount still 2.</li><li><strong>i=4, nums[4]=1:</strong> count=2, maxCount still 2.</li><li><strong>i=5, nums[5]=1:</strong> count=3, maxCount=<strong>3</strong>. New maximum!</li></ol><p><strong>Result:</strong> 3 (the last three 1s form the longest streak).</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — Single pass through the array.</p><p><strong>Space Complexity: O(1)</strong> — Only two integer counters used.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Running Maximum Pattern:</strong> Track the best-so-far alongside the current state — a pattern used in max subarray, longest streak, and many greedy problems.</li><li><strong>Reset on Break:</strong> When a streak condition breaks, reset the counter immediately rather than recalculating from scratch.</li><li><strong>Simplicity Wins:</strong> Sometimes the optimal solution is a straightforward single-pass counter — no need for sliding windows or hash maps.</li></ul>`,
      },
    ],
  },

  'maximum-average-subarray-i': {
    slug: 'maximum-average-subarray-i',
    title: 'Maximum Average Subarray I',
    number: 643,
    difficulty: 'Easy',
    tags: ['Array', 'Sliding Window'],
    description: 'Given an integer array nums and an integer k, find the contiguous subarray of length k that has the maximum average value.',
    leetcodeUrl: 'https://leetcode.com/problems/maximum-average-subarray-i/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public double findMaxAverage(int[] nums, int k) {
        double sum = 0;
        for (int i = 0; i < k; i++) {
            sum += nums[i];
        }
        double maxSum = sum;
        for (int i = k; i < nums.length; i++) {
            sum += nums[i] - nums[i - k];
            maxSum = Math.max(maxSum, sum);
        }
        return maxSum / k;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    double findMaxAverage(vector<int>& nums, int k) {
        double sum = 0;
        for (int i = 0; i < k; i++) {
            sum += nums[i];
        }
        double maxSum = sum;
        for (int i = k; i < nums.size(); i++) {
            sum += nums[i] - nums[i - k];
            maxSum = max(maxSum, sum);
        }
        return maxSum / k;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>You are given an integer array <code>nums</code> consisting of <code>n</code> elements, and an integer <code>k</code>. Find a contiguous subarray whose length is equal to <code>k</code> that has the maximum average value and return this value.</p><p><strong>Example:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,12,-5,-6,50,3], k = 4<br>Output: 12.75<br>Explanation: Maximum average is (12 + -5 + -6 + 50) / 4 = 51/4 = 12.75</div>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Instead of recalculating the sum for every window of size k (which would be O(n*k)), we use a sliding window: add the new element entering the window and subtract the one leaving. This gives O(n) time.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Fixed-Size Sliding Window',
        content: `<p>Compute the sum of the first k elements, then slide the window one position at a time.</p><ol><li>Calculate initial sum of first k elements.</li><li>Slide the window: add nums[i], subtract nums[i-k].</li><li>Track the maximum sum across all window positions.</li><li>Return maxSum / k.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>nums = [1, 12, -5, -6, 50, 3], k = 4</code>:</p><ol><li><strong>Initial window [0..3]:</strong> sum = 1 + 12 + (-5) + (-6) = 2. maxSum = 2.</li><li><strong>Slide to [1..4]:</strong> Remove nums[0]=1, add nums[4]=50. sum = 2 - 1 + 50 = 51. maxSum = <strong>51</strong>.</li><li><strong>Slide to [2..5]:</strong> Remove nums[1]=12, add nums[5]=3. sum = 51 - 12 + 3 = 42. maxSum stays 51.</li></ol><p><strong>Result:</strong> maxSum / k = 51 / 4 = <strong>12.75</strong>.</p><p style="margin-top:12px;">Key observation: we never recompute the entire window sum. Each slide is O(1) — subtract the leaving element, add the entering element.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — One pass to build the initial window, then one pass to slide it.</p><p><strong>Space Complexity: O(1)</strong> — Only a few variables for sum and max tracking.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Fixed Sliding Window:</strong> When the window size is constant, maintain a running sum and update it incrementally — never recompute from scratch.</li><li><strong>Maximise Sum, Not Average:</strong> Since k is constant, maximising the sum is equivalent to maximising the average. Divide only at the end.</li><li><strong>Pattern Recognition:</strong> Any problem asking for "best subarray of fixed size k" is likely a fixed sliding window problem.</li></ul>`,
      },
    ],
  },

  'minimal-threshold-window': {
    slug: 'minimal-threshold-window',
    title: 'Minimal Threshold Window',
    number: 209,
    difficulty: 'Medium',
    tags: ['Array', 'Sliding Window', 'Binary Search'],
    description: 'Given an array of positive integers nums and a positive integer target, return the minimal length of a subarray whose sum is greater than or equal to target.',
    leetcodeUrl: 'https://leetcode.com/problems/minimum-size-subarray-sum/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public int minSubArrayLen(int target, int[] nums) {
        int left = 0, sum = 0, minLen = Integer.MAX_VALUE;
        for (int right = 0; right < nums.length; right++) {
            sum += nums[right];
            while (sum >= target) {
                minLen = Math.min(minLen, right - left + 1);
                sum -= nums[left];
                left++;
            }
        }
        return minLen == Integer.MAX_VALUE ? 0 : minLen;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    int minSubArrayLen(int target, vector<int>& nums) {
        int left = 0, sum = 0, minLen = INT_MAX;
        for (int right = 0; right < nums.size(); right++) {
            sum += nums[right];
            while (sum >= target) {
                minLen = min(minLen, right - left + 1);
                sum -= nums[left];
                left++;
            }
        }
        return minLen == INT_MAX ? 0 : minLen;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given an array of positive integers <code>nums</code> and a positive integer <code>target</code>, return the minimal length of a subarray whose sum is greater than or equal to <code>target</code>. If there is no such subarray, return <code>0</code>.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: target = 7, nums = [2,3,1,2,4,3]<br>Output: 2<br>Explanation: The subarray [4,3] has the minimal length under the problem constraint.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: target = 11, nums = [1,1,1,1,1,1,1,1]<br>Output: 0<br>Explanation: No subarray sums to 11 or more.</div>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Since all numbers are positive, we can use a variable-size sliding window. Expand the right boundary to increase the sum, and shrink the left boundary when the sum meets the target — tracking the minimum window length throughout.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Variable Sliding Window',
        content: `<p>Use two pointers to define a window. Expand right to grow the sum; shrink left to find the smallest valid window.</p><ol><li>Initialize left = 0, sum = 0, minLen = ∞.</li><li>Expand right pointer, adding nums[right] to sum.</li><li>While sum >= target: update minLen, subtract nums[left], advance left.</li><li>Return minLen if found, else 0.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>nums = [2, 3, 1, 2, 4, 3], target = 7</code>:</p><ol><li><strong>right=0:</strong> sum=2. sum &lt; 7, continue expanding.</li><li><strong>right=1:</strong> sum=5. sum &lt; 7, continue.</li><li><strong>right=2:</strong> sum=6. sum &lt; 7, continue.</li><li><strong>right=3:</strong> sum=8. sum ≥ 7! Window [0..3], length=4, minLen=4. Shrink: sum -= nums[0]=2 → sum=6, left=1.</li><li><strong>right=4:</strong> sum=10. sum ≥ 7! Window [1..4], length=4, minLen=4. Shrink: sum -= nums[1]=3 → sum=7, left=2. Still ≥ 7! Window [2..4], length=3, minLen=3. Shrink: sum -= nums[2]=1 → sum=6, left=3.</li><li><strong>right=5:</strong> sum=9. sum ≥ 7! Window [3..5], length=3, minLen=3. Shrink: sum -= nums[3]=2 → sum=7, left=4. Still ≥ 7! Window [4..5], length=<strong>2</strong>, minLen=<strong>2</strong>. Shrink: sum -= nums[4]=4 → sum=3, left=5.</li></ol><p><strong>Result:</strong> minLen = <strong>2</strong> (subarray [4, 3]).</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — Each element is added and removed from the window at most once. The inner while loop does not make this O(N²) because left only moves forward.</p><p><strong>Space Complexity: O(1)</strong> — Only pointer and sum variables.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Variable Sliding Window:</strong> When the window size isn't fixed, expand to satisfy the condition, then shrink to optimise — this finds the minimum-size valid window.</li><li><strong>Amortised O(N):</strong> Even though there's a while loop inside the for loop, each element is processed at most twice (once by right, once by left), giving linear time.</li><li><strong>Positive Numbers Key:</strong> The variable window works because all elements are positive — adding always increases sum, removing always decreases it. This monotonicity is essential.</li></ul>`,
      },
    ],
    annotationTarget: {
      start: 'while (sum >= target)',
      end: 'left++;',
      explanation: 'Once the window sum meets the target, we shrink from the left to find the minimum length. Since all values are positive, removing elements from the left always decreases the sum, so we can greedily shrink.',
    },
  },

  'maximum-number-of-vowels-in-a-substring-of-given-length': {
    slug: 'maximum-number-of-vowels-in-a-substring-of-given-length',
    title: 'Maximum Number of Vowels in a Substring of Given Length',
    number: 1456,
    difficulty: 'Medium',
    tags: ['String', 'Sliding Window'],
    description: 'Given a string s and an integer k, return the maximum number of vowel letters in any substring of s with length k.',
    leetcodeUrl: 'https://leetcode.com/problems/maximum-number-of-vowels-in-a-substring-of-given-length/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public int maxVowels(String s, int k) {
        String vowels = "aeiou";
        int count = 0;
        for (int i = 0; i < k; i++) {
            if (vowels.indexOf(s.charAt(i)) != -1) count++;
        }
        int maxCount = count;
        for (int i = k; i < s.length(); i++) {
            if (vowels.indexOf(s.charAt(i)) != -1) count++;
            if (vowels.indexOf(s.charAt(i - k)) != -1) count--;
            maxCount = Math.max(maxCount, count);
        }
        return maxCount;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    int maxVowels(string s, int k) {
        auto isVowel = [](char c) {
            return c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u';
        };
        int count = 0;
        for (int i = 0; i < k; i++) {
            if (isVowel(s[i])) count++;
        }
        int maxCount = count;
        for (int i = k; i < (int)s.size(); i++) {
            if (isVowel(s[i])) count++;
            if (isVowel(s[i - k])) count--;
            maxCount = max(maxCount, count);
        }
        return maxCount;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given a string <code>s</code> and an integer <code>k</code>, return the maximum number of vowel letters in any substring of <code>s</code> with length <code>k</code>. Vowel letters are 'a', 'e', 'i', 'o', and 'u'.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "abciiidef", k = 3<br>Output: 3<br>Explanation: The substring "iii" contains 3 vowel letters.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "aeiou", k = 2<br>Output: 2<br>Explanation: Any substring of length 2 contains 2 vowels.</div>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>This is a fixed-size sliding window problem. Instead of recounting vowels for every substring of length k, slide the window one character at a time: add the new character's vowel status and remove the outgoing character's vowel status.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Fixed-Size Sliding Window',
        content: `<p>Count vowels in the first k characters, then slide the window across the string.</p><ol><li>Count vowels in the initial window [0, k).</li><li>Slide the window: if new char is a vowel, increment; if outgoing char is a vowel, decrement.</li><li>Track maximum vowel count across all positions.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>s = "abciiidef", k = 3</code>:</p><ol><li><strong>Initial window "abc":</strong> 'a' is vowel → count=1. 'b' not → count=1. 'c' not → count=1. maxCount=1.</li><li><strong>Slide to "bci":</strong> Remove 'a' (vowel, count=0). Add 'i' (vowel, count=1). maxCount=1.</li><li><strong>Slide to "cii":</strong> Remove 'b' (not vowel). Add 'i' (vowel, count=2). maxCount=2.</li><li><strong>Slide to "iii":</strong> Remove 'c' (not vowel). Add 'i' (vowel, count=3). maxCount=<strong>3</strong>.</li><li><strong>Slide to "iid":</strong> Remove 'i' (vowel, count=2). Add 'd' (not vowel). maxCount stays 3.</li><li><strong>Slide to "ide":</strong> Remove 'i' (vowel, count=1). Add 'e' (vowel, count=2). maxCount stays 3.</li><li><strong>Slide to "def":</strong> Remove 'i' (vowel, count=1). Add 'f' (not vowel, count=1). maxCount stays 3.</li></ol><p><strong>Result:</strong> <strong>3</strong> (the window "iii" had the most vowels).</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — Single pass after the initial window setup. Each character is checked exactly twice (once entering, once leaving).</p><p><strong>Space Complexity: O(1)</strong> — Only counter variables; the vowel check is a constant-time operation.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Fixed Window + Property Tracking:</strong> Instead of recounting a property for each window position, track how the property changes as one element enters and one leaves.</li><li><strong>Vowel Set Membership:</strong> Checking if a character is a vowel is O(1) with a set or string lookup — keep helper functions simple.</li><li><strong>Same Pattern, Different Property:</strong> This is the same fixed sliding window as Maximum Average Subarray, but tracking vowel count instead of sum.</li></ul>`,
      },
    ],
  },

  'distinct-character-span': {
    slug: 'distinct-character-span',
    title: 'Distinct Character Span',
    number: 3,
    difficulty: 'Medium',
    tags: ['Hash Table', 'String', 'Sliding Window'],
    description: 'Given a string s, find the length of the longest substring without repeating characters.',
    leetcodeUrl: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public int lengthOfLongestSubstring(String s) {
        Map<Character, Integer> map = new HashMap<>();
        int maxLen = 0, left = 0;
        for (int right = 0; right < s.length(); right++) {
            char c = s.charAt(right);
            if (map.containsKey(c) && map.get(c) >= left) {
                left = map.get(c) + 1;
            }
            map.put(c, right);
            maxLen = Math.max(maxLen, right - left + 1);
        }
        return maxLen;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    int lengthOfLongestSubstring(string s) {
        unordered_map<char, int> map;
        int maxLen = 0, left = 0;
        for (int right = 0; right < (int)s.size(); right++) {
            char c = s[right];
            if (map.count(c) && map[c] >= left) {
                left = map[c] + 1;
            }
            map[c] = right;
            maxLen = max(maxLen, right - left + 1);
        }
        return maxLen;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given a string <code>s</code>, find the length of the longest substring without repeating characters.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "abcabcbb"<br>Output: 3<br>Explanation: The answer is "abc", with the length of 3.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "bbbbb"<br>Output: 1<br>Explanation: The answer is "b", with the length of 1.</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "pwwkew"<br>Output: 3<br>Explanation: The answer is "wke", with the length of 3.</div>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Use a sliding window with a hash map tracking the last index of each character. When a duplicate is found within the current window, jump the left pointer past the previous occurrence. This ensures the window always contains unique characters.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Sliding Window with Hash Map',
        content: `<p>Expand the window with the right pointer and shrink from the left when duplicates are found.</p><ol><li>Maintain a map of character → last seen index.</li><li>For each character at right: if it exists in the map and its index >= left, move left past it.</li><li>Update the map with the current index.</li><li>Track the maximum window size (right - left + 1).</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>s = "abcabcbb"</code>:</p><ol><li><strong>right=0 'a':</strong> map={'a':0}. Window "a", length=1, maxLen=1.</li><li><strong>right=1 'b':</strong> map={'a':0,'b':1}. Window "ab", length=2, maxLen=2.</li><li><strong>right=2 'c':</strong> map={'a':0,'b':1,'c':2}. Window "abc", length=3, maxLen=<strong>3</strong>.</li><li><strong>right=3 'a':</strong> 'a' in map at index 0, which is ≥ left(0). Jump left to 0+1=1. map={'a':3,'b':1,'c':2}. Window "bca", length=3, maxLen=3.</li><li><strong>right=4 'b':</strong> 'b' in map at index 1, which is ≥ left(1). Jump left to 1+1=2. map={'a':3,'b':4,'c':2}. Window "cab", length=3, maxLen=3.</li><li><strong>right=5 'c':</strong> 'c' in map at index 2, which is ≥ left(2). Jump left to 2+1=3. map={'a':3,'b':4,'c':5}. Window "abc", length=3, maxLen=3.</li><li><strong>right=6 'b':</strong> 'b' in map at index 4, which is ≥ left(3). Jump left to 4+1=5. map={'a':3,'b':6,'c':5}. Window "cb", length=2, maxLen=3.</li><li><strong>right=7 'b':</strong> 'b' in map at index 6, which is ≥ left(5). Jump left to 6+1=7. map={'a':3,'b':7,'c':5}. Window "b", length=1, maxLen=3.</li></ol><p><strong>Result:</strong> maxLen = <strong>3</strong>.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — Each character is processed once by the right pointer. The left pointer only moves forward (never backward), so total work is linear.</p><p><strong>Space Complexity: O(min(N, M))</strong> — Where M is the size of the character set. The hash map stores at most M entries.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Jump, Don't Crawl:</strong> Instead of shrinking left one step at a time, jump directly past the duplicate. This is why we store indices (not just presence) in the map.</li><li><strong>The >= left Check:</strong> Critical correctness detail — only react to duplicates <em>within</em> the current window. Old entries outside the window should be ignored.</li><li><strong>Variable Window + Hash Map:</strong> This combination handles "longest valid substring" problems where validity depends on uniqueness or frequency constraints.</li></ul>`,
      },
    ],
    annotationTarget: {
      start: 'if (map.containsKey(c) && map.get(c) >= left)',
      end: 'map.put(c, right);',
      explanation: 'The condition map.get(c) >= left is crucial. Without it, we might jump left backward to a position before the current window, which would be incorrect. We only care about duplicates within the current window boundaries.',
    },
  },

  'reverse-linked-list': {
    slug: 'reverse-linked-list',
    title: 'Reverse Linked List',
    number: 206,
    difficulty: 'Easy',
    tags: ['Linked List', 'Two Pointers'],
    description: 'Given the head of a singly linked list, reverse the list and return the new head.',
    leetcodeUrl: 'https://leetcode.com/problems/reverse-linked-list/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public ListNode reverseList(ListNode head) {
        ListNode prev = null;
        ListNode curr = head;
        while (curr != null) {
            ListNode nextTemp = curr.next;
            curr.next = prev;
            prev = curr;
            curr = nextTemp;
        }
        return prev;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    ListNode* reverseList(ListNode* head) {
        ListNode* prev = nullptr;
        ListNode* curr = head;
        while (curr != nullptr) {
            ListNode* nextTemp = curr->next;
            curr->next = prev;
            prev = curr;
            curr = nextTemp;
        }
        return prev;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given the <code>head</code> of a singly linked list, reverse the list, and return <em>the reversed list</em>.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: head = [1,2,3,4,5]<br>Output: [5,4,3,2,1]</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: head = [1,2]<br>Output: [2,1]</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: head = []<br>Output: []</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li>The number of nodes in the list is in the range <code>[0, 5000]</code>.</li><li><code>-5000 &lt;= Node.val &lt;= 5000</code></li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>A linked list is held together by one-directional <code>next</code> pointers. To reverse it, every arrow must flip — but if you flip an arrow before saving where it originally pointed, you lose the rest of the list.</p><p>The fix is three pointers walking together: <code>prev</code> (already reversed), <code>curr</code> (being processed), and <code>nextTemp</code> (saves the forward tail before we cut it). Each iteration flips one arrow and slides the window of "reversed so far" one node forward. After the loop, <code>prev</code> sits on the new head.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Iterative Three-Pointer',
        content: `<p>Flip one pointer at a time while keeping a grip on the unvisited tail.</p><ol><li>Initialise <code>prev = null</code> and <code>curr = head</code>.</li><li>While <code>curr != null</code>: save <code>nextTemp = curr.next</code> (don't lose the tail).</li><li>Point <code>curr.next</code> backward at <code>prev</code> — the arrow flips.</li><li>Advance: <code>prev = curr</code>, then <code>curr = nextTemp</code>.</li><li>When <code>curr</code> becomes null, <code>prev</code> is the new head. Return it.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>1 → 2 → 3 → 4 → 5</code> (only the first three steps shown; the rest repeat):</p><ol><li><strong>Initial:</strong> prev = null, curr = 1. List: 1 → 2 → 3 → 4 → 5.</li><li><strong>Step 1:</strong> nextTemp = 2. Flip: 1.next = null. prev = 1, curr = 2. Reversed so far: <strong>1</strong>. Rest: 2 → 3 → 4 → 5.</li><li><strong>Step 2:</strong> nextTemp = 3. Flip: 2.next = 1. prev = 2, curr = 3. Reversed so far: <strong>2 → 1</strong>. Rest: 3 → 4 → 5.</li><li><strong>Step 3:</strong> nextTemp = 4. Flip: 3.next = 2. prev = 3, curr = 4. Reversed: <strong>3 → 2 → 1</strong>.</li><li><strong>Steps 4–5:</strong> Same flips for nodes 4 and 5. After node 5, curr = null.</li><li><strong>Result:</strong> prev = 5. Return head = <strong>5 → 4 → 3 → 2 → 1</strong>.</li></ol><p style="margin-top:12px;">The invariant: at any moment the list is split into a reversed part ending at <code>prev</code> and an untouched part starting at <code>curr</code>. Each iteration grows the reversed part by one.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — Each node is visited exactly once and each iteration does constant work.</p><p><strong>Space Complexity: O(1)</strong> — Only three pointer variables, regardless of list length. (A recursive version uses O(N) stack space and risks stack overflow on long lists.)</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Save Before You Cut:</strong> The single most common bug is losing the rest of the list. <code>nextTemp</code> exists purely so the forward tail survives the pointer flip.</li><li><strong>Invariant Thinking:</strong> Reversal maintains a clean invariant — "everything behind <code>prev</code> is reversed, everything from <code>curr</code> on is untouched". Invariants make pointer surgery provable.</li><li><strong>Iterative Beats Recursive Here:</strong> The recursive version is elegant but uses O(N) call-stack space and overflows on 5000-node lists in some languages.</li></ul>`,
      },
    ],
    annotationTarget: {
      start: 'ListNode nextTemp = curr.next;',
      end: 'curr = nextTemp;',
      explanation: 'This is the heart of the algorithm: save the forward tail, flip the current arrow backward, then slide both pointers one step. Do them in exactly this order — saving nextTemp first is what prevents losing the unvisited part of the list.',
    },
  },

  'linked-list-cycle': {
    slug: 'linked-list-cycle',
    title: 'Linked List Cycle',
    number: 141,
    difficulty: 'Easy',
    tags: ['Linked List', 'Two Pointers'],
    description: 'Given head of a linked list, determine if there is a cycle. Solve with O(1) memory using Floyd\'s tortoise and hare.',
    leetcodeUrl: 'https://leetcode.com/problems/linked-list-cycle/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public boolean hasCycle(ListNode head) {
        ListNode slow = head;
        ListNode fast = head;
        while (fast != null && fast.next != null) {
            slow = slow.next;
            fast = fast.next.next;
            if (slow == fast) return true;
        }
        return false;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    bool hasCycle(ListNode* head) {
        ListNode* slow = head;
        ListNode* fast = head;
        while (fast != nullptr && fast->next != nullptr) {
            slow = slow->next;
            fast = fast->next->next;
            if (slow == fast) return true;
        }
        return false;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given <code>head</code>, the head of a linked list, determine if the linked list has a cycle in it.</p><p>There is a cycle in a linked list if there is some node in the list that can be reached again by continuously following the <code>next</code> pointer. Internally, <code>pos</code> is used to identify the node that the tail's <code>next</code> pointer is connected to. Return <code>true</code> if there is a cycle in the linked list. Otherwise, return <code>false</code>.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: head = [3,2,0,-4], pos = 1<br>Output: true<br>Explanation: There is a cycle in the linked list, where the tail connects to the 1st node (0-indexed).</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: head = [1], pos = -1<br>Output: false</div><p><strong>Follow-up:</strong> Can you solve it using O(1) (constant) memory?</p>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>The obvious solution uses a hash set: remember every visited node, and if you ever see one twice, there's a cycle. That's O(N) extra memory.</p><p>The O(1)-memory insight is a racetrack: if two runners with different speeds run on a circular track, the faster one must eventually lap the slower one. Put a <em>slow</em> pointer (1 step) and a <em>fast</em> pointer (2 steps) on the list. If there's no cycle, fast hits null. If there is a cycle, both pointers end up circling the loop, and fast gains exactly one position on slow per iteration — so it must catch up, no skipping over.</p>`,
      },
      {
        id: 'approach',
        title: "Approach: Floyd's Tortoise and Hare",
        content: `<p>Two pointers, two speeds, one相遇 guarantee.</p><ol><li>Start both <code>slow</code> and <code>fast</code> at <code>head</code>.</li><li>Loop while <code>fast</code> and <code>fast.next</code> are both non-null (the && order prevents NPEs at the tail).</li><li>Move <code>slow</code> one node forward; move <code>fast</code> two nodes forward.</li><li>If <code>slow == fast</code> at any point, a cycle exists — return true.</li><li>If the loop exits, fast reached the end — return false.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>3 → 2 → 0 → -4</code> with a cycle back from -4 to node 2:</p><ol><li><strong>Start:</strong> slow = 3, fast = 3.</li><li><strong>Move 1:</strong> slow → 2. fast → 0. Not equal.</li><li><strong>Move 2:</strong> slow → 0. fast → 2 (0 → -4 → 2). Not equal.</li><li><strong>Move 3:</strong> slow → -4. fast → -4 (2 → 0 → -4). <strong>slow == fast!</strong> Return <strong>true</strong>.</li></ol><p style="margin-top:16px;">Why can't fast skip over slow? Inside the cycle, the gap between them shrinks by exactly 1 each iteration (fast gains 2, slow gains 1). A gap of k becomes k-1, k-2, …, 0. It can never jump from 1 to -1.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — Slow travels at most the full list length; fast catches up within one loop length of slow entering the cycle. Total moves are linear in N.</p><p><strong>Space Complexity: O(1)</strong> — Two pointers only. This beats the hash-set approach's O(N) memory.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Relative Speed Argument:</strong> "Fast gains one per step" turns a chase into a countdown — the core proof behind Floyd's algorithm. The same idea finds duplicate numbers (LC 287) and cycle entry points (LC 142).</li><li><strong>Two Conditions in the Loop Guard:</strong> <code>fast != null && fast.next != null</code> must be checked in that order — dereferencing fast.next when fast is null crashes.</li><li><strong>Check After Moving:</strong> Both start at head, so we must move first and compare after — otherwise they'd be "equal" at the start with no cycle.</li></ul>`,
      },
    ],
    annotationTarget: {
      start: 'while (fast != null && fast.next != null)',
      end: 'if (slow == fast) return true;',
      explanation: 'The gap between the two pointers shrinks by exactly 1 with every iteration inside the cycle — fast is guaranteed to land on slow, never skip past. The guard order (fast before fast.next) avoids null dereferences at the list tail.',
    },
  },

  'bracket-balance': {
    slug: 'bracket-balance',
    title: 'Bracket Balance',
    number: 20,
    difficulty: 'Easy',
    tags: ['Stack', 'String'],
    description: 'Given a string of brackets, determine if it is valid: every open bracket must close in the correct order.',
    leetcodeUrl: 'https://leetcode.com/problems/valid-parentheses/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public boolean isValid(String s) {
        Deque<Character> stack = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (c == '(' || c == '[' || c == '{') {
                stack.push(c);
            } else {
                if (stack.isEmpty()) return false;
                char open = stack.pop();
                if ((c == ')' && open != '(') ||
                    (c == ']' && open != '[') ||
                    (c == '}' && open != '{')) {
                    return false;
                }
            }
        }
        return stack.isEmpty();
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    bool isValid(string s) {
        stack<char> st;
        for (char c : s) {
            if (c == '(' || c == '[' || c == '{') {
                st.push(c);
            } else {
                if (st.empty()) return false;
                char open = st.top();
                st.pop();
                if ((c == ')' && open != '(') ||
                    (c == ']' && open != '[') ||
                    (c == '}' && open != '{')) {
                    return false;
                }
            }
        }
        return st.empty();
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given a string <code>s</code> containing just the characters <code>'('</code>, <code>')'</code>, <code>'{'</code>, <code>'}'</code>, <code>'['</code> and <code>']'</code>, determine if the input string is valid.</p><p>An input string is valid if: open brackets are closed by the same type of bracket, and open brackets are closed in the correct order. Every close bracket has a corresponding open bracket of the same type.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "()"<br>Output: true</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "()[]{}"<br>Output: true</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "(]"<br>Output: false</div><p><strong>Example 4:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "([)]"<br>Output: false</div>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Validity is all about <em>most recently opened, first to close</em>. The newest unclosed bracket must be closed before anything older — which is exactly LIFO, exactly a stack.</p><p>Scan left to right: push openers, and on each closer pop the stack and check it matches. Three ways to fail: a closer with an empty stack ("(" never opened), a mismatched pair like "(]", or leftovers on the stack at the end like "(((". Catch all three and the string is valid.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Stack Matching',
        content: `<p>One pass, one stack, three failure modes.</p><ol><li>Create an empty stack. Scan each character <code>c</code>.</li><li>If <code>c</code> is an opener <code>( [ {</code> — push it.</li><li>If <code>c</code> is a closer: if the stack is empty, return false (nothing to close).</li><li>Pop the top opener; if it doesn't match <code>c</code>'s type, return false.</li><li>After the scan, return whether the stack is empty (no unclosed leftovers).</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>s = "([{}])"</code> (the interesting interleaved case):</p><ol><li><strong>i=0 '(':</strong> opener → push. Stack: <code>(</code></li><li><strong>i=1 '[':</strong> opener → push. Stack: <code>( [</code></li><li><strong>i=2 '{':</strong> opener → push. Stack: <code>( [ {</code></li><li><strong>i=3 '}':</strong> closer → pop '{'. Matches. Stack: <code>( [</code></li><li><strong>i=4 ']':</strong> closer → pop '['. Matches. Stack: <code>(</code></li><li><strong>i=5 ')':</strong> closer → pop '('. Matches. Stack: <em>empty</em></li><li><strong>End:</strong> Stack empty → return <strong>true</strong>.</li></ol><p style="margin-top:16px;">Trace on <code>s = "([)]"</code>:</p><ol><li><strong>i=0 '(':</strong> push. Stack: <code>(</code></li><li><strong>i=1 '[':</strong> push. Stack: <code>( [</code></li><li><strong>i=2 ')':</strong> closer → pop '['. But ')' needs '(' — <strong>mismatch</strong> → return <strong>false</strong>.</li></ol><p style="margin-top:12px;">The stack naturally encodes nesting depth — that's why interleaved-but-wrong strings fail.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — Each character is processed once; each push and pop is O(1).</p><p><strong>Space Complexity: O(N)</strong> — Worst case all characters are openers ("(((…"), so the stack holds the entire string.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>LIFO = Nesting:</strong> Whenever a problem says "most recent must resolve first" — brackets, undo history, DFS — reach for a stack.</li><li><strong>Three Failure Modes:</strong> Empty-stack pop, type mismatch, and non-empty stack at the end. Missing the third is the classic bug — "(((" passes a naive checker.</li><li><strong>Empty-Stack Guard First:</strong> Pop must be guarded by an isEmpty check; order matters before any dereference.</li></ul>`,
      },
    ],
    annotationTarget: {
      start: 'if (stack.isEmpty()) return false;',
      end: 'return stack.isEmpty();',
      explanation: 'Both isEmpty checks matter: the one inside the loop catches closing brackets with nothing to close ("...]"), and the final one catches unclosed openers ("(((" left on the stack). A string is valid only when every push has a matching pop in the right order.',
    },
  },

  'stack-built-queue': {
    slug: 'stack-built-queue',
    title: 'Stack-Built Queue',
    number: 232,
    difficulty: 'Easy',
    tags: ['Queue', 'Stack', 'Design'],
    description: 'Implement a first in first out queue using only two stacks.',
    leetcodeUrl: 'https://leetcode.com/problems/implement-queue-using-stacks/',
    solutions: [
      {
        language: 'java',
        code: `class MyQueue {
    private Deque<Integer> inStack = new ArrayDeque<>();
    private Deque<Integer> outStack = new ArrayDeque<>();

    public void push(int x) {
        inStack.push(x);
    }

    public int pop() {
        peek();
        return outStack.pop();
    }

    public int peek() {
        if (outStack.isEmpty()) {
            while (!inStack.isEmpty()) {
                outStack.push(inStack.pop());
            }
        }
        return outStack.peek();
    }

    public boolean empty() {
        return inStack.isEmpty() && outStack.isEmpty();
    }
}`,
      },
      {
        language: 'cpp',
        code: `class MyQueue {
    stack<int> inStack;
    stack<int> outStack;

public:
    void push(int x) {
        inStack.push(x);
    }

    int pop() {
        int val = peek();
        outStack.pop();
        return val;
    }

    int peek() {
        if (outStack.empty()) {
            while (!inStack.empty()) {
                outStack.push(inStack.top());
                inStack.pop();
            }
        }
        return outStack.top();
    }

    bool empty() {
        return inStack.empty() && outStack.empty();
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Implement a first in first out (FIFO) queue using only two stacks. The implemented queue should support all the functions of a normal queue: <code>push</code>, <code>peek</code>, <code>pop</code>, and <code>empty</code>.</p><p>Implement the <code>MyQueue</code> class: <code>push(x)</code> pushes element x to the back of the queue, <code>pop()</code> removes the element from the front and returns it, <code>peek()</code> returns the element at the front, <code>empty()</code> returns whether the queue is empty.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input:<br>["MyQueue", "push", "push", "peek", "pop", "empty"]<br>[[], [1], [2], [], [], []]<br>Output: [null, null, null, 1, 1, false]<br>Explanation: push 1, push 2, front is 1, pop returns 1, queue not empty.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= x &lt;= 9</code></li><li>At most <code>100</code> calls to push, pop, peek, empty.</li><li>All calls to pop and peek are valid.</li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>A stack reverses order; two stacks reverse order twice — and reversing twice restores the original order. That's the whole trick.</p><p>Elements always enter <code>inStack</code> (cheap push). When the queue's front is needed and <code>outStack</code> is empty, pour <code>inStack</code> into <code>outStack</code> — the bottom of inStack becomes the top of outStack, which is exactly the oldest element. The pour only happens when outStack runs dry, and each element is moved at most once, so pops amortise to O(1).</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Two Stacks, Lazy Transfer',
        content: `<p>Keep input and output separated; reverse only when forced.</p><ol><li><code>push(x)</code>: push x onto <code>inStack</code>. Always O(1).</li><li><code>peek()/pop()</code>: if <code>outStack</code> is empty, pop everything off <code>inStack</code> pushing onto <code>outStack</code> (one full reversal).</li><li>Then the front of the queue is the top of <code>outStack</code> — pop or peek it.</li><li><code>empty()</code>: both stacks must be empty.</li><li>Never pour from outStack back — only in → out, one direction.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace <code>push(1), push(2), push(3), pop(), push(4), pop(), pop()</code>:</p><ol><li><strong>push(1):</strong> inStack: [1] (top right). outStack: [].</li><li><strong>push(2):</strong> inStack: [1, 2].</li><li><strong>push(3):</strong> inStack: [1, 2, 3].</li><li><strong>pop():</strong> outStack empty → pour: pop 3, 2, 1 from inStack pushing each → outStack: [3, 2, 1] (1 on top). Pop → returns <strong>1</strong>. outStack: [3, 2].</li><li><strong>push(4):</strong> inStack: [4]. outStack still [3, 2] — note the two stacks now interleave in time, but FIFO order is preserved overall.</li><li><strong>pop():</strong> outStack not empty → no pour. Pop → returns <strong>2</strong>. outStack: [3].</li><li><strong>pop():</strong> Pop → returns <strong>3</strong>. Both stacks would now drain on the next empty check after pushing again.</li></ol><p style="margin-top:12px;">Order came out 1, 2, 3 — first in, first out, using only LIFO structures.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: push O(1); pop/peek amortised O(1).</strong> A pour of k elements costs k, but each element is poured at most once in its lifetime — spread across the pops it serves. Worst single pop is O(N), but N pushes + N pops total is O(N) overall.</p><p><strong>Space Complexity: O(N)</strong> — The two stacks together hold every live element exactly once.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Double Reversal:</strong> Reverse once = stack, reverse twice = queue. Composition of two order-flips cancels — a structural identity worth memorising.</li><li><strong>Amortised Analysis:</strong> "Expensive now, paid for by cheap ops" is the same argument behind dynamic arrays and hash-map resizing. Judge the sequence, not the single call.</li><li><strong>Lazy Work:</strong> Transferring eagerly on every push would be O(N) per push. Deferring the pour until it's needed is what buys the amortised O(1).</li></ul>`,
      },
    ],
    annotationTarget: {
      start: 'if (outStack.isEmpty())',
      end: 'return outStack.peek();',
      explanation: 'The pour happens only when outStack is empty — this laziness is the entire performance story. If we transferred on every push, each push would be O(N). By deferring, each element moves stacks at most once, making pop amortised O(1).',
    },
  },

  'kth-largest-element': {
    slug: 'kth-largest-element',
    title: 'Kth Largest Element',
    number: 215,
    difficulty: 'Medium',
    tags: ['Heap', 'Sorting', 'Divide and Conquer'],
    description: 'Given an integer array nums and an integer k, return the kth largest element using a min-heap of size k.',
    leetcodeUrl: 'https://leetcode.com/problems/kth-largest-element-in-an-array/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public int findKthLargest(int[] nums, int k) {
        PriorityQueue<Integer> minHeap = new PriorityQueue<>();
        for (int num : nums) {
            minHeap.offer(num);
            if (minHeap.size() > k) {
                minHeap.poll();
            }
        }
        return minHeap.peek();
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    int findKthLargest(vector<int>& nums, int k) {
        priority_queue<int, vector<int>, greater<int>> minHeap;
        for (int num : nums) {
            minHeap.push(num);
            if ((int)minHeap.size() > k) {
                minHeap.pop();
            }
        }
        return minHeap.top();
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given an integer array <code>nums</code> and an integer <code>k</code>, return the <code>k<sup>th</sup></code> largest element in the array.</p><p>Note that it is the <code>k<sup>th</sup></code> largest element in the sorted order, not the <code>k<sup>th</sup></code> distinct element.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [3,2,1,5,6,4], k = 2<br>Output: 5</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [3,2,3,1,2,4,5,5,6], k = 4<br>Output: 4</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= k &lt;= nums.length = 10⁴</code></li><li><code>-10⁴ &lt;= nums[i] &lt;= 10⁴</code></li></ul><p><strong>Follow-up:</strong> Can you solve it without sorting?</p>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Sorting works: sort descending, index k-1. That's O(N log N) and ignores that we only care about k elements.</p><p>The kth largest is the <em>smallest of the top k</em>. So keep a min-heap of exactly the k biggest values seen so far — its root is the kth largest. Stream the array: push each number; if the heap exceeds k elements, evict the root (the smallest). Each eviction throws away a number that can't possibly be in the top k. When the stream ends, the root is the answer. Heap operations are O(log k), giving O(N log k) total — better than O(N log N) whenever k is small.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Min-Heap of Size K',
        content: `<p>Maintain a sliding "VIP room" of the k largest values; the bouncer (heap root) is the weakest member.</p><ol><li>Create an empty min-heap.</li><li>For each <code>num</code> in <code>nums</code>: offer it to the heap.</li><li>If heap size exceeds k, poll the root (smallest) — it's evicted from the top-k club.</li><li>After processing all numbers, the heap holds the k largest values; the root (minimum of the heap) is the kth largest overall. Return <code>heap.peek()</code>.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>nums = [3, 2, 1, 5, 6, 4]</code>, <code>k = 2</code>:</p><ol><li><strong>num=3:</strong> heap = [3]. Size 1 ≤ 2, no eviction.</li><li><strong>num=2:</strong> heap = [2, 3] (root 2). Size 2 ≤ 2.</li><li><strong>num=1:</strong> offer → heap = [1, 2, 3]. Size 3 &gt; 2 → poll root 1. Heap = [2, 3]. 1 can't be top-2.</li><li><strong>num=5:</strong> offer → heap = [2, 3, 5]. Size 3 &gt; 2 → poll 2. Heap = [3, 5].</li><li><strong>num=6:</strong> offer → heap = [3, 5, 6]. Poll 3. Heap = [5, 6].</li><li><strong>num=4:</strong> offer → heap = [4, 5, 6]. Poll 4. Heap = [5, 6].</li><li><strong>End:</strong> root = <strong>5</strong> → the 2nd largest. ✓ (sorted: 6, 5, 4, 3, 2, 1)</li></ol><p style="margin-top:12px;">Watch the invariant: after each eviction the heap always holds the top-2 of the prefix seen so far.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N log K)</strong> — N elements each pushed/popped from a heap of size at most k+1, each operation O(log k). For k ≪ N this beats sorting's O(N log N).</p><p><strong>Space Complexity: O(K)</strong> — The heap never holds more than k+1 elements, independent of N.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Kth Largest ↔ Min-Heap:</strong> It feels backwards, but a <em>min</em>-heap tracks the <em>largest</em> k items — the root is the weakest of the elite, exactly the answer.</li><li><strong>Bound the Data Structure:</strong> Capping the heap at k converts "track everything" (O(N log N)) into "track the elite" (O(N log k)). Same trick: top-k frequent words, streaming leaderboards.</li><li><strong>Streaming Friendly:</strong> The heap processes elements one at a time and keeps only k — perfect for infinite streams where sorting is impossible.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid #e0e0e0;"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr style="border-bottom:1px solid #f0f0f0;"><td style="padding:12px 16px;font-weight:500;">Sort &amp; Index</td><td style="padding:12px 16px;"><span style="font-family:var(--font-fragment,var(--font-mono));font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(N log N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-fragment,var(--font-mono));font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(1)–O(N)</span></td><td style="padding:12px 16px;font-size:13px;">Simple, but sorts information you never use.</td></tr><tr style="border-bottom:1px solid #f0f0f0;background:#fdfaf3;"><td style="padding:12px 16px;font-weight:500;">Max-Heap (size N)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-fragment,var(--font-mono));font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(N + K log N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-fragment,var(--font-mono));font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;">Heapify all, pop k times.</td></tr><tr><td style="padding:12px 16px;font-weight:500;">Min-Heap (size K)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-fragment,var(--font-mono));font-size:12px;background:rgba(194,65,12,0.07);padding:2px 8px;border-radius:4px;color:#c2410c;font-weight:500;">O(N log K)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-fragment,var(--font-mono));font-size:12px;background:rgba(194,65,12,0.07);padding:2px 8px;border-radius:4px;color:#c2410c;font-weight:500;">O(K)</span></td><td style="padding:12px 16px;color:#c2410c;font-size:13px;font-weight:500;">Optimal for small k and streaming data. Keeps only the top k.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'if (minHeap.size() > k)',
      end: 'return minHeap.peek();',
      explanation: 'The eviction is the whole algorithm: whenever the heap grows past k, the root — the smallest of the current candidates — is removed. After all N elements, the heap contains exactly the k largest values, and the root is the smallest of them: the kth largest.',
    },
  },
  'minimum-tracking-stack': {
    slug: 'minimum-tracking-stack',
    title: 'Minimum-Tracking Stack',
    number: 155,
    difficulty: 'Medium',
    tags: ['Stack', 'Design'],
    description: 'Design a stack that supports push, pop, top, and retrieving the minimum element in constant time.',
    leetcodeUrl: 'https://leetcode.com/problems/min-stack/',
    solutions: [
      {
        language: 'java',
        code: `class MinStack {
    private Deque<Integer> stack = new ArrayDeque<>();
    private Deque<Integer> minStack = new ArrayDeque<>();

    public void push(int val) {
        stack.push(val);
        if (minStack.isEmpty() || val <= minStack.peek()) {
            minStack.push(val);
        }
    }

    public void pop() {
        int removed = stack.pop();
        if (removed == minStack.peek()) {
            minStack.pop();
        }
    }

    public int top() {
        return stack.peek();
    }

    public int getMin() {
        return minStack.peek();
    }
}`,
      },
      {
        language: 'cpp',
        code: `class MinStack {
    stack<int> st;
    stack<int> minSt;

public:
    void push(int val) {
        st.push(val);
        if (minSt.empty() || val <= minSt.top()) {
            minSt.push(val);
        }
    }

    void pop() {
        int removed = st.top();
        st.pop();
        if (removed == minSt.top()) {
            minSt.pop();
        }
    }

    int top() {
        return st.top();
    }

    int getMin() {
        return minSt.top();
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Design a stack that supports the four operations <code>push(val)</code>, <code>pop()</code>, <code>top()</code>, and <code>getMin()</code> — and every operation must run in <code>O(1)</code> time. <code>pop()</code>, <code>top()</code>, and <code>getMin()</code> are never called on an empty stack.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: ["MinStack","push","push","push","getMin","pop","top","getMin"]<br>[[],[-2],[0],[-3],[],[],[],[]]<br>Output: [null,null,null,null,-3,null,0,-2]<br>Explanation: push -2, push 0, push -3 → minimum is -3. Pop -3 → top is 0, minimum is -2.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>-2³¹ &lt;= val &lt;= 2³¹ - 1</code></li><li>At most <code>3 × 10⁴</code> calls to push, pop, top, and getMin.</li><li>All calls to pop, top, and getMin are valid.</li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Scanning the whole stack inside <code>getMin()</code> is <code>O(N)</code> — too slow. The trick is to never recompute the minimum from scratch: remember it as you go.</p><p>Keep a second stack, the <em>min stack</em>, alongside the normal value stack. Whenever a pushed value is less than <em>or equal to</em> the current minimum, push it onto the min stack too. Then the top of the min stack is always the minimum of everything currently on the value stack — so <code>getMin()</code> is just a peek. When you pop a value that equals the min stack's top, pop the min stack as well, revealing the previous minimum underneath.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Two Stacks in Tandem',
        content: `<p>Every value-stack operation has a matching rule for the min stack.</p><ol><li><code>push(val)</code>: push <code>val</code> onto the value stack. If the min stack is empty or <code>val &lt;= minStack.peek()</code>, push <code>val</code> onto the min stack too.</li><li><code>pop()</code>: pop the value stack. If the popped value equals the min stack's top, pop the min stack as well — that minimum just left.</li><li><code>top()</code>: peek the value stack.</li><li><code>getMin()</code>: peek the min stack. Always O(1).</li><li>The <code>&lt;=</code> (not <code>&lt;</code>) matters: duplicate minima each get their own min-stack entry, so popping one copy does not lose the minimum.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace <code>push(-2), push(0), push(-3), getMin(), pop(), top(), getMin()</code>:</p><ol><li><strong>push(-2):</strong> value stack [-2]. Min stack empty → push. Min stack [-2].</li><li><strong>push(0):</strong> value stack [-2, 0]. 0 ≤ -2? No. Min stack unchanged [-2].</li><li><strong>push(-3):</strong> value stack [-2, 0, -3]. -3 ≤ -2 → push onto min stack: [-2, -3].</li><li><strong>getMin():</strong> peek min stack → <strong>-3</strong>.</li><li><strong>pop():</strong> removes -3 from the value stack; -3 equals the min top, so pop the min stack too → [-2]. Value stack [-2, 0].</li><li><strong>top():</strong> <strong>0</strong>.</li><li><strong>getMin():</strong> peek min stack → <strong>-2</strong>. The old minimum resurfaces with no rescanning.</li></ol><p style="margin-top:12px;">Duplicate check: <code>push(2), push(2), pop(), getMin()</code> — with <code>&lt;=</code> the min stack is [2, 2], so after one pop it is still [2] and <code>getMin()</code> correctly returns 2. With <code>&lt;</code> the second 2 would never be recorded and getMin() would peek an empty stack.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(1) per operation</strong> — push, pop, top, and getMin each touch only stack tops.</p><p><strong>Space Complexity: O(N)</strong> — In the worst case (a strictly decreasing push sequence) every value also lands on the min stack, so the min stack holds N entries.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Augmented Stack:</strong> Store extra information alongside each stack level (here: the running minimum) to answer aggregate queries in O(1). The same idea powers min-queues and monotonic-stack designs.</li><li><strong>Duplicates Need &lt;=:</strong> The classic trap in this problem. Tracking equal minima separately makes pop symmetric — get this wrong and a repeated minimum breaks the structure.</li><li><strong>Trade Space for Time:</strong> O(N) extra memory buys O(1) getMin instead of an O(N) scan on every query.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">getMin</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr style="border-bottom:1px solid var(--border-color);"><td style="padding:12px 16px;font-weight:500;">Single stack + scan</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(1)</span></td><td style="padding:12px 16px;font-size:13px;">Recomputes the minimum on every query — the O(1) requirement fails.</td></tr><tr><td style="padding:12px 16px;font-weight:500;">Two stacks (value + min)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.07);padding:2px 8px;border-radius:4px;color:#c2410c;font-weight:500;">O(1)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">The min stack keeps the champion on top at all times. Optimal for the required constraints.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'if (minStack.isEmpty() || val <= minStack.peek())',
      end: 'return minStack.peek();',
      explanation: 'The <= is the whole correctness story: equal minima each earn a min-stack entry, so popping one duplicate never empties the min stack early. getMin() then only has to peek — the minimum has been maintained incrementally on every push and pop.',
    },
  },

  'rotated-array-lowest-point': {
    slug: 'rotated-array-lowest-point',
    title: 'Rotated Array Lowest Point',
    number: 153,
    difficulty: 'Medium',
    tags: ['Array', 'Binary Search'],
    description: 'Given a rotated sorted array of distinct integers, return its minimum element using binary search.',
    leetcodeUrl: 'https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public int findMin(int[] nums) {
        int left = 0;
        int right = nums.length - 1;
        while (left < right) {
            int mid = left + (right - left) / 2;
            if (nums[mid] > nums[right]) {
                left = mid + 1;
            } else {
                right = mid;
            }
        }
        return nums[left];
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    int findMin(vector<int>& nums) {
        int left = 0;
        int right = (int)nums.size() - 1;
        while (left < right) {
            int mid = left + (right - left) / 2;
            if (nums[mid] > nums[right]) {
                left = mid + 1;
            } else {
                right = mid;
            }
        }
        return nums[left];
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>You are given an array of unique integers <code>nums</code> that was originally sorted in ascending order, then rotated at some pivot where it may be un-rotated. For example, <code>[0,1,2,4,5,6,7]</code> might become <code>[4,5,6,7,0,1,2]</code>. Given <code>nums</code> after the possible rotation, return the minimum element of this array.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [3,4,5,1,2]<br>Output: 1<br>Explanation: The original array was [1,2,3,4,5] rotated 3 times.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [4,5,6,7,0,1,2]<br>Output: 0</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [11,13,15,17]<br>Output: 11<br>Explanation: The array was not rotated at all.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= nums.length &lt;= 5 × 10⁴</code></li><li><code>-5000 &lt;= nums[i] &lt;= 5000</code></li><li>All the integers of <code>nums</code> are <strong>unique</strong>.</li><li><code>nums</code> is sorted and rotated.</li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>A linear scan for the minimum is O(N) — correct, but it ignores the one gift this input gives us: the array is <em>almost</em> sorted. Somewhere in the middle there is exactly one "drop", where a big value is followed by a small one. That drop is where the rotation pivot — and the minimum — sits.</p><p>Binary search still works because each half is sorted, and one comparison tells us which half contains the drop: compare <code>nums[mid]</code> with <code>nums[right]</code>. If <code>nums[mid] &gt; nums[right]</code>, the drop must be to the right of mid, so discard the left half. Otherwise the minimum is at mid or to its left, so search the left half. The window keeps halving until it collapses onto the minimum: O(log N).</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Binary Search on the Pivot',
        content: `<p>Keep a window <code>[left, right]</code> that always contains the minimum, and halve it using the mid-vs-right comparison.</p><ol><li>Set <code>left = 0</code> and <code>right = nums.length - 1</code>.</li><li>While <code>left &lt; right</code>, compute <code>mid = left + (right - left) / 2</code> (the subtraction form avoids overflow).</li><li>If <code>nums[mid] &gt; nums[right]</code>, the pivot (minimum) lies to the right of mid → <code>left = mid + 1</code>.</li><li>Otherwise, the minimum is at mid or to its left → <code>right = mid</code>. Never <code>mid - 1</code>: mid itself could be the minimum.</li><li>When <code>left == right</code>, that single index is the minimum → return <code>nums[left]</code>.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>nums = [4, 5, 6, 7, 0, 1, 2]</code>:</p><ol><li><strong>left=0 (4), right=6 (2):</strong> mid=3 (7). 7 &gt; 2 → minimum is in the right half → <code>left = 4</code>.</li><li><strong>left=4 (0), right=6 (2):</strong> mid=5 (1). 1 ≤ 2 → minimum is at mid or left → <code>right = 5</code>.</li><li><strong>left=4 (0), right=5 (1):</strong> mid=4 (0). 0 ≤ 1 → <code>right = 4</code>.</li><li><strong>left == right == 4:</strong> loop ends. Return <code>nums[4] = </code><strong>0</strong>.</li></ol><p style="margin-top:16px;">Trace on the un-rotated <code>[11, 13, 15, 17]</code>: mid is always ≤ nums[right], so <code>right</code> keeps moving left until <code>left == right == 0</code> and the answer is <strong>11</strong>. No special case needed — the same rule handles rotation 0.</p><p style="margin-top:12px;">Why compare against <code>right</code> and not <code>left</code>? The pivot is the one-index drop; comparing mid to the right edge decides which side of the drop mid sits on. (Comparing to <code>left</code> also works for distinct values, but the mid-vs-right version is the version whose loop invariant — "the window always contains the minimum" — is easiest to verify.)</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(log N)</strong> — Each iteration discards half of the remaining window, exactly like ordinary binary search.</p><p><strong>Space Complexity: O(1)</strong> — Two integer pointers; no extra array or recursion.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>"Roughly Sorted" Still Means Binary Search:</strong> Rotated sorted arrays look broken, but each probe can still certify one half as safely discardable. Look for the invariant the comparison preserves.</li><li><strong>Never Discard mid Blindly:</strong> <code>right = mid</code> (not <code>mid - 1</code>) because the minimum itself may sit at mid. Only the left branch can skip past mid, with <code>left = mid + 1</code>.</li><li><strong>Overflow-Safe mid:</strong> <code>left + (right - left) / 2</code> instead of <code>(left + right) / 2</code> — a habit that matters at the 5×10⁴ scale here and at 2³¹ in harder variants.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr style="border-bottom:1px solid var(--border-color);"><td style="padding:12px 16px;font-weight:500;">Linear scan</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(1)</span></td><td style="padding:12px 16px;font-size:13px;">Correct, but wastes the near-sorted structure completely.</td></tr><tr><td style="padding:12px 16px;font-weight:500;">Binary search on pivot</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.07);padding:2px 8px;border-radius:4px;color:#c2410c;font-weight:500;">O(log N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(1)</span></td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">nums[mid] vs nums[right] locates the single drop in logarithmic probes.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'if (nums[mid] > nums[right])',
      end: 'return nums[left];',
      explanation: 'One comparison decides the half: nums[mid] > nums[right] means the rotation drop (and the minimum) is to the right of mid; otherwise the minimum is at mid or to its left, so right = mid keeps mid in play. The window always contains the minimum and collapses onto it.',
    },
  },

  'nth-from-tail-node-removal': {
    slug: 'nth-from-tail-node-removal',
    title: 'Nth-from-Tail Node Removal',
    number: 19,
    difficulty: 'Medium',
    tags: ['Linked List', 'Two Pointers'],
    description: 'Given the head of a linked list, remove the nth node from the end of the list and return its head.',
    leetcodeUrl: 'https://leetcode.com/problems/remove-nth-node-from-end-of-list/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public ListNode removeNthFromEnd(ListNode head, int n) {
        ListNode dummy = new ListNode(0, head);
        ListNode fast = dummy;
        ListNode slow = dummy;
        for (int i = 0; i < n; i++) {
            fast = fast.next;
        }
        while (fast.next != null) {
            fast = fast.next;
            slow = slow.next;
        }
        slow.next = slow.next.next;
        return dummy.next;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    ListNode* removeNthFromEnd(ListNode* head, int n) {
        ListNode* dummy = new ListNode(0, head);
        ListNode* fast = dummy;
        ListNode* slow = dummy;
        for (int i = 0; i < n; i++) {
            fast = fast->next;
        }
        while (fast->next != nullptr) {
            fast = fast->next;
            slow = slow->next;
        }
        slow->next = slow->next->next;
        return dummy->next;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given the <code>head</code> of a linked list, remove the <code>n</code>-th node from the <strong>end</strong> of the list and return <code>head</code>.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: head = [1,2,3,4,5], n = 2<br>Output: [1,2,3,5]</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: head = [1], n = 1<br>Output: []</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: head = [1,2], n = 1<br>Output: [1]</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li>The number of nodes in the list is <code>sz</code> where <code>1 &lt;= sz &lt;= 30</code>.</li><li><code>0 &lt;= Node.val &lt;= 100</code></li><li><code>1 &lt;= n &lt;= sz</code></li><li><strong>Follow up:</strong> solve it in one pass with constant extra space if you can.</li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>The list only points forward, but <code>n</code> counts <em>backward</em> from the tail. Counting the length first (pass 1) and then walking to position <code>sz - n</code> (pass 2) works — that is the two-pass idea in the comparison below.</p><p>The one-pass trick: keep two pointers with a fixed gap of <code>n</code> nodes between them. Give <code>fast</code> that head start first, then move both together. The gap never changes, so the moment <code>fast</code> falls off the end (<code>fast.next == null</code>), <code>slow</code> is standing exactly <em>before</em> the node to remove — and all removal needs is <code>slow.next = slow.next.next</code>.</p><p>The dummy head node before the real head is the safety detail: when <code>n</code> equals the list length, the node to remove <em>is</em> the head, and <code>slow</code> starts on the dummy, so the same one-line cut handles it with no special case.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Two Pointers With an n-Node Gap',
        content: `<p>Start both pointers on a dummy node placed before <code>head</code>, build the <code>n</code>-node gap, then slide the pair to the end.</p><ol><li>Create <code>dummy</code> pointing at <code>head</code>, and set both <code>fast</code> and <code>slow</code> to <code>dummy</code>.</li><li>Move <code>fast</code> forward <code>n</code> steps. <code>fast</code> is now exactly <code>n</code> nodes ahead of <code>slow</code>.</li><li>While <code>fast.next != null</code>, move both pointers one step. The gap stays <code>n</code>.</li><li>When the loop stops, <code>fast</code> is on the last node and <code>slow.next</code> is the node to remove.</li><li>Cut it out with <code>slow.next = slow.next.next</code> — the node after the removed one is preserved because <code>slow.next.next</code> is read before the link changes.</li><li>Return <code>dummy.next</code>, which is the real head whether or not the old head was removed.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>head = [1,2,3,4,5], n = 2</code> (positions written as node values, dummy first):</p><ol><li><strong>Start:</strong> <code>fast = slow = dummy</code>.</li><li><strong>Head start, step 1:</strong> <code>fast</code> moves dummy → 1.</li><li><strong>Head start, step 2:</strong> <code>fast</code> moves 1 → 2. Gap of 2 established.</li><li><strong>Both move:</strong> <code>fast</code> → 3, <code>slow</code> → 1.</li><li><strong>Both move:</strong> <code>fast</code> → 4, <code>slow</code> → 2.</li><li><strong>Both move:</strong> <code>fast</code> → 5, <code>slow</code> → 3. Now <code>fast.next</code> is null, so the loop stops.</li><li><strong>Cut:</strong> <code>slow.next</code> is node 4 (the 2nd from the end). <code>slow.next = slow.next.next</code> links 3 → 5. Return <code>dummy.next</code>: <strong>[1,2,3,5]</strong>.</li></ol><p style="margin-top:16px;">Head-removal check on <code>[1], n = 1</code>: the head-start loop moves <code>fast</code> dummy → 1, then <code>fast.next</code> is already null so <code>slow</code> never moves. <code>slow.next = slow.next.next</code> sets <code>dummy.next</code> to null, and the returned <code>dummy.next</code> is correctly empty. Without the dummy, this case needs its own branch.</p><p style="margin-top:12px;">Off-by-one warning: the head start is <code>n</code> steps from the dummy, not <code>n + 1</code>. Starting <code>fast</code> on <code>head</code> instead of the dummy shifts that count by one — the dummy-first setup keeps the arithmetic uniform for every <code>n</code> from 1 to the list length.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — <code>fast</code> walks the list once (the <code>n</code> head-start steps are part of that same walk), and <code>slow</code> trails behind it. Every node is visited a constant number of times.</p><p><strong>Space Complexity: O(1)</strong> — Two pointers plus one dummy node. No array, no length counter, no recursion.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Fixed-Gap Pointers:</strong> A constant distance between two pointers turns a from-the-end question into a from-the-start walk. The same gap idea finds the middle node and the cycle entry point.</li><li><strong>Dummy Head Removes Special Cases:</strong> Removing the first real node is usually the awkward branch. A dummy before the head makes every removal "cut after slow" — one code path for all positions.</li><li><strong>Read Before You Relink:</strong> <code>slow.next = slow.next.next</code> works because the right side is evaluated first, capturing the node after the removed one before the link changes. Reversing that order loses the tail.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr style="border-bottom:1px solid var(--border-color);"><td style="padding:12px 16px;font-weight:500;">Count length, then walk</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(1)</span></td><td style="padding:12px 16px;font-size:13px;">Two passes: count <code>sz</code>, then remove at position <code>sz - n</code>. Simple to see, but visits the list twice.</td></tr><tr><td style="padding:12px 16px;font-weight:500;">One-pass gap pointers</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.07);padding:2px 8px;border-radius:4px;color:#c2410c;font-weight:500;">O(N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(1)</span></td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">One pass with an n-node gap; slow lands before the target. Meets the follow-up.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'for (int i = 0; i < n; i++)',
      end: 'slow.next = slow.next.next;',
      explanation: 'The loop opens the n-node gap, the while loop slides both pointers without changing it, and the final link jumps over slow.next. When fast reaches the last node, slow is guaranteed to stand just before the nth node from the end — the dummy makes that true even when the node to remove is the head.',
    },
  },

  'water-held-between-bars': {
    slug: 'water-held-between-bars',
    title: 'Water Held Between Bars',
    number: 42,
    difficulty: 'Hard',
    tags: ['Array', 'Two Pointers', 'Stack'],
    description: 'Given n non-negative integers representing an elevation map where the width of each bar is 1, compute how much water it can trap after raining.',
    leetcodeUrl: 'https://leetcode.com/problems/trapping-rain-water/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public int trap(int[] height) {
        int left = 0;
        int right = height.length - 1;
        int leftMax = 0;
        int rightMax = 0;
        int water = 0;
        while (left < right) {
            if (height[left] < height[right]) {
                if (height[left] >= leftMax) {
                    leftMax = height[left];
                } else {
                    water += leftMax - height[left];
                }
                left++;
            } else {
                if (height[right] >= rightMax) {
                    rightMax = height[right];
                } else {
                    water += rightMax - height[right];
                }
                right--;
            }
        }
        return water;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    int trap(vector<int>& height) {
        int left = 0;
        int right = (int)height.size() - 1;
        int leftMax = 0;
        int rightMax = 0;
        int water = 0;
        while (left < right) {
            if (height[left] < height[right]) {
                if (height[left] >= leftMax) {
                    leftMax = height[left];
                } else {
                    water += leftMax - height[left];
                }
                left++;
            } else {
                if (height[right] >= rightMax) {
                    rightMax = height[right];
                } else {
                    water += rightMax - height[right];
                }
                right--;
            }
        }
        return water;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given <code>n</code> non-negative integers representing an elevation map where the width of each bar is 1, compute how much water it can trap after raining.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: height = [0,1,0,2,1,0,1,3,2,1,2,1]<br>Output: 6<br>Explanation: 6 units of rain water are trapped between the bars.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: height = [4,2,0,3,2,5]<br>Output: 9</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>n == height.length</code></li><li><code>1 &lt;= n &lt;= 2 × 10⁴</code></li><li><code>0 &lt;= height[i] &lt;= 10⁵</code></li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Water resting on bar <code>i</code> is capped by the <strong>smaller</strong> of two walls: the tallest bar anywhere to its left, and the tallest bar anywhere to its right. Water at <code>i</code> is <code>min(leftHighest, rightHighest) - height[i]</code>, never below zero. The edge bars hold nothing — they have no wall on one side.</p><p>Precomputing every left-highest and right-highest array makes that formula direct but costs O(N) extra space (the comparison below). The pointer version asks a sharper question: <em>which side's wall is already decided?</em> If <code>height[left] &lt; height[right]</code>, then a wall of at least <code>height[right]</code> is guaranteed somewhere to the right of <code>left</code>, so for the left pointer the right wall can only be taller than needed — the <strong>left</strong> wall (<code>leftMax</code>) is the deciding cap, and the left bar can be settled right now. That one comparison is the whole algorithm.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Two Pointers, Settle the Shorter Side',
        content: `<p>Walk <code>left</code> and <code>right</code> inward, tracking the tallest bar seen from each side, and finalize one bar per step.</p><ol><li>Set <code>left = 0</code>, <code>right = n - 1</code>, <code>leftMax = rightMax = 0</code>, and <code>water = 0</code>.</li><li>While <code>left &lt; right</code>, compare the two pointer bars.</li><li>If <code>height[left] &lt; height[right]</code>: the right wall for <code>left</code> is guaranteed at least <code>height[right]</code>, so decide by <code>leftMax</code>. If <code>height[left] &gt;= leftMax</code>, raise <code>leftMax</code> (no water on a record bar); otherwise add <code>leftMax - height[left]</code> to <code>water</code>. Then <code>left++</code>.</li><li>Otherwise work symmetrically from the right with <code>rightMax</code>, then <code>right--</code>.</li><li>Stop when the pointers meet. The meeting bar is the tallest one — it holds no water, and every bar has been settled exactly once.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>height = [0,1,0,2,1,0,1,3,2,1,2,1]</code>. Each step settles the pointer on the shorter side:</p><ol><li><strong>left=0 (0) &lt; right=11 (1):</strong> 0 is a new <code>leftMax</code>, no water. <code>left → 1</code>.</li><li><strong>left=1 (1) not &lt; right=11 (1):</strong> settle from the right — <code>rightMax = 1</code>. <code>right → 10</code>.</li><li><strong>left=1 (1) &lt; right=10 (2):</strong> <code>leftMax = 1</code>. <code>left → 2</code>.</li><li><strong>left=2 (0) &lt; right=10 (2), and 0 &lt; leftMax=1:</strong> water += 1 − 0 = 1 (total 1). <code>left → 3</code>.</li><li><strong>left=3 (2) not &lt; right=10 (2):</strong> <code>rightMax = 2</code>. <code>right → 9</code>.</li><li><strong>right=9 (1) &lt; rightMax=2:</strong> water += 2 − 1 = 1 (total 2). <code>right → 8</code>.</li><li><strong>right=8 (2) not below rightMax:</strong> <code>rightMax</code> stays 2. <code>right → 7</code>.</li><li><strong>left=3 (2) &lt; right=7 (3):</strong> <code>leftMax = 2</code>. <code>left → 4</code>.</li><li><strong>left=4 (1) &lt; leftMax=2:</strong> water += 1 (total 3). <code>left → 5</code>.</li><li><strong>left=5 (0) &lt; leftMax=2:</strong> water += 2 (total 5). <code>left → 6</code>.</li><li><strong>left=6 (1) &lt; leftMax=2:</strong> water += 1 (total 6). <code>left → 7</code>, meets <code>right</code> at the tallest bar (3) — stop.</li></ol><p style="margin-top:12px;">Return <strong>6</strong>. Cross-check with the per-bar formula: the water depths per index are <code>[0,0,1,0,1,2,1,0,0,1,0,0]</code>, which also sums to 6.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — Each step settles exactly one bar and moves one pointer inward, so every bar is examined once.</p><p><strong>Space Complexity: O(1)</strong> — Four integer variables; no prefix/suffix arrays and no stack.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Settle by the Smaller Side:</strong> Comparing <code>height[left]</code> with <code>height[right]</code> tells you which wall is already guaranteed. You never need both max arrays — the shorter pointer's own side is the cap that matters.</li><li><strong>Record Bars Raise the Max, Valleys Add Water:</strong> A bar at or above its side's max contributes 0 and becomes the new max; a bar below it traps exactly the difference. The two branches are the whole per-bar logic.</li><li><strong>Pointers Meet at the Tallest Bar:</strong> The loop ends when they cross, and that final tallest bar correctly holds nothing — it is a wall, never a valley.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr style="border-bottom:1px solid var(--border-color);"><td style="padding:12px 16px;font-weight:500;">Prefix + suffix max arrays</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;">Water at i = <code>min(leftMax[i], rightMax[i]) - height[i]</code>. The most direct reading of the physics, at linear extra memory.</td></tr><tr><td style="padding:12px 16px;font-weight:500;">Two pointers</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.07);padding:2px 8px;border-radius:4px;color:#c2410c;font-weight:500;">O(N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(1)</span></td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">Settle whichever side is shorter; its own running max is the cap. Same answer, constant space.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'if (height[left] < height[right])',
      end: 'return water;',
      explanation: 'That single comparison picks the side to settle: height[left] < height[right] guarantees a right wall of at least height[right] for the left bar, so leftMax alone caps its water. Each step finalizes one bar, raises that side max on record bars, and adds max - height on valleys.',
    },
  },

  'ring-buffer-queue': {
    slug: 'ring-buffer-queue',
    title: 'Ring Buffer Queue',
    number: 622,
    difficulty: 'Medium',
    tags: ['Queue', 'Design', 'Array'],
    description: 'Design your implementation of the circular queue with a fixed size, supporting enQueue, deQueue, Front, Rear, isEmpty and isFull in constant time.',
    leetcodeUrl: 'https://leetcode.com/problems/design-circular-queue/',
    solutions: [
      {
        language: 'java',
        code: `class MyCircularQueue {
    private int[] data;
    private int front;
    private int rear;
    private int size;

    public MyCircularQueue(int k) {
        data = new int[k];
        front = 0;
        rear = 0;
        size = 0;
    }

    public boolean enQueue(int value) {
        if (isFull()) {
            return false;
        }
        data[rear] = value;
        rear = (rear + 1) % data.length;
        size++;
        return true;
    }

    public boolean deQueue() {
        if (isEmpty()) {
            return false;
        }
        front = (front + 1) % data.length;
        size--;
        return true;
    }

    public int Front() {
        return isEmpty() ? -1 : data[front];
    }

    public int Rear() {
        if (isEmpty()) {
            return -1;
        }
        return data[(front + size - 1) % data.length];
    }

    public boolean isEmpty() {
        return size == 0;
    }

    public boolean isFull() {
        return size == data.length;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class MyCircularQueue {
    vector<int> data;
    int front;
    int rear;
    int size;

public:
    MyCircularQueue(int k) : data(k), front(0), rear(0), size(0) {}

    bool enQueue(int value) {
        if (isFull()) {
            return false;
        }
        data[rear] = value;
        rear = (rear + 1) % (int)data.size();
        size++;
        return true;
    }

    bool deQueue() {
        if (isEmpty()) {
            return false;
        }
        front = (front + 1) % (int)data.size();
        size--;
        return true;
    }

    int Front() {
        return isEmpty() ? -1 : data[front];
    }

    int Rear() {
        if (isEmpty()) {
            return -1;
        }
        return data[(front + size - 1) % (int)data.size()];
    }

    bool isEmpty() {
        return size == 0;
    }

    bool isFull() {
        return size == (int)data.size();
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Design your implementation of the circular queue. The circular queue is a linear data structure in which the operations are performed based on FIFO (First In First Out) principle, and the last position is connected back to the first position to make a circle. It is also called the <strong>ring buffer</strong>.</p><p>Implement the <code>MyCircularQueue</code> class with a fixed capacity <code>k</code>:</p><ul style="list-style:disc;padding-left:20px;"><li><code>enQueue(value)</code> inserts <code>value</code> at the rear and returns <code>true</code> if the queue is not full, otherwise <code>false</code>.</li><li><code>deQueue()</code> deletes the front element and returns <code>true</code> if the queue is not empty, otherwise <code>false</code>.</li><li><code>Front()</code> returns the front element, or <code>-1</code> if the queue is empty.</li><li><code>Rear()</code> returns the rear element, or <code>-1</code> if the queue is empty.</li><li><code>isEmpty()</code> and <code>isFull()</code> report whether the queue has 0 or <code>k</code> elements.</li></ul><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: ["MyCircularQueue","enQueue","enQueue","enQueue","enQueue","Rear","isFull","deQueue","Front"]<br>[[3],[1],[2],[3],[4],[],[],[],[]]<br>Output: [null,true,true,true,false,3,true,true,2]</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= k &lt;= 1000</code></li><li><code>0 &lt;= Front, Rear, deQueue, enQueue, isEmpty, isFull &lt;= 2000</code> (call pattern limits in the original statement)</li><li>All the values sent <code>enQueue</code> to the queue are in the range <code>[0, 1000]</code>.</li><li>All the calls to <code>Front</code> and <code>Rear</code> are not called on an empty queue.</li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>A queue only ever adds at the rear and removes at the front. In a plain array that means every dequeue shifts all remaining elements one slot left — O(N) work to enforce a rule that should be O(1). The ring buffer removes the shifting: fix an array of size <code>k</code> and let the indices <strong>wrap around</strong> with modulo. After the last slot comes slot 0 again, so freed slots at the front are exactly where new rear writes land.</p><p>Two indices carry the whole structure: <code>front</code> (oldest element) and <code>rear</code> (next free slot to write). One subtlety decides the design: when the ring is full, <code>rear</code> wraps back onto <code>front</code> — the same index pair an empty ring shows. <code>front</code> and <code>rear</code> alone cannot tell full from empty, so keep a <code>size</code> counter. Then empty is <code>size == 0</code>, full is <code>size == k</code>, and the last written slot is computable as <code>(front + size - 1) % k</code>.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Fixed Array, Wrap Indices, Count Size',
        content: `<p>Store one fixed array plus <code>front</code>, <code>rear</code>, and <code>size</code> — every operation is a constant amount of index arithmetic.</p><ol><li>Constructor: allocate <code>data</code> of length <code>k</code>; set <code>front = rear = size = 0</code>.</li><li><code>enQueue(value)</code>: if <code>isFull()</code> return <code>false</code>. Otherwise write <code>data[rear] = value</code>, advance <code>rear = (rear + 1) % k</code>, increment <code>size</code>, return <code>true</code>.</li><li><code>deQueue()</code>: if <code>isEmpty()</code> return <code>false</code>. Otherwise advance <code>front = (front + 1) % k</code>, decrement <code>size</code>, return <code>true</code>. The old slot's value is simply abandoned — it will be overwritten before it can be read.</li><li><code>Front()</code>: return <code>data[front]</code>, or <code>-1</code> when empty.</li><li><code>Rear()</code>: the last written slot is <code>(front + size - 1) % k</code> — count <code>size - 1</code> steps forward from <code>front</code> with wrap. Return <code>-1</code> when empty.</li><li><code>isEmpty()</code> is <code>size == 0</code>; <code>isFull()</code> is <code>size == k</code>.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on capacity <code>k = 3</code> with the Example 1 calls, showing physical slots <code>data</code> plus <code>front / rear / size</code> after each call. <code>rear</code> is the next write slot:</p><ol><li><strong>Init:</strong> slots <code>[_, _, _]</code>, front=0, rear=0, size=0.</li><li><strong>enQueue(1) → true:</strong> write slot 0. Slots <code>[1, _, _]</code>, rear=1, size=1.</li><li><strong>enQueue(2) → true:</strong> write slot 1. Slots <code>[1, 2, _]</code>, rear=2, size=2.</li><li><strong>enQueue(3) → true:</strong> write slot 2, then <code>rear = (2+1) % 3 = 0</code>. Slots <code>[1, 2, 3]</code>, size=3. Note front == rear == 0, yet the ring is <em>full</em>, not empty — <code>size</code> is what tells them apart.</li><li><strong>enQueue(4) → false:</strong> <code>isFull()</code> (size == 3 == k), nothing changes.</li><li><strong>Rear() → 3:</strong> <code>(front + size - 1) % 3 = (0 + 3 - 1) % 3 = 2</code>, slot 2 holds 3. <strong>isFull() → true.</strong></li><li><strong>deQueue() → true:</strong> <code>front = 1</code>, size=2. Slots <code>[_, 2, 3]</code>; slot 0's old value 1 is abandoned.</li><li><strong>Front() → 2:</strong> slot 1, the oldest remaining value.</li></ol><p style="margin-top:16px;">Wrap-around reuse, continuing the same queue: <code>enQueue(4)</code> now writes at <code>rear = 0</code> — the freed slot — giving physical slots <code>[4, 2, 3]</code> with front=1, rear=1, size=3. Read logically from <code>front</code> the queue is <strong>2, 3, 4</strong>, and <code>Rear()</code> computes <code>(1 + 3 - 1) % 3 = 0</code> → <strong>4</strong>. The physical order looks scrambled; the logical FIFO order is exact.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(1) per operation</strong> — enQueue, deQueue, Front, Rear, isEmpty, and isFull each do a fixed amount of index arithmetic and at most one array access. No shifting, ever.</p><p><strong>Space Complexity: O(k)</strong> — The fixed array allocates exactly the queue capacity up front, and nothing grows afterwards.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Modulo Is the Wrap:</strong> <code>(index + 1) % k</code> turns a linear array into a ring. Every index advance in a circular structure goes through this one expression — forgetting the modulo is the classic index-out-of-bounds bug here.</li><li><strong>Size Disambiguates Full vs Empty:</strong> front == rear happens in both states. A size counter (or sacrificing one slot) is required; <code>size</code> also makes <code>Rear()</code> a formula instead of a stored pointer that must be maintained on every removal.</li><li><strong>Logical Order vs Physical Order:</strong> After wrap-around the array contents are not in queue order — reading from <code>front</code> for <code>size</code> steps (with modulo) is. Debugging this structure means thinking in the logical view.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">deQueue</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr style="border-bottom:1px solid var(--border-color);"><td style="padding:12px 16px;font-weight:500;">Array list, shift on remove</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(k)</span></td><td style="padding:12px 16px;font-size:13px;">Every dequeue copies all remaining elements one slot left to keep front at index 0.</td></tr><tr><td style="padding:12px 16px;font-weight:500;">Ring buffer (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.07);padding:2px 8px;border-radius:4px;color:#c2410c;font-weight:500;">O(1)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(k)</span></td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">front just advances with modulo; freed slots are reused at the rear. Constant time, fixed memory.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'data[rear] = value;',
      end: 'return data[(front + size - 1) % data.length];',
      explanation: 'enQueue writes at rear and wraps it with modulo; size tracks how many slots are live, which resolves the front == rear ambiguity between full and empty. Rear() then needs no stored rear-element pointer: (front + size - 1) % k is always the most recently written slot.',
    },
  },

  'tree-height-measure': {
    slug: 'tree-height-measure',
    title: 'Tree Height Measure',
    number: 104,
    difficulty: 'Easy',
    tags: ['Tree', 'Depth-First Search', 'Breadth-First Search'],
    description: 'Given the root of a binary tree, return its maximum depth — the number of nodes along the longest path from the root down to its farthest leaf.',
    leetcodeUrl: 'https://leetcode.com/problems/maximum-depth-of-binary-tree/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public int maxDepth(TreeNode root) {
        if (root == null) {
            return 0;
        }
        int leftHeight = maxDepth(root.left);
        int rightHeight = maxDepth(root.right);
        return 1 + Math.max(leftHeight, rightHeight);
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    int maxDepth(TreeNode* root) {
        if (root == nullptr) {
            return 0;
        }
        int leftHeight = maxDepth(root->left);
        int rightHeight = maxDepth(root->right);
        return 1 + max(leftHeight, rightHeight);
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given the <code>root</code> of a binary tree, return its maximum depth — the number of nodes on the longest path from the root down to the farthest leaf.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [3,9,20,null,null,15,7]<br>Output: 3<br>Explanation: The longest path is 3 → 20 → 15 (or 3 → 20 → 7), which has 3 nodes.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [1,null,2]<br>Output: 2</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li>The number of nodes in the tree is in the range <code>[0, 10⁴]</code>.</li><li><code>-1000 &lt;= Node.val &lt;= 1000</code></li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Depth is measured in <strong>nodes</strong>, not edges: a tree with only the root has depth 1, and an empty tree has depth 0. That single fact handles the base case — <code>null</code> returns 0.</p><p>For any node, the longest downward path through it goes to whichever subtree is taller. So the height of a node is <code>1 + max(height of left child, height of right child)</code>. A leaf needs no special case: both children are null, so it returns <code>1 + max(0, 0) = 1</code>. Ask each child for its height (depth-first), take the bigger one, add one for the current node, and hand the answer up.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Post-Order Recursion',
        content: `<p>The answer for a node depends on its children, so compute children first and combine on the way back up.</p><ol><li>If <code>root</code> is null, return <code>0</code>.</li><li>Recurse into the left child and store its height.</li><li>Recurse into the right child and store its height.</li><li>Return <code>1 + max(leftHeight, rightHeight)</code>. The <code>1</code> counts the current node.</li></ol><p style="margin-top:12px;">A breadth-first (level-order) version also works: count levels until the queue empties. Recursion is simpler here because the combine step is just a max plus one.</p>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>root = [3,9,20,null,null,15,7]</code>:</p><ol><li><strong>Node 9:</strong> both children null → <code>1 + max(0,0) = 1</code>.</li><li><strong>Node 15:</strong> leaf → <code>1</code>. <strong>Node 7:</strong> leaf → <code>1</code>.</li><li><strong>Node 20:</strong> <code>1 + max(1, 1) = 2</code>.</li><li><strong>Root 3:</strong> <code>1 + max(height(9)=1, height(20)=2) = 3</code>.</li></ol><p style="margin-top:12px;">Return <strong>3</strong>. Check the edge cases: an empty tree returns 0 immediately, and <code>[1,null,2]</code> gives <code>1 + max(0, 1) = 2</code> at the root.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — Every node is visited exactly once, and each visit does constant work (one max and one addition).</p><p><strong>Space Complexity: O(H)</strong> — The recursion stack grows to the tree height <code>H</code>, which is O(log N) for a balanced tree and O(N) for a skewed one. No extra data structure is built.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Null Height Is 0:</strong> Defining the empty tree's height as 0 makes leaves fall out of the same formula — no leaf special case needed.</li><li><strong>Children First, Parent Combines:</strong> Post-order recursion is the pattern whenever a node's answer is built from its subtree answers (height, size, balance, diameter).</li><li><strong>Nodes, Not Edges:</strong> The +1 at every level counts nodes. Forgetting it answers in edges and is off by one on every test.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr style="border-bottom:1px solid var(--border-color);"><td style="padding:12px 16px;font-weight:500;">Level-order BFS counter</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(W)</span></td><td style="padding:12px 16px;font-size:13px;">Count levels as the queue drains; W is the widest level. Iterative, but needs a queue.</td></tr><tr><td style="padding:12px 16px;font-weight:500;">Post-order recursion (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.07);padding:2px 8px;border-radius:4px;color:#c2410c;font-weight:500;">O(N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(H)</span></td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">Each node returns 1 + taller child height. The combine step is the whole algorithm.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'if (root == null)',
      end: 'return 1 + Math.max(leftHeight, rightHeight);',
      explanation: 'Null returns 0, so a leaf (both children null) returns 1 + max(0, 0) = 1 with no special case. Recursion computes both subtree heights first, then adds one for the current node — the taller side wins.',
    },
  },

  'linked-list-midpoint-finder': {
    slug: 'linked-list-midpoint-finder',
    title: 'Linked List Midpoint Finder',
    number: 876,
    difficulty: 'Easy',
    tags: ['Linked List', 'Two Pointers'],
    description: 'Given the head of a singly linked list, return the middle node. If there are two middle nodes, return the second one.',
    leetcodeUrl: 'https://leetcode.com/problems/middle-of-the-linked-list/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public ListNode middleNode(ListNode head) {
        ListNode slow = head;
        ListNode fast = head;
        while (fast != null && fast.next != null) {
            slow = slow.next;
            fast = fast.next.next;
        }
        return slow;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    ListNode* middleNode(ListNode* head) {
        ListNode* slow = head;
        ListNode* fast = head;
        while (fast != nullptr && fast->next != nullptr) {
            slow = slow->next;
            fast = fast->next->next;
        }
        return slow;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given the <code>head</code> of a singly linked list, return the middle node of the list. If there are two middle nodes, return the <strong>second</strong> middle node.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: head = [1,2,3,4,5]<br>Output: [3,4,5]<br>Explanation: The middle node is 3, so the returned list starts there.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: head = [1,2,3,4,5,6]<br>Output: [4,5,6]<br>Explanation: There are two middles, 3 and 4 — return the second one, 4.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li>The number of nodes in the list is in the range <code>[1, 100]</code>.</li><li><code>1 &lt;= Node.val &lt;= 100</code></li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>A linked list has no random access, so finding the middle the direct way means counting the length first, then walking to position <code>length / 2</code> — two passes (the comparison below). The one-pass trick is a race: let <code>fast</code> move <strong>two</strong> nodes per step while <code>slow</code> moves one. When <code>fast</code> reaches the end, <code>slow</code> has covered exactly half the list.</p><p>The loop guard decides which middle you get on even lengths. Guarding on <code>fast != null && fast.next != null</code> lets slow take the extra step, landing on the <strong>second</strong> middle — which is what the problem asks for.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Slow and Fast Pointers',
        content: `<p>Start both pointers at the head, then race them to the end.</p><ol><li>Set <code>slow = fast = head</code>.</li><li>While <code>fast</code> can still move two steps (<code>fast != null && fast.next != null</code>): move <code>slow</code> one step and <code>fast</code> two steps.</li><li>When the loop stops, <code>fast</code> is at (or just past) the last node, so <code>slow</code> is on the middle node.</li><li>Return <code>slow</code>.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>head = [1,2,3,4,5]</code> (positions as node values):</p><ol><li><strong>Start:</strong> slow = fast = 1.</li><li><strong>Round 1:</strong> slow → 2, fast → 3.</li><li><strong>Round 2:</strong> slow → 3, fast → 5. Now <code>fast.next</code> is null, so the loop stops.</li><li><strong>Return</strong> slow: <strong>3</strong>.</li></ol><p style="margin-top:12px;">Even-length check on <code>[1,2,3,4,5,6]</code>: rounds move (slow, fast) to (2,3), (3,5), (4, null). The loop stops with slow on <strong>4</strong> — the second middle, as required. A single node list never enters the loop and returns itself.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — <code>fast</code> visits every node once (in double steps), and <code>slow</code> visits half of them. One pass over the list.</p><p><strong>Space Complexity: O(1)</strong> — Two pointers, nothing else. No length counter and no array copy.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Speed Ratio Finds Fractions:</strong> Moving at speeds 2:1 lands slow at the halfway point. Speeds 3:1 would land at one third — the same race idea works for any fraction.</li><li><strong>The Guard Picks the Middle:</strong> On even lengths, <code>fast.next != null</code> in the guard means slow takes one more step and you get the second middle. Checking only <code>fast != null</code> would return the first middle instead.</li><li><strong>Guard Order Prevents Null Crashes:</strong> <code>fast != null && fast.next != null</code> short-circuits left to right — never dereference <code>fast.next</code> before confirming <code>fast</code> itself exists.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr style="border-bottom:1px solid var(--border-color);"><td style="padding:12px 16px;font-weight:500;">Count length, then walk</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(1)</span></td><td style="padding:12px 16px;font-size:13px;">Pass 1 counts nodes, pass 2 walks to index length/2. Simple, but visits the list twice.</td></tr><tr><td style="padding:12px 16px;font-weight:500;">Slow/fast race (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.07);padding:2px 8px;border-radius:4px;color:#c2410c;font-weight:500;">O(N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(1)</span></td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">One pass: fast at double speed marks the end, slow marks the middle.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'while (fast != null && fast.next != null)',
      end: 'fast = fast.next.next;',
      explanation: 'Each round fast gains one extra node on slow. When fast can no longer move two steps, slow has covered half the list. The fast.next check in the guard is what makes even-length lists land on the second middle node.',
    },
  },

  'triple-odd-run-check': {
    slug: 'triple-odd-run-check',
    title: 'Triple Odd Run Check',
    number: 1550,
    difficulty: 'Easy',
    tags: ['Array'],
    description: 'Given an array of integers, return true if there are three consecutive odd numbers in the array, and false otherwise.',
    leetcodeUrl: 'https://leetcode.com/problems/three-consecutive-odds/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public boolean threeConsecutiveOdds(int[] arr) {
        int count = 0;
        for (int num : arr) {
            if (num % 2 == 1) {
                count++;
                if (count == 3) {
                    return true;
                }
            } else {
                count = 0;
            }
        }
        return false;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    bool threeConsecutiveOdds(vector<int>& arr) {
        int count = 0;
        for (int num : arr) {
            if (num % 2 == 1) {
                count++;
                if (count == 3) {
                    return true;
                }
            } else {
                count = 0;
            }
        }
        return false;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given an integer array <code>arr</code>, return <code>true</code> if there are three consecutive odd numbers in the array, or <code>false</code> otherwise.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: arr = [2,6,3,4]<br>Output: false<br>Explanation: The only odd number is 3, so there is no run of three.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: arr = [1,2,34,3,4,5,7,23,12]<br>Output: true<br>Explanation: 5, 7 and 23 are three consecutive odd numbers.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= arr.length &lt;= 1000</code></li><li><code>1 &lt;= arr[i] &lt;= 1000</code></li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Strip the problem to one question per element: <em>is it odd?</em> Track how many odds are in a row <strong>right now</strong> with a single counter. An odd number extends the current run by one; an even number breaks it, so the counter resets to zero.</p><p>The moment the counter reaches 3, the answer is known — return true immediately without scanning the rest. If the scan ends first, no run of three ever formed, so the answer is false. There is no window to renegotiate and nothing to store: the counter is the whole algorithm.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Single Counter, Reset on Even',
        content: `<p>Walk the array once, maintaining the current odd run length.</p><ol><li>Start with <code>count = 0</code>.</li><li>For each number: if it is odd (<code>num % 2 == 1</code>), increment <code>count</code>; if <code>count</code> reaches 3, return <code>true</code> right away.</li><li>If it is even, reset <code>count = 0</code> — the run is broken.</li><li>If the loop finishes, return <code>false</code>.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>arr = [1,2,34,3,4,5,7,23,12]</code>:</p><ol><li><strong>1 (odd):</strong> count = 1. <strong>2 (even):</strong> count resets to 0.</li><li><strong>34 (even):</strong> count stays 0. <strong>3 (odd):</strong> count = 1.</li><li><strong>4 (even):</strong> reset to 0.</li><li><strong>5, 7, 23 (odd, odd, odd):</strong> count goes 1 → 2 → 3.</li><li>count reached 3 at 23 — return <strong>true</strong> (the trailing 12 is never examined).</li></ol><p style="margin-top:12px;">On <code>[2,6,3,4]</code> the counter goes 0, 0, 1, 0 and the loop ends, so the answer is <strong>false</strong>.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — One pass over the array, with an early exit the moment a run of three is found.</p><p><strong>Space Complexity: O(1)</strong> — A single integer counter. Nothing is copied or stored.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Run-Length State:</strong> Many "consecutive" problems reduce to one counter: increment on a match, reset on a break. The counter always answers "how long is the current run?"</li><li><strong>Early Exit Wins:</strong> Returning true the instant count hits 3 can skip most of the array. Checking after the loop would still be correct, just slower on easy inputs.</li><li><strong>False Is the Fallthrough:</strong> If no early return fires, the only remaining answer is false — no second pass needed to prove absence.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr style="border-bottom:1px solid var(--border-color);"><td style="padding:12px 16px;font-weight:500;">Check every window of 3</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(1)</span></td><td style="padding:12px 16px;font-size:13px;">Test arr[i], arr[i+1], arr[i+2] all odd at each start index. Correct, but re-tests elements.</td></tr><tr><td style="padding:12px 16px;font-weight:500;">Run counter (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.07);padding:2px 8px;border-radius:4px;color:#c2410c;font-weight:500;">O(N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(1)</span></td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">Each element is classified once: extend the run or reset it. Exits as soon as a run completes.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'if (num % 2 == 1)',
      end: 'count = 0;',
      explanation: 'Odd extends the current run and checks for 3 immediately; even resets the run to zero. One counter is the entire state — reaching 3 returns true, finishing the scan returns false.',
    },
  },

  'balance-point-integer': {
    slug: 'balance-point-integer',
    title: 'Balance Point Integer',
    number: 2485,
    difficulty: 'Easy',
    tags: ['Array', 'Math', 'Prefix Sum'],
    description: 'Given a positive integer n, find the pivot integer x such that the sum of all elements before x equals the sum of all elements after x in the array [1, 2, ..., n] — or return -1 if no such x exists.',
    leetcodeUrl: 'https://leetcode.com/problems/find-the-pivot-integer/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public int pivotInteger(int n) {
        int total = n * (n + 1) / 2;
        int leftSum = 0;
        for (int x = 1; x <= n; x++) {
            int rightSum = total - leftSum - x;
            if (leftSum == rightSum) {
                return x;
            }
            leftSum += x;
        }
        return -1;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    int pivotInteger(int n) {
        int total = n * (n + 1) / 2;
        int leftSum = 0;
        for (int x = 1; x <= n; x++) {
            int rightSum = total - leftSum - x;
            if (leftSum == rightSum) {
                return x;
            }
            leftSum += x;
        }
        return -1;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given a positive integer <code>n</code>, find a <strong>pivot integer</strong> <code>x</code> such that the sum of all elements before <code>x</code> equals the sum of all elements after <code>x</code> in the array <code>[1, 2, ..., n]</code>. Return <code>x</code>, or <code>-1</code> if no pivot exists.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: n = 8<br>Output: 6<br>Explanation: 1+2+3+4+5 = 15 and 7+8 = 15, so x = 6 balances the array.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: n = 1<br>Output: 1<br>Explanation: Both sides are empty (sum 0), so x = 1 is the pivot.</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: n = 4<br>Output: -1<br>Explanation: No x splits 1..4 into equal sums.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= n &lt;= 1000</code></li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>For a candidate <code>x</code>, the right side is never worth re-summing: <code>right = total − left − x</code>, where <code>total = n(n+1)/2</code> and <code>left</code> is the sum of everything before <code>x</code>. Walk <code>x</code> from 1 upward, growing <code>left</code> by one term at a time, and test <code>left == right</code> at each step.</p><p>As <code>x</code> grows, <code>left</code> only increases and <code>right</code> only decreases, so the balance point (if any) is crossed exactly once — the scan finds it or proves there is none. The n = 1 case falls out for free: at x = 1, left = 0 and right = 1 − 0 − 1 = 0.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Running Left Sum Against the Total',
        content: `<p>Precompute the total once, then sweep x while maintaining the left sum.</p><ol><li>Compute <code>total = n * (n + 1) / 2</code>.</li><li>Start with <code>leftSum = 0</code> (the sum before x = 1 is empty).</li><li>For each <code>x</code> from 1 to n: compute <code>rightSum = total - leftSum - x</code>. If <code>leftSum == rightSum</code>, return <code>x</code>.</li><li>Otherwise add x to <code>leftSum</code> and continue.</li><li>If the loop ends, return <code>-1</code>.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>n = 8</code> — total = 36:</p><ol><li><strong>x=1:</strong> left = 0, right = 36 − 0 − 1 = 35. Not equal.</li><li><strong>x=3:</strong> left = 1+2 = 3, right = 36 − 3 − 3 = 30. Not equal.</li><li><strong>x=5:</strong> left = 10, right = 36 − 10 − 5 = 21. Not equal.</li><li><strong>x=6:</strong> left = 15, right = 36 − 15 − 6 = 15. Equal — return <strong>6</strong>.</li></ol><p style="margin-top:12px;">On <code>n = 4</code> (total = 10), left trails right at every x (0 vs 9, 1 vs 7, 3 vs 4, 6 vs 0), so the loop ends and the answer is <strong>-1</strong>.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — One sweep over x = 1..n with constant work per candidate. (The direct formula <code>x = sqrt(total)</code> is O(1); see the comparison.)</p><p><strong>Space Complexity: O(1)</strong> — Two running integers. The array [1..n] is never even built.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Right = Total − Left − X:</strong> Whenever a split point is tested repeatedly, precompute the total and derive the right side arithmetically instead of re-summing it.</li><li><strong>Monotone Sweep:</strong> Left grows and right shrinks as x advances, so balances are found in one pass — no binary search needed for correctness.</li><li><strong>Empty Sides Sum To 0:</strong> x = 1 has an empty left side, and the running-sum formulation handles it with no special case.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr style="border-bottom:1px solid var(--border-color);"><td style="padding:12px 16px;font-weight:500;">Re-sum both sides per x</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N²)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(1)</span></td><td style="padding:12px 16px;font-size:13px;">Sum 1..x-1 and x+1..n from scratch for every candidate. Correct but wasteful.</td></tr><tr><td style="padding:12px 16px;font-weight:500;">Running left sum (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.07);padding:2px 8px;border-radius:4px;color:#c2410c;font-weight:500;">O(N)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(1)</span></td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">total − left − x gives the right side in O(1). (A sqrt(total) closed form is O(1) too, but needs a perfect-square check.)</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'int total = n * (n + 1) / 2;',
      end: 'leftSum += x;',
      explanation: 'total is fixed, so rightSum = total − leftSum − x replaces a re-scan of the right side. leftSum grows by exactly x each round, testing every candidate against the balance condition in one sweep.',
    },
  },

  'magazine-cut-out-note': {
    slug: 'magazine-cut-out-note',
    title: 'Magazine Cut-Out Note',
    number: 383,
    difficulty: 'Easy',
    tags: ['String', 'Hash Table', 'Counting'],
    description: 'Given two strings ransomNote and magazine, return true if ransomNote can be constructed using the letters from magazine (each letter may be used at most once), and false otherwise.',
    leetcodeUrl: 'https://leetcode.com/problems/ransom-note/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public boolean canConstruct(String ransomNote, String magazine) {
        int[] count = new int[26];
        for (char ch : magazine.toCharArray()) {
            count[ch - 'a']++;
        }
        for (char ch : ransomNote.toCharArray()) {
            if (count[ch - 'a'] == 0) {
                return false;
            }
            count[ch - 'a']--;
        }
        return true;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    bool canConstruct(string ransomNote, string magazine) {
        int count[26] = {0};
        for (char ch : magazine) {
            count[ch - 'a']++;
        }
        for (char ch : ransomNote) {
            if (count[ch - 'a'] == 0) {
                return false;
            }
            count[ch - 'a']--;
        }
        return true;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given two strings <code>ransomNote</code> and <code>magazine</code>, return <code>true</code> if <code>ransomNote</code> can be constructed using the letters from <code>magazine</code> and <code>false</code> otherwise. Each letter in <code>magazine</code> can be used at most once in <code>ransomNote</code>.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: ransomNote = "a", magazine = "b"<br>Output: false</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: ransomNote = "aa", magazine = "aab"<br>Output: true</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: ransomNote = "aa", magazine = "ab"<br>Output: false<br>Explanation: The magazine has only one "a", but the note needs two.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= ransomNote.length, magazine.length &lt;= 10⁵</code></li><li><code>ransomNote</code> and <code>magazine</code> consist of lowercase English letters.</li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Order does not matter — only <strong>how many</strong> of each letter the magazine supplies. Count the magazine into a pile: <code>count['a']</code>, <code>count['b']</code>, and so on. Then "cut" each letter of the note from the pile, decrementing its counter.</p><p>If a needed letter's counter is already 0, the magazine cannot supply it and the answer is false. If every letter of the note is spent successfully, the answer is true — leftover magazine letters are fine. Because both strings only contain lowercase letters, a 26-slot array replaces a hash map entirely.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Count the Magazine, Spend on the Note',
        content: `<p>Two passes: build the pile, then spend it.</p><ol><li>Create <code>count[26]</code>, all zeros.</li><li>For each character in <code>magazine</code>, increment <code>count[ch - 'a']</code>.</li><li>For each character in <code>ransomNote</code>: if <code>count[ch - 'a'] == 0</code>, return <code>false</code> (nothing left to cut).</li><li>Otherwise decrement that counter — one letter used up.</li><li>After the note is fully spent, return <code>true</code>.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>ransomNote = "aab"</code>, <code>magazine = "aabc"</code>:</p><ol><li><strong>Count the magazine:</strong> a=2, b=1, c=1.</li><li><strong>Note "a":</strong> a goes 2 → 1.</li><li><strong>Note "a" again:</strong> a goes 1 → 0.</li><li><strong>Note "b":</strong> b goes 1 → 0. The note is complete — return <strong>true</strong> (c is left over, which is fine).</li></ol><p style="margin-top:12px;">Failure check on <code>ransomNote = "aa"</code>, <code>magazine = "ab"</code>: counts start a=1, b=1. The first "a" spends the pile to a=0, and the second "a" finds count 0 — return <strong>false</strong>.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N + M)</strong> — One pass to count the magazine, one pass to spend on the note. Each character is touched a constant number of times.</p><p><strong>Space Complexity: O(1)</strong> — The count array has a fixed size of 26 counters, independent of the input lengths.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Counts, Not Positions:</strong> When order is irrelevant and reuse is limited, frequency counters turn a matching problem into arithmetic.</li><li><strong>Fixed Alphabet, Fixed Array:</strong> Lowercase-only input means <code>ch - 'a'</code> indexes a 26-slot array — no hashing, no collisions, O(1) space.</li><li><strong>Spend-and-Check:</strong> Decrementing as you go surfaces failure at the exact letter that cannot be supplied, with an immediate false.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr style="border-bottom:1px solid var(--border-color);"><td style="padding:12px 16px;font-weight:500;">Search each note letter in magazine</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N × M)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(M)</span></td><td style="padding:12px 16px;font-size:13px;">Scan the magazine for every note letter and remove it. Simple, but quadratic.</td></tr><tr><td style="padding:12px 16px;font-weight:500;">Count array (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.07);padding:2px 8px;border-radius:4px;color:#c2410c;font-weight:500;">O(N + M)</span></td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(1)</span></td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">26 counters are the whole state. Build in O(M), spend in O(N).</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'for (char ch : magazine.toCharArray())',
      end: "count[ch - 'a']--;",
      explanation: 'The first loop builds the magazine pile into 26 counters; the second spends them on the note. Hitting a zero counter means that letter is exhausted — return false immediately instead of continuing.',
    },
  },

  'reversible-array-match': {
    slug: 'reversible-array-match',
    title: 'Reversible Array Match',
    number: 1460,
    difficulty: 'Easy',
    tags: ['Array', 'Hash Table', 'Sorting'],
    description: 'Given two arrays of equal length, return true if you can turn one into the other by reversing any subarrays any number of times.',
    leetcodeUrl: 'https://leetcode.com/problems/make-two-arrays-equal-by-reversing-subarrays/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public boolean canBeEqual(int[] target, int[] arr) {
        Map<Integer, Integer> count = new HashMap<>();
        for (int v : target) {
            count.put(v, count.getOrDefault(v, 0) + 1);
        }
        for (int v : arr) {
            int c = count.getOrDefault(v, 0);
            if (c == 0) {
                return false;
            }
            count.put(v, c - 1);
        }
        return true;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    bool canBeEqual(vector<int>& target, vector<int>& arr) {
        unordered_map<int, int> count;
        for (int v : target) {
            count[v]++;
        }
        for (int v : arr) {
            if (count[v] == 0) {
                return false;
            }
            count[v]--;
        }
        return true;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given two integer arrays <code>target</code> and <code>arr</code> of equal length, in one step you can select any non-empty subarray of <code>arr</code> and reverse it. Return <code>true</code> if you can make <code>arr</code> equal to <code>target</code>, otherwise <code>false</code>.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: target = [1,2,3,4], arr = [2,4,1,3]<br>Output: true<br>Explanation: Reverse [2,4,1] to get [1,4,2,3], then [4,2], then [4,3] — arr becomes [1,2,3,4]. Many other sequences also work.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: target = [7], arr = [7]<br>Output: true</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: target = [3,7,9], arr = [3,7,11]<br>Output: false<br>Explanation: arr has no 9, and reversing can never create one.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>target.length == arr.length</code></li><li><code>1 &lt;= target.length &lt;= 1000</code></li><li><code>1 &lt;= target[i], arr[i] &lt;= 1000</code></li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Reversing a subarray only changes <strong>order</strong>. It preserves the multiset of values: every value in <code>arr</code> stays in <code>arr</code>, just somewhere else. So the goal is reachable exactly when both arrays hold the same values with the same multiplicities.</p><p>That turns a puzzle about rearrangement steps into a counting problem. Count what <code>target</code> needs, then spend those counts on <code>arr</code>. If a spend ever finds an empty pile, the multisets differ and no sequence of reversals can fix it.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Count Target, Spend on Arr',
        content: `<p>Two passes: build the needed counts, then spend them.</p><ol><li>For each value in <code>target</code>, increment <code>count[v]</code>.</li><li>For each value in <code>arr</code>: if <code>count[v]</code> is 0 (or missing), return <code>false</code> — this value is not owed.</li><li>Otherwise decrement <code>count[v]</code> — one needed copy used up.</li><li>If every value of <code>arr</code> is spent successfully, return <code>true</code>. Lengths are equal, so all counts must reach exactly 0.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>target = [1,2,3,4]</code>, <code>arr = [2,4,1,3]</code>:</p><ol><li><strong>Count target:</strong> 1:1, 2:1, 3:1, 4:1.</li><li><strong>arr value 2:</strong> count 1 → 0.</li><li><strong>arr value 4:</strong> count 1 → 0.</li><li><strong>arr value 1:</strong> count 1 → 0.</li><li><strong>arr value 3:</strong> count 1 → 0. Return <strong>true</strong>.</li></ol><p style="margin-top:12px;">Failure check on <code>target = [3,7,9]</code>, <code>arr = [3,7,11]</code>: after spending 3 and 7, value 11 has count 0 — return <strong>false</strong>. No reversal sequence could ever invent a 9.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — Two linear passes over arrays of length N, with constant-time hash map operations.</p><p><strong>Space Complexity: O(N)</strong> — The count map can hold up to N distinct values. (Values are bounded by 1000 here, so a fixed-size array would also work.)</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Operations Define Invariants:</strong> Ask what a step can never change (here, the multiset). The invariant is often the whole characterization of reachable states.</li><li><strong>Counts Beat Positions:</strong> When any ordering is reachable, comparing sorted arrays or frequency maps settles the question without simulating steps.</li><li><strong>Fail Fast on Spend:</strong> Decrement-as-you-go detects a mismatch at the first impossible value instead of after a full comparison.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr style="border-bottom:1px solid var(--border-color);"><td style="padding:12px 16px;font-weight:500;">Sort both arrays and compare</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N log N)</span></td><td style="padding:12px 16px;font-size:13px;">O(N)</td><td style="padding:12px 16px;font-size:13px;">Equal after sorting means equal multisets. Simple, but pays for sorting it never uses.</td></tr><tr><td style="padding:12px 16px;font-weight:500;">Frequency count and spend (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.07);padding:2px 8px;border-radius:4px;color:#c2410c;font-weight:500;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">O(N)</td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">Count target, spend on arr, fail at the first unowed value.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'for (int v : arr)',
      end: 'count.put(v, c - 1);',
      explanation: 'The first loop records how many of each value target needs. The second spends them on arr: a value whose counter is already 0 can never be produced by reversals, so return false immediately.',
    },
  },

  'palindrome-from-letters': {
    slug: 'palindrome-from-letters',
    title: 'Palindrome From Letters',
    number: 409,
    difficulty: 'Easy',
    tags: ['String', 'Hash Table', 'Greedy'],
    description: 'Given a string of lowercase and uppercase letters, return the length of the longest palindrome that can be built from those letters.',
    leetcodeUrl: 'https://leetcode.com/problems/longest-palindrome/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public int longestPalindrome(String s) {
        Map<Character, Integer> count = new HashMap<>();
        for (char ch : s.toCharArray()) {
            count.put(ch, count.getOrDefault(ch, 0) + 1);
        }
        int length = 0;
        boolean hasOdd = false;
        for (int c : count.values()) {
            length += (c / 2) * 2;
            if (c % 2 == 1) {
                hasOdd = true;
            }
        }
        return length + (hasOdd ? 1 : 0);
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    int longestPalindrome(string s) {
        unordered_map<char, int> count;
        for (char ch : s) {
            count[ch]++;
        }
        int length = 0;
        bool hasOdd = false;
        for (auto& p : count) {
            length += (p.second / 2) * 2;
            if (p.second % 2 == 1) {
                hasOdd = true;
            }
        }
        return length + (hasOdd ? 1 : 0);
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given a string <code>s</code> of lowercase and uppercase English letters, return the length of the longest palindrome that can be built with those letters. Letters are case sensitive: <code>"Aa"</code> is not a palindrome.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "abccccdd"<br>Output: 7<br>Explanation: One longest palindrome that can be built is "dccaccd".</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "a"<br>Output: 1</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= s.length &lt;= 2000</code></li><li><code>s</code> consists of lowercase and/or uppercase English letters only.</li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>A palindrome reads the same forwards and backwards, so every letter except possibly the single centre must appear in a <strong>mirrored pair</strong>. From a count of <code>c</code> for one letter, you can use <code>(c / 2) * 2</code> letters in pairs — the even part.</p><p>Leftovers are the odd counts. At most one leftover can become the centre, gaining exactly 1. So: sum the even parts, then add 1 if any letter had an odd count. Order of the input string never matters, only the counts.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Count, Pair the Evens, One Centre',
        content: `<ol><li>Count every character in a hash map (case sensitive — <code>'A'</code> and <code>'a'</code> are different keys).</li><li>For each count <code>c</code>, add <code>(c / 2) * 2</code> to the length: the letters usable in mirrored pairs.</li><li>Remember whether any count was odd.</li><li>Return the paired length plus 1 if an odd count exists (one centre letter), else the paired length.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>s = "abccccdd"</code>:</p><ol><li><strong>Counts:</strong> a=1, b=1, c=4, d=2.</li><li><strong>a:</strong> (1/2)*2 = 0 paired; odd → remember a centre is possible.</li><li><strong>b:</strong> 0 paired; odd again (still just one centre allowed).</li><li><strong>c:</strong> (4/2)*2 = 4 paired.</li><li><strong>d:</strong> (2/2)*2 = 2 paired. Paired total = 6, plus 1 centre = <strong>7</strong>.</li></ol><p style="margin-top:12px;">One palindrome of length 7: <code>"dccaccd"</code> — d and c pairs mirror around the centre c. The unused a (or b) is simply left out.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — One pass to count the string, one pass over at most 52 distinct letters.</p><p><strong>Space Complexity: O(1)</strong> — At most 52 distinct keys (26 lowercase + 26 uppercase), independent of input length. Equivalently, a fixed-size array indexed by character works.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Structure First, Counts Second:</strong> A palindrome is pairs plus at most one centre. Naming that structure turns the problem into arithmetic on frequencies.</li><li><strong>Odd Counts Only Buy One:</strong> Ten odd-count letters still add just +1, not +10. The centre slot is unique.</li><li><strong>Case Is a Key:</strong> Hash maps keyed by <code>char</code> keep <code>'A'</code> and <code>'a'</code> separate automatically — lowercasing first would be a bug here.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr style="border-bottom:1px solid var(--border-color);"><td style="padding:12px 16px;font-weight:500;">Build and try palindromes</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N²) or worse</span></td><td style="padding:12px 16px;font-size:13px;">O(N)</td><td style="padding:12px 16px;font-size:13px;">Searching arrangements is unnecessary — only counts matter.</td></tr><tr><td style="padding:12px 16px;font-weight:500;">Count evens + one centre (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.07);padding:2px 8px;border-radius:4px;color:#c2410c;font-weight:500;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">O(1)</td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">Pairs contribute (c/2)*2 each; a single odd count adds the centre.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'for (int c : count.values())',
      end: 'if (c % 2 == 1) {',
      explanation: 'Each count contributes its even part, (c / 2) * 2, as mirrored pairs. Any odd count only sets a flag: exactly one unpaired letter may sit in the centre, adding 1 at the end.',
    },
  },

  'root-to-leaf-sum-check': {
    slug: 'root-to-leaf-sum-check',
    title: 'Root-to-Leaf Sum Check',
    number: 112,
    difficulty: 'Easy',
    tags: ['Tree', 'Depth-First Search', 'Breadth-First Search'],
    description: 'Given a binary tree and a target sum, return true if some path from the root down to a leaf adds up exactly to the target.',
    leetcodeUrl: 'https://leetcode.com/problems/path-sum/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public boolean hasPathSum(TreeNode root, int targetSum) {
        if (root == null) {
            return false;
        }
        if (root.left == null && root.right == null) {
            return root.val == targetSum;
        }
        int remaining = targetSum - root.val;
        return hasPathSum(root.left, remaining) || hasPathSum(root.right, remaining);
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    bool hasPathSum(TreeNode* root, int targetSum) {
        if (root == nullptr) {
            return false;
        }
        if (root->left == nullptr && root->right == nullptr) {
            return root->val == targetSum;
        }
        int remaining = targetSum - root->val;
        return hasPathSum(root->left, remaining) || hasPathSum(root->right, remaining);
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given the <code>root</code> of a binary tree and an integer <code>targetSum</code>, return <code>true</code> if the tree has a root-to-leaf path such that adding up all values along the path equals <code>targetSum</code>. A leaf is a node with no children.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [5,4,8,11,null,13,4,7,2,null,null,null,1], targetSum = 22<br>Output: true<br>Explanation: The path 5 -&gt; 4 -&gt; 11 -&gt; 2 sums to 22.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [1,2,3], targetSum = 5<br>Output: false<br>Explanation: Path sums are 1+2=3 and 1+3=4; neither is 5.</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [], targetSum = 0<br>Output: false<br>Explanation: An empty tree has no root-to-leaf path.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li>The number of nodes is in <code>[0, 5000]</code>.</li><li><code>-1000 &lt;= Node.val &lt;= 1000</code></li><li><code>-1000 &lt;= targetSum &lt;= 1000</code></li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Instead of carrying a running sum down and comparing at the end, carry the <strong>remaining</strong> sum: at each node subtract its value, and ask the children to make up the rest. The question shrinks as you descend.</p><p>Two base cases finish it. A null node can never complete a path — return false, even if the remaining sum is 0, because an empty tree has no leaf. At a leaf, the path ends here, so it works exactly when the leaf value equals what remains.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Subtract on the Way Down',
        content: `<ol><li>If <code>root</code> is null, return <code>false</code>.</li><li>If <code>root</code> is a leaf (both children null), return <code>root.val == targetSum</code>.</li><li>Otherwise recurse into both children with <code>targetSum - root.val</code> and return the logical OR: either side completing the path is enough.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace the successful branch on Example 1, <code>targetSum = 22</code>:</p><ol><li><strong>Root 5:</strong> not a leaf; remaining = 22 - 5 = 17 for its children.</li><li><strong>Node 4 (left):</strong> remaining = 17 - 4 = 13.</li><li><strong>Node 11 (left of 4):</strong> remaining = 13 - 11 = 2.</li><li><strong>Node 2 (right of 11):</strong> a leaf, and 2 == 2 — return <strong>true</strong>. Path sum 5+4+11+2 = 22.</li></ol><p style="margin-top:12px;">The other branches (through 8, 13, 7, 1) never satisfy the leaf equality, but one success is enough because of the OR.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — In the worst case every node is visited once; a successful leaf can end the search earlier via short-circuit OR.</p><p><strong>Space Complexity: O(H)</strong> — Recursion depth equals the tree height H: O(log N) balanced, O(N) skewed. Negative values mean you cannot prune by overshooting the target.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Subtract Instead of Accumulate:</strong> Passing "what is still needed" makes the leaf test a single equality and removes a sum parameter.</li><li><strong>Leaf Means Both Children Null:</strong> Testing only one null child mistakes internal nodes for leaves — the classic way to pass Example 1 and fail hidden cases.</li><li><strong>Null Is Not a Zero Leaf:</strong> An empty tree returns false even when targetSum is 0; there is no path at all.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr style="border-bottom:1px solid var(--border-color);"><td style="padding:12px 16px;font-weight:500;">Level-order BFS with path sums</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;">O(W)</td><td style="padding:12px 16px;font-size:13px;">Carry each node's path sum in a queue; check leaves when dequeued. Iterative, needs a queue.</td></tr><tr><td style="padding:12px 16px;font-weight:500;">Remaining-sum recursion (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.07);padding:2px 8px;border-radius:4px;color:#c2410c;font-weight:500;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">O(H)</td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">Subtract node.val as you descend; the leaf equality decides.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'if (root.left == null && root.right == null)',
      end: 'return root.val == targetSum;',
      explanation: 'Only a leaf can complete a root-to-leaf path. If both children are null, the path works exactly when the leaf value equals the remaining target passed down from the ancestors.',
    },
  },

  'subtree-pattern-hunt': {
    slug: 'subtree-pattern-hunt',
    title: 'Subtree Pattern Hunt',
    number: 572,
    difficulty: 'Easy',
    tags: ['Tree', 'Depth-First Search', 'Binary Tree'],
    description: 'Given two binary trees, return true if the second tree appears exactly — same shape and same values — as a subtree somewhere inside the first.',
    leetcodeUrl: 'https://leetcode.com/problems/subtree-of-another-tree/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public boolean isSubtree(TreeNode root, TreeNode subRoot) {
        if (subRoot == null) {
            return true;
        }
        if (root == null) {
            return false;
        }
        if (isSameTree(root, subRoot)) {
            return true;
        }
        return isSubtree(root.left, subRoot) || isSubtree(root.right, subRoot);
    }

    private boolean isSameTree(TreeNode a, TreeNode b) {
        if (a == null && b == null) {
            return true;
        }
        if (a == null || b == null) {
            return false;
        }
        if (a.val != b.val) {
            return false;
        }
        return isSameTree(a.left, b.left) && isSameTree(a.right, b.right);
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    bool isSubtree(TreeNode* root, TreeNode* subRoot) {
        if (subRoot == nullptr) {
            return true;
        }
        if (root == nullptr) {
            return false;
        }
        if (isSameTree(root, subRoot)) {
            return true;
        }
        return isSubtree(root->left, subRoot) || isSubtree(root->right, subRoot);
    }

private:
    bool isSameTree(TreeNode* a, TreeNode* b) {
        if (a == nullptr && b == nullptr) {
            return true;
        }
        if (a == nullptr || b == nullptr) {
            return false;
        }
        if (a->val != b->val) {
            return false;
        }
        return isSameTree(a->left, b->left) && isSameTree(a->right, b->right);
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given the roots of two binary trees <code>root</code> and <code>subRoot</code>, return <code>true</code> if there is a subtree of <code>root</code> with the same structure and node values as <code>subRoot</code> and <code>false</code> otherwise. A subtree of a binary tree <code>tree</code> consists of a node in <code>tree</code> and all of its descendants. The tree <code>tree</code> itself is also a subtree of <code>tree</code>.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [3,4,5,1,2], subRoot = [4,1,2]<br>Output: true<br>Explanation: The whole subtree rooted at node 4 matches [4,1,2] exactly.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [3,4,5,1,2,null,null,null,null,0], subRoot = [4,1,2]<br>Output: false<br>Explanation: Node 2 has an extra child 0, so the subtree at 4 is no longer exactly [4,1,2].</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li>The number of nodes in <code>root</code> is in <code>[1, 2000]</code>.</li><li>The number of nodes in <code>subRoot</code> is in <code>[1, 1000]</code>.</li><li><code>-1000 &lt;= root.val, subRoot.val &lt;= 1000</code></li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>"Appears as a subtree" means somewhere inside <code>root</code> there is a node whose entire descendant pattern equals <code>subRoot</code>. So there are two jobs: <strong>search</strong> every node of <code>root</code> as a candidate top, and <strong>compare</strong> a candidate against <code>subRoot</code> exactly — values and nulls both.</p><p>The compare job is just two trees being identical, which is a familiar recursion: both null is a match, one null is a mismatch, different values mismatch, otherwise both children must match. The search job walks root depth-first, tries the compare at each node, and continues left/right if it fails.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Try Every Candidate, Compare Exactly',
        content: `<ol><li>In <code>isSubtree(root, subRoot)</code>, handle empty cases: an empty pattern matches anywhere (<code>true</code>), an empty host with a non-empty pattern never matches (<code>false</code>).</li><li>Run <code>isSameTree(root, subRoot)</code>. If it matches here, return <code>true</code>.</li><li>Otherwise recurse into the left and right children of <code>root</code> with the same <code>subRoot</code> — every node gets its turn as candidate.</li><li><code>isSameTree(a, b)</code> returns true only for identical shape and values: both null, or equal values with both children identical.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>root = [3,4,5,1,2]</code>, <code>subRoot = [4,1,2]</code>:</p><ol><li><strong>Try node 3:</strong> compare 3 vs pattern top 4 — values differ, so no match at the root.</li><li><strong>Search left to node 4:</strong> values match (4 = 4). Compare children: left 1 = 1, right 2 = 2, and both sides end together (null vs null).</li><li><strong>isSameTree returns true</strong> — return <strong>true</strong>.</li></ol><p style="margin-top:12px;">Trap check (Example 2): if node 2 had a child 0, the exact compare would reach a spot where pattern has null but root has 0 — one-null mismatch. That is why a value-only preorder match is not enough; nulls must line up too.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(M × N)</strong> — In the worst case the exact compare (up to M nodes, the pattern size) runs at every one of the N nodes of root. Early value mismatches usually cut this down in practice.</p><p><strong>Space Complexity: O(H)</strong> — Recursion depth is bounded by tree height for both the search walk and the compare. (An O(M + N) string-encoding approach exists, but exact recursion is clearer here.)</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Split Search From Compare:</strong> "Find it somewhere" plus "is this candidate exact" are two clean recursions. Mixing them into one walk makes the null handling muddy.</li><li><strong>Nulls Are Part of the Pattern:</strong> Example 2 fails only because of an extra child. A subtree match is exact structure, not just matching values in preorder.</li><li><strong>One Null vs Both Null:</strong> In isSameTree, both-null is true and exactly-one-null is false — swapping those two lines breaks every extra-child case.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr style="border-bottom:1px solid var(--border-color);"><td style="padding:12px 16px;font-weight:500;">Preorder string encoding with markers</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(M + N)</span></td><td style="padding:12px 16px;font-size:13px;">O(M + N)</td><td style="padding:12px 16px;font-size:13px;">Serialize both trees with explicit null markers, then substring-search. Fast, but encoding edge cases bite.</td></tr><tr><td style="padding:12px 16px;font-weight:500;">Search + exact compare (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.07);padding:2px 8px;border-radius:4px;color:#c2410c;font-weight:500;">O(M × N)</span></td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">O(H)</td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">Try isSameTree at every node; recurse left/right on failure.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'if (isSameTree(root, subRoot))',
      end: 'return true;',
      explanation: 'At each candidate node, run the exact structural compare. A match finishes immediately; otherwise the search recurses into both children so every node gets tried as the pattern top.',
    },
  },

  'bit-difference-count': {
    slug: 'bit-difference-count',
    title: 'Bit Difference Count',
    number: 461,
    difficulty: 'Easy',
    tags: ['Bit Manipulation'],
    description: 'Given two integers, return how many bit positions differ between them — the count of positions where one has a 1 and the other has a 0.',
    leetcodeUrl: 'https://leetcode.com/problems/hamming-distance/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public int hammingDistance(int x, int y) {
        int xor = x ^ y;
        int count = 0;
        while (xor != 0) {
            count += xor & 1;
            xor >>= 1;
        }
        return count;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    int hammingDistance(int x, int y) {
        int xr = x ^ y;
        int count = 0;
        while (xr != 0) {
            count += xr & 1;
            xr >>= 1;
        }
        return count;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>The <strong>Hamming distance</strong> between two integers is the number of positions at which the corresponding bits are different. Given two integers <code>x</code> and <code>y</code>, return the Hamming distance between them.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: x = 1, y = 4<br>Output: 2<br>Explanation:<br>&nbsp;&nbsp;&nbsp;&nbsp;1   (0001)<br>&nbsp;&nbsp;&nbsp;&nbsp;4   (0100)<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;↑&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;↑<br>The above arrows point to positions where the corresponding bits are different.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: x = 3, y = 1<br>Output: 1</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>0 &lt;= x, y &lt;= 2<sup>31</sup> - 1</code></li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Compare bits position by position: same bits contribute 0, different bits contribute 1. XOR does exactly this comparison for all positions at once — it produces 1 where the bits differ and 0 where they agree. So the Hamming distance is simply <strong>the number of 1 bits in the XOR</strong>.</p><p>For x = 1 (0001) and y = 4 (0100), the XOR is 0101: two 1 bits, two differing positions, answer 2. Counting set bits in a number is a small loop: take the lowest bit with <code>&amp; 1</code>, shift right, repeat until nothing is left.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: XOR, Then Count the 1 Bits',
        content: `<ol><li>Compute <code>xor = x ^ y</code>. Every 1 in this result marks a position where x and y differ.</li><li>While <code>xor</code> is non-zero: add its lowest bit (<code>xor &amp; 1</code>) to the count, then shift right by one (<code>xor &gt;&gt;= 1</code>) to examine the next position.</li><li>Return the count. (Java also offers <code>Integer.bitCount(xor)</code> for the same job in one call.)</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>x = 1</code>, <code>y = 4</code>:</p><ol><li><strong>XOR:</strong> 0001 ^ 0100 = 0101. The 1 bits sit at positions 0 and 2 — exactly where 1 and 4 differ.</li><li><strong>Step 1:</strong> lowest bit of 0101 is 1 → count = 1; shift → 0010.</li><li><strong>Step 2:</strong> lowest bit of 0010 is 0 → count stays 1; shift → 0001.</li><li><strong>Step 3:</strong> lowest bit is 1 → count = 2; shift → 0, loop ends. Return <strong>2</strong>.</li></ol>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(B)</strong> — B is the number of bits examined, at most 31 for the given constraints (and only up to the highest set bit of the XOR in this loop). Effectively constant.</p><p><strong>Space Complexity: O(1)</strong> — One working XOR value and one counter.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>XOR Is a Difference Detector:</strong> Same bits cancel to 0, different bits become 1. Whenever a problem asks "where do these differ", XOR is the first move.</li><li><strong>Counting Set Bits:</strong> <code>x &amp; 1</code> reads the lowest bit; <code>x &gt;&gt;= 1</code> moves to the next. The loop naturally stops at the highest 1, no fixed 32 rounds needed.</li><li><strong>Equal Numbers Give Zero Fast:</strong> If x == y the XOR is 0 and the loop body never runs — the answer falls out without a special case.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr style="border-bottom:1px solid var(--border-color);"><td style="padding:12px 16px;font-weight:500;">Compare 32 bit pairs with masks</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(32)</span></td><td style="padding:12px 16px;font-size:13px;">O(1)</td><td style="padding:12px 16px;font-size:13px;">Extract bit i from both numbers with (n &gt;&gt; i) &amp; 1 and compare. Correct but verbose.</td></tr><tr><td style="padding:12px 16px;font-weight:500;">XOR + count set bits (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.07);padding:2px 8px;border-radius:4px;color:#c2410c;font-weight:500;">O(B)</span></td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">O(1)</td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">XOR marks every difference as a 1; count them.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'int xor = x ^ y;',
      end: 'count += xor & 1;',
      explanation: 'XOR produces a 1 exactly at positions where x and y differ, so the answer is the set-bit count of xor. The loop adds the lowest bit each round and shifts right to examine the next position.',
    },
  },

  'bucket-splash-fill': {
    slug: 'bucket-splash-fill',
    title: 'Bucket Splash Fill',
    number: 733,
    difficulty: 'Easy',
    tags: ['Array', 'Depth-First Search', 'Breadth-First Search', 'Matrix'],
    description: 'Recolour the connected patch of same-colour cells touching a start pixel to a new colour, leaving every other cell untouched.',
    leetcodeUrl: 'https://leetcode.com/problems/flood-fill/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public int[][] floodFill(int[][] image, int sr, int sc, int color) {
        int oldColor = image[sr][sc];
        if (oldColor != color) {
            dfs(image, sr, sc, oldColor, color);
        }
        return image;
    }

    private void dfs(int[][] image, int r, int c, int oldColor, int color) {
        if (r < 0 || r >= image.length || c < 0 || c >= image[0].length) {
            return;
        }
        if (image[r][c] != oldColor) {
            return;
        }
        image[r][c] = color;
        dfs(image, r + 1, c, oldColor, color);
        dfs(image, r - 1, c, oldColor, color);
        dfs(image, r, c + 1, oldColor, color);
        dfs(image, r, c - 1, oldColor, color);
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    vector<vector<int>> floodFill(vector<vector<int>>& image, int sr, int sc, int color) {
        int oldColor = image[sr][sc];
        if (oldColor != color) {
            dfs(image, sr, sc, oldColor, color);
        }
        return image;
    }

private:
    void dfs(vector<vector<int>>& image, int r, int c, int oldColor, int color) {
        if (r < 0 || r >= (int)image.size() || c < 0 || c >= (int)image[0].size()) {
            return;
        }
        if (image[r][c] != oldColor) {
            return;
        }
        image[r][c] = color;
        dfs(image, r + 1, c, oldColor, color);
        dfs(image, r - 1, c, oldColor, color);
        dfs(image, r, c + 1, oldColor, color);
        dfs(image, r, c - 1, oldColor, color);
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>An image is an <code>m x n</code> grid of integers. You are given a starting pixel <code>(sr, sc)</code> and a new <code>color</code>. Recolour the entire connected area that has the same colour as the starting pixel — connected means sharing a side (up, down, left, right), not just a corner — and return the updated image.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: image = [[1,1,1],[1,1,0],[1,0,1]], sr = 1, sc = 1, color = 2<br>Output: [[2,2,2],[2,2,0],[2,0,1]]<br>Explanation: The splash repaints the six connected 1s around the start. The 1 at the bottom-right is cut off by 0s, so it stays 1.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: image = [[0,0,0],[0,0,0]], sr = 0, sc = 0, color = 0<br>Output: [[0,0,0],[0,0,0]]</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= m, n &lt;= 50</code></li><li><code>0 &lt;= image[i][j], color &lt; 2^16</code></li><li><code>0 &lt;= sr &lt; m</code>, <code>0 &lt;= sc &lt; n</code></li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Think of a paint bucket in a graphics editor: it repaints one connected patch of one colour. The patch is exactly the cells reachable from the start by stepping side-to-side through cells that still hold the old colour.</p><p>Two details carry the whole solution. First, paint a cell <strong>before</strong> stepping to its neighbours — the new colour then doubles as the visited mark, because a painted cell no longer equals the old colour and is never processed twice. Second, if the new colour already equals the old colour, do nothing at all: painting would change nothing visually, but the search would loop forever because painted cells would still look unpainted.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Depth-First Splash',
        content: `<ol><li>Read <code>oldColor = image[sr][sc]</code>. If it already equals the new <code>color</code>, return the image unchanged.</li><li>Run a DFS from <code>(sr, sc)</code> carrying <code>oldColor</code> and <code>color</code>.</li><li>In the DFS, stop if the cell is out of bounds or its value is not <code>oldColor</code> — that cell is outside the patch, or already painted.</li><li>Otherwise paint the cell, then recurse into its four neighbours.</li></ol><p style="margin-top:12px;">A queue-based BFS in four directions does the identical repaint; only the visit order changes.</p>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on Example 1, start <code>(1, 1)</code>, old colour 1, new colour 2:</p><ol><li><strong>Paint (1,1)</strong> — the cell becomes 2. Neighbours: up (0,1) is 1, left (1,0) is 1, right (1,2) is 0, down (2,1) is 0.</li><li><strong>From (0,1):</strong> paint it; its neighbours (0,0) and (0,2) are still 1 — paint both.</li><li><strong>From (1,0):</strong> paint it; its down neighbour (2,0) is 1 — paint it. Bottom row (2,1) is 0, so the spread stops.</li><li><strong>Result:</strong> six cells repainted. The corner 1 at (2,2) was never reached — every path to it crosses a 0.</li></ol>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(M × N)</strong> — Each cell is painted at most once and examined a constant number of times from its neighbours.</p><p><strong>Space Complexity: O(M × N)</strong> — Worst case the recursion stack depth reaches the size of the painted patch (a skewed call chain). The grid itself is modified in place.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Painting Is Visiting:</strong> Recolouring before recursing marks the cell visited for free. No separate visited set is needed when the new colour differs from the old.</li><li><strong>The Equal-Colour Trap:</strong> If old and new colours match, the same trick breaks — painted cells still pass the colour test and the DFS never ends. Guard it once at the top.</li><li><strong>Connectivity Is Reachability:</strong> "Connected area" on a grid always means "reachable by 4-direction steps through matching cells". Flood fill, island counting and grid DFS are this one idea in different costumes.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr><td style="padding:12px 16px;font-weight:500;">DFS paint-on-entry (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(M × N)</span></td><td style="padding:12px 16px;font-size:13px;">O(M × N) stack</td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">Paint first, then spread. The new colour is the visited mark.</td></tr><tr style="border-bottom:1px solid #f0f0f0;background:#fdfaf3;"><td style="padding:12px 16px;font-weight:500;">BFS with a queue</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(M × N)</span></td><td style="padding:12px 16px;font-size:13px;">O(M × N) queue</td><td style="padding:12px 16px;font-size:13px;">Same repaint, level by level instead of diving deep.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'image[r][c] = color;',
      end: 'dfs(image, r + 1, c, oldColor, color);',
      explanation: 'Paint before spreading. The repainted cell no longer equals oldColor, so the colour check at the top stops neighbours from painting it a second time — the new colour doubles as the visited mark.',
    },
  },

  'letter-rows-on-keyboard': {
    slug: 'letter-rows-on-keyboard',
    title: 'Letter Rows on Keyboard',
    number: 500,
    difficulty: 'Easy',
    tags: ['Array', 'Hash Table', 'String'],
    description: 'Return the words that can be typed using letters from only one row of the American keyboard, treating upper and lower case as the same row.',
    leetcodeUrl: 'https://leetcode.com/problems/keyboard-row/',
    solutions: [
      {
        language: 'java',
        code: `import java.util.*;

class Solution {
    public String[] findWords(String[] words) {
        int[] rowOf = new int[26];
        String[] rows = {"qwertyuiop", "asdfghjkl", "zxcvbnm"};
        for (int r = 0; r < rows.length; r++) {
            for (char ch : rows[r].toCharArray()) {
                rowOf[ch - 'a'] = r;
            }
        }
        List<String> result = new ArrayList<>();
        for (String word : words) {
            int firstRow = rowOf[Character.toLowerCase(word.charAt(0)) - 'a'];
            boolean oneRow = true;
            for (char ch : word.toCharArray()) {
                if (rowOf[Character.toLowerCase(ch) - 'a'] != firstRow) {
                    oneRow = false;
                    break;
                }
            }
            if (oneRow) {
                result.add(word);
            }
        }
        return result.toArray(new String[0]);
    }
}`,
      },
      {
        language: 'cpp',
        code: `#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    vector<string> findWords(vector<string>& words) {
        int rowOf[26] = {};
        string rows[3] = {"qwertyuiop", "asdfghjkl", "zxcvbnm"};
        for (int r = 0; r < 3; r++) {
            for (char ch : rows[r]) {
                rowOf[ch - 'a'] = r;
            }
        }
        vector<string> result;
        for (string& word : words) {
            int firstRow = rowOf[tolower(word[0]) - 'a'];
            bool oneRow = true;
            for (char ch : word) {
                if (rowOf[tolower(ch) - 'a'] != firstRow) {
                    oneRow = false;
                    break;
                }
            }
            if (oneRow) {
                result.push_back(word);
            }
        }
        return result;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given an array of strings <code>words</code>, return the words that can be typed using letters of the alphabet on <strong>only one row</strong> of an American keyboard. The rows are <code>qwertyuiop</code>, <code>asdfghjkl</code> and <code>zxcvbnm</code>. Comparison is case-insensitive: <code>A</code> and <code>a</code> sit on the same row.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: words = ["Hello","Alaska","Dad","Peace"]<br>Output: ["Alaska","Dad"]<br>Explanation: Alaska and Dad use only home-row letters. Hello mixes the top row (H is not top — e, o are) with the home row, and Peace mixes rows too.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: words = ["omk"]<br>Output: []</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: words = ["adsdf","sfd"]<br>Output: ["adsdf","sfd"]</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= words.length &lt;= 20</code></li><li><code>1 &lt;= words[i].length &lt;= 100</code></li><li><code>words[i]</code> consists of English letters, upper and lower case.</li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>The whole problem is a lookup table wearing a costume. Every letter already knows its row — there are only 26 letters — so precompute <code>rowOf[letter]</code> once. After that, a word qualifies exactly when every letter reports the <strong>same row number</strong> as its first letter.</p><p>Lowercasing before lookup is the only subtlety: <code>A</code> must land in the same bucket as <code>a</code>. Subtracting <code>'a'</code> turns a letter into an array index, which keeps the table a plain array instead of a hash map.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Row Table + Same-Row Check',
        content: `<ol><li>Build <code>rowOf[26]</code> by walking the three row strings and stamping each letter with its row index (0, 1 or 2).</li><li>For each word, record the row of its first letter, lowercased.</li><li>Scan the rest of the word: if any letter belongs to a different row, reject the word immediately.</li><li>If the scan finishes without a mismatch, the word uses one row — add it to the result.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on Example 1, <code>words = ["Hello", "Alaska", "Dad", "Peace"]</code>:</p><ol><li><strong>Hello:</strong> first letter H is row 1 (home). Next letter e is row 0 — mismatch, reject.</li><li><strong>Alaska:</strong> A is row 1. l, a, s, k, a are all row 1 — keep <code>"Alaska"</code>.</li><li><strong>Dad:</strong> D is row 1, a is row 1, d is row 1 — keep <code>"Dad"</code>.</li><li><strong>Peace:</strong> P is row 0, e is row 0, but a is row 1 — mismatch, reject.</li></ol><p style="margin-top:12px;">Result: <code>["Alaska", "Dad"]</code>, in the original input order.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(total letters)</strong> — Building the table is O(26); each word is scanned once and can stop at its first mismatch.</p><p><strong>Space Complexity: O(26) + O(answer)</strong> — The row table is constant; the returned list holds the qualifying words.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Precompute the Classification:</strong> When the universe is tiny (26 letters, 3 rows), a lookup table beats repeated <code>contains</code> checks on row strings.</li><li><strong>Normalise Case Once, Centrally:</strong> Lowercase every letter at lookup time so case handling never leaks into the word logic.</li><li><strong>First Letter Sets the Standard:</strong> Comparing every later letter to the first letter's row is the one comparison that decides membership — no need to test against all three rows.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr><td style="padding:12px 16px;font-weight:500;">Row-string contains checks</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(L × row length)</span></td><td style="padding:12px 16px;font-size:13px;">O(1)</td><td style="padding:12px 16px;font-size:13px;">Works, but rescans the row strings for every letter.</td></tr><tr style="border-bottom:1px solid #f0f0f0;background:#fdfaf3;"><td style="padding:12px 16px;font-weight:500;">rowOf[26] table (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(L)</span></td><td style="padding:12px 16px;font-size:13px;">O(1) table</td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">Stamp each letter's row once; then one comparison per letter.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'int firstRow = rowOf[Character.toLowerCase(word.charAt(0)) - \'a\'];',
      end: 'if (oneRow) {',
      explanation: 'The first letter fixes the row every other letter must match. Lowercasing before the table lookup makes upper and lower case land on the same row, exactly as the keyboard does.',
    },
  },

  'island-edge-measure': {
    slug: 'island-edge-measure',
    title: 'Island Edge Measure',
    number: 463,
    difficulty: 'Easy',
    tags: ['Array', 'Depth-First Search', 'Breadth-First Search', 'Matrix', 'Counting'],
    description: 'Given a grid holding exactly one island of 1s, count the island perimeter: every side of a land cell that faces water or the grid edge.',
    leetcodeUrl: 'https://leetcode.com/problems/island-perimeter/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public int islandPerimeter(int[][] grid) {
        int perimeter = 0;
        int rows = grid.length;
        int cols = grid[0].length;
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] != 1) {
                    continue;
                }
                for (int[] d : dirs) {
                    int nr = r + d[0];
                    int nc = c + d[1];
                    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || grid[nr][nc] == 0) {
                        perimeter++;
                    }
                }
            }
        }
        return perimeter;
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    int islandPerimeter(vector<vector<int>>& grid) {
        int perimeter = 0;
        int rows = grid.size();
        int cols = grid[0].size();
        int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] != 1) {
                    continue;
                }
                for (auto& d : dirs) {
                    int nr = r + d[0];
                    int nc = c + d[1];
                    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || grid[nr][nc] == 0) {
                        perimeter++;
                    }
                }
            }
        }
        return perimeter;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>You are given <code>rows x cols</code> grid of non-negative integers where <code>grid[i][j] = 1</code> means land and <code>0</code> means water. The grid contains <strong>exactly one island</strong> (connected land cells), with no lakes inside it. Return the perimeter of the island — the total length of its boundary.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: grid = [[0,1,0,0],[1,1,1,0],[0,1,0,0],[1,1,0,0]]<br>Output: 16</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: grid = [[1]]<br>Output: 4<br>Explanation: The single cell has four sides, all on the boundary.</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: grid = [[1,0]]<br>Output: 4</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>rows, cols &lt;= 100</code></li><li><code>grid[i][j]</code> is <code>0</code> or <code>1</code></li><li>The number of cells with <code>grid[i][j] = 1</code> is at most <code>16</code>.</li><li>There is exactly one island.</li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Forget tracing the outline as a shape. The perimeter is just a sum over land cells: each land cell has 4 sides, and a side counts exactly when the neighbour across it is <strong>not land</strong> — water or off the grid.</p><p>That turns a geometry question into a counting question. Walk every cell; for each land cell, look at its four neighbours and add 1 for every neighbour that is missing or water. Shared sides between two land cells are counted by neither, which is exactly right: interior edges are not perimeter.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Count Exposed Sides',
        content: `<ol><li>Initialise <code>perimeter = 0</code>.</li><li>For every cell holding land (<code>1</code>), check its four neighbours (down, up, right, left).</li><li>A side adds 1 when the neighbour is outside the grid or is water (<code>0</code>).</li><li>A side adds 0 when the neighbour is land — that edge is shared inside the island.</li><li>Return the total.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on the small island <code>[[1,1],[1,0]]</code> (perimeter 8):</p><ol><li><strong>Cell (0,0):</strong> up is off-grid (+1), left is off-grid (+1), right is land (0), down is land (0). Running total: 2.</li><li><strong>Cell (0,1):</strong> up off-grid (+1), right off-grid (+1), left land (0), down is water (+1). Total: 5.</li><li><strong>Cell (1,0):</strong> down off-grid (+1), left off-grid (+1), up land (0), right is water (+1). Total: 8.</li></ol><p style="margin-top:12px;">The water cell contributes nothing. Three land cells, eight exposed sides — and no outline tracing anywhere.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(rows × cols)</strong> — One pass over the grid with four constant neighbour checks per land cell.</p><p><strong>Space Complexity: O(1)</strong> — Only the running total and the direction list are stored (the grid is read, never modified).</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Count Contributions, Not Shapes:</strong> Many grid answers are sums of per-cell contributions. Asking "what does this cell add?" is simpler than tracing the global shape.</li><li><strong>Shared Edges Cancel:</strong> Two land cells sharing a side hide that side from both counts — the local rule produces the global perimeter for free.</li><li><strong>Read-Only Beats Marking:</strong> Unlike flood fill, this needs no visited marking at all. Not every grid problem needs a DFS; sometimes a plain scan is the whole algorithm.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr><td style="padding:12px 16px;font-weight:500;">DFS boundary walk</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(cells)</span></td><td style="padding:12px 16px;font-size:13px;">O(cells) stack</td><td style="padding:12px 16px;font-size:13px;">Visit only island cells and count exposed sides — same count, extra traversal machinery.</td></tr><tr style="border-bottom:1px solid #f0f0f0;background:#fdfaf3;"><td style="padding:12px 16px;font-weight:500;">Per-cell side counting (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(rows × cols)</span></td><td style="padding:12px 16px;font-size:13px;">O(1)</td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">Every land cell adds its exposed sides; shared sides add nothing.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || grid[nr][nc] == 0) {',
      end: 'perimeter++;',
      explanation: 'A land side belongs to the perimeter exactly when the neighbour across it is off the grid or water. Land neighbours add nothing — that shared edge is interior to the island.',
    },
  },

  'regrouped-key-format': {
    slug: 'regrouped-key-format',
    title: 'Regrouped Key Format',
    number: 482,
    difficulty: 'Medium',
    tags: ['String', 'Counting'],
    description: 'Strip the dashes from a licence key, uppercase it, then regroup the characters from the right in blocks of k, joined by dashes.',
    leetcodeUrl: 'https://leetcode.com/problems/license-key-formatting/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public String licenseKeyFormatting(String s, int k) {
        StringBuilder cleaned = new StringBuilder();
        for (char ch : s.toCharArray()) {
            if (ch != '-') {
                cleaned.append(Character.toUpperCase(ch));
            }
        }
        StringBuilder result = new StringBuilder();
        int count = 0;
        for (int i = cleaned.length() - 1; i >= 0; i--) {
            result.append(cleaned.charAt(i));
            count++;
            if (count == k && i > 0) {
                result.append('-');
                count = 0;
            }
        }
        return result.reverse().toString();
    }
}`,
      },
      {
        language: 'cpp',
        code: `#include <string>
using namespace std;

class Solution {
public:
    string licenseKeyFormatting(string s, int k) {
        string cleaned;
        for (char ch : s) {
            if (ch != '-') {
                cleaned.push_back(toupper(ch));
            }
        }
        string result;
        int count = 0;
        for (int i = (int)cleaned.size() - 1; i >= 0; i--) {
            result.push_back(cleaned[i]);
            count++;
            if (count == k && i > 0) {
                result.push_back('-');
                count = 0;
            }
        }
        reverse(result.begin(), result.end());
        return result;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>You are given a licence key string <code>s</code> and an integer <code>k</code>. The key may contain lowercase letters, uppercase letters, digits and dashes. Reformat it in the standard format: <strong>all letters uppercase</strong>, no dashes except as group separators, and characters grouped <strong>from the right</strong> in groups of at most <code>k</code> characters. The first (leftmost) group may be shorter than <code>k</code>.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "5F3Z-2e-9-w", k = 4<br>Output: "5F3Z-2E9W"</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "2-5g-3-J", k = 2<br>Output: "2-5G-3J"</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "--a-a-a-a--", k = 2<br>Output: "AA-AA"</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= s.length &lt;= 10^5</code></li><li><code>s</code> consists of alphanumeric characters and <code>'-'</code>.</li><li><code>1 &lt;= k &lt;= 10^4</code></li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Grouping is anchored at the <strong>right</strong> — every group except possibly the first has exactly <code>k</code> characters. That single fact decides the algorithm: build the answer from the right end, counting characters, and drop a dash after every <code>k</code> characters.</p><p>Before grouping, normalise the key: remove every old dash and uppercase every letter. Building backwards then reversing at the end is the comfortable way to lay down the rightmost group first; the leftover partial group naturally ends up at the front after the reverse.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Clean, Then Group From the Right',
        content: `<ol><li>Scan <code>s</code> once, keeping only non-dash characters, uppercased, into a cleaned string.</li><li>Walk the cleaned string right-to-left, appending each character to the result and counting characters in the current group.</li><li>Every time the count reaches <code>k</code> (and characters remain), append a dash and reset the count. The <code>i &gt; 0</code> guard prevents a trailing dash at the very front.</li><li>Reverse the result — groups that were built right-to-left now read correctly left-to-right.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on Example 1, <code>s = "5F3Z-2e-9-w"</code>, <code>k = 4</code>:</p><ol><li><strong>Clean:</strong> drop dashes and uppercase: <code>"5F3Z2E9W"</code> (8 characters).</li><li><strong>Walk from the right:</strong> append W, 9, E, 2 — count reaches 4, insert a dash. Result so far (backwards): <code>"W9E2-"</code>.</li><li><strong>Keep walking:</strong> append Z, 3, F, 5 — count reaches 4 again but no characters remain, so no dash.</li><li><strong>Reverse:</strong> <code>"5F3Z-2E9W"</code>. Return it.</li></ol><p style="margin-top:12px;">Example 3 shows the guard earning its keep: four cleaned letters with <code>k = 2</code> would end with count hitting 2 exactly at the first character — without <code>i &gt; 0</code> the answer would start with a stray dash.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — Two linear passes: one to clean, one to group backwards.</p><p><strong>Space Complexity: O(N)</strong> — The cleaned string and the result are both linear in the key length.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Grouping Direction Is the Problem:</strong> "First group may be shorter" always means count from the right. Building backwards turns the awkward short group into the natural leftover.</li><li><strong>Guard the Boundary:</strong> The dash condition needs both "count full" and "more characters exist". Missing the second guard produces a leading dash on exact-multiple lengths.</li><li><strong>Normalise Before Formatting:</strong> Removing old separators and fixing case up front means the grouping loop only ever sees clean data.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr><td style="padding:12px 16px;font-weight:500;">Compute first-group size, chunk forward</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;">O(N)</td><td style="padding:12px 16px;font-size:13px;">Correct, but the modulo arithmetic for the first group is easy to get wrong.</td></tr><tr style="border-bottom:1px solid #f0f0f0;background:#fdfaf3;"><td style="padding:12px 16px;font-weight:500;">Backward grouping (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;">O(N)</td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">Count from the right; the short first group is just what remains.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'if (count == k && i > 0) {',
      end: "result.append('-');",
      explanation: 'A dash goes after every k characters counted from the right — but only when characters remain ahead (i > 0). That guard stops a leading dash when the cleaned length is an exact multiple of k.',
    },
  },

  'balanced-tree-check': {
    slug: 'balanced-tree-check',
    title: 'Balanced Tree Check',
    number: 110,
    difficulty: 'Easy',
    tags: ['Tree', 'Binary Tree', 'Depth-First Search'],
    description: 'Return true when, at every node, the heights of the left and right subtrees differ by at most one.',
    leetcodeUrl: 'https://leetcode.com/problems/balanced-binary-tree/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public boolean isBalanced(TreeNode root) {
        return height(root) != -1;
    }

    private int height(TreeNode node) {
        if (node == null) {
            return 0;
        }
        int leftHeight = height(node.left);
        if (leftHeight == -1) {
            return -1;
        }
        int rightHeight = height(node.right);
        if (rightHeight == -1) {
            return -1;
        }
        if (Math.abs(leftHeight - rightHeight) > 1) {
            return -1;
        }
        return 1 + Math.max(leftHeight, rightHeight);
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    bool isBalanced(TreeNode* root) {
        return height(root) != -1;
    }

private:
    int height(TreeNode* node) {
        if (node == nullptr) {
            return 0;
        }
        int leftHeight = height(node->left);
        if (leftHeight == -1) {
            return -1;
        }
        int rightHeight = height(node->right);
        if (rightHeight == -1) {
            return -1;
        }
        if (abs(leftHeight - rightHeight) > 1) {
            return -1;
        }
        return 1 + max(leftHeight, rightHeight);
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given the <code>root</code> of a binary tree, return <code>true</code> if the tree is <strong>height-balanced</strong>: for every node, the height difference between its left and right subtrees is at most 1. Height here means the number of edges on the longest downward path from that node (a lone node has height 0, an empty tree has height -1 in some conventions and 0-height children are used consistently below).</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [3,9,20,null,null,15,7]<br>Output: true<br>Explanation: At the root the subtree heights are 1 and 2 — difference 1. Every other node is a leaf or has one leaf child.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [1,2,2,3,3,null,null,4,4]<br>Output: false<br>Explanation: At node 2 (left child of the root) the left subtree has height 2 and the right is empty — difference 2, so the tree is unbalanced even though the root itself looks fine.</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = []<br>Output: true</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li>The number of nodes is in <code>[0, 5000]</code>.</li><li><code>-10^4 &lt;= Node.val &lt;= 10^4</code></li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Balanced is a promise every node must keep, not just the root — Example 2's root looks fine while its left child already breaks the rule. So the check has to visit every node, and at each node it needs the heights of both subtrees.</p><p>Heights are computed bottom-up, exactly like the tree-height pattern: a node's height is 1 plus the taller child's height. The trick is what to return when a subtree is already unbalanced: return a sentinel <code>-1</code> that propagates straight up, so ancestors stop doing useless work and the final answer is simply "did -1 ever appear".</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Height With an Unbalanced Sentinel',
        content: `<ol><li>Define <code>height(node)</code>: a null node has height 0.</li><li>Recurse into the left child. If it returns <code>-1</code>, return <code>-1</code> immediately — unbalanced below means unbalanced, full stop.</li><li>Recurse into the right child with the same early exit.</li><li>If the two heights differ by more than 1, return <code>-1</code>; otherwise return <code>1 + max(leftHeight, rightHeight)</code>.</li><li><code>isBalanced</code> is just <code>height(root) != -1</code>.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on Example 1, <code>root = [3,9,20,null,null,15,7]</code>:</p><ol><li><strong>Leaves 9, 15, 7:</strong> both children null (height 0), difference 0 — each returns height 1.</li><li><strong>Node 20:</strong> left height 1 (node 15), right height 1 (node 7) — difference 0, returns height 2.</li><li><strong>Root 3:</strong> left height 1 (node 9), right height 2 (node 20) — difference 1, allowed. Returns height 3.</li><li><strong>Answer:</strong> height 3 is not -1, so return <strong>true</strong>.</li></ol><p style="margin-top:12px;">In Example 2, node 2's left subtree (height 2) vs its empty right subtree (height 0) differs by 2, so that call returns -1 — and the root receives -1 from its left child and unwinds immediately without checking the right side.</p>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — Each node is visited once; heights are computed once and reused by parents, with early exit once a violation is found.</p><p><strong>Space Complexity: O(H)</strong> — Recursion depth equals the tree height H: O(log N) balanced, O(N) for a skewed tree.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Every Node Promises:</strong> Checking only the root's balance is the classic wrong answer. The condition is per-node, so the recursion must verify all of them.</li><li><strong>Sentinel Propagation:</strong> Returning -1 for "already broken" lets one return value carry both the height and the verdict — no separate boolean threading.</li><li><strong>Early Exit Falls Out Naturally:</strong> If a child reports -1, the parent returns -1 without touching the other subtree. The short-circuit is structural, not bolted on.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr><td style="padding:12px 16px;font-weight:500;">Recompute height at every node</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(N²)</span></td><td style="padding:12px 16px;font-size:13px;">O(H)</td><td style="padding:12px 16px;font-size:13px;">Simple to see, but subtree heights are recomputed for every ancestor.</td></tr><tr style="border-bottom:1px solid #f0f0f0;background:#fdfaf3;"><td style="padding:12px 16px;font-weight:500;">Single pass with -1 sentinel (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;">O(H)</td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">Height and verdict travel up together; -1 means stop.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'int leftHeight = height(node.left);',
      end: 'if (leftHeight == -1) {',
      explanation: 'If the left subtree already reported -1 (unbalanced somewhere below), return -1 immediately. The sentinel propagates the failure to the root without visiting the rest of the tree.',
    },
  },

  'shortest-root-to-leaf-path': {
    slug: 'shortest-root-to-leaf-path',
    title: 'Shortest Root-to-Leaf Path',
    number: 111,
    difficulty: 'Easy',
    tags: ['Tree', 'Binary Tree', 'Depth-First Search'],
    description: 'Return the number of nodes on the shortest path from the root down to the nearest leaf.',
    leetcodeUrl: 'https://leetcode.com/problems/minimum-depth-of-binary-tree/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public int minDepth(TreeNode root) {
        if (root == null) {
            return 0;
        }
        if (root.left == null) {
            return 1 + minDepth(root.right);
        }
        if (root.right == null) {
            return 1 + minDepth(root.left);
        }
        return 1 + Math.min(minDepth(root.left), minDepth(root.right));
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    int minDepth(TreeNode* root) {
        if (root == nullptr) {
            return 0;
        }
        if (root->left == nullptr) {
            return 1 + minDepth(root->right);
        }
        if (root->right == nullptr) {
            return 1 + minDepth(root->left);
        }
        return 1 + min(minDepth(root->left), minDepth(root->right));
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given the <code>root</code> of a binary tree, return its <strong>minimum depth</strong>: the number of nodes on the shortest path from the root down to the nearest leaf. A leaf is a node with no children, and an empty tree has depth 0.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [3,9,20,null,null,15,7]<br>Output: 2<br>Explanation: The shortest root-to-leaf path is 3 -> 9, which has 2 nodes.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [2,null,3,null,4,null,5,null,6]<br>Output: 5<br>Explanation: Every node has only a right child, so the only root-to-leaf path goes through all 5 nodes.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li>The number of nodes in the tree is in the range <code>[0, 10^5]</code>.</li><li><code>-1000 &lt;= Node.val &lt;= 1000</code></li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>This is the mirror image of the maximum-depth pattern: instead of the longest root-to-leaf path, we want the shortest one.</p><p>The trap is a node with only one child. That missing side must not count as a shortcut — a null child is not a leaf, so when one side is absent the answer is forced down the side that exists. Only when both children exist do we get to choose the smaller side.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Follow the Existing Child When One Side Is Missing',
        content: `<ol><li><code>minDepth(null)</code> returns 0.</li><li>If the left child is missing, the root is not a leaf yet, so return <code>1 + minDepth(root.right)</code>.</li><li>If the right child is missing, return <code>1 + minDepth(root.left)</code> for the same reason.</li><li>If both children exist, return <code>1 + min(minDepth(left), minDepth(right))</code>.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>root = [3,9,20,null,null,15,7]</code>:</p><ol><li><strong>Node 9:</strong> both children are null, so both missing-side rules fall through to the only-child answers of 0 — it returns <code>1 + 0 = 1</code>.</li><li><strong>Node 20:</strong> children 15 and 7 are leaves returning 1 each, so it returns <code>1 + min(1, 1) = 2</code>.</li><li><strong>Root 3:</strong> left depth 1, right depth 2, so the answer is <code>1 + min(1, 2) = 2</code>.</li><li><strong>Answer:</strong> <strong>2</strong>.</li></ol>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — In the worst case every node is visited once.</p><p><strong>Space Complexity: O(H)</strong> — Recursion depth equals the tree height H: O(log N) balanced, O(N) skewed. A level-order search can stop at the first leaf, but recursion is clearer here.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Null Is Not a Leaf:</strong> A missing child has depth 0, but taking <code>min(0, right)</code> would wrongly report the current node as the end of the path. One-child nodes must follow the existing child.</li><li><strong>Shortest vs Longest:</strong> Maximum depth always adds the taller side. Minimum depth adds the smaller side — except that a single-child node has only one side to add.</li><li><strong>Leaf Definition Drives the Cases:</strong> Writing the three cases (empty, one child, two children) from the definition of a leaf prevents the classic wrong answer on skewed trees.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr><td style="padding:12px 16px;font-weight:500;">Take min including null as 0</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;">O(H)</td><td style="padding:12px 16px;font-size:13px;">Smallest-looking code, but a one-child node answers 1 instead of following its only path.</td></tr><tr><td style="padding:12px 16px;font-weight:500;background:rgba(194,65,12,0.08);color:#c2410c;">Handle the one-child cases (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;background:rgba(194,65,12,0.08);color:#c2410c;">O(H)</td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">Checks the leaf definition first: a missing side forces the walk down the side that exists.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'if (root.left == null) {',
      end: 'return 1 + minDepth(root.right);',
      explanation: 'If the left child is missing, this node is not a leaf, so the shortest path must go through the right subtree. Returning 1 + minDepth(right) avoids treating the null side as a depth-0 shortcut.',
    },
  },
  'root-first-tree-walk': {
    slug: 'root-first-tree-walk',
    title: 'Root-First Tree Walk',
    number: 144,
    difficulty: 'Easy',
    tags: ['Tree', 'Binary Tree', 'Stack', 'Depth-First Search'],
    description: 'Return the node values in preorder: root first, then the left subtree, then the right subtree.',
    leetcodeUrl: 'https://leetcode.com/problems/binary-tree-preorder-traversal/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public List<Integer> preorderTraversal(TreeNode root) {
        List<Integer> result = new ArrayList<>();
        visit(root, result);
        return result;
    }

    private void visit(TreeNode node, List<Integer> result) {
        if (node == null) {
            return;
        }
        result.add(node.val);
        visit(node.left, result);
        visit(node.right, result);
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    vector<int> preorderTraversal(TreeNode* root) {
        vector<int> result;
        visit(root, result);
        return result;
    }

private:
    void visit(TreeNode* node, vector<int>& result) {
        if (node == nullptr) {
            return;
        }
        result.push_back(node->val);
        visit(node->left, result);
        visit(node->right, result);
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given the <code>root</code> of a binary tree, return the values of its nodes in <strong>preorder</strong>: visit the root first, then the left subtree, then the right subtree.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [1,null,2,3]<br>Output: [1,2,3]<br>Explanation: Visit 1, then (no left subtree), then the right subtree rooted at 2: visit 2, then (no left subtree), then 3.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [1]<br>Output: [1]</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = []<br>Output: []</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li>The number of nodes in the tree is in the range <code>[0, 100]</code>.</li><li><code>-100 &lt;= Node.val &lt;= 100</code></li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Preorder is one sentence: <strong>root, left, right</strong>. The whole problem is arranging the visit so that sentence holds at every node, not just the top one.</p><p>Recursion gives that for free. Each call handles one node: record it, then run the same three steps on its left child, then on its right child. A null check at the top handles empty subtrees and missing children in one place.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Append the Root Before Visiting Children',
        content: `<ol><li>Keep one result list that the whole traversal appends to.</li><li>For a node: if it is null, return immediately.</li><li>Add the node value to the result <strong>first</strong> — that is what makes this preorder rather than inorder or postorder.</li><li>Recurse into the left child, then into the right child.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>root = [1,null,2,3]</code>:</p><ol><li><strong>Visit 1:</strong> append 1. Result: [1].</li><li><strong>Left of 1:</strong> null — return at once.</li><li><strong>Right of 1 (node 2):</strong> append 2. Result: [1, 2]. Its left is null, so nothing happens there.</li><li><strong>Right of 2 (node 3):</strong> append 3. Result: [1, 2, 3].</li><li><strong>Answer:</strong> <strong>[1, 2, 3]</strong>.</li></ol>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — Every node is visited and appended exactly once.</p><p><strong>Space Complexity: O(N)</strong> — The result list holds N values, plus O(H) call stack for the tree height H.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Order Is the Whole Algorithm:</strong> Preorder, inorder and postorder use the identical recursion — only the position of the append changes. Root first means preorder.</li><li><strong>Null Guards at Entry:</strong> Checking null at the top of the helper means callers never special-case missing children.</li><li><strong>Pass the List Down:</strong> One shared result list keeps the helper simple and avoids merging sublists on the way back up.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr><td style="padding:12px 16px;font-weight:500;">Collect all nodes, then sort them</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(N log N)</span></td><td style="padding:12px 16px;font-size:13px;">O(N)</td><td style="padding:12px 16px;font-size:13px;">Sorts by value, which has nothing to do with tree order — wrong answer, slower too.</td></tr><tr><td style="padding:12px 16px;font-weight:500;background:rgba(194,65,12,0.08);color:#c2410c;">Recursive root-left-right walk (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;background:rgba(194,65,12,0.08);color:#c2410c;">O(N)</td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">Appends the root, then recurses left and right — the visit order is the definition itself.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'result.add(node.val);',
      end: 'visit(node.left, result);',
      explanation: 'Appending before recursing into either child is what makes this preorder. Move this line between the two recursive calls for inorder, or after both for postorder.',
    },
  },
  'each-word-backwards': {
    slug: 'each-word-backwards',
    title: 'Each Word, Backwards',
    number: 557,
    difficulty: 'Easy',
    tags: ['String', 'Two Pointers'],
    description: 'Reverse the characters inside each word while keeping the word order unchanged.',
    leetcodeUrl: 'https://leetcode.com/problems/reverse-words-in-a-string-iii/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public String reverseWords(String s) {
        String[] words = s.split(" ");
        StringBuilder result = new StringBuilder();
        for (int i = 0; i < words.length; i++) {
            if (i > 0) {
                result.append(' ');
            }
            result.append(new StringBuilder(words[i]).reverse());
        }
        return result.toString();
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    string reverseWords(string s) {
        stringstream ss(s);
        string word;
        string result;
        while (ss >> word) {
            if (!result.empty()) {
                result += ' ';
            }
            reverse(word.begin(), word.end());
            result += word;
        }
        return result;
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given a string <code>s</code>, reverse the order of characters <strong>within each word</strong>, without changing the order of the words themselves. Words are separated by a single space, with no leading or trailing spaces.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = &quot;God Ding&quot;<br>Output: &quot;doG gniD&quot;<br>Explanation: God becomes doG and Ding becomes gniD. The two words stay in the same order.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = &quot;Mr Ding&quot;<br>Output: &quot;rM gniD&quot;</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= s.length &lt;= 5 * 10^4</code></li><li><code>s</code> contains printable ASCII characters.</li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Two separate jobs hide in this problem: split the sentence into words, then flip each word on its own. Mixing them into one character pass makes the code harder for no reason.</p><p>Once the words are separate pieces, reversing one word is a solved sub-problem — a builder walked backward, or an in-place two-pointer swap. Joining the flipped words back with single spaces finishes it.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Split, Flip Each Word, Join Again',
        content: `<ol><li>Split <code>s</code> on the space character to get the words.</li><li>For each word, build a reversed copy and append it to the answer, adding one space before every word except the first.</li><li>Return the joined string.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>s = &quot;God Ding&quot;</code>:</p><ol><li><strong>Split:</strong> words are [&quot;God&quot;, &quot;Ding&quot;].</li><li><strong>Word God:</strong> no leading space (it is first), append its reverse: <code>doG</code>.</li><li><strong>Word Ding:</strong> append a space, then its reverse: <code> gniD</code>.</li><li><strong>Answer:</strong> <strong>&quot;doG gniD&quot;</strong>. The word order never changed — only the letters inside each word flipped.</li></ol>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — Each character is copied once into a word and once into the reversed output.</p><p><strong>Space Complexity: O(N)</strong> — The split words and the result together hold the whole string.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Decompose First:</strong> Splitting into words turns a sentence problem into a tiny per-word problem you already know how to solve.</li><li><strong>Reverse Within, Not Across:</strong> Reversing the whole string flips the word order too — that is a different problem. The spaces must survive in place.</li><li><strong>Join Deliberately:</strong> Adding the separator before every word except the first avoids trailing spaces and leading spaces in one rule.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr><td style="padding:12px 16px;font-weight:500;">Reverse the entire string</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;">O(N)</td><td style="padding:12px 16px;font-size:13px;">Flips the letters correctly but also reverses the word order — a different answer.</td></tr><tr><td style="padding:12px 16px;font-weight:500;background:rgba(194,65,12,0.08);color:#c2410c;">Split, reverse each word, rejoin (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;background:rgba(194,65,12,0.08);color:#c2410c;">O(N)</td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">Handles reversal at word level, where the spaces naturally stay put.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'result.append(new StringBuilder(words[i]).reverse());',
      end: 'return result.toString();',
      explanation: 'Each word is reversed on its own and appended in original order. The word sequence is preserved because only the inside of each word is flipped.',
    },
  },
  'children-first-nary-walk': {
    slug: 'children-first-nary-walk',
    title: 'Children-First N-ary Walk',
    number: 590,
    difficulty: 'Easy',
    tags: ['Tree', 'Depth-First Search'],
    description: 'Return the node values in postorder: every child subtree first, then the node itself.',
    leetcodeUrl: 'https://leetcode.com/problems/n-ary-tree-postorder-traversal/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public List<Integer> postorder(Node root) {
        List<Integer> result = new ArrayList<>();
        visit(root, result);
        return result;
    }

    private void visit(Node node, List<Integer> result) {
        if (node == null) {
            return;
        }
        for (Node child : node.children) {
            visit(child, result);
        }
        result.add(node.val);
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    vector<int> postorder(Node* root) {
        vector<int> result;
        visit(root, result);
        return result;
    }

private:
    void visit(Node* node, vector<int>& result) {
        if (node == nullptr) {
            return;
        }
        for (Node* child : node->children) {
            visit(child, result);
        }
        result.push_back(node->val);
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given the <code>root</code> of an N-ary tree (each node can have many children, kept in order), return the values of its nodes in <strong>postorder</strong>: visit every child subtree first, from left to right, and visit the node itself last.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [1,null,3,2,4,null,5,6]<br>Output: [5,6,3,2,4,1]<br>Explanation: Node 1 has children 3, 2 and 4. Node 3 has children 5 and 6, who come before 3, and 1 comes last of all.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [1,null,2,3,4,5,null,null,6,7,null,8,null,9,10,null,null,11,null,12,null,13,null,null,14]<br>Output: [2,6,14,11,7,3,12,8,4,13,9,10,5,1]</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = []<br>Output: []</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li>The number of nodes is in the range <code>[0, 100]</code>.</li><li><code>1 &lt;= Node.val &lt;= 100</code></li><li>N-ary tree input is serialized in level order.</li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Postorder is the children-first promise: no node is reported until everything below it has been reported. With an N-ary tree there can be any number of children, so the left / right pair from binary trees becomes a loop over the children list, kept in order.</p><p>The recursion is otherwise identical to a binary postorder: handle a null node, walk each child subtree completely, and only then append the node. Swapping the append to the end is the entire difference from preorder.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Visit Every Child, Then the Node',
        content: `<ol><li>Keep one result list shared by the whole traversal.</li><li>If the node is null, return immediately.</li><li>Visit each child in <code>node.children</code> order, fully finishing one subtree before starting the next.</li><li>Append the node value after all children are done.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on Example 1, where 1 has children 3, 2, 4 and 3 has children 5, 6:</p><ol><li><strong>Child 3:</strong> its children 5 and 6 are leaves, so they are appended first: [5, 6]. Then 3 itself: [5, 6, 3].</li><li><strong>Child 2:</strong> a leaf, appended next: [5, 6, 3, 2].</li><li><strong>Child 4:</strong> a leaf, appended next: [5, 6, 3, 2, 4].</li><li><strong>Root 1:</strong> appended last of all: [5, 6, 3, 2, 4, 1].</li></ol>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — Every node is visited and appended exactly once.</p><p><strong>Space Complexity: O(N)</strong> — The result list holds N values, plus O(H) call stack for the tree height H.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Loop Replaces Left/Right:</strong> An N-ary tree has no fixed two children, so the child visits become one ordered loop over the children list.</li><li><strong>Append Position Defines the Order:</strong> After all children means postorder. The same skeleton with the append moved before, between or after the child loop gives the other traversals.</li><li><strong>Subtrees Finish Completely:</strong> The recursion finishes 3 and its whole subtree before touching 2 — that completeness is what postorder promises.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr><td style="padding:12px 16px;font-weight:500;">Sort node values ascending</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(N log N)</span></td><td style="padding:12px 16px;font-size:13px;">O(N)</td><td style="padding:12px 16px;font-size:13px;">Value order is not tree order — Example 1 would give [1,2,3,4,5,6], not the required postorder.</td></tr><tr><td style="padding:12px 16px;font-weight:500;background:rgba(194,65,12,0.08);color:#c2410c;">Children-first recursive walk (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;background:rgba(194,65,12,0.08);color:#c2410c;">O(N)</td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">Visits each subtree fully, then the node — exactly the postorder definition, for any fan-out.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'result.add(node.val);',
      end: '}',
      explanation: 'Appending after the child loop is the defining move of postorder: every descendant, from every child, is already in the list before this node appears.',
    },
  },
  'left-leaf-sum-tally': {
    slug: 'left-leaf-sum-tally',
    title: 'Left Leaf Sum Tally',
    number: 404,
    difficulty: 'Easy',
    tags: ['Tree', 'Binary Tree', 'Depth-First Search'],
    description: 'Return the sum of the values of all leaves that are left children of their parents.',
    leetcodeUrl: 'https://leetcode.com/problems/sum-of-left-leaves/',
    solutions: [
      {
        language: 'java',
        code: `class Solution {
    public int sumOfLeftLeaves(TreeNode root) {
        if (root == null) {
            return 0;
        }
        int leftSum = 0;
        if (root.left != null) {
            if (root.left.left == null && root.left.right == null) {
                leftSum = root.left.val;
            } else {
                leftSum = sumOfLeftLeaves(root.left);
            }
        }
        return leftSum + sumOfLeftLeaves(root.right);
    }
}`,
      },
      {
        language: 'cpp',
        code: `class Solution {
public:
    int sumOfLeftLeaves(TreeNode* root) {
        if (root == nullptr) {
            return 0;
        }
        int leftSum = 0;
        if (root->left != nullptr) {
            if (root->left->left == nullptr && root->left->right == nullptr) {
                leftSum = root->left->val;
            } else {
                leftSum = sumOfLeftLeaves(root->left);
            }
        }
        return leftSum + sumOfLeftLeaves(root->right);
    }
};`,
      },
    ],
    sections: [
      {
        id: 'problem',
        title: 'Problem Statement',
        content: `<p>Given the <code>root</code> of a binary tree, return the sum of the values of all its <strong>left leaves</strong>. A leaf is a node with no children, and it counts as a left leaf only when it is the left child of its parent.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [3,9,20,null,null,15,7]<br>Output: 24<br>Explanation: 9 is a left leaf. 15 is a left leaf under 20. 7 is a leaf but a right child, so it does not count. 9 + 15 = 24.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [1]<br>Output: 0<br>Explanation: The only node is the root — it is nobody's left child, so nothing counts.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li>The number of nodes in the tree is in the range <code>[1, 1000]</code>.</li><li><code>-1000 &lt;= Node.val &lt;= 1000</code></li></ul>`,
      },
      {
        id: 'intuition',
        title: 'Intuition',
        content: `<p>Two conditions must hold at once: the node is a leaf, and it arrived as a left child. A leaf on the right side contributes nothing, and a left child with children of its own contributes only through its descendants.</p><p>That split suggests handling the left child specially at each node: if it is a leaf, take its value; otherwise ask the left subtree for its own left-leaf sum. The right subtree is always asked normally, because left leaves can hide anywhere inside it.</p>`,
      },
      {
        id: 'approach',
        title: 'Approach: Take a Left Leaf, Otherwise Recurse',
        content: `<ol><li>An empty tree contributes 0.</li><li>Look at the left child. If it exists and is a leaf (both its children are null), add its value.</li><li>If the left child exists but is not a leaf, recurse into it and take its left-leaf sum.</li><li>Return that left contribution plus the left-leaf sum of the right subtree.</li></ol>`,
      },
      {
        id: 'walkthrough',
        title: 'Dry Run / Walkthrough',
        content: `<p>Trace on <code>root = [3,9,20,null,null,15,7]</code>:</p><ol><li><strong>Root 3:</strong> left child 9 is a leaf, so the left contribution is 9. Then add the right subtree (node 20).</li><li><strong>Node 20:</strong> left child 15 is a leaf, contributing 15. Its right child 7 is a leaf, but right-side leaves never count.</li><li><strong>Below the count:</strong> 15 is a leaf so the recursion into it adds nothing further; the same holds for 9.</li><li><strong>Answer:</strong> 9 + 15 = <strong>24</strong>.</li></ol>`,
      },
      {
        id: 'complexity',
        title: 'Complexity',
        content: `<p><strong>Time Complexity: O(N)</strong> — Every node is visited once.</p><p><strong>Space Complexity: O(H)</strong> — Recursion depth equals the tree height H: O(log N) balanced, O(N) skewed.</p>`,
      },
      {
        id: 'learnings',
        title: 'Key Learnings',
        content: `<ul style="display:flex;flex-direction:column;gap:12px;"><li><strong>Leaf Plus Position:</strong> Both halves of the term matter. A right leaf is still a leaf, but it is not a left leaf — checking only leaf-ness overcounts.</li><li><strong>Handle Left, Recurse Right:</strong> The left child gets a leaf test because it may itself be the answer. The right subtree is only ever recursed into.</li><li><strong>The Root Cannot Count:</strong> With no parent, the root can never be a left leaf — Example 2 returns 0 even though the single node is a leaf.</li></ul>`,
      },
      {
        id: 'comparison',
        title: 'Approach Comparison',
        content: `<div style="overflow-x:auto;margin:8px 0;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="border-bottom:1px solid var(--border-color);"><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Approach</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Time</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">Space</th><th style="text-align:left;padding:12px 16px;font-weight:600;font-size:13px;">The Insight</th></tr></thead><tbody><tr><td style="padding:12px 16px;font-weight:500;">Sum every leaf value</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:#f2ead9;padding:2px 8px;border-radius:4px;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;">O(H)</td><td style="padding:12px 16px;font-size:13px;">Counts 7 in Example 1 as well, giving 31 instead of 24 — position is ignored.</td></tr><tr><td style="padding:12px 16px;font-weight:500;background:rgba(194,65,12,0.08);color:#c2410c;">Test the left child, recurse both sides (this page)</td><td style="padding:12px 16px;"><span style="font-family:var(--font-mono);font-size:12px;background:rgba(194,65,12,0.08);padding:2px 8px;border-radius:4px;color:#c2410c;">O(N)</span></td><td style="padding:12px 16px;font-size:13px;background:rgba(194,65,12,0.08);color:#c2410c;">O(H)</td><td style="padding:12px 16px;font-size:13px;color:#c2410c;font-weight:500;">Takes a left child only when it is a leaf; everything else is handled by recursion.</td></tr></tbody></table></div>`,
      },
    ],
    annotationTarget: {
      start: 'if (root.left.left == null && root.left.right == null) {',
      end: 'leftSum = root.left.val;',
      explanation: 'Both halves are checked here: root.left is the left child, and it counts only when it has no children of its own — that is exactly a left leaf.',
    },
  },

};

export const problems: Record<string, ProblemData> = {
  ...baseProblems,
  ...dailyWalkthroughs,
  ...dec23Walkthroughs,
  ...dec24Walkthroughs,
  ...dec25Walkthroughs,
  ...dec26Walkthroughs,
  ...dec27Walkthroughs,
  ...dec28Walkthroughs,
  ...dec29Walkthroughs,
  ...dec30Walkthroughs,
  ...dec31Walkthroughs,
  ...jan1Walkthroughs,
  ...jan2Walkthroughs,
};

export function getProblemBySlug(slug: string): ProblemData | undefined {
  return problems[slug];
}

export function getAllProblems(): ProblemData[] {
  return Object.values(problems);
}

export function filterProblems(query: string, difficulty?: string, pattern?: string): ProblemData[] {
  let results = getAllProblems();
  const tokens = query
    .toLowerCase()
    .replace(/[-_/]+/g, ' ')
    .split(/\s+/)
    .map((token) => token.replace(/^#/, ''))
    .filter(Boolean);
  if (tokens.length > 0) {
    results = results.filter((p) => {
      let leetcodeSlug = '';
      try {
        const segments = new URL(p.leetcodeUrl).pathname.split('/').filter(Boolean);
        leetcodeSlug = segments[segments.length - 1] ?? '';
      } catch {
        leetcodeSlug = '';
      }
      const haystack = [
        p.title,
        p.slug,
        String(p.number),
        `#${p.number}`,
        p.difficulty,
        leetcodeSlug,
        leetcodeSlug.replace(/-/g, ' '),
        ...(p.tags ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }
  if (difficulty) {
    results = results.filter(p => p.difficulty === difficulty);
  }
  if (pattern) {
    results = results.filter(p => (p.tags ?? []).includes(pattern));
  }
  return results;
}

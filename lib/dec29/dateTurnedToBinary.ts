import type { ProblemData } from '../problems';

export const dateTurnedToBinary: ProblemData = {
  slug: 'date-turned-to-binary',
  title: 'Date Turned to Binary',
  number: 3280,
  difficulty: 'Easy',
  tags: ['String', 'Math'],
  description: 'Split a yyyy-mm-dd date at its dashes and write year, month and day in binary, joined by dashes.',
  leetcodeUrl: 'https://leetcode.com/problems/convert-date-to-binary/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public String convertDate(String date) {
        int year = Integer.parseInt(date.substring(0, 4));
        int month = Integer.parseInt(date.substring(5, 7));
        int day = Integer.parseInt(date.substring(8, 10));
        return Integer.toBinaryString(year) + "-" + Integer.toBinaryString(month) + "-" + Integer.toBinaryString(day);
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
private:
    string toBinary(int x) {
        if (x == 0) return "0";
        string ans;
        while (x > 0) {
            ans.push_back(char('0' + x % 2));
            x /= 2;
        }
        reverse(ans.begin(), ans.end());
        return ans;
    }
public:
    string convertDate(string date) {
        int year = stoi(date.substr(0, 4));
        int month = stoi(date.substr(5, 2));
        int day = stoi(date.substr(8, 2));
        return toBinary(year) + "-" + toBinary(month) + "-" + toBinary(day);
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>You are given a string <code>date</code> representing a Gregorian calendar date in <code>yyyy-mm-dd</code> format. Convert year, month and day each to binary (no leading zeroes) and write them back in <code>year-month-day</code> format. Return the binary representation of the date.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: date = "2080-02-29"<br>Output: "100000100000-10-11101"<br>Explanation: 2080, 02 and 29 in binary are 100000100000, 10 and 11101.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: date = "1900-01-01"<br>Output: "11101101100-1-1"</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>date.length == 10</code>, with dashes fixed at positions 4 and 7.</li><li>The date is valid, between Jan 1st, 1900 and Dec 31st, 2100.</li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>The format is completely fixed: exactly 10 characters, dashes at index 4 and 7. That means no search for separators is needed — the year is <code>substring(0, 4)</code>, the month is <code>substring(5, 7)</code> and the day is <code>substring(8, 10)</code>.</p><p>Parsing each slice to an <code>int</code> also quietly removes the leading zero in <code>"02"</code> (it becomes <code>2</code>), which is exactly what binary output wants: <code>Integer.toBinaryString(2)</code> is <code>"10"</code>, never <code>"0010"</code>. The whole problem is then <em>slice, parse, convert, join</em>.</p>` },
    { id: 'approach', title: 'Approach: Slice, Parse, Convert, Join', content: `<ol><li>Slice the fixed-width fields: year <code>[0..4)</code>, month <code>[5..7)</code>, day <code>[8..10)</code>.</li><li>Parse each slice with <code>Integer.parseInt</code> (this drops leading zeroes).</li><li>Convert each value with <code>Integer.toBinaryString</code>.</li><li>Join the three binary strings with <code>"-"</code> and return.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>date = "2080-02-29"</code>:</p><ol><li><strong>Year:</strong> <code>"2080"</code> → 2080 → binary <code>100000100000</code> (2048 + 32).</li><li><strong>Month:</strong> <code>"02"</code> → 2 → binary <code>10</code>.</li><li><strong>Day:</strong> <code>"29"</code> → 29 → binary <code>11101</code> (16 + 8 + 4 + 1).</li><li><strong>Join:</strong> <code>100000100000-10-11101</code>. Answer: <strong>"100000100000-10-11101"</strong>.</li></ol><p>With <code>"1900-01-01"</code>: 1900 → <code>11101101100</code>, 1 → <code>1</code>, 1 → <code>1</code>, joined as <code>"11101101100-1-1"</code>.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(1)</strong> for practical purposes — the year has at most 12 bits (year ≤ 2100), so every conversion is a bounded handful of steps.</p><p><strong>Extra space: O(1)</strong> beyond the output string, which is at most about 20 characters.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Fixed format means fixed slices:</strong> guaranteed positions (dashes at 4 and 7) make <code>substring</code> simpler and safer than splitting.</li><li><strong>Parsing normalises:</strong> <code>"02" → 2 → "10"</code> — converting through <code>int</code> is what removes leading zeroes from the output.</li><li><strong>Library conversion:</strong> <code>Integer.toBinaryString</code> handles the repeated halving for you; in C++ that loop is short enough to write by hand.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Keeping the leading zero: converting the <em>string</em> <code>"02"</code> piece by piece gives binary of 0 then 2 glued together, not <code>"10"</code>.</li><li>Splitting on <code>"-"</code> as a regex without escaping works in Java, but fixed substrings are simpler here because the positions are guaranteed.</li><li>Off-by-one on substring ends: month is <code>substring(5, 7)</code> including index 6, and the day starts at index 8, not 7 (the second dash).</li></ul>` },
  ],
  annotationTarget: {
    start: 'int year = Integer.parseInt(date.substring(0, 4));',
    end: 'return Integer.toBinaryString(year)',
    explanation: 'Fixed-width slicing plus parsing: the format guarantees dashes at 4 and 7, and parsing drops leading zeroes before binary conversion.',
  },
};

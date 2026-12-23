import type { ProblemData } from '../problems';

export const bstPairToTarget: ProblemData = {
  slug: 'bst-pair-to-target',
  title: 'BST Pair to Target',
  number: 653,
  difficulty: 'Medium',
  tags: ['Tree', 'Binary Search Tree', 'Depth-First Search', 'Hash Table'],
  description: 'Decide whether two different nodes in a binary search tree hold values that add up to k.',
  leetcodeUrl: 'https://leetcode.com/problems/two-sum-iv-input-is-a-bst/',
  solutions: [
    { language: 'java', code: `class Solution {
    public boolean findTarget(TreeNode root, int k) {
        return search(root, k, new HashSet<>());
    }

    private boolean search(TreeNode node, int k, Set<Integer> seen) {
        if (node == null) {
            return false;
        }
        int need = k - node.val;
        if (seen.contains(need)) {
            return true;
        }
        seen.add(node.val);
        return search(node.left, k, seen) || search(node.right, k, seen);
    }
}` },
    { language: 'cpp', code: `class Solution {
public:
    bool findTarget(TreeNode* root, int k) {
        unordered_set<int> seen;
        return search(root, k, seen);
    }

private:
    bool search(TreeNode* node, int k, unordered_set<int>& seen) {
        if (node == nullptr) {
            return false;
        }
        int need = k - node->val;
        if (seen.count(need)) {
            return true;
        }
        seen.insert(node->val);
        return search(node->left, k, seen) || search(node->right, k, seen);
    }
};` },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given the root of a binary search tree and an integer <code>k</code>, return <code>true</code> if two different nodes in the tree hold values that add up to <code>k</code>. The same node cannot be used twice.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [5,3,6,2,4,null,7], k = 9<br>Output: true<br>Explanation: 3 + 6 = 9.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [5,3,6,2,4,null,7], k = 28<br>Output: false</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li>The number of nodes is in the range <code>[1, 10^4]</code>.</li><li><code>-10^4 <= Node.val <= 10^4</code>.</li><li><code>-10^3 <= k <= 10^3</code>.</li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>This is the familiar two-sum question, but the numbers live in tree nodes instead of an array. While walking the tree, remember every value already visited in a set.</p><p>For the current value <code>v</code>, the partner it needs is <code>k - v</code>. If that partner is already in the set, the pair is complete. Checking before inserting also guarantees that a node is never paired with itself.</p>` },
    { id: 'approach', title: 'Approach: Visit, Check the Complement, Remember', content: `<ol><li>Start an empty set of values already seen.</li><li>Visit a node. Compute <code>need = k - node.val</code>.</li><li>If <code>need</code> is in the set, return <code>true</code> at once.</li><li>Otherwise add this value to the set and search both subtrees.</li><li>If every node is visited with no match, return <code>false</code>.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>k = 9</code> on <code>[5,3,6,2,4,null,7]</code> in preorder 5, 3, 2, 4, 6, 7:</p><ol><li><strong>5:</strong> needs 4, not seen. Set = {5}.</li><li><strong>3:</strong> needs 6, not seen. Set = {5, 3}.</li><li><strong>2:</strong> needs 7, not seen. Set = {5, 3, 2}.</li><li><strong>4:</strong> needs 5, and 5 is in the set — done, return true. (The pair 3 + 6 works too; whichever pair the walk reaches first ends the search.)</li></ol><p>With <code>k = 28</code>, no complement is ever found, so the walk visits every node and returns false.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — Each node is visited once; set lookup and insert are O(1) on average.</p><p><strong>Extra space: O(n)</strong> — The set can hold every value, plus O(h) recursion stack for tree height h.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Complement first:</strong> Every value asks one question: has its partner <code>k - v</code> already appeared?</li><li><strong>Check before insert:</strong> This order prevents pairing a node with itself when <code>k = 2 * v</code>.</li><li><strong>BST order is a bonus, not a requirement:</strong> This solution works on any binary tree; the BST shape only matters for the fancier two-pointer variant.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Inserting the current value before checking lets a single node pair with itself.</li><li>Stopping the search in only one subtree misses pairs on the other side.</li><li>Duplicate values in different nodes are fine: the set stores values, and two equal nodes can still pair when the complement matches.</li></ul>` },
  ],
  annotationTarget: { start: 'int need = k - node.val;', end: 'seen.add(node.val);', explanation: 'Check for the complement before adding the current value. That order finds a real pair of different nodes and rules out pairing a node with itself.' },
};

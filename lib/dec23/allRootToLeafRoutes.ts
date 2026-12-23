import type { ProblemData } from '../problems';

export const allRootToLeafRoutes: ProblemData = {
  slug: 'all-root-to-leaf-routes',
  title: 'All Root-to-Leaf Routes',
  number: 257,
  difficulty: 'Easy',
  tags: ['Tree', 'Binary Tree', 'Depth-First Search', 'String'],
  description: 'Collect every root-to-leaf path in a binary tree as a string joined by arrows.',
  leetcodeUrl: 'https://leetcode.com/problems/binary-tree-paths/',
  solutions: [
    { language: 'java', code: `class Solution {
    public List<String> binaryTreePaths(TreeNode root) {
        List<String> result = new ArrayList<>();
        collect(root, "", result);
        return result;
    }

    private void collect(TreeNode node, String path, List<String> result) {
        if (node == null) {
            return;
        }
        String current = path.isEmpty() ? String.valueOf(node.val) : path + "->" + node.val;
        if (node.left == null && node.right == null) {
            result.add(current);
            return;
        }
        collect(node.left, current, result);
        collect(node.right, current, result);
    }
}` },
    { language: 'cpp', code: `class Solution {
public:
    vector<string> binaryTreePaths(TreeNode* root) {
        vector<string> result;
        collect(root, "", result);
        return result;
    }

private:
    void collect(TreeNode* node, string path, vector<string>& result) {
        if (node == nullptr) {
            return;
        }
        string current = path.empty() ? to_string(node->val) : path + "->" + to_string(node->val);
        if (node->left == nullptr && node->right == nullptr) {
            result.push_back(current);
            return;
        }
        collect(node->left, current, result);
        collect(node->right, current, result);
    }
};` },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given the root of a binary tree, return every path from the root down to a leaf. Each path is one string with node values joined by <code>-></code>, in the order they appear from root to leaf.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [1,2,3,null,5]<br>Output: ["1->2->5","1->3"]</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: root = [1]<br>Output: ["1"]</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li>The number of nodes is in the range <code>[1, 100]</code>.</li><li><code>-100 <= Node.val <= 100</code>.</li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>Every root-to-leaf path is built one step at a time: the path to a node is the path to its parent plus this node's value. A depth-first walk can carry the partial path down with it.</p><p>The walk finishes a path exactly when it reaches a leaf — a node with no children. At that moment the carried string is complete and can be stored.</p>` },
    { id: 'approach', title: 'Approach: Carry the Path Down the Tree', content: `<ol><li>Start an empty result list and call the helper on the root with an empty path.</li><li>At each node, build <code>current</code>: just the value for the root, otherwise the incoming path plus <code>-></code> and this value.</li><li>If the node is a leaf, add <code>current</code> to the result and stop descending.</li><li>Otherwise recurse into the left and right children with <code>current</code>.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>[1,2,3,null,5]</code>, where 2 has a right child 5:</p><ol><li><strong>Node 1:</strong> current is "1". Not a leaf, so descend both sides.</li><li><strong>Node 2:</strong> current is "1->2". Its left child is null, its right child is 5.</li><li><strong>Node 5:</strong> current is "1->2->5". Node 5 is a leaf, so store it.</li><li><strong>Node 3:</strong> reached from the root with current "1->3". It is a leaf, so store it.</li><li><strong>Answer:</strong> ["1->2->5", "1->3"].</li></ol>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n * h)</strong> — Every node is visited once, and building each path string costs <code>O(h)</code> for tree height <code>h</code>.</p><p><strong>Extra space: O(h)</strong> — Recursion depth equals the tree height, besides the stored result paths.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Carry state down:</strong> Passing the partial path as a parameter turns "all paths" into "finish the path you arrived with".</li><li><strong>Leaf means complete:</strong> Only leaves finish paths; internal nodes only extend them.</li><li><strong>Strings are immutable:</strong> Passing a new string down means sibling subtrees never see each other's values, so no backtracking cleanup is needed.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Adding the path when reaching any node, not just leaves, creates partial paths that the problem does not ask for.</li><li>A leading arrow before the root value comes from always appending <code>-></code>; treat the root as the special first step.</li><li>Forgetting that a null child is not a leaf: the null check must come before building the next path piece.</li></ul>` },
  ],
  annotationTarget: { start: 'String current = path.isEmpty()', end: 'result.add(current);', explanation: 'Each node extends the path it received from its parent. Only a leaf stores the completed string, which is exactly a root-to-leaf path.' },
};

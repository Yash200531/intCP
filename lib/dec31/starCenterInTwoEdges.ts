import type { ProblemData } from '../problems';

export const starCenterInTwoEdges: ProblemData = {
  slug: 'star-center-in-two-edges',
  title: 'Star Center in Two Edges',
  number: 1791,
  difficulty: 'Easy',
  tags: ['Graph'],
  description: 'The center of a star touches every edge, so any two edges share exactly that one node — read the first two edges and answer.',
  leetcodeUrl: 'https://leetcode.com/problems/find-center-of-star-graph/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int findCenter(int[][] edges) {
        int a = edges[0][0];
        int b = edges[0][1];
        if (edges[1][0] == a || edges[1][1] == a) {
            return a;
        }
        return b;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int findCenter(vector<vector<int>>& edges) {
        int a = edges[0][0];
        int b = edges[0][1];
        if (edges[1][0] == a || edges[1][1] == a) {
            return a;
        }
        return b;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>There is an undirected star graph with <code>n</code> nodes labelled 1 to <code>n</code>: one <strong>center</strong> node, and <code>n - 1</code> edges connecting the center to every other node. Given the edge list, return the center.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: edges = [[1,2],[2,3],[4,2]]<br>Output: 2<br>Explanation: node 2 is connected to every other node.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: edges = [[1,2],[5,1],[1,3],[1,4]]<br>Output: 1</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>3 &lt;= n &lt;= 10⁵</code></li><li><code>edges.length == n - 1</code>, each edge has 2 distinct endpoints</li><li>The edges form a valid star graph.</li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>The center is the one node that appears in <strong>every</strong> edge. That single fact makes the rest of the graph irrelevant: pick any two edges, and the node they share can only be the center — a leaf belongs to exactly one edge, so leaves can never be the shared node.</p><p>Two edges are therefore enough, always. Look at the first edge&rsquo;s two endpoints, check whether either appears in the second edge, and the one that does is the answer. The remaining <code>n - 3</code> edges cannot change it.</p>`,
    },
    { id: 'approach', title: 'Approach: Intersect the First Two Edges', content: `<ol><li>Take the two endpoints of the first edge, <code>a</code> and <code>b</code>.</li><li>Check the second edge: if it contains <code>a</code>, the center is <code>a</code>.</li><li>Otherwise the shared node must be <code>b</code> — return it.</li><li>Ignore every remaining edge entirely.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>edges = [[1,2],[2,3],[4,2]]</code>:</p><ol><li><strong>First edge:</strong> candidates are 1 and 2.</li><li><strong>Second edge</strong> <code>[2,3]</code>: it contains 2 but not 1.</li><li>The shared node is 2. Answer: <strong>2</strong> — and the third edge, which also touches 2, only confirms it.</li></ol><p>Trace Example 2 (<code>[[1,2],[5,1],...]</code>): the second edge contains candidate 1, so the answer is <strong>1</strong> immediately.</p>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(1)</strong> — Only the first two edges are ever read.</p><p><strong>Extra space: O(1)</strong> — Two candidate variables.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Universal membership is a shortcut:</strong> a node in every edge is found by intersecting any two edges, not by scanning all of them.</li><li><strong>Leaves are unique:</strong> each non-center node appears in exactly one edge, which is precisely why it can never be the shared node of two edges.</li><li><strong>Structure beats counting:</strong> a degree count also works here, but it reads the whole graph to learn what two edges already prove.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Comparing only <code>edges[0][0]</code> with <code>edges[1][0]</code>: the shared node can sit in either slot of the second edge — Example 1 has it in slot 0, Example 2 in slot 1.</li><li>Assuming node 1 is the center because it is first — the first edge is undirected, so order inside it means nothing.</li><li>Building a degree map over all edges: correct, but it turns an <code>O(1)</code> observation into an <code>O(n)</code> scan.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'if (edges[1][0] == a || edges[1][1] == a) {',
    end: 'return a;',
    explanation: 'If the first candidate appears in the second edge it is the shared node — the center. Otherwise the other endpoint of the first edge must be.',
  },
};

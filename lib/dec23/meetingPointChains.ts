import type { ProblemData } from '../problems';

export const meetingPointChains: ProblemData = {
  slug: 'meeting-point-of-two-chains',
  title: 'Meeting Point of Two Chains',
  number: 160,
  difficulty: 'Easy',
  tags: ['Linked List', 'Hash Table', 'Two Pointers'],
  description: 'Return the first node shared by two linked lists, or null when the lists never meet.',
  leetcodeUrl: 'https://leetcode.com/problems/intersection-of-two-linked-lists/',
  solutions: [
    { language: 'java', code: `class Solution {
    public ListNode getIntersectionNode(ListNode headA, ListNode headB) {
        ListNode pointerA = headA;
        ListNode pointerB = headB;
        while (pointerA != pointerB) {
            pointerA = pointerA == null ? headB : pointerA.next;
            pointerB = pointerB == null ? headA : pointerB.next;
        }
        return pointerA;
    }
}` },
    { language: 'cpp', code: `class Solution {
public:
    ListNode* getIntersectionNode(ListNode* headA, ListNode* headB) {
        ListNode* pointerA = headA;
        ListNode* pointerB = headB;
        while (pointerA != pointerB) {
            pointerA = pointerA == nullptr ? headB : pointerA->next;
            pointerB = pointerB == nullptr ? headA : pointerB->next;
        }
        return pointerA;
    }
};` },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Two singly linked lists may merge into one shared tail. Given both heads, return the first node that belongs to both lists. Intersection means the same node object, not merely an equal value. If the lists never merge, return <code>null</code>.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: listA = [4,1,8,4,5], listB = [5,6,1,8,4,5], intersectVal = 8<br>Output: 8</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: listA = [1,9,1,2,4], listB = [3,2,4], intersectVal = 2<br>Output: 2</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: listA = [2,6,4], listB = [1,5], intersectVal = 0<br>Output: null</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li>The lists have <code>m</code> and <code>n</code> nodes, at least 1 each.</li><li><code>1 <= Node.val <= 10^5</code>.</li><li>The lists may be empty or have no intersection.</li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>The lists may start with different numbers of private nodes, but once they merge, the tails are identical. So the only real problem is offset: one pointer reaches the shared part earlier than the other.</p><p>Send both pointers on a swap trick: when a pointer falls off the end of its list, restart it at the other head. Both pointers now travel the same total distance, so they either arrive at the shared node together or fall off together at <code>null</code>.</p>` },
    { id: 'approach', title: 'Approach: Two Pointers That Swap Heads', content: `<ol><li>Start <code>pointerA</code> at <code>headA</code> and <code>pointerB</code> at <code>headB</code>.</li><li>While the pointers are not the same node, advance each by one.</li><li>If a pointer becomes <code>null</code>, restart it at the other list's head instead.</li><li>When both pointers name the same node, that node is the meeting point — or <code>null</code> if there is none.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace Example 1: A is 4, 1, then shared 8, 4, 5. B is 5, 6, 1, then the same shared tail.</p><ol><li>Pointers move through their private nodes: after two steps A is at shared node 8, while B is still at its value 1.</li><li>A continues into the shared tail and eventually reaches <code>null</code>; it restarts at headB and follows B's private nodes.</li><li>B reaches the shared tail, falls off its end too, and restarts at headA.</li><li>Because the restarted pointer retraces exactly the offset the other one missed, both land on node 8 in the same step. Return 8.</li></ol>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(m + n)</strong> — Each pointer travels its own list plus the other one, once.</p><p><strong>Extra space: O(1)</strong> — Only the two pointers are stored; no list is modified.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Same total distance:</strong> Swapping heads makes both pointers cover <code>m + n</code> nodes, cancelling any length difference.</li><li><strong>Identity, not value:</strong> Equal values in different nodes are not an intersection; only the same node object counts.</li><li><strong>Null is a valid meeting:</strong> With no shared node, both pointers end at <code>null</code> together, which is exactly the required answer.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Comparing node values instead of node references gives false matches.</li><li>Forgetting the restart rule leaves the shorter list's pointer stuck at <code>null</code> while the other keeps moving.</li><li>Modifying the lists to align them is unnecessary and risky; the pointer swap needs no changes at all.</li></ul>` },
  ],
  annotationTarget: { start: 'pointerA = pointerA == null ? headB : pointerA.next;', end: 'pointerB = pointerB == null ? headA : pointerB.next;', explanation: 'When a pointer runs off its own list it restarts at the other head. Both pointers travel the same total way, so they meet exactly at the first shared node, or at null together.' },
};

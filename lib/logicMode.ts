/**
 * Just-logic templates for walkthrough pages.
 *
 * The visitor edits only the Solution class. The fixed prefix (imports) and
 * fixed suffix (Main harness plus helper classes such as ListNode/TreeNode)
 * are supplied by intCP and shown read-only in the UI. The assembled file
 * always runs through the same isolated client-side Java engine as the
 * full-code playground.
 *
 * Honest limit: these harness tests live in the page, so anyone can read the
 * expected output. Logic mode is a practice tool, not an exam-proof judge.
 */

export interface LogicTemplate {
  slug: string;
  title: string;
  instructions: string;
  prefix: string;
  starter: string;
  suffix: string;
  expectedLines: string[];
  testCases?: { label: string; input: string; expected: string }[];
}

const IMPORTS = 'import java.util.*;\n\n';

export const LOGIC_TEMPLATES: Record<string, LogicTemplate> = {
  'target-pair-match': {
    slug: 'target-pair-match',
    title: 'Try the logic: find the matching pair',
    instructions:
      'Complete twoSum so it returns the indices of the two numbers that add up to target. The harness checks [2,7,11,15] with 9, [3,2,4] with 6, and [3,3] with 6.',
    prefix: IMPORTS,
    starter: `class Solution {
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
    suffix: `

class Main {
    public static void main(String[] args) {
        Solution s = new Solution();
        System.out.println(Arrays.toString(s.twoSum(new int[]{2, 7, 11, 15}, 9)));
        System.out.println(Arrays.toString(s.twoSum(new int[]{3, 2, 4}, 6)));
        System.out.println(Arrays.toString(s.twoSum(new int[]{3, 3}, 6)));
    }
}`,
    expectedLines: ['[0, 1]', '[1, 2]', '[0, 1]'],
    testCases: [
      { label: 'Case 1', input: 'nums = [2, 7, 11, 15], target = 9', expected: '[0, 1]' },
      { label: 'Case 2', input: 'nums = [3, 2, 4], target = 6', expected: '[1, 2]' },
      { label: 'Case 3', input: 'nums = [3, 3], target = 6', expected: '[0, 1]' },
    ],
  },

  'bracket-balance': {
    slug: 'bracket-balance',
    title: 'Try the logic: check the brackets',
    instructions:
      'Complete isValid so it returns true only when every opener is closed by the matching closer in the right order. The harness checks four strings.',
    prefix: IMPORTS,
    starter: `class Solution {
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
    suffix: `

class Main {
    public static void main(String[] args) {
        Solution s = new Solution();
        System.out.println(s.isValid("()[]{}"));
        System.out.println(s.isValid("(]"));
        System.out.println(s.isValid("([)]"));
        System.out.println(s.isValid("{"));
    }
}`,
    expectedLines: ['true', 'false', 'false', 'false'],
    testCases: [
      { label: 'Case 1', input: 's = ()[]{}', expected: 'true' },
      { label: 'Case 2', input: 's = (]', expected: 'false' },
      { label: 'Case 3', input: 's = ([)]', expected: 'false' },
      { label: 'Case 4', input: 's = {', expected: 'false' },
    ],
  },

  'tree-height-measure': {
    slug: 'tree-height-measure',
    title: 'Try the logic: measure the tree height',
    instructions:
      'Complete maxDepth so it returns the number of nodes on the longest root-to-leaf path. An empty tree has height 0. The harness checks a 5-node tree, a single node, and null.',
    prefix: IMPORTS,
    starter: `class Solution {
    public int maxDepth(TreeNode root) {
        if (root == null) {
            return 0;
        }
        int leftHeight = maxDepth(root.left);
        int rightHeight = maxDepth(root.right);
        return 1 + Math.max(leftHeight, rightHeight);
    }
}`,
    suffix: `

class Main {
    public static void main(String[] args) {
        Solution s = new Solution();

        TreeNode root = new TreeNode(1);
        root.left = new TreeNode(2);
        root.right = new TreeNode(3);
        root.left.left = new TreeNode(4);
        root.left.right = new TreeNode(5);
        System.out.println(s.maxDepth(root));

        System.out.println(s.maxDepth(new TreeNode(9)));
        System.out.println(s.maxDepth(null));
    }
}

class TreeNode {
    int val;
    TreeNode left;
    TreeNode right;

    TreeNode() {
    }

    TreeNode(int val) {
        this.val = val;
    }

    TreeNode(int val, TreeNode left, TreeNode right) {
        this.val = val;
        this.left = left;
        this.right = right;
    }
}`,
    expectedLines: ['3', '1', '0'],
    testCases: [
      { label: 'Case 1', input: 'root = [1, 2, 3, 4, 5]', expected: '3' },
      { label: 'Case 2', input: 'root = [9]', expected: '1' },
      { label: 'Case 3', input: 'root = null', expected: '0' },
    ],
  },

  'nth-from-tail-node-removal': {
    slug: 'nth-from-tail-node-removal',
    title: 'Try the logic: remove the nth node from the end',
    instructions:
      'Complete removeNthFromEnd so it removes the nth node from the end and returns the new head. The harness checks [1,2,3,4,5] removing the 2nd from the end, [1,2] removing the 1st from the end, and [1,2,3] removing the 3rd from the end.',
    prefix: IMPORTS,
    starter: `class Solution {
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
    suffix: `

class Main {
    static ListNode build(int... values) {
        ListNode dummy = new ListNode(0);
        ListNode cur = dummy;
        for (int v : values) {
            cur.next = new ListNode(v);
            cur = cur.next;
        }
        return dummy.next;
    }

    static String show(ListNode head) {
        StringBuilder sb = new StringBuilder();
        for (ListNode cur = head; cur != null; cur = cur.next) {
            if (sb.length() > 0) sb.append(' ');
            sb.append(cur.val);
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        Solution s = new Solution();
        System.out.println(show(s.removeNthFromEnd(build(1, 2, 3, 4, 5), 2)));
        System.out.println(show(s.removeNthFromEnd(build(1, 2), 1)));
        System.out.println(show(s.removeNthFromEnd(build(1, 2, 3), 3)));
    }
}

class ListNode {
    int val;
    ListNode next;

    ListNode() {
    }

    ListNode(int val) {
        this.val = val;
    }

    ListNode(int val, ListNode next) {
        this.val = val;
        this.next = next;
    }
}`,
    expectedLines: ['1 2 3 5', '1', '2 3'],
    testCases: [
      { label: 'Case 1', input: 'head = [1, 2, 3, 4, 5], n = 2', expected: '[1, 2, 3, 5]' },
      { label: 'Case 2', input: 'head = [1, 2], n = 1', expected: '[1]' },
      { label: 'Case 3', input: 'head = [1, 2, 3], n = 3', expected: '[2, 3]' },
    ],
  },
};

export function getLogicTemplate(slug: string): LogicTemplate | undefined {
  return LOGIC_TEMPLATES[slug];
}

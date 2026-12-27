/**
 * Code-related cover for each collection panel in Yours → Saved problems.
 *
 * Every image is a freely licensed Pexels photograph showing real code,
 * a terminal, or binary output. They are downloaded once and stored under
 * public/collections/ — the site never hotlinks a third-party image host,
 * so nothing here can break when an outside page moves or blocks embedding.
 * Each entry carries its caption, source credit and source page.
 */
export interface CollectionCover {
  src: string;
  alt: string;
  caption: string;
  credit: string;
  creditUrl: string;
}

const pexels = 'Pexels';

export const COLLECTION_COVERS: Record<string, CollectionCover> = {
  'two-pointers': {
    src: '/collections/two-pointers-code.jpg',
    alt: 'Close-up of source code on a dark screen',
    caption: 'Left and right close in, line by line, on the same sorted run.',
    credit: pexels,
    creditUrl:
      'https://www.pexels.com/photo/close-up-of-computer-screen-displaying-code-33607952/',
  },
  'sliding-window': {
    src: '/collections/sliding-window-code.jpg',
    alt: 'Source code glowing on a monitor in a dark room',
    caption: 'A frame of code moves along the input, expanding and contracting.',
    credit: pexels,
    creditUrl: 'https://www.pexels.com/photo/code-on-screen-6424587/',
  },
  'linked-list': {
    src: '/collections/linked-list-code.jpg',
    alt: 'Terminal entries with arrows linking each path to the next',
    caption: 'Each terminal entry points onward — one link at a time.',
    credit: pexels,
    creditUrl: 'https://www.pexels.com/search/terminal%20code/',
  },
  'hash-maps-counting': {
    src: '/collections/hash-maps-counting-code.jpg',
    alt: 'Code pushing generated tokens onto a list on screen',
    caption: 'Tokens are counted, stored, and looked up again in O(1).',
    credit: pexels,
    creditUrl:
      'https://www.pexels.com/photo/close-up-of-computer-code-on-screen-41389987/',
  },
  'stacks-queues-design': {
    src: '/collections/stacks-queues-design-code.jpg',
    alt: 'A laptop editor with several code panes and a debugger open',
    caption: 'Push, pop, enqueue, design — one structure holds the workflow.',
    credit: pexels,
    creditUrl:
      'https://www.pexels.com/photo/close-up-of-laptop-displaying-debugging-software-34803990/',
  },
  'trees-traversal': {
    src: '/collections/trees-traversal-code.jpg',
    alt: 'A developer reading branching code panes on a laptop',
    caption: 'Branches everywhere: walk the tree, then visit each subtree.',
    credit: pexels,
    creditUrl:
      'https://www.pexels.com/photo/developer-coding-on-a-laptop-setup-indoors-37880101/',
  },
  strings: {
    src: '/collections/strings-code.jpg',
    alt: 'String literals and require calls in editor code',
    caption: 'Character paths and string literals, read in order.',
    credit: pexels,
    creditUrl: 'https://www.pexels.com/photo/close-up-photo-of-programming-of-codes-546819/',
  },
  'binary-search-sorting': {
    src: '/collections/binary-search-sorting-code.jpg',
    alt: 'Loop code with array indices on a dark editor screen',
    caption: 'Indices narrow the range until the answer is the only thing left.',
    credit: pexels,
    creditUrl:
      'https://www.pexels.com/photo/dynamic-computer-code-on-screen-in-dark-room-41691687/',
  },
  'math-bits': {
    src: '/collections/math-bits-code.jpg',
    alt: 'Binary digits glowing above a backlit laptop keyboard',
    caption: 'Binary digits change value by position — bits do the counting.',
    credit: pexels,
    creditUrl: 'https://www.pexels.com/search/binary%20code/',
  },
};

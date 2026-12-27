/**
 * Cover galleries for collection groups in Yours → Saved problems.
 *
 * Every image is a freely licensed Pexels/Unsplash photo (found on the
 * open web), downloaded once and stored under public/collections/ — the
 * site never hotlinks a third-party image host, so nothing here can
 * break when an outside page moves or blocks embedding. Each entry
 * carries its caption and the source page it was taken from; the UI
 * links the credit so the origin stays one tap away.
 */
export interface CollectionCover {
  src: string;
  alt: string;
  caption: string;
  credit: string;
  creditUrl: string;
}

const pexels = 'Pexels';

export const COLLECTION_COVERS: Record<string, CollectionCover[]> = {
  'two-pointers': [
    {
      src: '/collections/two-pointers-1.jpg',
      alt: 'Aerial view of paths meeting between green fields',
      caption: 'Two paths meeting — two pointers closing in from opposite ends.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/search/crossroad/',
    },
    {
      src: '/collections/two-pointers-2.jpg',
      alt: 'Two lanes of road converging toward the centre distance',
      caption: 'Lanes converging to one point, like pointers meeting in the middle.',
      credit: 'Unsplash',
      creditUrl: 'https://unsplash.com/s/photos/two-roads',
    },
    {
      src: '/collections/two-pointers-3.jpg',
      alt: 'Tree-lined forest pathway drawing the eye to its centre',
      caption: 'Both edges of the path pull your eye to the middle.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/photo/serene-forest-pathway-surrounded-by-tall-trees-40312658/',
    },
  ],
  'sliding-window': [
    {
      src: '/collections/sliding-window-1.jpg',
      alt: 'Window light casting a grid of bright panes on a wall',
      caption: 'A moving frame of light — the window, sliding as the sun moves.',
      credit: 'Unsplash',
      creditUrl: 'https://unsplash.com/s/photos/sunlight-window',
    },
    {
      src: '/collections/sliding-window-2.jpg',
      alt: 'Sunlit window shadow on an interior wall',
      caption: 'One fixed-size window of light, held steady on the wall.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/photo/sunlit-shadow-of-window-on-wall-40414194/',
    },
    {
      src: '/collections/sliding-window-3.jpg',
      alt: 'Sunlit window shadows in a row on a wall',
      caption: 'Panes sliding past as the frame moves along.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/photo/sunlit-window-shadows-on-interior-wall-35523269/',
    },
  ],
  'linked-list': [
    {
      src: '/collections/linked-list-1.jpg',
      alt: 'Chain-link fence silhouetted against a sunset',
      caption: 'Every diamond linked to the next — one loose link and the row breaks.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/photo/silhouette-photo-of-chain-link-fence-5399299/',
    },
    {
      src: '/collections/linked-list-2.jpg',
      alt: 'Chain-link fence close up backlit by the sunrise',
      caption: 'Links holding links, all the way across.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/photo/silhouette-of-chain-link-fence-at-sunrise-36064072/',
    },
    {
      src: '/collections/linked-list-3.jpg',
      alt: 'Broken chain-link fence with city lights behind',
      caption: 'A broken link — where a traversal falls through.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/photo/close-up-photo-of-broken-chain-link-fence-11859076/',
    },
  ],
  'hash-maps-counting': [
    {
      src: '/collections/hash-maps-counting-1.jpg',
      alt: 'Rows of white beads on a red abacus',
      caption: 'Beads kept where you can count them again in one glance.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/photo/close-up-photo-of-abacus-7188764/',
    },
    {
      src: '/collections/hash-maps-counting-2.jpg',
      alt: 'Traditional wooden abacus against a white wall',
      caption: 'Every seen value stored in its row, ready for lookup.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/photo/traditional-wooden-abacus-against-white-wall-36566922/',
    },
    {
      src: '/collections/hash-maps-counting-3.jpg',
      alt: 'A wall covered in colourful sticky notes',
      caption: 'Notes pinned where you can find them again, fast.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/photo/colorful-sticky-notes-on-a-wall-30592638/',
    },
  ],
  'stacks-queues-design': [
    {
      src: '/collections/stacks-queues-design-1.jpg',
      alt: 'A stack of well-worn books',
      caption: 'Last on, first off — a stack of books.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/photo/stack-of-books-14548367/',
    },
    {
      src: '/collections/stacks-queues-design-2.jpg',
      alt: 'A tall pile of stacked books and magazines',
      caption: 'Pile it up, then take from the top.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/photo/stack-of-books-14548367/',
    },
    {
      src: '/collections/stacks-queues-design-3.jpg',
      alt: 'People standing in an orderly queue',
      caption: 'First in line, first served — the queue.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/search/queue%20of%20people/',
    },
  ],
  'trees-traversal': [
    {
      src: '/collections/trees-traversal-1.jpg',
      alt: 'Branching tree limbs spreading over green fields',
      caption: 'One trunk, branches splitting again and again.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/photo/close-up-of-tree-branches-17005213/',
    },
    {
      src: '/collections/trees-traversal-2.jpg',
      alt: 'Sunlit path winding through tall forest trees',
      caption: 'Walking the tree, one path at a time.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/photo/serene-sunlit-forest-path-in-spring-36664422/',
    },
    {
      src: '/collections/trees-traversal-3.jpg',
      alt: 'Lush green tree canopy against the sky',
      caption: 'Leaves level by level — breadth-first all the way down.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/search/tree/',
    },
  ],
  strings: [
    {
      src: '/collections/strings-1.jpg',
      alt: 'Letters on the keys of an old typewriter',
      caption: 'Characters in a fixed order, scanned one by one.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/photo/letters-on-a-typewriter-21470312/',
    },
    {
      src: '/collections/strings-2.jpg',
      alt: 'QWERTY layout on a vintage typewriter',
      caption: 'A row of characters waiting to be matched.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/photo/vintage-typewriter-close-up-with-qwerty-layout-40621850/',
    },
    {
      src: '/collections/strings-3.jpg',
      alt: 'Close up of round typewriter letter keys',
      caption: 'Brackets, letters, counts — text, handled carefully.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/photo/close-up-of-typewriter-keys-19109862/',
    },
  ],
  'binary-search-sorting': [
    {
      src: '/collections/binary-search-sorting-1.jpg',
      alt: 'Colourful plastic balls grouped by colour in a pool',
      caption: 'Sorted into colour groups first — order makes the rest easy.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/photo/colorful-plastic-balls-in-the-pool-4341110/',
    },
    {
      src: '/collections/binary-search-sorting-2.jpg',
      alt: 'A ball pit of red, blue and orange balls in dramatic light',
      caption: 'Halve the pit, every step, until only one colour is left.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/search/colorful%20balls/',
    },
    {
      src: '/collections/binary-search-sorting-3.jpg',
      alt: 'Assorted colourful balls filling the frame',
      caption: 'Unsorted — the search starts by putting things in order.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/search/colorful%20balls/',
    },
  ],
  'math-bits': [
    {
      src: '/collections/math-bits-1.jpg',
      alt: 'Green binary digits on a laptop screen above a backlit keyboard',
      caption: 'Numbers written in 0s and 1s.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/search/binary%20code/',
    },
    {
      src: '/collections/math-bits-2.jpg',
      alt: 'Rows of numbers streaming across a screen',
      caption: 'Digit by digit, bit by bit.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/search/binary%20code/',
    },
    {
      src: '/collections/math-bits-3.jpg',
      alt: 'Cascading green code characters on a black screen',
      caption: 'Where two numbers differ, bit by bit.',
      credit: pexels,
      creditUrl: 'https://www.pexels.com/search/binary%20code/',
    },
  ],
};

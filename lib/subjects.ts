export interface SubjectTopic {
  title: string;
  description: string;
  keyIdeas: string[];
}

export interface Subject {
  slug: string;
  name: string;
  eyebrow: string;
  shortLine: string;
  tagline: string;
  intro: string[];
  whyTitle: string;
  whyText: string;
  outcomes: string[];
  topics: SubjectTopic[];
  teachNote: string;
}

/**
 * Subject starter pages under /collections.
 * Data-driven on purpose: /collections cards and each subject page render
 * from this file, so adding a subject later is one entry here plus one
 * route folder. Topics are a planned roadmap — no lesson is marked as
 * published until its page exists.
 */
export const SUBJECTS: Subject[] = [
  {
    slug: 'python',
    name: 'Python',
    eyebrow: '// subject · python',
    shortLine:
      'The language side of intCP: fundamentals, built-in collections, clean functions, and the road into data work.',
    tagline: 'Python, the intCP way — intuition first, then the idiom.',
    intro: [
      'Python is where a lot of problem-solving finally clicks: the syntax gets out of the way, so the thinking has nowhere to hide. This subject area builds Python from the ground up in the same style as the walkthroughs — read the idea, watch it move on a small example, then write it yourself.',
      'The roadmap goes from values and control flow to the built-in collections you will reach for daily, then functions, iteration, errors, files and real data. Later steps open the door to the Data Visualisation area, where NumPy, pandas and Matplotlib take over.',
    ],
    whyTitle: 'Why Python sits inside Collections',
    whyText:
      'DSA walkthroughs on intCP are written in Java and C++. Python is the other language students actually interview, script and analyse data in — so it gets its own subject pages inside Collections, with the same “parts: statement, intuition, dry run, code” rhythm, rather than a duplicate menu entry.',
    outcomes: [
      'Read and predict small Python programs before running them',
      'Pick the right built-in collection for a job — list, dict, set or tuple',
      'Write functions with clear parameters, returns and scope',
      'Iterate the Pythonic way: comprehensions and generators, not manual index juggling',
      'Handle errors deliberately instead of crashing on edge cases',
      'Load a small CSV or JSON file and work with its rows',
    ],
    topics: [
      {
        title: 'Thinking in Python: values, types and variables',
        description:
          'Everything is an object. How assignment, mutability and dynamic typing really behave — and the surprises they cause beginners.',
        keyIdeas: ['type() and repr', 'mutable vs immutable', 'names bind to objects'],
      },
      {
        title: 'Control flow: conditions and loops',
        description:
          'if/elif/else, for and while, break and continue — stated as decisions you can trace by hand before you run anything.',
        keyIdeas: ['range behaviour', 'loop patterns', 'guards and early exits'],
      },
      {
        title: 'Functions, scope and return values',
        description:
          'def, parameters, defaults, *args/**kwargs at a glance, and why scope decides what a name means inside a function.',
        keyIdeas: ['local vs global', 'return vs print', 'pure helper functions'],
      },
      {
        title: 'The built-in collections: list, tuple, dict, set',
        description:
          'The four workhorses, compared side by side: ordering, mutability, lookup cost, and which one a problem is quietly asking for.',
        keyIdeas: ['list vs tuple', 'dict keys and counting', 'set membership'],
      },
      {
        title: 'Strings and text processing',
        description:
          'Indexing, slicing, split/join and the string methods that turn text problems into a few careful lines.',
        keyIdeas: ['slicing rules', 'split and join', 'case and whitespace'],
      },
      {
        title: 'Iteration the Pythonic way',
        description:
          'Comprehensions, generators, enumerate and zip — plus when a plain loop is still the clearer choice.',
        keyIdeas: ['comprehensions', 'enumerate / zip', 'lazy generators'],
      },
      {
        title: 'Errors and exceptions',
        description:
          'try/except/else/finally, raising your own errors, and designing code that fails loudly and early instead of silently.',
        keyIdeas: ['exception types', 'fail fast', 'clean error messages'],
      },
      {
        title: 'Modules, files and working with data',
        description:
          'import, the standard library tour, and reading CSV/JSON files with pathlib — the first step from exercises to real data.',
        keyIdeas: ['imports and modules', 'pathlib', 'csv and json'],
      },
      {
        title: 'Object-oriented essentials',
        description:
          'Classes and objects only as far as they are genuinely useful: state, behaviour, and dataclasses for plain records.',
        keyIdeas: ['class vs instance', 'methods and self', 'dataclasses'],
      },
      {
        title: 'Next door: NumPy, pandas and Matplotlib',
        description:
          'A preview of the Data Visualisation area: arrays, DataFrames and plots — what each tool is for before the deep dive begins.',
        keyIdeas: ['arrays vs lists', 'DataFrame thinking', 'first plots'],
      },
    ],
    teachNote:
      'Planned format: each Python topic will open with a tiny runnable example you can predict before running, then the idiom, then common beginner traps — the same five questions every walkthrough answers.',
  },
  {
    slug: 'operating-system',
    name: 'Operating System',
    eyebrow: '// subject · operating system',
    shortLine:
      'Processes, scheduling, memory and files — how the machine you code on actually shares itself between programs.',
    tagline: 'How your computer juggles everything at once — and what it costs.',
    intro: [
      'Every program you run is sharing one machine with everything else on it. The operating system is the referee: it decides which process runs, protects memory, and hides the disk behind files. This subject area makes that referee visible, one mechanism at a time.',
      'We will go slowly on purpose: processes and threads first, then scheduling with hand-traced Gantt charts, synchronisation and deadlock, and finally memory — paging, virtual memory and page replacement — before closing with file systems and I/O.',
    ],
    whyTitle: 'Why an OS subject on a problem-solving site',
    whyText:
      'OS ideas hide inside everyday coding: why your sort feels slow under load, why two threads corrupt a shared counter, why a program can use more memory than the machine has. Understanding the referee makes both interviews and real debugging easier.',
    outcomes: [
      'Explain process vs thread vs program without hand-waving',
      'Trace a CPU scheduling problem by hand and compute waiting time',
      'Spot a race condition and name the lock or ordering that fixes it',
      'Walk through paging and virtual-to-physical address translation',
      'Simulate FIFO, LRU and optimal page replacement on paper',
      'Describe how a file on disk relates to inodes, blocks and directories',
    ],
    topics: [
      {
        title: 'What an OS does: kernel, modes and system calls',
        description:
          'User mode vs kernel mode, why programs ask permission via system calls, and what job the kernel is actually doing all day.',
        keyIdeas: ['user vs kernel mode', 'system calls', 'protection'],
      },
      {
        title: 'Processes and threads',
        description:
          'Process lifecycle, context switch cost, and what threads share versus what each thread owns privately.',
        keyIdeas: ['process lifecycle', 'context switch', 'shared vs private state'],
      },
      {
        title: 'CPU scheduling, traced by hand',
        description:
          'FCFS, SJF, Round Robin and priority scheduling — each one run on paper with Gantt charts until waiting-time arithmetic feels boring.',
        keyIdeas: ['Gantt charts', 'waiting & turnaround time', 'preemption'],
      },
      {
        title: 'Synchronisation and race conditions',
        description:
          'The critical-section problem, locks, semaphores and monitors — and why “it works on my machine” is usually a race.',
        keyIdeas: ['critical section', 'locks & semaphores', 'atomicity'],
      },
      {
        title: 'Deadlock',
        description:
          'The four conditions that must all hold, and the three classic responses: prevent, avoid, or detect and recover.',
        keyIdeas: ['four conditions', 'resource graphs', 'prevention strategies'],
      },
      {
        title: 'Memory management and paging',
        description:
          'Logical vs physical addresses, page tables, and a slow translation walkthrough you can repeat with a pencil.',
        keyIdeas: ['address translation', 'page tables', 'TLB intuition'],
      },
      {
        title: 'Virtual memory and page replacement',
        description:
          'Page faults, demand paging, and FIFO / LRU / optimal replacement simulated step by step on small reference strings.',
        keyIdeas: ['page faults', 'FIFO vs LRU', 'working set intuition'],
      },
      {
        title: 'File systems',
        description:
          'Files, directories and inodes, block allocation strategies, and why deleting a file is not erasing data.',
        keyIdeas: ['inodes', 'block allocation', 'directories as files'],
      },
      {
        title: 'Disks and I/O basics',
        description:
          'Seeks and rotation still shape storage design; buffering and caching explain how the OS hides slow hardware.',
        keyIdeas: ['seek time', 'buffering', 'caching layers'],
      },
      {
        title: 'Concurrency in code you write',
        description:
          'Putting it together: threads vs processes in real programs, and the bugs each choice buys you.',
        keyIdeas: ['threads vs processes', 'shared-state bugs', 'choosing a model'],
      },
    ],
    teachNote:
      'Planned format: every OS topic gets a hand trace first — a Gantt chart, a page table, a resource graph — then the intuition, then the exam-style questions it usually appears as.',
  },
  {
    slug: 'computer-network',
    name: 'Computer Network',
    eyebrow: '// subject · computer network',
    shortLine:
      'From signals to sockets: layers, IP addressing, TCP/UDP, DNS and HTTP — tracing one request across the whole stack.',
    tagline: 'What really happens between you pressing Enter and a page arriving.',
    intro: [
      'A browser request looks instant and magical. It is neither: names become addresses, addresses become routes, and bytes cross machines in frames timed by protocols you can name. This subject area removes the magic layer by layer.',
      'The roadmap follows a real request end to end — physical and link layers, IP and routing, then UDP vs TCP, DNS and DHCP, and finally HTTP/HTTPS — finishing with socket programming so the stack becomes code you can write.',
    ],
    whyTitle: 'Why networks belong next to problems',
    whyText:
      'Clients, servers, APIs and sockets are where problem-solving code meets the real world. Subnetting, TCP vs UDP trade-offs and “why is this request slow?” all become answerable once the layers stop being a memorised diagram.',
    outcomes: [
      'Place any concept on the OSI / TCP-IP layer diagram confidently',
      'Subnet an IPv4 network and read a routing table',
      'Explain what TCP guarantees that UDP does not — and when that hurts',
      'Trace DNS resolution and DHCP address assignment step by step',
      'Follow one HTTP request from browser to server and back',
      'Describe a client/server socket exchange in TCP and in UDP',
    ],
    topics: [
      {
        title: 'Networks as layered systems',
        description:
          'OSI vs TCP/IP, encapsulation, headers added at each layer — the map before the territory, with mnemonics that actually stick.',
        keyIdeas: ['OSI vs TCP/IP', 'encapsulation', 'layer responsibilities'],
      },
      {
        title: 'Physical and link layers',
        description:
          'Signals, frames, MAC addresses and switches: how bits become addressed frames on one local network.',
        keyIdeas: ['frames & MAC', 'switching', 'error detection intuition'],
      },
      {
        title: 'IP addressing and routing',
        description:
          'IPv4 structure, subnetting drills, and routing tables — deciding, hop by hop, where a packet goes next.',
        keyIdeas: ['subnetting', 'CIDR notation', 'routing decisions'],
      },
      {
        title: 'Transport: UDP vs TCP',
        description:
          'Ports, segments, reliability, ordering, flow and congestion — what TCP adds over UDP, and what it costs.',
        keyIdeas: ['ports & sockets', 'reliability vs speed', 'handshake intuition'],
      },
      {
        title: 'DNS and DHCP: the helpers',
        description:
          'How a name becomes an IP, and how a fresh machine gets an address at all — two quiet protocols everything depends on.',
        keyIdeas: ['DNS resolution', 'DHCP lease flow', 'caching & TTL'],
      },
      {
        title: 'Application layer: HTTP and HTTPS',
        description:
          'Requests, responses, status codes and headers — plus where TLS sits and what the handshake is trying to prove.',
        keyIdeas: ['request lifecycle', 'status codes', 'TLS handshake intuition'],
      },
      {
        title: 'Socket programming concepts',
        description:
          'Client and server sockets in TCP and UDP, connection setup, and reading/writing streams without losing bytes.',
        keyIdeas: ['bind/listen/accept', 'send & recv', 'UDP datagrams'],
      },
      {
        title: 'Network security basics',
        description:
          'Confidentiality, integrity and authentication at the network level — and the common attacks those ideas defend against.',
        keyIdeas: ['TLS goals', 'common attacks', 'defence intuition'],
      },
      {
        title: 'Putting it together: one request, end to end',
        description:
          'The capstone trace: browser → DNS → TCP → TLS → HTTP → response, naming the layer and the bytes at every hop.',
        keyIdeas: ['full request trace', 'layer by layer', 'where things break'],
      },
    ],
    teachNote:
      'Planned format: diagrams you can redraw from memory, subnetting and tracing drills you solve by hand, and one running example — a single web request — revisited at every layer.',
  },
  {
    slug: 'dbms',
    name: 'DBMS',
    eyebrow: '// subject · dbms',
    shortLine:
      'Tables, SQL, joins and indexes, then transactions and normalisation — storing data so questions stay easy to ask.',
    tagline: 'Asking a database questions — and making sure the answers stay correct.',
    intro: [
      'Almost every real program eventually needs to remember things correctly: users, orders, marks, messages. A DBMS is the system that stores those facts so they survive crashes, concurrent access and badly indexed queries. This subject area starts at SELECT and ends at designing a schema you would trust.',
      'The roadmap is practical in order: querying first, then joins and aggregation, data modelling and normal forms, indexes and query plans, and finally transactions, locking and ACID — the “what could go wrong at 2 a.m.” part of databases.',
    ],
    whyTitle: 'Why DBMS sits inside Collections',
    whyText:
      'intCP itself is heading toward user accounts and saved progress — exactly the kind of data a DBMS protects. Learning joins, indexes and transactions here means the site’s own backend stops being a black box, and so does every app you build after it.',
    outcomes: [
      'Write SELECT, WHERE, ORDER BY and LIMIT queries without guessing',
      'Join two and three tables and aggregate with GROUP BY / HAVING',
      'Normalise a messy table to 1NF–3NF and say why each step helps',
      'Explain how a B-tree index turns a scan into a lookup',
      'Describe ACID and what each guarantee prevents',
      'Model a small app schema: tables, keys, constraints, foreign keys',
    ],
    topics: [
      {
        title: 'Data, databases and the DBMS',
        description:
          'Files vs databases, tables, rows and schema — and the problems (duplication, inconsistency, crash loss) a DBMS exists to prevent.',
        keyIdeas: ['schema & tables', 'rows and columns', 'why not just files'],
      },
      {
        title: 'SQL basics: asking questions',
        description:
          'SELECT, WHERE, ORDER BY, LIMIT and DISTINCT — reading result sets the way an examiner reads your query.',
        keyIdeas: ['projection & filtering', 'ordering', 'aliases'],
      },
      {
        title: 'Joins, grouping and aggregation',
        description:
          'INNER and LEFT joins drawn as Venn diagrams, GROUP BY with HAVING, COUNT/SUM/AVG — and the duplicate-row trap.',
        keyIdeas: ['inner vs left join', 'group by / having', 'subquery intuition'],
      },
      {
        title: 'Data modelling and normal forms',
        description:
          'Keys, functional dependencies and 1NF → 2NF → 3NF, worked on small messy tables until redundancy has nowhere to hide.',
        keyIdeas: ['primary & foreign keys', 'functional dependency', '1NF–3NF'],
      },
      {
        title: 'Indexes and query plans',
        description:
          'Why a full scan is slow, how a B-tree index fixes it, and reading an EXPLAIN plan like a map of where time went.',
        keyIdeas: ['B-tree intuition', 'index trade-offs', 'EXPLAIN basics'],
      },
      {
        title: 'Transactions and ACID',
        description:
          'Atomicity, consistency, isolation, durability — each guarantee tied to a concrete failure it prevents.',
        keyIdeas: ['ACID', 'commit & rollback', 'isolation levels'],
      },
      {
        title: 'Concurrency, locking and deadlocks',
        description:
          'Two transactions, one row: locks, blocking, deadlock cycles in databases, and MVCC at intuition level.',
        keyIdeas: ['locks', 'deadlock cycles', 'MVCC intuition'],
      },
      {
        title: 'Integrity and schema design practice',
        description:
          'Constraints, foreign keys and cascade rules — then a full small-app schema designed from requirements, step by step.',
        keyIdeas: ['constraints', 'foreign keys', 'design from requirements'],
      },
      {
        title: 'Beyond SQL: choosing a store',
        description:
          'Document and key-value stores at a glance — when relational still wins, and how to argue the choice either way.',
        keyIdeas: ['SQL vs NoSQL', 'choosing a store', 'polyglot intuition'],
      },
    ],
    teachNote:
      'Planned format: every SQL idea runs on a tiny two-table example you can check by eye, then a trap to fall into safely — duplicate rows, fan-out joins, missing indexes — before the exam-style version.',
  },
];

export function getSubjectBySlug(slug: string): Subject | undefined {
  return SUBJECTS.find((subject) => subject.slug === slug);
}

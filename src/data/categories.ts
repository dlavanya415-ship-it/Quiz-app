import { CategoryMeta } from '../types/quiz';

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'web-development',
    title: 'Web Development',
    shortTitle: 'Web Dev',
    subtitle: 'Browser internals, React & HTTP',
    description:
      'Event loop ordering, HTTP caching directives, CSS Grid layout math, CORS policies, and React concurrency.',
    topics: ['DOM & CSS', 'HTTP & CORS', 'React 19'],
    icon: 'Globe',
  },
  {
    id: 'python-dsa',
    title: 'Python & DSA',
    shortTitle: 'Python & DSA',
    subtitle: 'Complexity, runtime & algorithms',
    description:
      'Hash table lookups, Timsort, graph shortest paths, Union-Find optimization, and CPython memory behavior.',
    topics: ['Big-O & Trees', 'CPython', 'Graphs'],
    icon: 'Code2',
  },
  {
    id: 'artificial-intelligence',
    title: 'Artificial Intelligence',
    shortTitle: 'AI & ML',
    subtitle: 'Transformers, RAG & inference',
    description:
      'Scaled dot-product attention, retrieval embeddings, LoRA fine-tuning, KV caching, and imbalance metrics.',
    topics: ['Transformers', 'RAG & LoRA', 'Evaluation'],
    icon: 'BrainCircuit',
  },
  {
    id: 'java-fullstack',
    title: 'Java & Full-Stack',
    shortTitle: 'Java & Stack',
    subtitle: 'JVM, concurrency & backend APIs',
    description:
      'JVM memory & garbage collection, Java streams, Spring transaction boundaries, connection pooling, and REST design.',
    topics: ['JVM & Threads', 'Spring & SQL', 'API Architecture'],
    icon: 'Layers',
  },
  {
    id: 'general-tech',
    title: 'General Tech Trivia',
    shortTitle: 'Systems',
    subtitle: 'Networking, Linux & security',
    description:
      'TCP handshakes, DNS resolution, ACID isolation, Linux containers, cryptographic salting, and CAP theorem.',
    topics: ['Networking', 'Security', 'Distributed Systems'],
    icon: 'Cpu',
  },
];

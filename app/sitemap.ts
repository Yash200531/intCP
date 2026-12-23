import type { MetadataRoute } from 'next';
import { getAllProblems } from '@/lib/problems';

const SITE_URL = 'https://intcp.online';

export default function sitemap(): MetadataRoute.Sitemap {
  const publicRoutes = [
    '/',
    '/problems',
    '/about',
    '/collections',
    '/collections/python',
    '/collections/operating-system',
    '/collections/computer-network',
    '/collections/dbms',
    '/manim',
    '/playground',
    '/login',
    '/signup',
  ];

  return [
    ...publicRoutes.map((route) => ({ url: new URL(route, SITE_URL).toString() })),
    ...getAllProblems().map((problem) => ({
      url: new URL(`/problems/${encodeURIComponent(problem.slug)}`, SITE_URL).toString(),
    })),
  ];
}

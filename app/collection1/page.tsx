import { redirect } from 'next/navigation';

/* /collection1 is now the default at /collections: this route only redirects there,
   preserving any query string so old bookmarks/filters land intact. */
export default async function Collection1RedirectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) value.forEach((v) => sp.append(key, v));
    else if (value) sp.set(key, value);
  }
  const qs = sp.toString();
  redirect(qs ? `/collections?${qs}` : '/collections');
}

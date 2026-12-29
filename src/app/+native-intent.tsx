// Supabase mengembalikan tautan thinkcook:///auth/callback?code=...
// yang tidak dikenali router, jadi petakan ke rute callback yang ada.
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  console.warn('Tautan masuk mentah:', path);
  try {
    const url = new URL(path);
    if (url.pathname.includes('auth/callback') || path.includes('auth/callback')) {
      const code = url.searchParams.get('code');
      return code ? `/auth/callback?code=${encodeURIComponent(code)}` : '/auth/callback';
    }
  } catch {
    if (path.includes('auth/callback')) {
      return '/auth/callback';
    }
  }
  return path;
}

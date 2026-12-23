export const VERSION = '1.13.0';

export async function fetchBuildId() {
  try {
    const response = await fetch('version.json', { cache: 'no-store' });
    if (!response.ok) return null;
    const { commit, dirty } = await response.json();
    return commit ? `${commit}${dirty ? '+' : ''}` : null;
  } catch {
    return null;
  }
}

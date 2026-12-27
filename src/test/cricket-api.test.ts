import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readOnlyHandlers } from '@/lib/cricket-http';
const mocks = vi.hoisted(() => {
  const chain: Record<string, ReturnType<typeof vi.fn>> = {};
  for (const key of ['select', 'eq', 'gt', 'order', 'limit']) chain[key] = vi.fn(() => chain);
  chain['maybeSingle'] = vi.fn();
  const from = vi.fn(() => chain);
  return { chain, from };
});
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ from: mocks.from }) }));
import { cricketApi } from '@/lib/cricket-api.server';
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('SUPABASE_URL', 'https://example.invalid');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'unit-test-server-key');
  mocks.chain['maybeSingle']!.mockResolvedValue({ data: { id: 'demo' }, error: null });
  mocks.chain['limit']!.mockImplementation(() => Promise.resolve({ data: [{ seq: 11 }, { seq: 12 }], error: null }));
});
describe('Incremental match API', () => {
  it('uses strictly greater than the cursor, ordered by sequence', async () => {
    const res = await cricketApi('balls', new Request('https://example.invalid/api/matches/demo/balls?since=10'), 'demo');
    expect(res.status).toBe(200);
    expect(mocks.chain['gt']).toHaveBeenCalledWith('seq', 10);
    expect(mocks.chain['order']).toHaveBeenCalledWith('seq', { ascending: true });
    expect(await res.json()).toEqual({ balls: [{ seq: 11 }, { seq: 12 }] });
  });
  it('defaults to sequence zero', async () => {
    await cricketApi('balls', new Request('https://example.invalid/api/matches/demo/balls'), 'demo');
    expect(mocks.chain['gt']).toHaveBeenCalledWith('seq', 0);
  });
  it.each(['-1', '1.5', 'bad', '2147483648', ''])('rejects invalid cursor %s without querying', async (cursor) => {
    const res = await cricketApi('balls', new Request(`https://example.invalid/api/matches/demo/balls?since=${cursor}`), 'demo');
    expect(res.status).toBe(400);
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it('returns not found for an unknown match', async () => {
    mocks.chain['maybeSingle']!.mockResolvedValue({ data: null, error: null });
    const res = await cricketApi('balls', new Request('https://example.invalid/api/matches/missing/balls'), 'missing');
    expect(res.status).toBe(404);
  });
});

describe('Read-only HTTP methods', () => {
  it.each(['POST', 'PUT', 'PATCH', 'DELETE'] as const)('rejects %s', async method => {
    const res = readOnlyHandlers[method]();
    expect(res.status).toBe(405);
    expect(res.headers.get('Allow')).toBe('GET');
    expect(await res.json()).toEqual({ error: 'Method not allowed' });
  });
});

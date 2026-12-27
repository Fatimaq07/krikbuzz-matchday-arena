import { createFileRoute } from '@tanstack/react-router';
import { readOnlyHandlers } from '@/lib/cricket-http';
export const Route = createFileRoute('/api/matches/')({
  server: { handlers: { ...readOnlyHandlers, GET: async ({ request }) => {
    const { cricketApi } = await import('@/lib/cricket-api.server');
    return cricketApi('matches', request);
  } } },
});

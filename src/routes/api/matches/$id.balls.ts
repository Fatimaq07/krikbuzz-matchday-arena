import { createFileRoute } from '@tanstack/react-router';
import { readOnlyHandlers } from '@/lib/cricket-http';
export const Route = createFileRoute('/api/matches/$id/balls')({
  server: { handlers: { ...readOnlyHandlers, GET: async ({ request, params }) => {
    const { cricketApi } = await import('@/lib/cricket-api.server');
    return cricketApi('balls', request, params.id);
  } } },
});

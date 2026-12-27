import { createFileRoute } from '@tanstack/react-router';
import { readOnlyHandlers } from '@/lib/cricket-http';
export const Route = createFileRoute('/api/health')({
  server: { handlers: { ...readOnlyHandlers, GET: () => Response.json({ status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } }) } },
});

const rejectWrite = () => Response.json({ error: 'Method not allowed' }, {
  status: 405, headers: { Allow: 'GET', 'Cache-Control': 'no-store' },
});
/** Explicit handlers prevent unsupported methods falling through to HTML rendering. */
export const readOnlyHandlers = { POST: rejectWrite, PUT: rejectWrite, PATCH: rejectWrite, DELETE: rejectWrite };

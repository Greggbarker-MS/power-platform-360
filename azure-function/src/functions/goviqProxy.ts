import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';

/**
 * GovIQ Proxy - Passes questions through to pac advisor ask API.
 * 
 * This is a future endpoint that will proxy to the GovIQ/Advisor REST API
 * once the endpoint is publicly documented. For now it returns a helpful
 * error directing callers to use the refreshData endpoint instead.
 * 
 * When the GovIQ API is available, this will:
 * 1. Accept { question: string, conversationId?: string } in the body
 * 2. Forward to the GovIQ REST API with the user's delegated token
 * 3. Return the AI-summarized response
 */
export async function goviqProxy(
  request: HttpRequest,
  _context: InvocationContext,
): Promise<HttpResponseInit> {
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return { status: 401, jsonBody: { error: 'Missing Authorization header' } };
  }

  // Future: parse body for { question, conversationId }
  // Future: call GovIQ REST API at BAP tenant endpoint
  return {
    status: 501,
    jsonBody: {
      error: 'GovIQ proxy not yet available',
      message: 'The GovIQ REST API endpoint is not yet documented for direct HTTP access. Use the /api/refreshData endpoint for dashboard data, or run `pac advisor ask` locally via the refresh script.',
      workaround: 'GET /api/refreshData with same Authorization header',
    },
  };
}

app.http('goviqProxy', {
  methods: ['POST', 'OPTIONS'],
  authLevel: 'anonymous',
  route: 'goviq/ask',
  handler: goviqProxy,
});

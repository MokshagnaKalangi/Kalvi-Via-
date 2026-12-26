import type { IncomingMessage, ServerResponse } from 'http';
import { handleFindPeople, type ApiRequest, type ApiResponse } from '../server/handlers';

export default async function handler(
  req: IncomingMessage & ApiRequest,
  res: ServerResponse & ApiResponse,
): Promise<void> {
  await handleFindPeople(req, res);
}

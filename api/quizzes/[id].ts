import { handleQuizzesRequest } from '../_lib/quizzesStore.mjs';

export default function handler(req: any, res: any) {
  return handleQuizzesRequest(req, res);
}

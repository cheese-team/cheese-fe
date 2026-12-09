import { forwardAccountRequest } from '@/api/accountMutation.server';

export function PATCH(request: Request) {
  return forwardAccountRequest(request, 'password-reset', true);
}

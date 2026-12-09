import { forwardAccountRequest } from '@/api/accountMutation.server';

export function GET(request: Request) {
  return forwardAccountRequest(request, 'me');
}

export function DELETE(request: Request) {
  return forwardAccountRequest(request, 'me', true);
}

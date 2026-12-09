export const authQueryKeys = {
  all: ['auth'] as const,

  me: () => [...authQueryKeys.all, 'me'] as const,
  demoStatus: () => [...authQueryKeys.all, 'demo-status'] as const,

  oauthSignupSession: () => [...authQueryKeys.all, 'oauth', 'signup-session'] as const,
};

import { createBrowserRouter } from 'react-router';
import { NotFound, RouteError } from './error';
import { GuestOnly, RequireAccount, Splash } from './guard';
import { Shell } from './shell';

export const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    hydrateFallbackElement: <Splash />,
    children: [
      {
        element: <GuestOnly />,
        children: [
          { path: 'signin', lazy: async () => ({ Component: (await import('@/features/auth/sign-in')).SignIn }) },
          { path: 'register', lazy: async () => ({ Component: (await import('@/features/auth/register')).Register }) },
          { path: 'recover', lazy: async () => ({ Component: (await import('@/features/auth/recover')).Recover }) },
        ],
      },
      {
        element: <RequireAccount />,
        children: [
          { path: 'welcome', lazy: async () => ({ Component: (await import('@/features/onboarding/welcome')).Welcome }) },
          {
            element: <Shell />,
            children: [
              { index: true, lazy: async () => ({ Component: (await import('@/features/today/today')).Today }) },
              { path: 'library', lazy: async () => ({ Component: (await import('@/features/library/library')).Library }) },
              { path: 'settings', lazy: async () => ({ Component: (await import('@/features/settings/settings')).SettingsPage }) },
              { path: '*', element: <NotFound /> },
            ],
          },
        ],
      },
    ],
  },
]);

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
          { path: 'study/session/:sessionId', lazy: async () => ({ Component: (await import('@/features/study/session')).SessionPage }) },
          { path: 'library/:subjectId/read/:documentId', lazy: async () => ({ Component: (await import('@/features/library/reader')).Reader }) },
          { path: 'exams/attempt/:attemptId', lazy: async () => ({ Component: (await import('@/features/exams/paper')).PaperPage }) },
          { path: 'practice', lazy: async () => ({ Component: (await import('@/features/practice/practice')).Practice }) },
          { path: 'welcome', lazy: async () => ({ Component: (await import('@/features/onboarding/welcome')).Welcome }) },
          {
            element: <Shell />,
            children: [
              { index: true, lazy: async () => ({ Component: (await import('@/features/today/today')).Today }) },
              { path: 'study', lazy: async () => ({ Component: (await import('@/features/study/study')).Study }) },
              { path: 'exams', lazy: async () => ({ Component: (await import('@/features/exams/exams')).Exams }) },
              { path: 'plan', lazy: async () => ({ Component: (await import('@/features/plan/plan')).PlanPage }) },
              { path: 'review', lazy: async () => ({ Component: (await import('@/features/review/review')).Review }) },
              { path: 'review/palace', lazy: async () => ({ Component: (await import('@/features/review/palace')).Palace }) },
              { path: 'library', lazy: async () => ({ Component: (await import('@/features/library/library')).Library }) },
              {
                path: 'library/:subjectId', lazy: async () => ({ Component: (await import('@/features/library/subject')).SubjectPage }),
                children: [
                  { index: true, lazy: async () => ({ Component: (await import('@/features/library/files')).Files }) },
                  { path: 'lessons', lazy: async () => ({ Component: (await import('@/features/library/lessons')).Lessons }) },
                  { path: 'exams', lazy: async () => ({ Component: (await import('@/features/library/patterns')).ExamPatterns }) },
                  { path: 'map', lazy: async () => ({ Component: (await import('@/features/library/map')).ConceptMap }) },
                  { path: 'questions', lazy: async () => ({ Component: (await import('@/features/library/bank')).QuestionBank }) },
                ],
              },
              { path: 'settings', lazy: async () => ({ Component: (await import('@/features/settings/settings')).SettingsPage }) },
              { path: '*', element: <NotFound /> },
            ],
          },
        ],
      },
    ],
  },
]);

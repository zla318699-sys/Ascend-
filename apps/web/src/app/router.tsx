import { createBrowserRouter, type RouteObject } from 'react-router';
import { PageError, RouteError } from './error';
import { GuestOnly, RequireAccount, Splash } from './guard';
import { roadIsOpen } from './lock';

/** Whatever falls inside the shell falls alone. */
const alone = (pages: RouteObject[]): RouteObject[] => [{ errorElement: <PageError />, children: pages }];

/** The new first page stands beside the old one, and is locked: app/lock.ts. One file holds it with what stands around it, so nobody else fetches any of it. */
const road = roadIsOpen();
const world = (page: 'RoadShell' | 'Road' | 'MePage') => async () => ({ Component: (await import('@/features/road/frame'))[page] });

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
          { path: 'code', lazy: async () => ({ Component: (await import('@/features/door/door')).Door }) },
          { path: 'recover', lazy: async () => ({ Component: (await import('@/features/auth/recover')).Recover }) },
        ],
      },
      {
        element: <RequireAccount />,
        children: [
          { path: 'study/session/:sessionId', lazy: async () => ({ Component: (await import('@/features/study/session')).SessionPage }) },
          { path: 'read/:documentId', lazy: async () => ({ Component: (await import('@/features/library/reader')).Reader }) },
          { path: 'exams/attempt/:attemptId', lazy: async () => ({ Component: (await import('@/features/exams/paper')).PaperPage }) },
          { path: 'focus', lazy: async () => ({ Component: (await import('@/features/plan/focus-page')).FocusPage }) },
          { path: 'practice', lazy: async () => ({ Component: (await import('@/features/practice/practice')).Practice }) },
          { path: 'welcome', lazy: async () => ({ Component: (await import('@/features/onboarding/welcome')).Welcome }) },
          {
            // Its own file: whoever signs in, reads a lesson or sits an exam has no use for the navigation.
            lazy: road ? world('RoadShell') : async () => ({ Component: (await import('./shell')).Shell }),
            children: alone([
              { index: true, lazy: road ? world('Road') : async () => ({ Component: (await import('@/features/today/today')).Today }) },
              ...(road ? [{ path: 'me', lazy: world('MePage') }] : []),
              { path: 'study', lazy: async () => ({ Component: (await import('@/features/study/study')).Study }) },
              { path: 'exams', lazy: async () => ({ Component: (await import('@/features/exams/exams')).Exams }) },
              { path: 'plan', lazy: async () => ({ Component: (await import('@/features/plan/plan')).PlanPage }) },
              { path: 'review', lazy: async () => ({ Component: (await import('@/features/review/review')).Review }) },
              { path: 'review/palace', lazy: async () => ({ Component: (await import('@/features/review/palace')).Palace }) },
              { path: 'studio/:simId?', lazy: async () => ({ Component: (await import('@/features/studio/studio')).Studio }) },
              { path: 'notes/:noteId?', lazy: async () => ({ Component: (await import('@/features/notes/notes')).Notes }) },
              { path: 'mistakes', lazy: async () => ({ Component: (await import('@/features/mistakes/mistakes')).Mistakes }) },
              { path: 'map', lazy: async () => ({ Component: (await import('@/features/library/map-door')).MapDoor }) },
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
              { path: 'ask/:talkId?', lazy: async () => ({ Component: (await import('@/features/ask/ask')).Ask }) },
              { path: 'insights', lazy: async () => ({ Component: (await import('@/features/insights/insights')).InsightsPage }) },
              { path: 'classes', lazy: async () => ({ Component: (await import('@/features/classes/classes')).Classes }) },
              { path: 'classes/:classId', lazy: async () => ({ Component: (await import('@/features/classes/class-page')).ClassPage }) },
              { path: 'classes/:classId/students/:studentId', lazy: async () => ({ Component: (await import('@/features/classes/student')).StudentPage }) },
              { path: 'students', lazy: async () => ({ Component: (await import('@/features/students/students')).Students }) },
              { path: 'students/new', lazy: async () => ({ Component: (await import('@/features/students/new-student')).NewStudent }) },
              { path: 'institute', lazy: async () => ({ Component: (await import('@/features/institute/institute')).Institute }) },
              { path: 'lab', lazy: async () => ({ Component: (await import('@/features/lab/lab')).StyleLab }) },
              {
                path: 'settings', lazy: async () => ({ Component: (await import('@/features/settings/settings')).SettingsPage }),
                children: [
                  { index: true, lazy: async () => ({ Component: (await import('@/features/settings/look')).LookPage }) },
                  { path: 'study', lazy: async () => ({ Component: (await import('@/features/settings/study')).StudySettings }) },
                  { path: 'account', lazy: async () => ({ Component: (await import('@/features/settings/account')).AccountPage }) },
                  { path: 'data', lazy: async () => ({ Component: (await import('@/features/settings/data')).DataPage }) },
                ],
              },
              { path: '*', lazy: async () => ({ Component: (await import('./missing')).default }) },
            ]),
          },
        ],
      },
    ],
  },
]);

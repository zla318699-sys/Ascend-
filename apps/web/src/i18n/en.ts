import type { ar } from './ar.ts';
import type { Shape } from './core.ts';

export const en: Shape<typeof ar> = {
  app: { name: 'ASCEND', tagline: 'A plant on your desk that grows with every concept you master.', skip: 'Skip to content' },
  common: {
    save: 'Save', saved: 'Saved', cancel: 'Cancel', close: 'Close', next: 'Next', back: 'Back', retry: 'Try again',
    delete: 'Delete', edit: 'Edit', add: 'Add', done: 'Done', loading: 'One moment', more: 'More', optional: 'optional',
    offline: 'You are offline. What is saved on this device still works.', online: 'You are back online',
    minutes: { one: '{count} minute', other: '{count} minutes' },
    showPassword: 'Show password', hidePassword: 'Hide password',
  },
  nav: {
    main: 'Main navigation', today: 'Today', study: 'Study', library: 'Library', review: 'Review', exams: 'Exams', plan: 'Plan',
    ask: 'Ask', insights: 'Progress', teach: 'Classes', institute: 'Institute', settings: 'Settings', more: 'More', notifications: 'Notifications',
  },
  update: { ready: 'A newer version of ASCEND is ready.', apply: 'Update now', later: 'Later' },
  errors: {
    offline: 'No connection. Check your internet and try again.', server: 'Something went wrong on our side. Try again shortly.', http_error: 'The request did not finish. Try again.',
    not_found: 'This does not exist or is not available to you.', forbidden: 'Your account is not allowed to do this.', validation: 'Some fields need attention.',
    signed_out: 'Sign in to continue.', session_expired: 'Your session ended. Sign in again.', csrf: 'This page is out of date. Reload and try again.',
    origin: 'The request came from another site, so it was stopped.', slow_down: 'Too many requests. Wait a moment and try again.', too_large: 'The file is larger than allowed.',
    invalid_credentials: 'The email or password is not right.', too_many_attempts: 'Too many attempts. Wait and try again.',
    email_taken: 'This email already has an account. Sign in with it.', wrong_password: 'The current password is not right.', weak_password: 'This password is easy to guess. Choose a harder one.',
    invalid_recovery: 'The email or recovery code is not right.',
    page: 'This page stopped working', pageHint: 'Your study data is saved. Reload the page to continue.', missing: 'There is no page here', missingHint: 'The link changed or was removed.', home: 'Go to today',
  },
  auth: {
    signIn: 'Sign in', signInTitle: 'Welcome to ASCEND', signInHint: 'Sign in and continue from where you stopped.',
    register: 'Create account', registerTitle: 'Open your space', registerHint: 'One minute, then you choose your room.',
    email: 'Email', password: 'Password', name: 'Your name', organization: 'Institute or group name',
    noAccount: 'No account yet?', haveAccount: 'Already have an account?', forgot: 'Forgot your password?',
    passwordHint: 'At least 10 characters. A short sentence is easier to remember and harder to guess.',
    accountType: 'I will use ASCEND as', student: 'A student', studentHint: 'I study and review for myself', teacher: 'A teacher', teacherHint: 'I run classes and assignments', institute: 'An institute', instituteHint: 'I manage teachers and students',
    emailInvalid: 'Write the full email, like name@example.com', required: 'This field is required', short: 'At least 10 characters',
    signOut: 'Sign out', recover: 'Recover your account', recoverHint: 'Enter one of the recovery codes you saved and a new password.', recoveryCode: 'Recovery code', newPassword: 'New password',
    recovered: 'Your password changed. Sign in with it.',
  },
  onboarding: {
    roomTitle: 'Choose your room', roomHint: 'Each room has its own colours, light and plant. You can change it at any time.', room: '{name} room, with {plant}',
    timeTitle: 'Your week', timeHint: 'Tell us the time you can really study, and the plan will fit it.', goal: 'Weekly goal',
    subjectTitle: 'Your first subject', subjectHint: 'Name a subject you study, or start with introductory content from ASCEND to try the full cycle.',
    subjectName: 'Subject name', starter: 'Add the introductory content', starterHint: 'Short lessons written by the ASCEND team in 7 subjects. They do not come from your files, and you can delete them.',
    step: 'Step {current} of {total}', start: 'Start', skip: 'Skip for now', continue: 'Continue',
  },
  today: {
    morning: 'Good morning, {name}', evening: 'Good evening, {name}', emptyTitle: 'Shall we grow the first leaf?', emptyHint: 'Add a subject or a file. Every concept in it becomes a leaf on your plant.', emptyAction: 'Open the library',
  },
  settings: {
    title: 'Settings', look: 'Appearance', room: 'Room', light: 'Light', modeSystem: 'Follow device', modeLight: 'Light', modeDark: 'Dark',
    motion: 'Motion', motionSystem: 'Follow device', motionFull: 'Full', motionNone: 'None', scene: 'Plant', sceneAuto: '3D when the device can', sceneFlat: 'Still drawing',
    language: 'Language', arabic: 'العربية', english: 'English', digits: 'Digits', digitsArab: '٠١٢٣', digitsLatn: '0123',
    account: 'Your account', devices: 'Signed-in devices', thisDevice: 'This device', lastSeen: 'Last used {when}', signOutDevice: 'Sign out this device',
    changePassword: 'Change password', currentPassword: 'Current password', passwordChanged: 'Your password changed and other devices were signed out.',
    recovery: 'Recovery codes', recoveryHint: 'If you forget your password, a code is the only way back in. Keep them off this device.', recoveryCreate: 'Create new codes', recoverySave: 'Each code works once. We will not show them again.',
    install: 'Install ASCEND on your device', installHint: 'Opens without the browser and reviews with you offline.', installed: 'ASCEND is installed on this device.', installManual: 'In the browser menu, choose "Add to Home screen".',
  },
  plant: {
    label: '{subject} plant: {count} concepts, {mastered} mastered', list: 'Concepts as a list', leaf: '{title}: {mastery} mastery', due: 'About to fade',
    empty: 'A seed that has not sprouted yet. Your first concept will be its first leaf.',
  },
};

import { createBrowserRouter } from 'react-router-dom';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { WorkspaceLayout } from '@/app/layouts/WorkspaceLayout';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { HomePage } from '@/pages/HomePage';
import { AuthPage } from '@/pages/AuthPage';
import { CreateNotePage } from '@/features/note-creation/pages/CreateNotePage';
import { SavedNotesPage } from '@/pages/SavedNotesPage';
import { WalletPage } from '@/pages/WalletPage';
import { BillingReturnPage } from '@/pages/BillingReturnPage';
import { StaticInfoPage } from '@/pages/StaticInfoPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ROUTES } from '@/lib/constants/routes';

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: ROUTES.home, element: <HomePage /> },
      { path: ROUTES.auth, element: <AuthPage /> },
      {
        path: ROUTES.terms,
        element: (
          <StaticInfoPage
            eyebrow="Legal placeholder"
            title="Terms of Service"
            sections={[
              {
                heading: 'Using Note You Deserve',
                body: 'Note You Deserve helps you draft and render personal keepsake messages. You remain responsible for the words you approve and share.',
              },
              {
                heading: 'Tokens & billing',
                body: 'Tokens are granted after server-verified Polar payments. Saving an exported note image costs one token; note images are rendered in your browser and saved to your account. Replace this placeholder copy with your finalized legal terms before launch.',
              },
            ]}
          />
        ),
      },
      {
        path: ROUTES.privacy,
        element: (
          <StaticInfoPage
            eyebrow="Legal placeholder"
            title="Privacy Policy"
            sections={[
              {
                heading: 'What we keep',
                body: 'We store only the account profile, generated note metadata, and final image files needed to deliver your workspace. We never log full private note messages unnecessarily.',
              },
              {
                heading: 'Deletion & control',
                body: 'You can delete saved note records from your archive at any time. Replace this placeholder copy with your finalized privacy policy and data-retention timelines before launch.',
              },
            ]}
          />
        ),
      },
      {
        path: ROUTES.contact,
        element: (
          <StaticInfoPage
            eyebrow="Support placeholder"
            title="Contact"
            sections={[
              {
                heading: 'Questions or help with a note',
                body: 'Replace this placeholder with your support email address, response hours, and billing inquiry link prior to production release.',
              },
            ]}
          />
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    element: (
      <ProtectedRoute>
        <WorkspaceLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: ROUTES.create, element: <CreateNotePage /> },
      { path: ROUTES.notes, element: <SavedNotesPage /> },
      { path: ROUTES.wallet, element: <WalletPage /> },
      { path: ROUTES.billingReturn, element: <BillingReturnPage /> },
    ],
  },
]);

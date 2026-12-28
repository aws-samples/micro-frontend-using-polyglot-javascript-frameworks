import 'mdb-react-ui-kit/dist/css/mdb.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import '@aws-amplify/ui-react/styles.css';
import { Authenticator, ThemeProvider, useAuthenticator, type Theme } from '@aws-amplify/ui-react';
import { Amplify } from 'aws-amplify';
import { fetchAuthSession } from 'aws-amplify/auth';
import React, { Suspense, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router';

import Header from './header/header';
import { RemoteBoundary } from './remote-boundary';
import SideNav from './side-nav/side-nav';
import TeamLegend from './team-legend/team-legend';
import { SignInPage } from './sign-in/sign-in-page';

Amplify.configure({
  Auth: { Cognito: { userPoolId: COGNITO_USER_POOL_ID, userPoolClientId: COGNITO_CLIENT_ID, loginWith: { email: true } } }
});

// Amplify's sign-in screens in the store's blue instead of its default teal
const storeTheme: Theme = {
  name: 'micro-frontend-store',
  tokens: {
    colors: {
      primary: {
        10: { value: '#e7eefa' },
        20: { value: '#cfdcf4' },
        40: { value: '#9cb8e8' },
        60: { value: '#6a94dc' },
        80: { value: '#3b71ca' },
        90: { value: '#2d5aa3' },
        100: { value: '#1f3f73' }
      }
    }
  }
};

// Called per request so Amplify refreshes an expired id token
const getAuthToken = async (): Promise<string> => {
  const { tokens } = await fetchAuthSession();
  if (!tokens?.idToken) {
    throw new Error('No Cognito id token: the user is not signed in');
  }
  return tokens.idToken.toString();
};

// Each team's app owns everything under its path; this container owns sign-in, navigation and the routes
const CatalogApp = React.lazy(() => import('reactCatalogApp/CatalogApp').then((remote) => ({ default: remote.CatalogApp })));
const OrdersApp = React.lazy(() => import('./orders-app'));
const OrderWidget = React.lazy(() => import('./order-widget'));

// The Catalog leaves a slot in each product card; the container fills it with the Orders team's widget
const renderOrder = (productId: string) => (
  <RemoteBoundary name="Ordering">
    <Suspense fallback={null}><OrderWidget productId={productId} getAuthToken={getAuthToken} /></Suspense>
  </RemoteBoundary>
);

type Team = { name: string; owner: string; className: string };
const CATALOG_TEAM: Team = { name: 'Catalog', owner: 'Catalog team · React', className: 'team-catalog' };
const ORDERS_TEAM: Team = { name: 'Orders', owner: 'Orders team · Angular', className: 'team-orders' };

// Keyed by name: both routes render this at the same place, and without a key React would reuse one
// boundary, so a failed Catalog would also show Orders as unavailable
function Remote({ team, children }: { team: Team; children: React.ReactNode }) {
  return (
    <div className={`team-boundary ${team.className}`} data-team={team.owner}>
      <RemoteBoundary key={team.name} name={team.name}>
        <Suspense fallback={<p className="text-muted">Loading...</p>}>{children}</Suspense>
      </RemoteBoundary>
    </div>
  );
}

function Store() {
  const { authStatus, user, signOut } = useAuthenticator((context) => [context.authStatus, context.user]);
  const [showTeams, setShowTeams] = useState(false);

  // Renders nothing while Amplify reads a stored session, so a signed-in user never sees the sign-in page flash
  if (authStatus === 'configuring') {
    return null;
  }
  if (authStatus !== 'authenticated') {
    return <SignInPage />;
  }
  return (
    <div className={showTeams ? 'show-teams' : undefined}>
      <Header signOut={signOut} email={user?.signInDetails?.loginId} />
      <div className="shell-body">
        <SideNav showTeams={showTeams} onToggleTeams={() => setShowTeams((on) => !on)} />
        <main className="shell-page">
          <Routes>
            <Route path="/catalog/*" element={<Remote team={CATALOG_TEAM}><CatalogApp getAuthToken={getAuthToken} renderOrder={renderOrder} /></Remote>} />
            <Route path="/orders/*" element={<Remote team={ORDERS_TEAM}><OrdersApp getAuthToken={getAuthToken} /></Remote>} />
            <Route path="*" element={<Navigate to="/catalog" replace />} />
          </Routes>
        </main>
      </div>
      <TeamLegend />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider theme={storeTheme}>
      <Authenticator.Provider>
        <Store />
      </Authenticator.Provider>
    </ThemeProvider>
  );
}

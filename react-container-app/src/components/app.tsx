import {
  AmplifyProvider,
  Authenticator,
  withAuthenticator
} from '@aws-amplify/ui-react';
import { Amplify, Auth } from 'aws-amplify';
import React, { Suspense } from 'react';

// Importing Components
import awsconfig from './../aws-exports';
import Container from './container/index';
import Footer from './footer/footer';
import Header from './header/header';

Amplify.configure(awsconfig);

// Called per request so Amplify refreshes an expired id token
const getAuthToken = async (): Promise<string> => {
  const session = await Auth.currentSession();
  return session.getIdToken().getJwtToken();
};

class App extends React.Component {
  render() {
    return (
      <AmplifyProvider>
        <Authenticator>
          {({ signOut, user }) => (
            <div>
              {user && (
                <><Header signOut={signOut} user={user} />
                  <Suspense fallback={<div>loading...</div>}>
                    <Container user={user} getAuthToken={getAuthToken} />
                  </Suspense>
                  <Footer/>
                </>
              )}
            </div>
          )}
        </Authenticator>
      </AmplifyProvider>
    );
  }
}

export default withAuthenticator(App);


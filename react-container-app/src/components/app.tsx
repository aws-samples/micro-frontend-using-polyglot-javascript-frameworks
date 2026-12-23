import {
  Authenticator,
  ThemeProvider,
  withAuthenticator
} from '@aws-amplify/ui-react';
import { Amplify } from 'aws-amplify';
import { fetchAuthSession } from 'aws-amplify/auth';
import React, { Suspense } from 'react';

// Importing Components
import awsconfig from './../aws-exports';
import Container from './container/index';
import Footer from './footer/footer';
import Header from './header/header';

Amplify.configure(awsconfig);

// Called per request so Amplify refreshes an expired id token
const getAuthToken = async (): Promise<string> => {
  const { tokens } = await fetchAuthSession();
  if (!tokens?.idToken) {
    throw new Error('No Cognito id token: the user is not signed in');
  }
  return tokens.idToken.toString();
};

class App extends React.Component {
  render() {
    return (
      <ThemeProvider>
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
      </ThemeProvider>
    );
  }
}

export default withAuthenticator(App);


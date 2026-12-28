import { Authenticator, useAuthenticator } from '@aws-amplify/ui-react';
import './sign-in-page.css';

// Amplify still runs every step (sign-in, create account, codes, password reset); these slots replace
// its tab strip with a heading and links, so the form reads as one page
const components = {
  SignIn: {
    Header: () => <FormHeading title="Sign in" subtitle="Sign in with your email and password." />,
    Footer: function SignInLinks() {
      const { toForgotPassword, toSignUp } = useAuthenticator();
      return (
        <div className="signin-links">
          <button type="button" onClick={toForgotPassword}>Forgot your password?</button>
          <button type="button" onClick={toSignUp}>Create account</button>
        </div>
      );
    }
  },
  ConfirmSignUp: {
    Header: () => <FormHeading title="Confirm your email" subtitle="Enter the code we sent to your email." />
  },
  ForgotPassword: {
    Header: () => <FormHeading title="Reset password" subtitle="We send a code to your email." />
  },
  ConfirmResetPassword: {
    Header: () => <FormHeading title="Choose a new password" subtitle="Enter the code we sent and your new password." />
  },
  SignUp: {
    Header: () => <FormHeading title="Create account" subtitle="Use your email; we send a code to confirm it." />,
    Footer: function SignUpLinks() {
      const { toSignIn } = useAuthenticator();
      return (
        <div className="signin-links">
          <span>Already have an account?</span>
          <button type="button" onClick={toSignIn}>Sign in</button>
        </div>
      );
    }
  }
};

function FormHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="signin-heading">
      <h1>{title}</h1>
      <p>{subtitle}</p>
    </div>
  );
}

export function SignInPage() {
  return (
    <div className="signin-page">
      <section className="signin-intro">
        <div className="signin-brand"><i className="fas fa-store" aria-hidden="true" />Micro-Frontend Store</div>
        <div className="signin-story">
          <h2>One store, two teams, two frameworks</h2>
          <p>Each part of this site is built and deployed by its own team. The container signs you in once and loads the right app for each page.</p>
          <ul>
            <li className="signin-team-catalog">
              <span aria-hidden="true"><i className="fas fa-tags" /></span>
              <div><b>Catalog · React</b>Products and prices, from the Catalog API</div>
            </li>
            <li className="signin-team-orders">
              <span aria-hidden="true"><i className="fas fa-receipt" /></span>
              <div><b>Orders · Angular</b>Placing orders and order history, from the Orders API</div>
            </li>
          </ul>
        </div>
      </section>
      <section className="signin-form">
        <Authenticator components={components} />
      </section>
    </div>
  );
}

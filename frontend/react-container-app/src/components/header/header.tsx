import type { UseAuthenticator } from '@aws-amplify/ui-react';
import './header.css';

export type HeaderProps = { signOut?: UseAuthenticator['signOut']; email?: string };

export default function Header({ signOut, email }: HeaderProps) {
  return (
    <header className="shell-header team-boundary team-shell" data-team="Container · React">
      <span className="shell-brand"><i className="fas fa-store" aria-hidden="true" /><span className="shell-brand-name">Micro-Frontend Store</span></span>
      <div className="shell-user">
        <span className="shell-email">{email}</span>
        <button type="button" className="btn btn-sm shell-sign-out" onClick={() => signOut?.()}>Sign out</button>
      </div>
    </header>
  );
}

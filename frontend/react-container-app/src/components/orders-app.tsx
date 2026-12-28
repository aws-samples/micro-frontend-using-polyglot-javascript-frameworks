import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { mount } from 'angularOrdersApp/OrdersApp';

// Angular renders into this element; leaving /orders or signing out runs the returned unmount
export default function OrdersApp({ getAuthToken }: { getAuthToken: () => Promise<string> }) {
  const host = useRef<HTMLDivElement>(null);
  const { pathname, search } = useLocation();

  useEffect(() => mount(host.current as HTMLDivElement, { getAuthToken }), [getAuthToken]);

  // React Router changes the URL with pushState, which Angular's router does not see; a popstate makes it follow
  useEffect(() => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
  }, [pathname, search]);

  return <div ref={host} />;
}

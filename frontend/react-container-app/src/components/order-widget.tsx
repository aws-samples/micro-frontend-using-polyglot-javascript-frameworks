import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { mount } from 'angularOrdersApp/OrderWidget';

type OrderWidgetProps = { productId: string; getAuthToken: () => Promise<string> };

// The Orders team's Angular widget inside a Catalog card; Angular renders into host until the card unmounts
export default function OrderWidget({ productId, getAuthToken }: OrderWidgetProps) {
  const host = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  // A ref, so a new navigate identity does not remount the widget and lose its confirmation
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  useEffect(
    () => mount(host.current as HTMLDivElement, { productId, getAuthToken, viewOrders: () => void navigateRef.current('/orders/history') }),
    [productId, getAuthToken]
  );

  return <div ref={host} className="team-boundary team-orders team-widget" data-team="Orders team · Angular" />;
}

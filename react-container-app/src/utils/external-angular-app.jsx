import { useEffect, useRef } from "react";
import { mount } from "angularChartsApp/angularChartsApp";

const AngularChartsAppModule = ({ getAuthToken }) => {
  const ref = useRef(null);
  useEffect(() => {
    // Passing the Cognito id token getter; the returned unmount tears Angular down on sign-out
    return mount(ref.current, { getAuthToken });
  }, [getAuthToken]);
  return <div ref={ref}></div>;
};

export default AngularChartsAppModule;

import { useEffect, useRef } from "react";
import { mount } from "angularChartsApp/angularChartsApp";

const AngularChartsAppModule = ({ getAuthToken }) => {
  const ref = useRef(null);
  useEffect(()=> {
    // Passing the Cognito id token getter to the Angular app
    mount({ getAuthToken });
  }, []);   
  return <app-root></app-root>;
};

export default AngularChartsAppModule;
import React from 'react';
import ReactDOM from 'react-dom/client';
import 'mdb-react-ui-kit/dist/css/mdb.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { ChartData } from './components/ChartData';
import reportWebVitals from './reportWebVitals';

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

// Standalone run has no Cognito session; the container app supplies the real token getter.
const noAuthToken = () => Promise.reject(new Error('No Cognito id token: react-charts-data-app was started standalone, run it through react-container-app'));

root.render(
  <React.StrictMode>
    <ChartData getAuthToken={noAuthToken}/>
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();

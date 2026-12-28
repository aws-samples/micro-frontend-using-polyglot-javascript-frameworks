import 'mdb-react-ui-kit/dist/css/mdb.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';

import { CatalogApp } from './components/CatalogApp';

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

// Standalone run has no Cognito session; the container app supplies the real token getter.
const noAuthToken = () => Promise.reject(new Error('No Cognito id token: react-catalog-app was started standalone, run it through react-container-app'));

root.render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/catalog/*" element={<CatalogApp getAuthToken={noAuthToken} />} />
        <Route path="*" element={<Navigate to="/catalog" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);

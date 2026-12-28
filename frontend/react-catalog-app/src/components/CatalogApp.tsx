import { Route, Routes } from 'react-router';

import { GetAuthToken, RenderOrder } from '../catalog-api';
import './catalog.css';
import { ProductList } from './ProductList';
import { ProductPage } from './ProductPage';

export type CatalogAppProps = { getAuthToken: GetAuthToken; renderOrder?: RenderOrder };

// Rendered by the container under /catalog/*, so these routes are relative to it
export function CatalogApp({ getAuthToken, renderOrder }: CatalogAppProps) {
  return (
    <>
      <div className="catalog-head">
        <h1>Catalog</h1>
        <span className="catalog-owner">Catalog team · React</span>
      </div>
      <Routes>
        <Route index element={<ProductList getAuthToken={getAuthToken} renderOrder={renderOrder} />} />
        <Route path=":productId" element={<ProductPage getAuthToken={getAuthToken} renderOrder={renderOrder} />} />
      </Routes>
    </>
  );
}

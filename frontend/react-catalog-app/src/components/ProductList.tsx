import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import { formatPrice, getProducts, GetAuthToken, Product, RenderOrder } from '../catalog-api';

export function ProductList({ getAuthToken, renderOrder }: { getAuthToken: GetAuthToken; renderOrder?: RenderOrder }) {
  const [products, setProducts] = useState<Product[]>();
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getProducts(getAuthToken).then(
      (loaded) => {
        if (active) {
          setProducts(loaded);
        }
      },
      (err) => {
        console.error('Failed to load products', err);
        if (active) {
          setError('Could not load the catalog. Reload the page to try again.');
        }
      }
    );
    return () => {
      active = false;
    };
  }, [getAuthToken]);

  if (error) {
    return <p className="text-danger" role="alert">{error}</p>;
  }
  if (!products) {
    return <p className="text-muted">Loading catalog...</p>;
  }
  return (
    <div className="catalog-grid">
      {products.map((product) => (
        <article key={product.productId} className="catalog-card">
          <div className="catalog-art" aria-hidden="true"><i className={`fas fa-${product.icon}`} /></div>
          <div className="catalog-body">
            <h2><Link to={product.productId}>{product.name}</Link></h2>
            <p>{product.description}</p>
          </div>
          <div className="catalog-foot">
            <span className="catalog-price">{formatPrice(product.price)}</span>
            {renderOrder?.(product.productId)}
          </div>
        </article>
      ))}
    </div>
  );
}

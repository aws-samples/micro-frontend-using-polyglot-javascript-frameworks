import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';

import { formatPrice, getProduct, GetAuthToken, NotFoundError, Product, RenderOrder } from '../catalog-api';

export function ProductPage({ getAuthToken, renderOrder }: { getAuthToken: GetAuthToken; renderOrder?: RenderOrder }) {
  const { productId = '' } = useParams();
  const [product, setProduct] = useState<Product>();
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getProduct(productId, getAuthToken).then(
      (loaded) => {
        if (active) {
          setProduct(loaded);
        }
      },
      (err) => {
        console.error('Failed to load the product', err);
        if (active) {
          setError(err instanceof NotFoundError ? 'Product not found.' : 'Could not load the product. Reload the page to try again.');
        }
      }
    );
    return () => {
      active = false;
    };
  }, [productId, getAuthToken]);

  return (
    <>
      <Link to=".." className="catalog-back"><i className="fas fa-arrow-left" aria-hidden="true" /> Back to catalog</Link>
      {error && <p className="text-danger" role="alert">{error}</p>}
      {!error && !product && <p className="text-muted">Loading product...</p>}
      {product && (
        <article className="catalog-card catalog-detail">
          <div className="catalog-art" aria-hidden="true"><i className={`fas fa-${product.icon}`} /></div>
          <div className="catalog-body">
            <h2>{product.name}</h2>
            <p>{product.description}</p>
            <div className="catalog-foot">
              <span className="catalog-price">{formatPrice(product.price)}</span>
              {renderOrder?.(product.productId)}
            </div>
          </div>
        </article>
      )}
    </>
  );
}

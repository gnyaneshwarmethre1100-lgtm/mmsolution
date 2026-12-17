import { useState, useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Heart } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCart, useWishes } from '../store/cart';
import { useCatalog } from '../lib/products';
import { IN_STOCK_BOTTLE_SIZES } from '../types';
import { QuickView } from '../components/Storefront';
import { useStore } from '../store/useStore';
export default function Catalog({ embedded = false }: { embedded?: boolean }) {
  const { pathname } = useLocation(),
    { id } = useParams();
  const { products, stock } = useCatalog();
  const { toggle, sizes } = useWishes();
  const change = useCart((s) => s.change);
  const en = useStore((s) => s.language) === 'en';
  const [search, setSearch] = useState(''),
    [category, setCategory] = useState(''),
    [max, setMax] = useState(''),
    [sort, setSort] = useState('small');
  const categories = Array.from(
    new Set(IN_STOCK_BOTTLE_SIZES.map((s) => products[s]?.category || 'Bottled water')),
  );
  const heading =
    (
      {
        '/wishlist': 'Wishlist',
        '/new': 'New arrivals',
        '/best': 'Best sellers',
        '/categories': 'Categories',
        '/search': 'Search',
        '/compare': 'Compare sizes',
      } as Record<string, string>
    )[pathname] || (id ? 'Product details' : en ? 'Our collection' : 'ನಮ್ಮ ಸಂಗ್ರಹ');
  const results = IN_STOCK_BOTTLE_SIZES.filter((s) => {
    const product = products[s];
    return (
      (!id || s === id) &&
      (!category || category === (product?.category || 'Bottled water')) &&
      (!max || Number(max) >= 99.99) &&
      (pathname != '/wishlist' || sizes.includes(s)) &&
      (pathname != '/new' || product?.newArrival) &&
      (pathname != '/best' || product?.bestSeller) &&
      ('MM Solution water ' + s + ' ' + (product?.name || '') + ' ' + (product?.description || ''))
        .toLowerCase()
        .includes(search.toLowerCase().replace(/(\d)\s+(ml|l)/g, '$1$2'))
    );
  });
  if (sort === 'large') results.reverse();
  useEffect(() => {
    const item = results[0];
    if (!id || !item) return;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: (products[item]?.name || 'MM Solution') + ' ' + item + ' · 12 bottles',
      image: products[item]?.image,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: '99.99',
        availability: 'https://schema.org/' + (stock[item] === false ? 'OutOfStock' : 'InStock'),
      },
    });
    document.head.appendChild(script);
    return () => script.remove();
  }, [id, products, stock]);
  return (
    <section id="collection" className="shop scroll-mt-20">
      {embedded ? (
        <div className="section-heading">
          <h2>{heading}</h2>
          <Link to="/compare">{en ? 'Compare sizes' : 'ಹೋಲಿಸಿ'} <ArrowRight size={18}/></Link>
        </div>
      ) : <h1>{heading}</h1>}
      {!embedded && !id && (
        <div className="shop-tools">
          <input
            aria-label="Search products"
            placeholder="Search by product or size"
            autoFocus={pathname === '/search'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            aria-label="Maximum price"
            placeholder="Max ₹ per box"
            value={max}
            onChange={(e) => setMax(e.target.value)}
          />
          <select aria-label="Sort by size" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="small">Smallest first</option>
            <option value="large">Largest first</option>
          </select>
          <Link to="/compare">Compare sizes</Link>
        </div>
      )}
      <div className="shop-grid mt-7">
        {results.map((size) => {
          const p = products[size],
            saved = sizes.includes(size);
          return (
            <motion.article
              key={size}
              initial={false}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
            >
              <Link className="product-photo" to={'/product/' + size}>
                {p?.image ? (
                  <img loading="lazy" src={p.image} alt={size + ' MM Solution water'} />
                ) : (
                  <img loading="lazy" className={'concept size-' + size} src="/sizes.webp"
                    alt={size + ' MM Solution concept'} />
                )}
                <small>{p?.image ? p.category || 'Bottled water' : en ? 'Concept' : 'ಮಾದರಿ'}</small>
              </Link>
              <div className="flex justify-between items-center mt-3">
                <h3>
                  <Link to={'/product/' + size}>
                    {p?.name || 'MM Solution'} · {size}
                  </Link>
                </h3>
                <button
                  aria-label={'Wishlist ' + size}
                  aria-pressed={saved}
                  onClick={() => toggle(size)}
                >
                  <Heart fill={saved ? '#0055dc' : 'none'} />
                </button>
              </div>
              <p>
                {p?.description ||
                  (en ? 'Packaged drinking water with a custom label.' : 'ಕಸ್ಟಮ್ ಲೇಬಲ್‌ನ ಕುಡಿಯುವ ನೀರು.')}
              </p>
              <p>
                PET · {size === '1L' ? 12 : 6} L per box ·{' '}
                {stock[size] === false
                  ? 'Sold out'
                  : p?.stock != null
                    ? p.stock + ' boxes available'
                    : 'Available to order'}
              </p>
              {!!p?.ratings && <p>
                { '★ ' + (p.stars / p.ratings).toFixed(1) + ' (' + p.ratings + ' verified ratings)'
                }
              </p>}
              <b>₹99.99 / 12 {en ? 'bottles' : 'ಬಾಟಲಿಗಳು'}</b>
              <div className="shop-tools">
                <button
                  className="water-button"
                  disabled={stock[size] === false}
                  onClick={() => {
                    change(size, 1);
                    toast.success(size + ' added to cart');
                  }}
                >
                  {en ? 'Add to cart' : 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ'}
                </button>
                <QuickView initial={size} />
                {stock[size] !== false && (
                  <Link to="/cart" onClick={() => change(size, 1)}>
                    {en ? 'Buy now' : 'ಈಗ ಖರೀದಿಸಿ'}
                  </Link>
                )}
              </div>
            </motion.article>
          );
        })}
      </div>
      {!results.length && (
        <p>
          No matching products.{' '}
          <Link className="underline" to="/shop">
            Browse the collection
          </Link>
        </p>
      )}
    </section>
  );
}

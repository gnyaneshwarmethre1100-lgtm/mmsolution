import { Link, useNavigate } from 'react-router-dom';
import { cartLines, useCart } from '../store/cart';
import { useStore } from '../store/useStore';
import { formatINR } from '../lib/statementPricing';
import { useProducts } from '../lib/products';
import { Trash2 } from 'lucide-react';
export default function Cart() {
  const { cart, change, remove } = useCart(),
    { user, language } = useStore();
  const lines = cartLines(cart),
    stock = useProducts(),
    navigate = useNavigate();
  const en = language === 'en';
  return (
    <section className="basket max-w-3xl mx-auto px-5 py-14 space-y-6">
      <h1 className="text-4xl font-bold">{en ? 'Your cart' : 'ನಿಮ್ಮ ಕಾರ್ಟ್'}</h1>
      {!lines.length ? (
        <p>{en ? 'Your cart is empty.' : 'ಕಾರ್ಟ್ ಖಾಲಿಯಾಗಿದೆ.'}</p>
      ) : (
        <>
          <p>
            {en
              ? 'Each size has its own label, delivery details and checkout.'
              : 'ಪ್ರತಿ ಗಾತ್ರಕ್ಕೂ ಪ್ರತ್ಯೇಕ ಲೇಬಲ್ ಮತ್ತು ಆರ್ಡರ್.'}
          </p>
          {lines.map(({ size, boxes, amount }) => (
            <article
              key={size}
              className="bg-white rounded-3xl flex flex-wrap items-center justify-between gap-5 p-6"
            >
              <div>
                <b>
                  {size} · {formatINR(amount)}
                </b>
                <p>
                  {boxes} × 12 {en ? 'bottles' : 'ಬಾಟಲಿಗಳು'}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <button
                  className="p-2"
                  aria-label="Decrease boxes"
                  disabled={boxes === 1}
                  onClick={() => change(size, -1)}
                >
                  −
                </button>
                {boxes}
                <button className="p-2" aria-label="Increase boxes" onClick={() => change(size, 1)}>
                  +
                </button>
                <button aria-label="Remove" onClick={() => remove(size)}>
                  <Trash2 size={18} />
                </button>
              </div>
              <button
                className="water-button"
                disabled={stock[size] === false}
                onClick={() =>
                  user
                    ? navigate('/order', { state: { orderData: { size, boxes, cartSize: size } } })
                    : navigate('/auth?next=cart')
                }
              >
                {stock[size] === false ? 'Sold out' : en ? 'Customize & checkout' : 'ಮುಂದುವರಿಸಿ'}
              </button>
            </article>
          ))}
          <p className="text-right text-xl font-bold">
            {en ? 'Total' : 'ಒಟ್ಟು'} {formatINR(lines.reduce((n, l) => n + l.amount, 0))}
          </p>
        </>
      )}
      <Link className="water-outline w-fit" to="/shop">
        {en ? 'Continue shopping' : 'ಮುಖಪುಟ'}
      </Link>
    </section>
  );
}

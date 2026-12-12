import { useState } from 'react';
import { collection, doc, onSnapshot, orderBy, query, limit, runTransaction } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { useEffect } from 'react';
import { db, storage } from '../lib/firebase';
import { useCatalog } from '../lib/products';
import { IN_STOCK_BOTTLE_SIZES, Order } from '../types';
import toast from 'react-hot-toast';

export function ProductManager({ orders, onRepair }: { orders: Order[]; onRepair: () => void }) {
  const { products } = useCatalog();
  const [saving, setSaving] = useState(false);
  const [messages, setMessages] = useState<{ id: string; email: string; message: string }[]>([]);
  useEffect(
    () =>
      onSnapshot(query(collection(db, 'contact_messages'), orderBy('at', 'desc'), limit(25)), (s) =>
        setMessages(s.docs.map((d) => ({ id: d.id, email: d.get('email'), message: d.get('message') }))),
      ),
    [],
  );
  return (
    <section className="shop space-y-6">
      <h2>Product availability</h2>
      <p>
        {orders.length} orders · {new Set(orders.map((o) => o.user_id).filter(Boolean)).size} ordering
        customers · ₹
        {orders
          .filter((o) => o.status === 'Delivered')
          .reduce((n, o) => n + Number(o.total_amount), 0)
          .toFixed(2)}{' '}
        delivered value
      </p>
      <div className="shop-grid">
        {IN_STOCK_BOTTLE_SIZES.map((size) => {
          const p = products[size];
          return (
            <form
              className="grid gap-3"
              key={size + JSON.stringify(p)}
              onSubmit={async (e) => {
                e.preventDefault();
                setSaving(true);
                const data = new FormData(e.currentTarget);
                try {
                  const fields: Record<string, unknown> = {
                    name: data.get('name'),
                    category: data.get('category'),
                    description: data.get('description'),
                    available: data.has('available'),
                    bestSeller: data.has('bestSeller'),
                    newArrival: data.has('newArrival'),
                  };
                  if (data.get('stock') !== '') fields.stock = Number(data.get('stock'));
                  const image = data.get('image') as File;
                  if (image?.size) {
                    if (
                      !['image/webp', 'image/jpeg', 'image/png'].includes(image.type) ||
                      image.size >= 5 * 1024 * 1024
                    )
                      throw Error('Choose a JPG, PNG or WebP below 5 MB.');
                    const bitmap = await createImageBitmap(image);
                    bitmap.close();
                    const location = ref(storage, 'catalog/' + crypto.randomUUID());
                    await uploadBytes(location, image);
                    fields.image = await getDownloadURL(location);
                  }
                  await runTransaction(db, async (tx) => {
                    const product = doc(db, 'products', size);
                    const current = await tx.get(product);
                    if (current.get('stock') !== p?.stock)
                      throw Error('Stock changed. Review the latest quantity.');
                    tx.set(product, fields, { merge: true });
                  });
                  toast.success('Product saved');
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : 'Save failed');
                } finally {
                  setSaving(false);
                }
              }}
            >
              <strong>
                {size} ·{' '}
                {orders
                  .flatMap((o) => o.items || [])
                  .filter((i) => i.bottle_size === size)
                  .reduce((sum, i) => sum + (i.boxes || 0), 0)}{' '}
                boxes ordered
              </strong>
              {p?.stock != null && p.stock < 5 && <b className="text-orange-700">Low stock</b>}
              <input name="name" aria-label="Name" required defaultValue={p?.name || 'MM Solution'} />
              <input
                name="category"
                aria-label="Category"
                required
                defaultValue={p?.category || 'Bottled water'}
              />
              <textarea
                name="description"
                aria-label="Description"
                defaultValue={p?.description}
                placeholder="Description"
              />
              <label>
                Stock in boxes{' '}
                <input
                  name="stock"
                  type="number"
                  min="0"
                  required={p?.stock != null}
                  defaultValue={p?.stock}
                />
              </label>
              <label>
                Product photo <input name="image" type="file" accept="image/png,image/jpeg,image/webp" />
              </label>
              <label>
                <input name="available" type="checkbox" defaultChecked={p?.available !== false} />{' '}
                Available
              </label>
              <label>
                <input name="newArrival" type="checkbox" defaultChecked={p?.newArrival} /> New arrival
              </label>
              <label>
                <input name="bestSeller" type="checkbox" defaultChecked={p?.bestSeller} /> Best seller
              </label>
              <button disabled={saving} className="water-button">
                Save {size}
              </button>
            </form>
          );
        })}
      </div>
      <h3>Recent support messages</h3>
      {messages.map((m) => (
        <article key={m.id}>
          <b>{m.email}</b>
          <p>{m.message}</p>
        </article>
      ))}
      <button onClick={onRepair}>System maintenance</button>
    </section>
  );
}

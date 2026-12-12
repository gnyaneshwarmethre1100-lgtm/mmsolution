import { Link, useLocation } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { db } from '../lib/firebase';
import { doc, setDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';

const sections: Record<string, string[]> = {
  '/about': [
    'About MM Solution',
    'We supply custom-labelled packaged drinking water to restaurants, hotels and events in Karnataka. Choose a size and send your branding details to our design team.',
  ],
  '/faq': [
    'Frequently asked questions',
    'How many bottles are in a box? Each box contains 12 bottles of one size.',
    'How do I approve a label? Contact the design desk to discuss your artwork before printing.',
    'How do I track my order? Sign in and open My Orders to see the current status.',
  ],
  '/privacy': [
    'Privacy information',
    'Google sign-in verifies your account. We use your email, phone number, business details and address to manage orders and delivery. Firebase stores account and order information. Your browser also stores cart, wishlist and order information.',
    'Contact MM Solution with questions or requests about your information.',
  ],
  '/terms': [
    'Ordering terms',
    'Review the quantity, label and delivery address before placing a cash-on-delivery order. Contact our team to confirm the delivery schedule and final artwork.',
  ],
  '/returns': [
    'Returns and refunds',
    'Contact the team with your order number and details of any problem, including damage or printing issues. Ask about eligibility and timelines before ordering custom labels.',
  ],
};
export default function Information() {
  const { pathname } = useLocation();
  const { user } = useStore();
  if (pathname === '/account' && user)
    return (
      <section className="shop">
        <h1>My account</h1>
        <p className="my-4">{user.email}</p>
        <Link to="/my-orders" className="underline">
          Track my orders
        </Link>
        <form
          key={user.name + user.phone}
          className="grid gap-3 max-w-lg mt-6"
          onSubmit={async (e) => {
            e.preventDefault();
            const fields = Object.fromEntries(new FormData(e.currentTarget));
            try {
              await setDoc(
                doc(db, 'users', user.id),
                {
                  ...fields,
                  id: user.id,
                  email: user.email,
                  role: 'customer',
                  created_at: user.created_at,
                },
                { merge: true },
              );
              useStore.setState({ user: { ...user, ...fields } });
              toast.success('Profile updated');
            } catch {
              toast.error('Could not save profile');
            }
          }}
        >
          {(['name', 'phone', 'address_line', 'pincode'] as const).map((key) => (
            <label key={key} className="grid gap-1 capitalize">
              {key.replace('_', ' ')}
              <input name={key} maxLength={250} required={key === 'name'} defaultValue={user[key]} />
            </label>
          ))}
          <button className="water-button">Save profile</button>
        </form>
      </section>
    );
  const [title, ...content] = sections[pathname] || sections['/about'];
  return (
    <section className="shop">
      <h1>{title}</h1>
      {content.map((p) => (
        <p className="my-6 max-w-2xl leading-8" key={p}>
          {p}
        </p>
      ))}
      <Link to="/contact" className="underline">
        Contact us
      </Link>
    </section>
  );
}

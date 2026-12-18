import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { FormEvent, SyntheticEvent } from 'react';
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Check, Leaf, Menu, Minus, Plus,
  Search, ShieldCheck, ShoppingBag, Trash2, Truck, X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api' });
type Product = { _id: string; name: string; description: string; price: number; image: string; category: string; stock: number };
type Item = { product: Product; quantity: number };
type Cart = { items: Item[]; add: (p: Product, q?: number) => void; quantity: (id: string, n: number) => void; remove: (id: string) => void; count: number; total: number };
const CartContext = createContext<Cart | null>(null);
const useCart = () => {
  const value = useContext(CartContext);
  if (!value) throw Error('Cart unavailable');
  return value;
};
const money = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n / 100);
const fallback = '/images/Minimal%20Desk%20Lamp.jpg';
const localProductImages: Record<string, string> = {
  'Everyday Ceramic Mug': '/images/Everyday%20Ceramic%20Mug.png',
  'Linen Cushion Cover': '/images/Linen%20Cushion%20Cover.png',
  'Minimal Desk Lamp': '/images/Minimal%20Desk%20Lamp.jpg',
  'Canvas Market Tote': '/images/Canvas%20Market%20Tote.jpg',
  'Leather Card Holder': '/images/Leather%20Card%20Holder.png',
  'Wool Blend Scarf': '/images/Wool%20Blend%20Scarf.jpg',
  'Pour Over Coffee Set': '/images/Pour%20Over%20Coffee%20Set.jpg',
  'Acacia Serving Board': '/images/Acacia%20Serving%20Board.jpg',
  'Insulated Bottle': '/images/Insulated%20Bottle.jpg',
  'Botanical Hand Wash': '/images/Botanical%20Hand%20Wash.jpg',
  'Soy Candle': '/images/Soy%20Candle.jpg',
  'Daily Journal': '/images/Daily%20Journal.jpg',
};
function productImage(product: { name: string; image?: string }) {
  return localProductImages[product.name] || product.image || fallback;
}
function imageFallback(event: SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = fallback;
}
function checkoutKey(items: Item[]): string {
  const basket = JSON.stringify(items.map(({ product, quantity }) => [product._id, quantity]));
  try {
    const saved = JSON.parse(sessionStorage.getItem('ff-checkout-idempotency') || 'null');
    if (saved?.basket === basket && typeof saved.key === 'string') return saved.key;
    const key = crypto.randomUUID();
    sessionStorage.setItem('ff-checkout-idempotency', JSON.stringify({ basket, key }));
    return key;
  } catch {
    return crypto.randomUUID();
  }
}

function Shell({ children }: { children: React.ReactNode }) {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  return <>
    <div className="announcement">COMPLIMENTARY DELIVERY ON ORDERS OVER ₹2,000 <span>·</span> THOUGHTFULLY CHOSEN, MADE TO LAST</div>
    <header className="site-header">
      <button className="icon-btn mobile-menu" onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Menu'}>{open ? <X/> : <Menu/>}</button>
      <nav className={open ? 'site-nav opened' : 'site-nav'} aria-label="Main navigation">
        <Link to="/" onClick={() => setOpen(false)}>Shop all</Link>
        <a href="/#collections" onClick={() => setOpen(false)}>Collections</a>
        <a href="/#story" onClick={() => setOpen(false)}>Our story</a>
        <a href="/#contact" onClick={() => setOpen(false)}>Contact</a>
      </nav>
      <Link to="/" className="brand" aria-label="STILLFORM home">STILLFORM<span>Thoughtfully chosen. Made for everyday.</span></Link>
      <Link to="/cart" className="bag-link" aria-label={`Shopping bag, ${count} items`}><ShoppingBag size={19}/><span>Bag</span><b>{count}</b></Link>
    </header>
    {children}
    <footer className="site-footer" id="story">
      <div className="footer-main"><div><div className="footer-brand">STILLFORM</div><p>Thoughtfully chosen.<br/>Made for everyday.</p></div><div className="footer-links"><a href="/#collection">Shop the collection</a><a href="/#story">Our story</a><a href="/#collections">Explore collections</a></div><div className="footer-contact" id="contact"><span>CONTACT</span><b>B Umesh</b><a href="mailto:umesh.b.736666@gmail.com">umesh.b.736666@gmail.com</a><a href="tel:+919108517366">+91 91085 17366</a><a href="https://www.linkedin.com/in/b-umesh-b0588a343" target="_blank" rel="noreferrer">LinkedIn</a><a href="https://www.instagram.com/_t_r_e_x__/" target="_blank" rel="noreferrer">Instagram</a></div><div className="footer-note">Objects for a more considered everyday.<br/>Chosen with care, kept for a long time.</div></div>
      <div className="footer-end"><span>© 2026 STILLFORM</span><span>Designed for daily rituals.</span></div>
    </footer>
  </>;
}

function App() {
  const [items, setItems] = useState<Item[]>(() => {
    try { return JSON.parse(localStorage.getItem('ff-cart') || '[]'); } catch { return []; }
  });
  useEffect(() => { localStorage.setItem('ff-cart', JSON.stringify(items)); }, [items]);
  const value = useMemo<Cart>(() => ({
    items,
    add: (product, quantity = 1) => setItems((old) => {
      const found = old.find((item) => item.product._id === product._id);
      if (found) {
        const next = Math.min(product.stock, found.quantity + quantity);
        if (next === found.quantity) { toast.error('Available stock limit reached'); return old; }
        return old.map((item) => item.product._id === product._id ? { ...item, quantity: next } : item);
      }
      if (product.stock < quantity) { toast.error('This item is out of stock'); return old; }
      toast.success('Added to your bag');
      return [...old, { product, quantity }];
    }),
    quantity: (id, next) => setItems((old) => old.map((item) => item.product._id === id ? { ...item, quantity: Math.min(item.product.stock, Math.max(1, next)) } : item)),
    remove: (id) => setItems((old) => old.filter((item) => item.product._id !== id)),
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    total: items.reduce((sum, item) => sum + item.quantity * item.product.price, 0),
  }), [items]);
  return <CartContext.Provider value={value}><Shell><Routes>
    <Route path="/" element={<Home/>}/>
    <Route path="/products/:id" element={<Detail/>}/>
    <Route path="/cart" element={<CartPage/>}/>
    <Route path="/checkout" element={<Checkout clear={() => setItems([])}/>}/>
    <Route path="/orders/:id" element={<OrderPage/>}/>
    <Route path="*" element={<NotFound/>}/>
  </Routes></Shell></CartContext.Provider>;
}

const collections = [
  { title: 'Everyday essentials', category: 'Accessories', image: localProductImages['Canvas Market Tote'], note: 'Useful, beautifully considered.' },
  { title: 'Home & living', category: 'Home', image: localProductImages['Minimal Desk Lamp'], note: 'A softer way to settle in.' },
  { title: 'Thoughtful objects', category: 'Kitchen', image: localProductImages['Pour Over Coffee Set'], note: 'Small rituals, made special.' },
];

function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory] = useState('All objects');
  const [sort, setSort] = useState('featured');
  const [search, setSearch] = useState('');
  useEffect(() => {
    api.get('/categories').then((response) => setCategories(response.data.data)).catch(() => {});
    setLoading(true);
    api.get('/products', { params: { ...(search ? { search } : {}), ...(category !== 'All objects' ? { category } : {}), ...(sort !== 'featured' ? { sort } : {}) } })
      .then((response) => { setProducts(response.data.data); setError(''); })
      .catch(() => setError('We could not load the collection. Please check your connection and try again.'))
      .finally(() => setLoading(false));
  }, [search, category, sort]);
  const exploreCategory = (requested: string) => {
    setCategory(categories.includes(requested) ? requested : 'All objects');
    document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
  };
  const subscribe = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    toast('Newsletter sign-up is coming soon.');
  };
  return <>
    <section className="hero">
      <div className="hero-copy"><div className="eyebrow"><span/> A MORE CONSIDERED EVERYDAY</div><h1>Good things,<br/><em>well chosen.</em></h1><p>Everyday objects that bring a little more meaning to the moments that make up your day.</p><a href="#collection" className="dark-button">Explore the collection <ArrowRight size={16}/></a><div className="hero-note"><span>01 — 03</span><i/> SMALL BATCH · THOUGHTFULLY SOURCED</div></div>
      <div className="hero-image"><img src="/images/main.jpg" onError={imageFallback} alt="STILLFORM featured collection"/><div className="image-label"><span>THE SLOW MORNING EDIT</span><ArrowUpRight size={15}/></div></div><div className="hero-number">01<span> / 03</span></div>
    </section>
    <div className="benefits"><div><Leaf/><span>Thoughtfully sourced<small>Materials with a lighter footprint</small></span></div><div><Truck/><span>Delivery, on us<small>Complimentary over ₹2,000</small></span></div><div><ShieldCheck/><span>Made to stay<small>Quality that outlasts a season</small></span></div></div>
    <section id="collections" className="collections-section"><div className="section-heading"><div><div className="eyebrow">A GOOD PLACE TO BEGIN</div><h2>Considered <em>collections.</em></h2></div><p>Useful things for home, work<br/>and all the moments between.</p></div><div className="collection-cards">{collections.map((collection, index) => <button className="collection-card" key={collection.title} onClick={() => exploreCategory(collection.category)}><span className="collection-image"><img src={collection.image} onError={imageFallback} alt=""/><b>0{index + 1}</b><i><ArrowUpRight size={17}/></i></span><span className="collection-title">{collection.title}<small>{collection.note}</small></span></button>)}</div></section>
    <section id="collection" className="collection"><div className="section-heading"><div><div className="eyebrow">A SMALLER, BETTER EDIT</div><h2>Find your <em>everyday.</em></h2></div><p>Well made things for the rituals<br/>you return to, day after day.</p></div>
      <div className="filters"><div className="category-tabs-wrap"><div className="category-tabs" role="group" aria-label="Product categories; scroll horizontally for more" tabIndex={0}>{['All objects', ...categories].map((item) => <button className={category === item ? 'active' : ''} onClick={() => setCategory(item)} key={item}>{item}</button>)}</div><span className="category-scroll-cue" aria-hidden="true"><ArrowRight size={14}/></span></div><div className="filter-controls"><label className="search"><Search size={16}/><input aria-label="Search products" placeholder="Find something..." value={search} onChange={(event) => setSearch(event.target.value)}/></label><select aria-label="Sort products" value={sort} onChange={(event) => setSort(event.target.value)}><option value="featured">Featured</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></div></div>
      <div className="product-count">{loading ? 'Finding considered objects…' : `${products.length} ${products.length === 1 ? 'object' : 'objects'} in this edit`}</div>
      {loading ? <div className="product-grid">{Array.from({ length: 8 }, (_, index) => <div className="skeleton" key={index}><div/><i/><i/></div>)}</div> : error ? <div className="state"><p>{error}</p><button className="outline" onClick={() => setSearch(`${search} `)}>Try again</button></div> : products.length ? <div className="product-grid">{products.map((product, index) => <ProductCard key={product._id} product={product} index={index}/>)}</div> : <div className="state"><div className="eyebrow">NOTHING HERE JUST YET</div><p>We couldn’t find a match. Try another search or category.</p><button className="outline" onClick={() => { setSearch(''); setCategory('All objects'); }}>Clear filters</button></div>}
    </section>
    <section className="philosophy"><div className="philosophy-image"><img src="/images/main2.avif" onError={imageFallback} alt="Stillform objects in a calm, considered setting"/></div><div className="philosophy-copy"><div className="eyebrow">A FEW GOOD THINGS, FOR A LONG TIME</div><h2>Less, but <em>better.</em></h2><p>We believe the everyday deserves a little more thought. Each object is chosen for its purpose, quality and lasting appeal.</p><a href="#collection" className="text-link">Our point of view <ArrowRight size={15}/></a></div></section>
    <section className="newsletter"><div className="eyebrow">A NOTE FROM STILLFORM</div><h2>Make room for <em>good things.</em></h2><p>Occasional notes on thoughtful objects, everyday rituals and living well.</p><form onSubmit={subscribe}><label className="sr-only" htmlFor="newsletter-email">Email address</label><input id="newsletter-email" type="email" placeholder="Your email address" required/><button className="dark-button">Join our notes <ArrowRight size={15}/></button></form><small>Only the occasional note. Always thoughtful.</small></section>
  </>;
}

function ProductCard({ product, index }: { product: Product; index: number }) {
  const { add } = useCart();
  return <article className="product"><Link className="product-photo" to={`/products/${product._id}`}><img src={productImage(product)} onError={imageFallback} alt={product.name}/><span className="photo-index">{String(index + 1).padStart(2, '0')}</span><span className="quick-view">View object <ArrowUpRight size={14}/></span></Link><div className="product-meta"><div><div className="category-label">{product.category}</div><Link to={`/products/${product._id}`} className="product-name">{product.name}</Link></div><span className="price">{money(product.price)}</span></div><button className="add-link" disabled={!product.stock} onClick={() => add(product)}>{product.stock ? 'Add to bag' : 'Sold out'} <Plus size={14}/></button></article>;
}

function Detail() {
  const { id } = useParams();
  const { add } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState('');
  useEffect(() => { api.get(`/products/${id}`).then((response) => setProduct(response.data.data)).catch((cause) => setError(cause.response?.data?.error || 'Product not found')); }, [id]);
  if (error) return <main className="state detail-state"><p>{error}</p><Link className="dark-button" to="/">Back to collection</Link></main>;
  if (!product) return <main className="detail-loading">Loading object…</main>;
  return <main className="detail"><Link className="back" to="/"><ArrowLeft size={15}/> Back to collection</Link><div className="detail-layout"><div className="detail-photo"><img src={productImage(product)} onError={imageFallback} alt={product.name}/><span>OBJECT NO. {product._id.slice(-5).toUpperCase()}</span></div><div className="detail-copy"><div className="eyebrow">{product.category.toUpperCase()} · THOUGHTFULLY MADE</div><h1>{product.name}</h1><p className="detail-price">{money(product.price)}</p><div className="rule"/><p className="description">{product.description}</p><p className="stock">{product.stock > 0 ? <><span/> In stock · {product.stock} available</> : 'Currently unavailable'}</p><div className="buy-row"><div className="quantity"><button aria-label="Decrease" onClick={() => setQuantity(Math.max(1, quantity - 1))}><Minus size={14}/></button><span>{quantity}</span><button aria-label="Increase" disabled={quantity >= product.stock} onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}><Plus size={14}/></button></div><button className="dark-button add-large" disabled={!product.stock} onClick={() => add(product, quantity)}>Add to bag <span>{money(product.price * quantity)}</span></button></div><div className="detail-perks"><p><Truck/> Complimentary delivery over ₹2,000</p><p><ShieldCheck/> Considered quality, made to last</p></div><div className="details-note"><span>THE DETAILS</span><p>An object designed to earn its place in your home. Made with care, selected to be used often and kept for years.</p></div></div></div></main>;
}

function Quantity({ value, onChange, max }: { value: number; onChange: (quantity: number) => void; max: number }) {
  return <div className="quantity"><button aria-label="Decrease quantity" disabled={value <= 1} onClick={() => onChange(value - 1)}><Minus size={13}/></button><span>{value}</span><button aria-label="Increase quantity" disabled={value >= max} onClick={() => onChange(value + 1)}><Plus size={13}/></button></div>;
}

function CartPage() {
  const { items, quantity, remove, total, count } = useCart();
  return <main className="cart-page"><div className="eyebrow">YOUR SELECTION</div><h1>A few good <em>things.</em></h1>{!items.length ? <div className="empty"><ShoppingBag size={28}/><h2>Your bag is taking a breath.</h2><p>Find something lovely to bring into your everyday.</p><Link className="dark-button" to="/">Explore the collection <ArrowRight size={15}/></Link></div> : <div className="cart-layout"><div className="cart-items"><div className="cart-head"><span>OBJECT</span><span>QUANTITY</span><span>SUBTOTAL</span></div>{items.map((item) => <div className="cart-item" key={item.product._id}><img src={productImage(item.product)} onError={imageFallback} alt=""/><div className="cart-info"><div className="category-label">{item.product.category}</div><Link to={`/products/${item.product._id}`}>{item.product.name}</Link><span>{money(item.product.price)}</span></div><Quantity value={item.quantity} max={item.product.stock} onChange={(next) => quantity(item.product._id, next)}/><strong>{money(item.product.price * item.quantity)}</strong><button className="remove" aria-label="Remove item" onClick={() => remove(item.product._id)}><Trash2 size={16}/></button></div>)}<Link className="back continue" to="/"><ArrowLeft size={15}/> Continue shopping</Link></div><aside className="summary"><div className="eyebrow">AT A GLANCE</div><div className="summary-line"><span>Items ({count})</span><span>{money(total)}</span></div><div className="summary-line"><span>Delivery</span><span>{total >= 200000 ? 'Complimentary' : 'Calculated at checkout'}</span></div><div className="rule"/><div className="summary-line final"><span>Total</span><strong>{money(total)}</strong></div><p>Taxes included. Delivery confirmed before placing your order.</p><Link className="dark-button checkout-button" to="/checkout">Continue to checkout <ArrowRight size={15}/></Link><div className="secure"><ShieldCheck size={15}/> Secure guest checkout</div></aside></div>}</main>;
}

const schema = z.object({ name: z.string().min(2, 'Enter your full name'), email: z.string().email('Enter a valid email address'), phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10 digit Indian mobile number'), address: z.string().min(5, 'Enter your delivery address'), city: z.string().min(2, 'Enter your city'), state: z.string().min(2, 'Enter your state'), pincode: z.string().regex(/^[1-9]\d{5}$/, 'Enter a valid 6 digit PIN code') });
type Form = z.infer<typeof schema>;

function Checkout({ clear }: { clear: () => void }) {
  const { items, total } = useCart();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [idempotencyKey] = useState(() => checkoutKey(items));
  const { register, handleSubmit, formState: { errors } } = useForm<Form>({ resolver: zodResolver(schema) });
  if (!items.length) return <main className="empty checkout-empty"><h2>Your bag is empty.</h2><Link className="dark-button" to="/">Explore the collection</Link></main>;
  const submit = async (form: Form) => {
    setBusy(true);
    try {
      const response = await api.post('/orders', { customer: { name: form.name, email: form.email, phone: form.phone }, shippingAddress: { address: form.address, city: form.city, state: form.state, pincode: form.pincode }, items: items.map((item) => ({ productId: item.product._id, quantity: item.quantity })) }, { headers: { 'Idempotency-Key': idempotencyKey } });
      sessionStorage.removeItem('ff-checkout-idempotency');
      clear();
      toast.success('Order placed');
      navigate(`/orders/${response.data.data._id}`);
    } catch (cause: any) {
      toast.error(cause.response?.data?.error || 'We could not place your order. Please try again.');
    } finally { setBusy(false); }
  };
  const field = (name: keyof Form, label: string, props: Record<string, string> = {}) => <label className="field"><span>{label}</span><input {...register(name)} {...props}/>{errors[name] && <small>{errors[name]?.message}</small>}</label>;
  return <main className="checkout-page"><Link className="back" to="/cart"><ArrowLeft size={15}/> Back to bag</Link><div className="eyebrow">A FEW DETAILS AND YOU’RE THERE</div><h1>Delivery <em>details.</em></h1><form onSubmit={handleSubmit(submit)} className="checkout-layout"><div className="form-panel"><section><h2><span>01</span> Your information</h2>{field('name', 'Full name', { autoComplete: 'name' })}<div className="field-row">{field('email', 'Email address', { type: 'email', autoComplete: 'email' })}{field('phone', 'Mobile number', { inputMode: 'numeric', autoComplete: 'tel', placeholder: '10 digit number' })}</div></section><section><h2><span>02</span> Where to deliver</h2>{field('address', 'Street address', { autoComplete: 'street-address' })}<div className="field-row">{field('city', 'City', { autoComplete: 'address-level2' })}{field('state', 'State', { autoComplete: 'address-level1' })}</div>{field('pincode', 'PIN code', { inputMode: 'numeric', autoComplete: 'postal-code', placeholder: '6 digit PIN' })}</section><section className="payment-note"><div><Check size={16}/></div><span><b>Pay on delivery</b><small>No payment needed now. Pay when your order arrives.</small></span></section></div><aside className="summary checkout-summary"><div className="eyebrow">YOUR ORDER</div>{items.map((item) => <div className="order-line" key={item.product._id}><img src={productImage(item.product)} onError={imageFallback} alt=""/><span>{item.product.name}<small>Qty {item.quantity}</small></span><b>{money(item.product.price * item.quantity)}</b></div>)}<div className="rule"/><div className="summary-line final"><span>Total</span><strong>{money(total)}</strong></div><p>Delivery and taxes are included in the total.</p><button className="dark-button checkout-button" disabled={busy}>{busy ? 'Placing your order…' : 'Place order'} {!busy && <ArrowRight size={15}/>}</button><div className="secure"><ShieldCheck size={15}/> Your information is kept private</div></aside></form></main>;
}

function OrderPage() {
  const { id } = useParams();
  const [order, setOrder] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  useEffect(() => { api.get(`/orders/${id}`).then((response) => setOrder(response.data.data)).catch((cause) => setError(cause.response?.data?.error || 'We could not find that order.')).finally(() => setBusy(false)); }, [id]);
  if (busy) return <main className="state">Retrieving your order…</main>;
  if (error) return <main className="state"><p>{error}</p><Link to="/" className="dark-button">Return to collection</Link></main>;
  return <main className="order-page"><div className="success-mark"><Check size={25}/></div><div className="eyebrow">A GOOD CHOICE, WELL MADE</div><h1>Thank you,<br/><em>{order.customer.name.split(' ')[0]}.</em></h1><p className="success-copy">Your order has been placed. We’ll send the details to <b>{order.customer.email}</b>.</p><section className="order-card"><div className="order-card-head"><span>ORDER CONFIRMATION</span><b>{order.orderNumber}</b></div><div className="order-meta"><div><small>ORDERED BY</small><b>{order.customer.name}</b></div><div><small>STATUS</small><b><i className="status-dot"/> {order.status}</b></div><div><small>DATE</small><b>{new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</b></div><div><small>PAYMENT</small><b>{order.paymentMethod}</b></div></div><div className="address-block"><small>DELIVERING TO</small><p>{order.shippingAddress.address}, {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pincode}</p></div><div className="ordered-items">{order.items.map((item: any) => <div className="order-line" key={item.productId}><img src={productImage(item)} onError={imageFallback} alt=""/><span>{item.name}<small>Qty {item.quantity} · {money(item.price)} each</small></span><b>{money(item.price * item.quantity)}</b></div>)}</div><div className="summary-line final"><span>Order total</span><strong>{money(order.total)}</strong></div></section><div className="order-actions"><Link className="dark-button" to="/">Continue shopping <ArrowRight size={15}/></Link><button className="outline" onClick={() => window.print()}>Print order</button></div></main>;
}

function NotFound() { return <main className="state"><div className="eyebrow">THIS PAGE WANDERED OFF</div><h1>Nothing <em>here.</em></h1><Link to="/" className="dark-button">Back to the collection</Link></main>; }

export default App;

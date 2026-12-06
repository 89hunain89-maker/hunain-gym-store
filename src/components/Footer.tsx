import { useStore } from '../context/StoreContext';

export function Footer() {
  const { navigate, storefront } = useStore();
  const content = storefront?.siteContent;

  const linkClass =
    'text-sm text-[#9CA3AF] hover:text-[#F3F4F6] transition-colors text-left block py-1';

  return (
    <footer className="border-t border-white/10 bg-[#0B0F14] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="font-display text-xl font-bold text-[#F3F4F6] inline-block"
            >
              Neon<span className="text-[#B6FF3B]">Fit</span>
            </a>
            <p className="text-sm text-[#9CA3AF] mt-3 leading-relaxed max-w-xs">
              Commercial-grade gym and home-workout equipment delivered across Pakistan with clear PKR pricing and tracked fulfilment.
            </p>
            <div className="mt-4 text-xs text-[#9CA3AF] space-y-1">
              <p>{content?.supportPhone || '+92 300 0458210'}</p>
              <p>{content?.supportEmail || 'support@neonfit.pk'}</p>
              <p>{content?.supportHours || 'Mon–Sat, 10:00 AM – 7:00 PM PKT'}</p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#F3F4F6] mb-3">Shop &amp; Orders</h3>
            <div className="space-y-1">
              <button type="button" onClick={() => navigate('/shop')} className={linkClass}>
                Shop All Equipment
              </button>
              <button type="button" onClick={() => navigate('/categories')} className={linkClass}>
                Browse Categories
              </button>
              <button type="button" onClick={() => navigate('/deals')} className={linkClass}>
                Current Deals &amp; Offers
              </button>
              <button type="button" onClick={() => navigate('/track')} className={linkClass}>
                Track Your Order
              </button>
              <button type="button" onClick={() => navigate('/cart')} className={linkClass}>
                Shopping Cart
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#F3F4F6] mb-3">Policies &amp; Care</h3>
            <div className="space-y-1">
              <button type="button" onClick={() => navigate('/policies/shipping')} className={linkClass}>
                Shipping &amp; Delivery Policy
              </button>
              <button type="button" onClick={() => navigate('/policies/returns')} className={linkClass}>
                Returns, Refunds &amp; Warranty
              </button>
              <button type="button" onClick={() => navigate('/policies/privacy')} className={linkClass}>
                Privacy Policy &amp; Terms
              </button>
              <button type="button" onClick={() => navigate('/about')} className={linkClass}>
                About NeonFit Store
              </button>
              <button type="button" onClick={() => navigate('/contact')} className={linkClass}>
                Contact &amp; Support
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#F3F4F6] mb-3">Account &amp; Operations</h3>
            <div className="space-y-1">
              <button type="button" onClick={() => navigate('/account')} className={linkClass}>
                Customer Account &amp; Orders
              </button>
              <button type="button" onClick={() => navigate('/admin')} className={linkClass}>
                Admin &amp; Staff Dashboard
              </button>
            </div>
            <p className="text-xs text-[#6B7280] mt-5 leading-relaxed">
              {content?.warehouseAddress || 'Kot Lakhpat Industrial Sector, Lahore, Pakistan'}
            </p>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6B7280]">
          <p>© {new Date().getFullYear()} NeonFit Store Pakistan. All prices listed in PKR.</p>
          <p>Cash on Delivery &amp; Tokenized Card Gateway Checkout</p>
        </div>
      </div>
    </footer>
  );
}

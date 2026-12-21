import type { FC } from 'hono/jsx'
import { AdminLayout } from './layout'
import { CURRENCIES, MOTION_SETTINGS, PAGE_SIZES, type MotionSetting, type SettingsFormValues } from '../lib/settings'

const Toggle: FC<{ name: string; checked: boolean; title: string; description: string }> = ({
  name,
  checked,
  title,
  description,
}) => (
  <label class="setting-toggle">
    <span class="setting-toggle-copy">
      <strong>{title}</strong>
      <span>{description}</span>
    </span>
    <span class="switch">
      <input type="checkbox" name={name} value="1" checked={checked} />
      <span class="switch-track" aria-hidden="true"><span /></span>
    </span>
  </label>
)

const MotionChoice: FC<{
  name: string
  value: MotionSetting
  title: string
  description: string
}> = ({ name, value, title, description }) => (
  <label class="setting-toggle">
    <span class="setting-toggle-copy">
      <strong>{title}</strong>
      <span>{description}</span>
    </span>
    <div class="motion-choice">
      {MOTION_SETTINGS.map((option) => (
        <label key={option} class="motion-option">
          <input
            type="radio"
            name={name}
            value={option}
            checked={value === option}
            aria-label={`${option} — ${title}`}
          />
          <span class={`motion-badge motion-${option}`}>{option}</span>
        </label>
      ))}
    </div>
  </label>
)

const SectionHead: FC<{ number: string; eyebrow: string; title: string; description: string }> = ({
  number,
  eyebrow,
  title,
  description,
}) => (
  <header class="settings-card-head">
    <span class="settings-number" aria-hidden="true">{number}</span>
    <div>
      <p class="settings-eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  </header>
)

export const SettingsView: FC<{ values: SettingsFormValues; errors: string[]; saved: boolean }> = ({
  values,
  errors,
  saved,
}) => (
  <AdminLayout title="Settings" storeName={values.storeName || 'Shop'} active="settings">
    <div class="settings-heading">
      <div>
        <p class="settings-eyebrow">your store, your rules</p>
        <h1>settings</h1>
        <p>Tune the shop counter, the catalog, and a few little moments of delight.</p>
      </div>
      <a class="settings-store-link" href="/" target="_blank" rel="noopener">view storefront <span aria-hidden="true">↗</span></a>
    </div>

    {saved && <p class="notice settings-notice" role="status"><strong>Settings saved.</strong> Your storefront is up to date.</p>}
    {errors.length > 0 && (
      <div class="settings-errors" role="alert">
        <strong>A few settings need attention:</strong>
        <ul>{errors.map((error) => <li>{error}</li>)}</ul>
      </div>
    )}

    <form method="post" action="/admin/settings" class="settings-form">
      <div class="settings-layout">
        <aside class="settings-sidebar">
          <nav aria-label="Settings sections">
            <a href="#store-profile"><span>01</span> Store profile</a>
            <a href="#catalog"><span>02</span> Catalog</a>
            <a href="#checkout"><span>03</span> Checkout</a>
            <a href="#experience"><span>04</span> Site experience</a>
          </nav>
          <div class="settings-sidebar-note">
            <span aria-hidden="true">✦</span>
            <p>One save updates the whole lounge. No redeploy needed.</p>
          </div>
        </aside>

        <div class="settings-sections">
          <section class="settings-card" id="store-profile">
            <SectionHead number="01" eyebrow="the essentials" title="store profile" description="The details customers see around your shop." />
            <div class="settings-fields">
              <label class="settings-field settings-field-wide">
                <span>Store name <em>required</em></span>
                <input name="storeName" value={values.storeName} required maxlength={80} autocomplete="organization" />
                <small>Used in the header, footer, and browser title.</small>
              </label>
              <div class="settings-grid">
                <label class="settings-field">
                  <span>Airport code</span>
                  <input name="airport" value={values.airport} maxlength={12} placeholder="MRD" />
                  <small>Shown in the hero and footer.</small>
                </label>
                <label class="settings-field">
                  <span>Founding year</span>
                  <input name="est" value={values.est} inputmode="numeric" maxlength={4} placeholder="1974" />
                  <small>Optional, for that established feel.</small>
                </label>
              </div>
              <div class="settings-grid">
                <label class="settings-field">
                  <span>Currency</span>
                  <select name="currency">
                    {CURRENCIES.map((currency) => <option value={currency} selected={values.currency === currency}>{currency}</option>)}
                  </select>
                  <small>Used for prices, carts, and orders.</small>
                </label>
                <label class="settings-field">
                  <span>Support email</span>
                  <input type="email" name="supportEmail" value={values.supportEmail} maxlength={200} placeholder="hello@example.com" autocomplete="email" />
                  <small>Adds a contact link to the footer.</small>
                </label>
                <label class="settings-field">
                  <span>Shipping info</span>
                  <textarea name="shippingInfo" rows={3} maxlength={500} placeholder="Ships within 2 business days.">{values.shippingInfo}</textarea>
                  <small>Used by Meri for shipping questions.</small>
                </label>
                <label class="settings-field">
                  <span>Returns policy</span>
                  <textarea name="returnsPolicy" rows={3} maxlength={500} placeholder="Unused items can be returned within 14 days.">{values.returnsPolicy}</textarea>
                  <small>Used by Meri for returns questions.</small>
                </label>
              </div>
            </div>
          </section>

          <section class="settings-card" id="catalog">
            <SectionHead number="02" eyebrow="on the shelves" title="catalog" description="Control browsing density and automatic product badges." />
            <div class="settings-fields">
              <label class="settings-field">
                <span>Products per page</span>
                <select name="productsPerPage">
                  {PAGE_SIZES.map((size) => <option value={String(size)} selected={values.productsPerPage === String(size)}>{size} products</option>)}
                </select>
                <small>Applies to category and all-product listings.</small>
              </label>
              <div class="settings-grid">
                <label class="settings-field">
                  <span>Low-stock threshold</span>
                  <div class="settings-input-suffix"><input type="number" name="lowStockThreshold" value={values.lowStockThreshold} min="0" max="100" step="1" required /><span>items</span></div>
                  <small>Show “low stock” at this quantity. Use 0 to disable.</small>
                </label>
                <label class="settings-field">
                  <span>New-product window</span>
                  <div class="settings-input-suffix"><input type="number" name="newProductDays" value={values.newProductDays} min="0" max="365" step="1" required /><span>days</span></div>
                  <small>How long products stay “new”. Use 0 to disable.</small>
                </label>
              </div>
              <p class="settings-hint"><span aria-hidden="true">i</span> Sold-out and sale badges always take priority over these badges.</p>
            </div>
          </section>

          <section class="settings-card" id="checkout">
            <SectionHead number="03" eyebrow="at the counter" title="checkout" description="Choose the customer details you want to collect." />
            <div class="settings-toggle-list">
              <Toggle name="phoneRequired" checked={values.phoneRequired} title="Require a phone number" description="Useful when you call customers to arrange offline payment or delivery." />
              <Toggle name="orderNotesEnabled" checked={values.orderNotesEnabled} title="Allow order notes" description="Show an optional note field for delivery details and special requests." />
            </div>
            <p class="settings-hint"><span aria-hidden="true">i</span> Name, email, and delivery address are always required.</p>
          </section>

          <section class="settings-card" id="experience">
            <SectionHead number="04" eyebrow="a little theatre" title="site experience" description="Keep the playful touches, or make the storefront perfectly still." />
            <div class="settings-toggle-list">
              <Toggle name="physicalCart" checked={values.physicalCart} title="Physical shopping cart" description="Show the illustrated cart at the edge of the screen. The header bag always remains available." />
              <Toggle name="dragAndDrop" checked={values.dragAndDrop} title="Drag-and-drop shopping" description="Let shoppers drag product art into the physical cart. Turning off the physical cart also disables this." />
              <MotionChoice name="animations" value={values.animations} title="Motion and animations" description="Product flights, cart landing effects, and smooth panel transitions." />
              <MotionChoice name="hoverMotion" value={values.hoverMotion} title="Hover lift" description="Gently raise product cards and category tiles on hover." />
              <MotionChoice name="decorativeArches" value={values.decorativeArches} title="Decorative rainbow arches" description="Show the retro concentric arches behind product illustrations." />
            </div>
            <div class="settings-effect-preview" aria-hidden="true">
              <span class="settings-preview-arch"><i /><i /><i /></span>
              <span class="settings-preview-spark">✦</span>
              <span>made for a little delight</span>
            </div>
          </section>
        </div>
      </div>

      <div class="settings-actions">
        <p><strong>Happy with the setup?</strong><span>Changes apply across the storefront after saving.</span></p>
        <button type="submit" class="btn-orange">save settings <span aria-hidden="true">✓</span></button>
      </div>
    </form>
  </AdminLayout>
)

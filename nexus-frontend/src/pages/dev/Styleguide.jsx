import { useState } from "react";
import { toast } from "react-hot-toast";
import { Inbox, Mail, Plus, Search, ShoppingBag, Trash2 } from "lucide-react";
import {
  Badge, Button, ConfirmDialog, Drawer, EmptyState, Field, Input, Modal, PageHeader,
  Select, Skeleton, Stepper, Textarea, ThemeToggle,
} from "../../components/ui";
import "./Styleguide.css";

const SWATCHES = [
  "bg", "surface", "surface-2", "border", "text", "text-muted", "primary", "primary-soft",
  "accent", "success", "warning", "danger",
];

/** Dev-only page (/styleguide) to review the design system in both themes. */
export default function Styleguide() {
  const [modal, setModal] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [qty, setQty] = useState(2);
  const [loading, setLoading] = useState(false);

  const fakeSave = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      toast.success("Saved successfully");
    }, 1200);
  };

  return (
    <main className="container sg">
      <PageHeader
        eyebrow="Design system"
        title="Nexus UI"
        description="Tokens and components used across the store and seller dashboard."
        actions={<ThemeToggle />}
      />

      <section className="sg__section">
        <h2>Colors</h2>
        <div className="sg__swatches">
          {SWATCHES.map((name) => (
            <div key={name} className="sg__swatch">
              <span style={{ background: `var(--color-${name})` }} />
              <code>{name}</code>
            </div>
          ))}
        </div>
      </section>

      <section className="sg__section">
        <h2>Typography</h2>
        <p className="sg__type-5xl">Shop smarter.</p>
        <p className="sg__type-3xl">Section heading</p>
        <p style={{ fontSize: "var(--text-lg)", fontWeight: 600 }}>Card title</p>
        <p className="text-muted">Body text in muted color for descriptions and supporting copy.</p>
      </section>

      <section className="sg__section">
        <h2>Buttons</h2>
        <div className="sg__row">
          <Button><Plus /> Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="soft">Soft</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger"><Trash2 /> Danger</Button>
          <Button variant="danger-ghost">Danger ghost</Button>
          <Button loading={loading} onClick={fakeSave}>Save (loading)</Button>
          <Button disabled>Disabled</Button>
        </div>
        <div className="sg__row">
          <Button size="sm">Small</Button>
          <Button size="lg"><ShoppingBag /> Large</Button>
          <Button variant="secondary" iconOnly aria-label="Search"><Search /></Button>
        </div>
      </section>

      <section className="sg__section">
        <h2>Form fields</h2>
        <div className="card card--pad">
          <div className="form-grid">
            <Field label="Email" hint="We'll never share it." required>
              <Input type="email" placeholder="you@example.com" />
            </Field>
            <Field label="Price" error="Price must be greater than 0.">
              <Input type="number" defaultValue="-4" />
            </Field>
            <Field label="Category">
              <Select defaultValue="">
                <option value="" disabled>Select a category</option>
                <option>Electronics</option>
              </Select>
            </Field>
            <Field label="Search">
              <div className="input-group input-group--icon">
                <span className="input-group__icon"><Mail /></span>
                <Input placeholder="With leading icon" />
              </div>
            </Field>
          </div>
          <div style={{ marginTop: "var(--space-5)" }}>
            <Field label="Description" optional>
              <Textarea placeholder="Tell customers about the product" />
            </Field>
          </div>
        </div>
      </section>

      <section className="sg__section">
        <h2>Badges, stepper, toasts</h2>
        <div className="sg__row">
          <Badge>Neutral</Badge>
          <Badge tone="primary">New</Badge>
          <Badge tone="success" dot>Delivered</Badge>
          <Badge tone="warning" dot>Pending</Badge>
          <Badge tone="danger">Out of stock</Badge>
          <Stepper value={qty} max={5} onChange={setQty} />
          <Button variant="secondary" onClick={() => toast.success("Added to cart")}>Success toast</Button>
          <Button variant="secondary" onClick={() => toast.error("Only 2 left in stock.")}>Error toast</Button>
        </div>
      </section>

      <section className="sg__section">
        <h2>Overlays</h2>
        <div className="sg__row">
          <Button variant="secondary" onClick={() => setModal(true)}>Open modal</Button>
          <Button variant="secondary" onClick={() => setConfirm(true)}>Confirm dialog</Button>
          <Button variant="secondary" onClick={() => setDrawer(true)}>Open drawer</Button>
        </div>
      </section>

      <section className="sg__section">
        <h2>Loading & empty states</h2>
        <div className="sg__grid">
          <div className="card card--pad">
            <Skeleton height={140} radius="var(--radius-md)" />
            <Skeleton text width="70%" style={{ marginTop: 12 }} />
            <Skeleton text width="40%" />
          </div>
          <div className="card">
            <EmptyState
              icon={Inbox}
              title="No orders yet"
              action={<Button size="sm">Browse products</Button>}
            >
              When customers buy your products, their orders show up here.
            </EmptyState>
          </div>
        </div>
      </section>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Delivery details"
        description="Where should we send your order?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button onClick={() => setModal(false)}>Place order</Button>
          </>
        }
      >
        <div className="form-stack">
          <Field label="Phone" required><Input placeholder="+251 9..." data-autofocus /></Field>
          <Field label="Address" required><Textarea rows={3} /></Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirm}
        tone="danger"
        title="Delete product?"
        description="“Wireless Headphones” will be removed from your store. This can't be undone."
        confirmLabel="Delete"
        onCancel={() => setConfirm(false)}
        onConfirm={() => setConfirm(false)}
      />

      <Drawer open={drawer} onClose={() => setDrawer(false)} label="Example drawer">
        <div style={{ padding: "var(--space-6)" }}>
          <h3>Drawer</h3>
          <p className="text-muted" style={{ marginTop: 8 }}>Slides in from the side. Esc or backdrop closes it.</p>
          <Button style={{ marginTop: 16 }} onClick={() => setDrawer(false)}>Close</Button>
        </div>
      </Drawer>
    </main>
  );
}

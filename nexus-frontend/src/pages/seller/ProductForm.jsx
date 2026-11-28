import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import { ImagePlus, Info, Tags, Upload, X } from "lucide-react";
import { Button, EmptyState, Field, Input, PageHeader, Select, Skeleton, Textarea } from "../../components/ui";
import api from "../../api/axios";
import useQuery from "../../hooks/useQuery";
import { getErrorMessage, getFieldErrors } from "../../lib/errors";
import "./seller.css";

const MAX_MB = 5;
const MAX_GALLERY = 6;
const EMPTY = {
  name: "", category_id: "", short_description: "", description: "",
  price: "", stock: "", shipping_fee: "", tax_rate: "",
  weight: "", dimensions: "", seller_phone: "",
};

function checkFile(file) {
  if (!file.type.startsWith("image/")) return "Please choose an image file (JPG, PNG or WebP).";
  if (file.size > MAX_MB * 1024 * 1024) return `Images must be ${MAX_MB} MB or smaller.`;
  return null;
}

/** Click-or-drop image picker. */
function Dropzone({ onFiles, multiple, label, hint, className, children, error }) {
  const inputRef = useRef(null);
  const [over, setOver] = useState(false);

  const handle = (fileList) => {
    const files = [...fileList];
    for (const f of files) {
      const problem = checkFile(f);
      if (problem) {
        toast.error(problem);
        return;
      }
    }
    if (files.length) onFiles(files);
  };

  return (
    <div
      className={`dropzone ${over ? "is-over" : ""} ${error ? "is-invalid" : ""} ${className || ""}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); handle(e.dataTransfer.files); }}
    >
      {children}
      <button type="button" className="dropzone__btn" onClick={() => inputRef.current?.click()} aria-label={label}>
        {!children && (
          <>
            <span className="dropzone__icon"><Upload /></span>
            <span className="dropzone__label">{label}</span>
            {hint && <span className="dropzone__hint">{hint}</span>}
          </>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple={multiple}
        hidden
        onChange={(e) => { handle(e.target.files); e.target.value = ""; }}
      />
    </div>
  );
}

function FormSkeleton() {
  return (
    <div className="form-layout">
      <Skeleton height={320} radius="var(--radius-lg)" />
      <Skeleton height={420} radius="var(--radius-lg)" />
    </div>
  );
}

function ProductFormInner({ product }) {
  const navigate = useNavigate();
  const isEdit = Boolean(product);
  const { data: categories, loading: catsLoading } = useQuery("/categories/my/");

  const [form, setForm] = useState(() =>
    product
      ? {
          ...EMPTY,
          ...Object.fromEntries(
            Object.keys(EMPTY).map((k) => [k, product[k] === null || product[k] === undefined ? "" : String(product[k])])
          ),
          category_id: String(product.category?.id ?? ""),
        }
      : EMPTY
  );
  const [mainImage, setMainImage] = useState(null); // { file, url }
  const [gallery, setGallery] = useState([]); // new files: [{ file, url }]
  const [removeIds, setRemoveIds] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Free object URLs we created for previews.
  const previews = useRef([]);
  useEffect(() => () => previews.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const preview = (file) => {
    const url = URL.createObjectURL(file);
    previews.current.push(url);
    return { file, url };
  };

  const existingGallery = (product?.images || []).filter((img) => !removeIds.includes(img.id));
  const galleryCount = existingGallery.length + gallery.length;

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Give your product a name.";
    if (!form.category_id) e.category_id = "Choose a category.";
    if (!form.short_description.trim()) e.short_description = "Add a one-line summary.";
    if (form.price === "" || Number(form.price) <= 0) e.price = "Enter a price above 0.";
    if (form.stock === "" || !Number.isInteger(Number(form.stock)) || Number(form.stock) < 0)
      e.stock = "Enter a whole number (0 or more).";
    if (form.tax_rate !== "" && (Number(form.tax_rate) < 0 || Number(form.tax_rate) > 100))
      e.tax_rate = "Tax must be between 0 and 100.";
    if (!isEdit && !mainImage) e.main_image = "A main image is required.";
    return e;
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      toast.error("Please fix the highlighted fields.");
      document.querySelector('[aria-invalid="true"], .dropzone.is-invalid')?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const body = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (v !== "" || isEdit) body.append(k, v);
    });
    // Optional decimals: send nothing rather than "" on create; on edit "" clears via null-able fields.
    ["weight", "shipping_fee", "tax_rate"].forEach((k) => {
      if (form[k] === "") body.delete(k);
    });
    if (mainImage) body.append("main_image", mainImage.file);
    gallery.forEach((g) => body.append("uploaded_images", g.file));
    removeIds.forEach((id) => body.append("remove_image_ids", id));

    setSaving(true);
    try {
      if (isEdit) {
        await api.patch(`/products/${product.id}/`, body);
        toast.success("Changes saved");
      } else {
        await api.post("/products/", body);
        toast.success(`“${form.name}” is live in your store`);
      }
      navigate("/seller/products");
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      setErrors(fieldErrors);
      toast.error(getErrorMessage(err, "Couldn't save the product."));
    } finally {
      setSaving(false);
    }
  };

  if (catsLoading) return <FormSkeleton />;

  if (!categories?.length) {
    return (
      <div className="card">
        <EmptyState icon={Tags} title="Create a category first" action={<Button to="/seller/categories">Create a category</Button>}>
          Every product belongs to a category so shoppers can find it.
        </EmptyState>
      </div>
    );
  }

  const mainPreview = mainImage?.url || product?.main_image;

  return (
    <form onSubmit={submit} noValidate className="product-form">
      <div className="form-layout">
        {/* Images */}
        <section className="card card--pad form-section" aria-labelledby="images-title">
          <h2 id="images-title" className="card__title">Images</h2>
          <p className="card__subtitle">The main image appears in the shop. JPG, PNG or WebP up to {MAX_MB} MB.</p>

          <div className="field">
            <span className="field__label">Main image{!isEdit && <span className="field__required">*</span>}</span>
            <Dropzone
              className="dropzone--main"
              label={mainPreview ? "Replace main image" : "Upload main image"}
              hint="Drag & drop or click to browse"
              error={errors.main_image}
              onFiles={([file]) => {
                setMainImage(preview(file));
                setErrors((er) => ({ ...er, main_image: undefined }));
              }}
            >
              {mainPreview && (
                <>
                  <img src={mainPreview} alt="Main product preview" className="dropzone__preview" />
                  <span className="dropzone__overlay"><ImagePlus /> Replace</span>
                </>
              )}
            </Dropzone>
            {errors.main_image && <p className="field__error" role="alert">{errors.main_image}</p>}
          </div>

          <div className="field">
            <span className="field__label">
              Gallery <span className="field__optional">({galleryCount}/{MAX_GALLERY})</span>
            </span>
            <div className="thumbs">
              {existingGallery.map((img) => (
                <div key={img.id} className="thumb">
                  <img src={img.image} alt="" />
                  <button type="button" className="thumb__remove" aria-label="Remove image"
                    onClick={() => setRemoveIds((ids) => [...ids, img.id])}>
                    <X />
                  </button>
                </div>
              ))}
              {gallery.map((g, i) => (
                <div key={g.url} className="thumb thumb--new">
                  <img src={g.url} alt="" />
                  <button type="button" className="thumb__remove" aria-label="Remove image"
                    onClick={() => setGallery((list) => list.filter((_, j) => j !== i))}>
                    <X />
                  </button>
                </div>
              ))}
              {galleryCount < MAX_GALLERY && (
                <Dropzone
                  multiple
                  className="dropzone--thumb"
                  label="Add gallery images"
                  onFiles={(files) => {
                    const room = MAX_GALLERY - galleryCount;
                    if (files.length > room) toast.error(`You can add ${room} more image${room === 1 ? "" : "s"}.`);
                    setGallery((list) => [...list, ...files.slice(0, room).map(preview)]);
                  }}
                />
              )}
            </div>
            {errors.uploaded_images && <p className="field__error" role="alert">{errors.uploaded_images}</p>}
          </div>
        </section>

        <div className="form-column">
          <section className="card card--pad form-section" aria-labelledby="basics-title">
            <h2 id="basics-title" className="card__title">Basics</h2>
            <div className="form-stack">
              <Field label="Product name" error={errors.name} required>
                <Input value={form.name} onChange={set("name")} maxLength={200} placeholder="e.g. Wireless Noise-Cancelling Headphones" />
              </Field>
              <Field
                label="Category"
                error={errors.category_id}
                hint={<>Need another? <Link to="/seller/categories">Manage categories</Link></>}
                required
              >
                <Select value={form.category_id} onChange={set("category_id")}>
                  <option value="" disabled>Select a category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.icon ? `${c.icon}  ` : ""}{c.name}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Short summary" error={errors.short_description} hint="Shown on product cards." required>
                <Input value={form.short_description} onChange={set("short_description")} maxLength={255}
                  placeholder="Over-ear, 30-hour battery, adaptive noise cancelling" />
              </Field>
              <Field label="Full description" error={errors.description} optional>
                <Textarea rows={5} value={form.description} onChange={set("description")}
                  placeholder="Materials, features, what's in the box…" />
              </Field>
            </div>
          </section>

          <section className="card card--pad form-section" aria-labelledby="pricing-title">
            <h2 id="pricing-title" className="card__title">Pricing & inventory</h2>
            <div className="form-grid">
              <Field label="Price" error={errors.price} required>
                <div className="input-group input-group--prefix">
                  <span className="input-group__prefix">$</span>
                  <Input type="number" inputMode="decimal" min="0" step="0.01" value={form.price} onChange={set("price")} placeholder="0.00" />
                </div>
              </Field>
              <Field label="Stock" error={errors.stock} hint="Units available to sell" required>
                <Input type="number" inputMode="numeric" min="0" step="1" value={form.stock} onChange={set("stock")} placeholder="0" />
              </Field>
              <Field label="Shipping fee" error={errors.shipping_fee} hint="Leave empty for free shipping" optional>
                <div className="input-group input-group--prefix">
                  <span className="input-group__prefix">$</span>
                  <Input type="number" inputMode="decimal" min="0" step="0.01" value={form.shipping_fee} onChange={set("shipping_fee")} placeholder="0.00" />
                </div>
              </Field>
              <Field label="Tax rate (%)" error={errors.tax_rate} optional>
                <Input type="number" inputMode="decimal" min="0" max="100" step="0.01" value={form.tax_rate} onChange={set("tax_rate")} placeholder="0" />
              </Field>
            </div>
          </section>

          <section className="card card--pad form-section" aria-labelledby="details-title">
            <h2 id="details-title" className="card__title">Details</h2>
            <div className="form-grid">
              <Field label="Weight (kg)" error={errors.weight} optional>
                <Input type="number" inputMode="decimal" min="0" step="0.01" value={form.weight} onChange={set("weight")} />
              </Field>
              <Field label="Dimensions / size" error={errors.dimensions} optional>
                <Input value={form.dimensions} onChange={set("dimensions")} maxLength={100} placeholder="30 x 20 x 5 cm, or M" />
              </Field>
              <Field label="Contact phone" error={errors.seller_phone} hint="Shown on the product page" optional>
                <Input type="tel" value={form.seller_phone} onChange={set("seller_phone")} maxLength={20} placeholder="+251 9…" />
              </Field>
            </div>
          </section>
        </div>
      </div>

      <div className="form-actions">
        <p className="form-actions__note"><Info /> Changes go live in the shop immediately.</p>
        <div className="form-actions__buttons">
          <Button variant="secondary" to="/seller/products" disabled={saving}>Cancel</Button>
          <Button type="submit" loading={saving}>{isEdit ? "Save changes" : "Publish product"}</Button>
        </div>
      </div>
    </form>
  );
}

export function NewProduct() {
  return (
    <>
      <PageHeader eyebrow="Catalogue" title="Add a product" description="List something new in your store." />
      <ProductFormInner />
    </>
  );
}

export function EditProduct() {
  const { id } = useParams();
  const { data: product, loading, error } = useQuery(`/products/${id}/`);
  return (
    <>
      <PageHeader eyebrow="Catalogue" title={product ? `Edit “${product.name}”` : "Edit product"} />
      {error ? (
        <EmptyState icon={Tags} title="Couldn't load this product" action={<Button to="/seller/products">Back to products</Button>}>
          {getErrorMessage(error)}
        </EmptyState>
      ) : loading || !product ? (
        <FormSkeleton />
      ) : (
        <ProductFormInner key={product.id} product={product} />
      )}
    </>
  );
}

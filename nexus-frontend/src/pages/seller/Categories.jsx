import { useState } from "react";
import { toast } from "react-hot-toast";
import { Pencil, Tags, Trash2 } from "lucide-react";
import { Button, ConfirmDialog, EmptyState, Field, Input, PageHeader, Skeleton, Textarea } from "../../components/ui";
import api from "../../api/axios";
import useQuery from "../../hooks/useQuery";
import { getErrorMessage, getFieldErrors } from "../../lib/errors";
import "./seller.css";

const ICONS = ["💻", "🎧", "📱", "👕", "👟", "👜", "🏡", "🛋️", "🍳", "🏀", "📚", "💄", "🧸", "🎮", "⌚", "🌿"];
const SUGGESTIONS = ["Electronics", "Audio", "Apparel", "Shoes", "Accessories", "Home & Garden", "Kitchen", "Sports", "Books", "Beauty", "Toys", "Gaming"];
const EMPTY = { name: "", description: "", icon: ICONS[0] };

function CategoryForm({ editing, onSaved, onCancel }) {
  const [form, setForm] = useState(() =>
    editing ? { name: editing.name, description: editing.description || "", icon: editing.icon || ICONS[0] } : EMPTY
  );
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setErrors({ name: "Give the category a name." });
      return;
    }
    setSaving(true);
    try {
      if (editing) await api.patch(`/categories/${editing.id}/`, form);
      else await api.post("/categories/", form);
      toast.success(editing ? "Category updated" : `“${form.name.trim()}” created`);
      setForm(EMPTY);
      setErrors({});
      onSaved();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err, "Couldn't save the category."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card card--pad form-section" onSubmit={submit} noValidate>
      <h2 className="card__title">{editing ? "Edit category" : "New category"}</h2>
      <div className="form-stack">
        <Field label="Name" error={errors.name} required>
          <Input
            list="category-suggestions"
            value={form.name}
            maxLength={120}
            placeholder="e.g. Audio"
            onChange={(e) => {
              setForm((f) => ({ ...f, name: e.target.value }));
              setErrors({});
            }}
          />
        </Field>
        <datalist id="category-suggestions">
          {SUGGESTIONS.map((s) => <option key={s} value={s} />)}
        </datalist>

        <div className="field">
          <span className="field__label" id="icon-label">Icon</span>
          <div className="icon-picker" role="radiogroup" aria-labelledby="icon-label">
            {ICONS.map((icon) => (
              <button
                key={icon}
                type="button"
                role="radio"
                aria-checked={form.icon === icon}
                aria-label={`Icon ${icon}`}
                className="icon-picker__item"
                onClick={() => setForm((f) => ({ ...f, icon }))}
              >
                {icon}
              </button>
            ))}
          </div>
        </div>

        <Field label="Description" error={errors.description} optional>
          <Textarea rows={3} value={form.description} placeholder="What belongs here?"
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
        </Field>

        <div className="form-row-actions">
          {editing && <Button variant="secondary" onClick={onCancel} disabled={saving}>Cancel</Button>}
          <Button type="submit" loading={saving}>{editing ? "Save changes" : "Create category"}</Button>
        </div>
      </div>
    </form>
  );
}

export default function Categories() {
  const { data, loading, error, reload } = useQuery("/categories/my/");
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const categories = data || [];

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/categories/${toDelete.id}/`);
      toast.success(`“${toDelete.name}” deleted`);
      if (editing?.id === toDelete.id) setEditing(null);
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't delete the category."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Catalogue" title="Categories" description="Group your products so shoppers can browse them easily." />

      <div className="categories-layout">
        <CategoryForm
          key={editing?.id ?? "new"}
          editing={editing}
          onSaved={() => { setEditing(null); reload(); }}
          onCancel={() => setEditing(null)}
        />

        <section className="card" aria-labelledby="cat-list-title">
          <div className="card__header list-header">
            <h2 id="cat-list-title" className="card__title">Your categories</h2>
            {!loading && <span className="badge">{categories.length}</span>}
          </div>
          {error ? (
            <EmptyState icon={Tags} title="Couldn't load categories" action={<Button variant="secondary" onClick={reload}>Try again</Button>}>
              {getErrorMessage(error)}
            </EmptyState>
          ) : loading ? (
            <div className="cat-list">{[0, 1, 2].map((i) => <Skeleton key={i} height={64} />)}</div>
          ) : categories.length === 0 ? (
            <EmptyState icon={Tags} title="No categories yet">
              Create your first category with the form. You'll need one before adding products.
            </EmptyState>
          ) : (
            <ul className="cat-list stagger">
              {categories.map((c, i) => (
                <li key={c.id} className={`cat-row${editing?.id === c.id ? " is-editing" : ""}`} style={{ "--i": i }}>
                  <span className="cat-row__icon" aria-hidden="true">{c.icon || "🏷️"}</span>
                  <div className="cat-row__text">
                    <strong>{c.name}</strong>
                    <span className="text-muted">
                      {c.product_count} product{c.product_count === 1 ? "" : "s"}
                      {c.description && ` · ${c.description}`}
                    </span>
                  </div>
                  <div className="cat-row__actions">
                    <Button variant="ghost" size="sm" iconOnly aria-label={`Edit ${c.name}`} title="Edit" onClick={() => setEditing(c)}>
                      <Pencil />
                    </Button>
                    <Button
                      variant="danger-ghost"
                      size="sm"
                      iconOnly
                      aria-label={`Delete ${c.name}`}
                      title={c.product_count ? "Move or delete its products first" : "Delete"}
                      disabled={c.product_count > 0}
                      onClick={() => setToDelete(c)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        tone="danger"
        title="Delete category?"
        description={toDelete && `“${toDelete.name}” will be removed. This can't be undone.`}
        confirmLabel="Delete"
        loading={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}

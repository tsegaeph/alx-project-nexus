import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";

export default function SearchBox({ onSubmitted, autoFocus }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [value, setValue] = useState(() => params.get("q") || "");

  const submit = (e) => {
    e.preventDefault();
    const q = value.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
    onSubmitted?.();
  };

  return (
    <form className="search-box" role="search" onSubmit={submit}>
      <div className="input-group input-group--icon">
        <span className="input-group__icon"><Search /></span>
        <input
          className="input search-box__input"
          type="search"
          placeholder="Search products…"
          aria-label="Search products"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoFocus={autoFocus}
        />
      </div>
    </form>
  );
}

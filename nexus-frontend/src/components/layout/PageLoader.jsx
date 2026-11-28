import { Spinner } from "../ui";

export default function PageLoader() {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <Spinner size="lg" label="Loading page" />
    </div>
  );
}

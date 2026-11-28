import { Compass } from "lucide-react";
import { Button, EmptyState } from "../components/ui";

export default function NotFound() {
  return (
    <div className="container">
      <EmptyState
        icon={Compass}
        title="Page not found"
        action={<Button to="/shop">Back to the shop</Button>}
      >
        The page you&apos;re looking for doesn&apos;t exist or has moved.
      </EmptyState>
    </div>
  );
}

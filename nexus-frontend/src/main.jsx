import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App";
import ServerWakeup from "./components/ServerWakeup";
import ThemeProvider from "./theme/ThemeProvider";
import AuthProvider from "./context/AuthProvider";
import CartProvider from "./context/CartProvider";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/ui.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <App />
          </CartProvider>
        </AuthProvider>
        <ServerWakeup />
        <Toaster
          position="top-center"
          gutter={10}
          containerStyle={{ top: "calc(var(--header-h) + 8px)" }}
          toastOptions={{
            className: "toast",
            duration: 3500,
            success: { iconTheme: { primary: "var(--color-success)", secondary: "var(--color-bg-elevated)" } },
            error: { duration: 5000, iconTheme: { primary: "var(--color-danger)", secondary: "var(--color-bg-elevated)" } },
          }}
        />
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
);

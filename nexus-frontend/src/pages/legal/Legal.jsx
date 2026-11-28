import { Link } from "react-router-dom";
import { PageHeader } from "../../components/ui";
import "./legal.css";

const UPDATED = "November 28, 2026";
const REPO = "https://github.com/tsegaeph/alx-project-nexus";

function Contact() {
  return (
    <p>
      Questions? Open an issue on the project&apos;s{" "}
      <a href={`${REPO}/issues`} target="_blank" rel="noreferrer">GitHub repository</a>.
    </p>
  );
}

export function Privacy() {
  return (
    <div className="container container--narrow legal">
      <PageHeader eyebrow="Legal" title="Privacy policy" description={`Last updated ${UPDATED}`} />
      <div className="card card--pad legal__body">
        <p>
          Nexus is a portfolio project that demonstrates a multi-vendor online store. No real products are sold and no
          payments are processed. This page explains what information the app stores and why.
        </p>

        <h2>What we collect</h2>
        <ul>
          <li><strong>Account details:</strong> your name, username, email address, and whether you shop or sell.</li>
          <li>
            <strong>If you sign in with Google:</strong> your name and email address from your Google account. We never
            receive or store your Google password.
          </li>
          <li><strong>Store activity:</strong> your cart, orders, and the delivery phone number and address you enter at checkout.</li>
          <li><strong>Seller content:</strong> products, images and categories that sellers upload.</li>
        </ul>

        <h2>How it is used</h2>
        <ul>
          <li>To sign you in and keep you signed in.</li>
          <li>To show your cart and orders, and to share delivery details with the seller of the items you order.</li>
          <li>We do not sell your data, show ads, or use third-party tracking or analytics.</li>
        </ul>

        <h2>Where it is stored</h2>
        <p>
          Data is stored in a PostgreSQL database (Neon) and product images on Cloudinary. The app is hosted on Render
          and Vercel. Your browser keeps your sign-in token and theme preference in local storage.
        </p>

        <h2>Deleting your data</h2>
        <p>
          Because this is a demo, the database may be reset at any time. To have your account deleted sooner, open an
          issue on GitHub with the email address you used (don&apos;t include passwords).
        </p>

        <h2>Contact</h2>
        <Contact />
        <p className="legal__back"><Link to="/">← Back to Nexus</Link></p>
      </div>
    </div>
  );
}

export function Terms() {
  return (
    <div className="container container--narrow legal">
      <PageHeader eyebrow="Legal" title="Terms of service" description={`Last updated ${UPDATED}`} />
      <div className="card card--pad legal__body">
        <p>
          Nexus is a portfolio project built to demonstrate software engineering skills. By using it you agree to these
          simple terms.
        </p>

        <h2>It&apos;s a demo</h2>
        <ul>
          <li>No real goods are sold, shipped or paid for. Orders exist only inside the app.</li>
          <li>The service is provided as-is, without guarantees of availability, and data may be reset at any time.</li>
          <li>Demo accounts are shared with other visitors, so don&apos;t enter real personal details there.</li>
        </ul>

        <h2>Your account</h2>
        <ul>
          <li>Keep your sign-in details to yourself. You&apos;re responsible for activity on your account.</li>
          <li>Accounts used to upload illegal, offensive or infringing content may be removed.</li>
        </ul>

        <h2>Content</h2>
        <p>
          Sellers must only upload images and text they have the right to use. Product names and images in the demo
          catalogue are for illustration only.
        </p>

        <h2>Contact</h2>
        <Contact />
        <p className="legal__back"><Link to="/">← Back to Nexus</Link></p>
      </div>
    </div>
  );
}

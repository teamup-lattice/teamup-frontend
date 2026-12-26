import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import Logo from "../../components/Logo";
import { getMyProfile } from "../../services/dashboardService";
import { getProjectById } from "../../services/projectService";
import styles from "./Checkout.module.css";

const LAUNCH_FEE = 2000;
const amountLabel = `₦${new Intl.NumberFormat("en-NG").format(LAUNCH_FEE)}`;
const PREVIEW_CREATOR = "Ada Okafor";
const PREVIEW_PROJECT = {
  title: "Campus Marketplace",
  roles: [{ title: "Product Lead", isOwner: true }],
};

const paymentMethods = [
  {
    id: "card",
    label: "Card",
    description: "Use a debit or credit card.",
    icon: "card",
  },
  {
    id: "bank-transfer",
    label: "Bank transfer",
    description: "Transfer from your banking app.",
    icon: "transfer",
  },
  {
    id: "ussd",
    label: "USSD",
    description: "Pay using your bank’s dialing service.",
    icon: "ussd",
  },
];

function PaymentIcon({ type }) {
  if (type === "card") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="1" />
        <path d="M3 10h18M7 15h4" />
      </svg>
    );
  }

  if (type === "transfer") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 8h15m0 0-4-4m4 4-4 4M20 16H5m0 0 4-4m-4 4 4 4" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 3v18M16 3v18M4 8h16M4 16h16" />
    </svg>
  );
}

function Checkout() {
  const { id } = useParams();
  const [project, setProject] = useState(() => (id ? null : PREVIEW_PROJECT));
  const [creatorName, setCreatorName] = useState(() =>
    id ? "" : PREVIEW_CREATOR,
  );
  const [loadStatus, setLoadStatus] = useState(() =>
    id ? "loading" : "ready",
  );
  const [loadError, setLoadError] = useState("");
  const [selectedMethod, setSelectedMethod] = useState("card");
  const [paymentNotice, setPaymentNotice] = useState("");

  useEffect(() => {
    if (!id) {
      setProject(PREVIEW_PROJECT);
      setCreatorName(PREVIEW_CREATOR);
      setLoadStatus("ready");
      setLoadError("");
      return undefined;
    }

    let isMounted = true;

    getMyProfile()
      .then((response) => {
        if (isMounted) setCreatorName(response?.user?.name ?? "");
      })
      .catch((error) => {
        console.error("Failed to load checkout account details:", error);
      });

    getProjectById(id)
      .then((response) => {
        const nextProject = response?.project ?? response;
        if (!nextProject) throw new Error("Project details were not returned.");
        if (!isMounted) return;
        setProject(nextProject);
        setLoadStatus("ready");
      })
      .catch((error) => {
        if (!isMounted) return;
        setLoadError(error?.message || "We couldn’t load this project.");
        setLoadStatus("failed");
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  const ownerRole =
    project?.roles?.find((role) => role?.isOwner) ?? project?.roles?.[0];
  const projectName = project?.title ?? project?.name ?? "Project";
  const roleName = ownerRole?.title ?? "Project creator";

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link to="/discover" className={styles.logoLink} aria-label="TeamUp discovery">
          <Logo />
        </Link>
        <div className={styles.headerLinks}>
          <span className={styles.accountName}>{creatorName || "Account"}</span>
          <Link to="/settings" className={styles.settingsLink}>
            Settings
          </Link>
        </div>
      </header>

      <main className={styles.content}>
        <nav className={styles.progress} aria-label="Project launch progress">
          <ol>
            <li>1&nbsp; Review</li>
            <li aria-current="step">2&nbsp; Payment</li>
            <li>3&nbsp; Launch</li>
          </ol>
        </nav>

        <div className={styles.intro}>
          <p className={styles.eyebrow}>Project launch fee</p>
          <h1>Checkout</h1>
          <p className={styles.description}>
            Choose how to pay the one-time fee to launch your project.
          </p>
        </div>

        {loadStatus === "loading" && (
          <p className={styles.loading} role="status">Loading checkout details…</p>
        )}

        {loadStatus === "failed" && (
          <Alert variant="error" title="Checkout is unavailable">
            {loadError}
          </Alert>
        )}

        {loadStatus === "ready" && project && (
          <div className={styles.checkoutGrid}>
            <section className={styles.card} aria-labelledby="payment-method-heading">
              <h2 id="payment-method-heading">Payment method</h2>
              <p className={styles.cardDescription}>
                Choose how to pay in Nigerian naira.
              </p>

              <div className={styles.methods} role="radiogroup" aria-label="Payment method">
                {paymentMethods.map((method) => (
                  <label
                    key={method.id}
                    className={`${styles.method} ${selectedMethod === method.id ? styles.methodSelected : ""}`}
                  >
                    <span className={styles.methodIcon}>
                      <PaymentIcon type={method.icon} />
                    </span>
                    <span className={styles.methodText}>
                      <span className={styles.methodName}>{method.label}</span>
                      <span className={styles.methodDescription}>
                        {method.description}
                      </span>
                    </span>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method.id}
                      checked={selectedMethod === method.id}
                      onChange={() => {
                        setSelectedMethod(method.id);
                        setPaymentNotice("");
                      }}
                    />
                  </label>
                ))}
              </div>
            </section>

            <section className={styles.card} aria-labelledby="order-summary-heading">
              <h2 id="order-summary-heading">Order summary</h2>
              <dl className={styles.summary}>
                <div className={styles.summaryRow}>
                  <dt>Project creator</dt>
                  <dd>{creatorName || "—"}</dd>
                </div>
                <div className={styles.summaryRow}>
                  <dt>Project</dt>
                  <dd>{projectName}</dd>
                </div>
                <div className={styles.summaryRow}>
                  <dt>Role</dt>
                  <dd>{roleName}</dd>
                </div>
                <div className={styles.summaryRow}>
                  <dt>Payment type</dt>
                  <dd>One-time</dd>
                </div>
                <div className={`${styles.summaryRow} ${styles.feeRow}`}>
                  <dt>Project launch fee</dt>
                  <dd>{amountLabel}</dd>
                </div>
                <div className={`${styles.summaryRow} ${styles.totalRow}`}>
                  <dt>Total due today</dt>
                  <dd>{amountLabel}</dd>
                </div>
              </dl>

              {paymentNotice && (
                <p className={styles.paymentNotice} role="status">
                  {paymentNotice}
                </p>
              )}
              <div className={styles.payAction}>
                <Button
                  fullWidth
                  onClick={() =>
                    setPaymentNotice("Payment processing isn’t connected yet.")
                  }
                >
                  Pay {amountLabel}
                </Button>
              </div>
              <p className={styles.finePrint}>
                No recurring charges. Collaborators don’t pay to join.
              </p>
            </section>
          </div>
        )}

        <Link className={styles.backLink} to="/discover">
          <span aria-hidden="true">←</span> Back to discovery
        </Link>
      </main>
    </div>
  );
}

export default Checkout;

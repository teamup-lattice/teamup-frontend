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
const DEMO_TRANSACTION_REFERENCE = "TU-261216-0842";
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
  const [paymentView, setPaymentView] = useState("methods");
  const [cardPaymentResult, setCardPaymentResult] = useState("");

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
  const contentClassName =
    paymentView === "transfer" || paymentView === "ussd"
      ? `${styles.content} ${styles.transferContent}`
      : paymentView === "card" || paymentView === "launch"
        ? `${styles.content} ${styles.gatewayContent}`
        : styles.content;

  function handlePay() {
    if (
      selectedMethod === "card" ||
      selectedMethod === "bank-transfer" ||
      selectedMethod === "ussd"
    ) {
      setPaymentView(
        selectedMethod === "bank-transfer"
          ? "transfer"
          : selectedMethod === "ussd"
            ? "ussd"
            : "card",
      );
      setPaymentNotice("");
      return;
    }

    setPaymentNotice("Payment for this method is not connected yet.");
  }

  function selectPaymentMethod(methodId) {
    setSelectedMethod(methodId);
    setPaymentNotice("");
    setCardPaymentResult("");
    if (methodId === "card") setPaymentView("card");
    if (methodId === "bank-transfer") setPaymentView("transfer");
    if (methodId === "ussd") setPaymentView("ussd");
  }

  function simulateSuccessfulPayment() {
    setCardPaymentResult("success");
    setPaymentView("launch");
  }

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

      <main className={contentClassName}>
        <nav className={styles.progress} aria-label="Project launch progress">
          <ol>
            <li>1&nbsp; Review</li>
            <li aria-current={paymentView === "launch" ? undefined : "step"}>
              2&nbsp; Payment
            </li>
            <li aria-current={paymentView === "launch" ? "step" : undefined}>
              3&nbsp; Launch
            </li>
          </ol>
        </nav>

        {paymentView === "launch" && loadStatus === "ready" && project ? (
          <section className={styles.launchCard} aria-labelledby="launch-heading">
            <div className={styles.launchIcon} aria-hidden="true">
              <svg viewBox="0 0 24 24" focusable="false">
                <path d="m5 12.5 4.3 4.2L19 7" />
              </svg>
            </div>
            <p className={`${styles.eyebrow} ${styles.launchEyebrow}`}>
              Payment confirmed
            </p>
            <h1 className={styles.launchTitle} id="launch-heading">
              Payment successful
            </h1>
            <p className={styles.launchDescription}>
              You paid the one-time launch fee. {projectName} is live and
              collaborators can join for free.
            </p>
            <dl className={styles.launchDetails}>
              <div className={styles.launchRow}>
                <dt>Amount paid</dt>
                <dd>{amountLabel}</dd>
              </div>
              <div className={styles.launchRow}>
                <dt>Transaction reference</dt>
                <dd>{DEMO_TRANSACTION_REFERENCE}</dd>
              </div>
              <div className={styles.launchRow}>
                <dt>Project</dt>
                <dd>{projectName}</dd>
              </div>
              <div className={styles.launchRow}>
                <dt>Role</dt>
                <dd>{roleName}</dd>
              </div>
            </dl>
            <span className={styles.launchedBadge}>Project launched</span>
            <div className={styles.launchActions}>
              <Link
                className={styles.launchPrimary}
                to={id ? `/projects/${id}/workspace` : "/projects"}
              >
                {id ? "Continue to Workspace" : "Back to Projects"}
              </Link>
              <Link
                className={styles.launchSecondary}
                to={`/settings/billing/receipts/${DEMO_TRANSACTION_REFERENCE}`}
              >
                View Receipt
              </Link>
            </div>
          </section>
        ) : paymentView !== "methods" ? (
          <div
            className={`${styles.intro} ${styles.gatewayIntro} ${
              paymentView === "transfer" || paymentView === "ussd"
                ? styles.transferIntro
                : ""
            }`}
          >
            <p className={styles.eyebrow}>Payment gateway</p>
            <h1>
              {paymentView === "transfer"
                ? "Pay by bank transfer"
                : paymentView === "ussd"
                  ? "Pay by USSD"
                  : "Pay by card"}
            </h1>
            <p className={styles.description}>
              {projectName} <span aria-hidden="true">·</span> {amountLabel} due today
            </p>
          </div>
        ) : (
          <div className={styles.intro}>
            <p className={styles.eyebrow}>Project launch fee</p>
            <h1>Checkout</h1>
            <p className={styles.description}>
              Choose how to pay the one-time fee to launch your project.
            </p>
          </div>
        )}

        {loadStatus === "loading" && (
          <p className={styles.loading} role="status">Loading checkout details…</p>
        )}

        {loadStatus === "failed" && (
          <Alert variant="error" title="Checkout is unavailable">
            {loadError}
          </Alert>
        )}

        {loadStatus === "ready" && project && paymentView === "methods" && (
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
                    onClick={() => selectPaymentMethod(method.id)}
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
                      onChange={() => selectPaymentMethod(method.id)}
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
                  onClick={handlePay}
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

        {loadStatus === "ready" && project && paymentView === "card" && (
          <section
            className={styles.gatewayCard}
            aria-labelledby="card-details-heading"
          >
            <div className={styles.simulatedNotice} role="note">
              <strong>Simulated payment only</strong>
              <span>
                No money moves in this prototype. Do not enter real payment details.
              </span>
            </div>

            <h2 id="card-details-heading">Card details</h2>
            <div className={styles.cardFields}>
              <label className={styles.cardField}>
                <span>Cardholder name</span>
                <input
                  type="text"
                  value={creatorName || (id ? "" : PREVIEW_CREATOR)}
                  readOnly
                />
              </label>
              <label className={styles.cardField}>
                <span>Card number</span>
                <input type="text" value="•••• •••• •••• 4242" readOnly />
              </label>
              <label className={styles.cardField}>
                <span>Expiration</span>
                <input type="text" value="12 / 30" readOnly />
              </label>
              <label className={styles.cardField}>
                <span>Security code</span>
                <input type="text" value="•••" readOnly />
              </label>
            </div>

            {cardPaymentResult && (
              <p
                className={`${styles.cardResult} ${
                  cardPaymentResult === "success"
                    ? styles.cardResultSuccess
                    : styles.cardResultFailure
                }`}
                role="status"
              >
                {cardPaymentResult === "success"
                  ? "Payment simulated successfully. No money was charged."
                  : "Payment simulation failed. No money was charged. Try again or change the payment method."}
              </p>
            )}

            <div className={styles.gatewayActions}>
              <Button onClick={simulateSuccessfulPayment}>
                Simulate successful payment
              </Button>
              <Button
                variant="secondary"
                onClick={() => setCardPaymentResult("failure")}
              >
                Simulate failed payment
              </Button>
            </div>
            <button
              className={styles.changeMethod}
              type="button"
              onClick={() => {
                setPaymentView("methods");
                setCardPaymentResult("");
              }}
            >
              Change payment method
            </button>
          </section>
        )}

        {loadStatus === "ready" && project && paymentView === "transfer" && (
          <section
            className={styles.transferCard}
            aria-labelledby="transfer-instructions-heading"
          >
            <div className={styles.simulatedNotice} role="note">
              <strong>Simulated payment only</strong>
              <span>
                No money moves in this prototype. Do not enter real payment details.
              </span>
            </div>

            <h2 id="transfer-instructions-heading">Transfer instructions</h2>
            <p className={styles.transferDescription}>
              In the live gateway, these one-time details would expire when the
              payment window closes.
            </p>

            <dl className={styles.transferDetails}>
              <div className={styles.transferRow}>
                <dt>Beneficiary</dt>
                <dd>TeamUp</dd>
              </div>
              <div className={styles.transferRow}>
                <dt>Account</dt>
                <dd>Demo account only</dd>
              </div>
              <div className={styles.transferRow}>
                <dt>Amount</dt>
                <dd>{amountLabel}</dd>
              </div>
              <div className={styles.transferRow}>
                <dt>Transfer reference</dt>
                <dd>{DEMO_TRANSACTION_REFERENCE}</dd>
              </div>
            </dl>

            {cardPaymentResult && (
              <p
                className={`${styles.cardResult} ${
                  cardPaymentResult === "success"
                    ? styles.cardResultSuccess
                    : styles.cardResultFailure
                }`}
                role="status"
              >
                {cardPaymentResult === "success"
                  ? "Payment simulated successfully. No money was charged."
                  : "Payment simulation failed. No money was charged. Try again or change the payment method."}
              </p>
            )}

            <div className={styles.gatewayActions}>
              <Button onClick={simulateSuccessfulPayment}>
                Simulate successful payment
              </Button>
              <Button
                variant="secondary"
                onClick={() => setCardPaymentResult("failure")}
              >
                Simulate failed payment
              </Button>
            </div>
            <button
              className={styles.changeMethod}
              type="button"
              onClick={() => {
                setPaymentView("methods");
                setCardPaymentResult("");
              }}
            >
              Change payment method
            </button>
          </section>
        )}

        {loadStatus === "ready" && project && paymentView === "ussd" && (
          <section
            className={styles.transferCard}
            aria-labelledby="ussd-instructions-heading"
          >
            <div className={styles.simulatedNotice} role="note">
              <strong>Simulated payment only</strong>
              <span>
                No call or payment is started in this prototype. Do not dial real
                payment codes.
              </span>
            </div>

            <h2 id="ussd-instructions-heading">USSD instructions</h2>
            <p className={styles.transferDescription}>
              In a live gateway, your bank would prompt you to approve this
              one-time payment from its USSD menu.
            </p>

            <dl className={styles.transferDetails}>
              <div className={styles.transferRow}>
                <dt>Bank</dt>
                <dd>Demo bank only</dd>
              </div>
              <div className={styles.transferRow}>
                <dt>USSD code</dt>
                <dd>Demo code only</dd>
              </div>
              <div className={styles.transferRow}>
                <dt>Amount</dt>
                <dd>{amountLabel}</dd>
              </div>
              <div className={styles.transferRow}>
                <dt>Payment reference</dt>
                <dd>{DEMO_TRANSACTION_REFERENCE}</dd>
              </div>
            </dl>

            {cardPaymentResult && (
              <p
                className={`${styles.cardResult} ${
                  cardPaymentResult === "success"
                    ? styles.cardResultSuccess
                    : styles.cardResultFailure
                }`}
                role="status"
              >
                {cardPaymentResult === "success"
                  ? "Payment simulated successfully. No money was charged."
                  : "Payment simulation failed. No money was charged. Try again or change the payment method."}
              </p>
            )}

            <div className={styles.gatewayActions}>
              <Button onClick={simulateSuccessfulPayment}>
                Simulate successful payment
              </Button>
              <Button
                variant="secondary"
                onClick={() => setCardPaymentResult("failure")}
              >
                Simulate failed payment
              </Button>
            </div>
            <button
              className={styles.changeMethod}
              type="button"
              onClick={() => {
                setPaymentView("methods");
                setCardPaymentResult("");
              }}
            >
              Change payment method
            </button>
          </section>
        )}

        <Link className={styles.backLink} to="/discover">
          <span aria-hidden="true">←</span> Back to discovery
        </Link>
      </main>
    </div>
  );
}

export default Checkout;

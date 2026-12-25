import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import Card from "../../components/Card";
import { getErrorMessage } from "../../services/errorMessage";
import { getBilling } from "../../services/billingService";
import styles from "./ProjectBilling.module.css";

const subscriptionStatusDetails = {
  active: {
    label: "Active",
    badgeClass: "",
    expiresLabel: "Subscription expires",
    renewalDeadlineLabel: "Renewal deadline",
    noteTitle: "",
    note:
      "Renew before your subscription expires. If you miss that date, development continues for 7 more days.",
    noteClass: "",
  },
  expiring: {
    label: "Expiring Soon",
    badgeClass: "warningBadge",
    expiresLabel: "Subscription expires",
    renewalDeadlineLabel: "Renewal deadline",
    noteTitle: "Your subscription expires soon",
    note:
      "Renew by the expiry date to stay active. If you miss it, you'll have 7 more days to renew before development is put on hold.",
    noteClass: "warningNote",
  },
  grace: {
    label: "Grace Period",
    badgeClass: "warningBadge",
    expiresLabel: "Subscription expired",
    renewalDeadlineLabel: "Renewal deadline",
    noteTitle: "Your subscription has expired",
    note:
      "Development can continue during the 7-day grace period. If payment isn't complete by the renewal deadline, development is automatically put on hold.",
    noteClass: "warningNote",
  },
  onHold: {
    label: "On Hold",
    badgeClass: "errorBadge",
    expiresLabel: "Subscription expired",
    renewalDeadlineLabel: "Renewal deadline passed",
    noteTitle: "Project development is on hold",
    note:
      "The 7-day grace period ended without payment. Renew to reactivate the project and resume development.",
    noteClass: "errorNote",
  },
};

function ProjectBillingContent({ billing }) {
  const { subscription, launchPayments, recentTransaction } = billing;
  const isActiveSubscription = subscription.status === "active";
  const subscriptionStatus = subscriptionStatusDetails[subscription.status];
  const badgeClassName = [
    styles.statusBadge,
    subscriptionStatus.badgeClass
      ? styles[subscriptionStatus.badgeClass]
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <Card
        className={`${styles.billingCard} ${styles.subscriptionCard}`}
        aria-labelledby="monthly-subscription-heading"
      >
        <div className={styles.cardHeader}>
          <div className={styles.cardHeading}>
            <h2
              className={styles.cardTitle}
              id="monthly-subscription-heading"
            >
              {isActiveSubscription
                ? "Monthly subscription"
                : subscription.projectName}
            </h2>
            <p className={styles.cardSubtitle}>
              {isActiveSubscription
                ? `${subscription.projectName} · ${subscription.plan}`
                : "One-month project subscription"}
            </p>
          </div>
          <span className={badgeClassName}>{subscriptionStatus.label}</span>
        </div>

        <dl className={styles.subscriptionDetails}>
          <div className={styles.detail}>
            <dt>{subscriptionStatus.expiresLabel}</dt>
            <dd>{subscription.expiresAt}</dd>
          </div>
          <div className={styles.detail}>
            <dt>{subscriptionStatus.renewalDeadlineLabel}</dt>
            <dd>{subscription.renewalDeadline}</dd>
          </div>
        </dl>

        {subscriptionStatus.noteTitle ? (
          <div
            className={`${styles.renewalNote} ${
              styles[subscriptionStatus.noteClass]
            }`}
          >
            <h3 className={styles.renewalNoteTitle}>
              {subscriptionStatus.noteTitle}
            </h3>
            <p className={styles.renewalNoteText}>
              {subscriptionStatus.note}
            </p>
          </div>
        ) : (
          <p className={styles.renewalNote}>{subscriptionStatus.note}</p>
        )}

        <div className={`${styles.actions} ${styles.subscriptionActions}`}>
          <Button disabled>Renew subscription</Button>
        </div>
      </Card>

      {!isActiveSubscription && (
        <div className={styles.backToBillingActions}>
          <Link className={styles.buttonLink} to="/settings/billing">
            Back to Project Billing
          </Link>
        </div>
      )}

      {isActiveSubscription && (
        <>
          <Card
            className={styles.billingCard}
            aria-labelledby="launch-payments-heading"
          >
            <div className={styles.cardHeader}>
              <div className={styles.cardHeading}>
                <h2 className={styles.cardTitle} id="launch-payments-heading">
                  Project Launch Payments
                </h2>
                <p className={styles.cardSubtitle}>{launchPayments.summary}</p>
              </div>
            </div>

            <div className={styles.launchPanel}>
              <div className={styles.projectHeader}>
                <span className={styles.statusBadge}>
                  {launchPayments.status}
                </span>
                <h3 className={styles.projectName}>
                  {launchPayments.projectName}
                </h3>
              </div>

              <dl className={styles.paymentDetails}>
                <div className={styles.paymentRow}>
                  <dt>Launch fee</dt>
                  <dd>{launchPayments.fee}</dd>
                </div>
                <div className={styles.paymentRow}>
                  <dt>Payment type</dt>
                  <dd>{launchPayments.paymentType}</dd>
                </div>
              </dl>

              <div className={styles.launchActions}>
                <Button variant="secondary" disabled>
                  View fee details
                </Button>
                <p className={styles.helperText}>
                  {launchPayments.creatorNote}
                </p>
                <button className={styles.textButton} type="button" disabled>
                  Finish building
                </button>
              </div>
            </div>
          </Card>

          <Card
            className={styles.billingCard}
            aria-labelledby="recent-transaction-heading"
          >
            <h2 className={styles.cardTitle} id="recent-transaction-heading">
              Recent transaction
            </h2>

            <div className={styles.transactionSummary}>
              <p>
                {recentTransaction.date} · {recentTransaction.projectName}
              </p>
              <p className={styles.transactionAmount}>
                {recentTransaction.amount}
              </p>
            </div>

            <div
              className={`${styles.actions} ${styles.recentTransactionActions}`}
            >
              <Link
                className={styles.buttonLink}
                to={`/settings/billing/receipts/${recentTransaction.transactionId}`}
              >
                View receipt
              </Link>
              <Link
                className={styles.textButton}
                to="/settings/billing/history"
              >
                View payment history
              </Link>
            </div>
          </Card>
        </>
      )}
    </>
  );
}

function ProjectBilling() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({
    key: null,
    status: "loading",
    data: null,
    error: null,
  });

  useEffect(() => {
    let isMounted = true;

    getBilling()
      .then((data) => {
        if (isMounted)
          setResult({ key: attempt, status: "ready", data, error: null });
      })
      .catch((error) => {
        console.error("Failed to load project billing:", error);
        if (isMounted)
          setResult({ key: attempt, status: "error", data: null, error });
      });

    return () => {
      isMounted = false;
    };
  }, [attempt]);

  const status = result.key === attempt ? result.status : "loading";
  const loadError = result.key === attempt ? result.error : null;
  const isSubscriptionOnly =
    status === "ready" && result.data.subscription.status !== "active";

  return (
    <div className={`${styles.page} ${styles.projectBillingPage}`}>
      <header className={styles.intro}>
        <p className={styles.breadcrumb}>Settings / Billing</p>
        <h1 className={styles.heading}>Project Billing</h1>
        <p className={styles.description}>
          {isSubscriptionOnly
            ? `Manage the monthly subscription for ${result.data.subscription.projectName}.`
            : "Manage your monthly subscription, launch payments, and receipts."}
        </p>
      </header>

      {isSubscriptionOnly ? (
        <div className={styles.panel}>
          <ProjectBillingContent billing={result.data} />
        </div>
      ) : (
        <>
          <div
            className={styles.tabs}
            role="tablist"
            aria-label="Billing sections"
          >
            <Link
              className={`${styles.tab} ${styles.selectedTab}`}
              to="/settings/billing"
              role="tab"
              aria-selected="true"
              id="project-billing-tab"
              aria-controls="project-billing-panel"
            >
              Project Billing
            </Link>
            <Link
              className={styles.tab}
              to="/settings/billing/history"
              role="tab"
              aria-selected="false"
            >
              Payment history
            </Link>
          </div>

          <div
            className={styles.panel}
            id="project-billing-panel"
            role="tabpanel"
            aria-labelledby="project-billing-tab"
          >
            {status === "loading" && (
              <p className={styles.loading} role="status">
                Loading billing details…
              </p>
            )}

            {status === "error" && (
              <div className={styles.errorState}>
                <Alert variant="error" title="Billing details could not load">
                  {getErrorMessage(loadError, {
                    fallback:
                      "Billing details could not load. Please try again.",
                  })}
                </Alert>
                <Button onClick={() => setAttempt((count) => count + 1)}>
                  Try again
                </Button>
              </div>
            )}

            {status === "ready" && (
              <ProjectBillingContent billing={result.data} />
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default ProjectBilling;

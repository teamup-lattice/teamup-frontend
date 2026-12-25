import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import Card from "../../components/Card";
import { getErrorMessage } from "../../services/errorMessage";
import { getPaymentHistory } from "../../services/billingService";
import styles from "./ProjectBilling.module.css";

function PaymentHistory() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({
    key: null,
    status: "loading",
    data: null,
    error: null,
  });

  useEffect(() => {
    let isMounted = true;

    getPaymentHistory()
      .then((data) => {
        if (isMounted)
          setResult({ key: attempt, status: "ready", data, error: null });
      })
      .catch((error) => {
        console.error("Failed to load payment history:", error);
        if (isMounted)
          setResult({ key: attempt, status: "error", data: null, error });
      });

    return () => {
      isMounted = false;
    };
  }, [attempt]);

  const status = result.key === attempt ? result.status : "loading";
  const loadError = result.key === attempt ? result.error : null;

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <p className={styles.breadcrumb}>Settings / Billing</p>
        <h1 className={styles.heading}>Payment history</h1>
        <p className={styles.description}>
          Review past payments and find your receipts. All amounts are in
          Nigerian naira.
        </p>
      </header>

      <div className={styles.tabs} role="tablist" aria-label="Billing sections">
        <Link
          className={styles.tab}
          to="/settings/billing"
          role="tab"
          aria-selected="false"
        >
          Project Billing
        </Link>
        <Link
          className={`${styles.tab} ${styles.selectedTab}`}
          to="/settings/billing/history"
          role="tab"
          aria-selected="true"
          aria-controls="payment-history-panel"
          id="payment-history-tab"
        >
          Payment history
        </Link>
      </div>

      <div
        className={styles.panel}
        id="payment-history-panel"
        role="tabpanel"
        aria-labelledby="payment-history-tab"
      >
        {status === "loading" && (
          <p className={styles.loading} role="status">
            Loading payment history…
          </p>
        )}

        {status === "error" && (
          <div className={styles.errorState}>
            <Alert variant="error" title="Payment history could not load">
              {getErrorMessage(loadError, {
                fallback: "Payment history could not load. Please try again.",
              })}
            </Alert>
            <Button onClick={() => setAttempt((count) => count + 1)}>
              Try again
            </Button>
          </div>
        )}

        {status === "ready" && (
          <Card
            className={styles.billingCard}
            aria-labelledby="transactions-heading"
          >
            <h2 className={styles.cardTitle} id="transactions-heading">
              Transactions
            </h2>
            <ul className={styles.transactionList}>
              {result.data.map((transaction) => (
                <li
                  className={styles.transactionRow}
                  key={transaction.transactionId}
                >
                  <div className={styles.transactionInfo}>
                    <h3 className={styles.projectName}>
                      {transaction.projectName}
                    </h3>
                    <p>
                      {transaction.date} · {transaction.transactionId}
                    </p>
                  </div>
                  <p className={styles.transactionAmount}>
                    {transaction.amount}
                  </p>
                  <div className={styles.transactionActions}>
                    <span
                      className={`${styles.statusBadge} ${
                        transaction.status === "Paid"
                          ? styles.paidBadge
                          : styles.failedBadge
                      }`}
                    >
                      {transaction.status}
                    </span>
                    {transaction.receiptId && (
                      <Link
                        className={styles.transactionReceiptLink}
                        to={`/settings/billing/receipts/${transaction.receiptId}`}
                      >
                        View receipt
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}

export default PaymentHistory;

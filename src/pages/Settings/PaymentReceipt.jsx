import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import Card from "../../components/Card";
import { getErrorMessage } from "../../services/errorMessage";
import { getPaymentReceipt } from "../../services/billingService";
import styles from "./ProjectBilling.module.css";

function PaymentReceipt() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({
    key: null,
    status: "loading",
    data: null,
    error: null,
  });
  const requestKey = `${id}:${attempt}`;

  useEffect(() => {
    let isMounted = true;

    getPaymentReceipt(id)
      .then((data) => {
        if (isMounted)
          setResult({ key: requestKey, status: "ready", data, error: null });
      })
      .catch((error) => {
        console.error("Failed to load payment receipt:", error);
        if (isMounted)
          setResult({ key: requestKey, status: "error", data: null, error });
      });

    return () => {
      isMounted = false;
    };
  }, [attempt, id, requestKey]);

  const status = result.key === requestKey ? result.status : "loading";
  const loadError = result.key === requestKey ? result.error : null;

  return (
    <div className={styles.page}>
      <div className={styles.receiptColumn}>
        <header className={`${styles.intro} ${styles.receiptIntro}`}>
          <p className={styles.breadcrumb}>Billing / Receipt</p>
          <h1 className={`${styles.heading} ${styles.receiptHeading}`}>
            Payment receipt
          </h1>
          <p className={styles.description}>TeamUp · Project launch fee</p>
        </header>

        <div className={styles.panel}>
          {status === "loading" && (
            <p className={styles.loading} role="status">
              Loading receipt…
            </p>
          )}

          {status === "error" && (
            <div className={styles.errorState}>
              <Alert variant="error" title="Receipt could not load">
                {getErrorMessage(loadError, {
                  fallback: "Receipt could not load. Please try again.",
                })}
              </Alert>
              <Button onClick={() => setAttempt((count) => count + 1)}>
                Try again
              </Button>
            </div>
          )}

          {status === "ready" &&
            (result.data ? (
              <Card
                className={`${styles.billingCard} ${styles.receiptCard}`}
                aria-labelledby="receipt-heading"
              >
                <h2 className={styles.cardTitle} id="receipt-heading">
                  Receipt {result.data.id}
                </h2>

                <dl className={styles.receiptDetails}>
                  <div className={styles.receiptDetail}>
                    <dt>Project creator</dt>
                    <dd>{result.data.projectCreator}</dd>
                  </div>
                  <div className={styles.receiptDetail}>
                    <dt>Project</dt>
                    <dd>{result.data.project}</dd>
                  </div>
                  <div className={styles.receiptDetail}>
                    <dt>Role</dt>
                    <dd>{result.data.role}</dd>
                  </div>
                  <div className={styles.receiptDetail}>
                    <dt>Transaction</dt>
                    <dd>{result.data.transaction}</dd>
                  </div>
                  <div className={styles.receiptDetail}>
                    <dt>Paid on</dt>
                    <dd>{result.data.paidOn}</dd>
                  </div>
                </dl>

                <div className={styles.amountPaid}>
                  <span>Amount paid</span>
                  <span className={styles.amountValue}>
                    {result.data.amountPaid}
                  </span>
                </div>

                <span
                  className={`${styles.statusBadge} ${styles.smallBadge} ${styles.receiptStatusBadge}`}
                >
                  {result.data.status}
                </span>
                <div className={`${styles.actions} ${styles.receiptActions}`}>
                  <Button
                    onClick={() => navigate("/settings/billing/history")}
                  >
                    Done
                  </Button>
                </div>
              </Card>
            ) : (
              <p className={styles.notFound} role="status">
                Receipt not found
              </p>
            ))}
        </div>
      </div>
    </div>
  );
}

export default PaymentReceipt;

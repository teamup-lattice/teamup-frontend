import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Modal from "../../components/Modal";
import { getErrorMessage } from "../../services/errorMessage";
import {
  finishBillingBuild,
  getBilling,
} from "../../services/billingService";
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

function ProjectBillingContent({
  billing,
  view,
  onViewFeeDetails,
  onFinishBuilding,
  noticeRef,
}) {
  const { subscription, launchPayments, recentTransaction } = billing;
  const isActiveSubscription = subscription.status === "active";
  const isFinished = view === "finished";
  const isFeeSummary = view === "feeSummary";
  const showLaunchPayments = isActiveSubscription || isFinished;
  const subscriptionStatus = subscriptionStatusDetails[subscription.status];
  const badgeClassName = [
    styles.statusBadge,
    subscriptionStatus.badgeClass
      ? styles[subscriptionStatus.badgeClass]
      : "",
  ]
    .filter(Boolean)
    .join(" ");
  const launchPaymentStatus = isFinished
    ? "Finished"
    : isFeeSummary
      ? "Paid"
      : launchPayments.status;
  const launchBadgeClassName = [
    styles.statusBadge,
    isFinished ? styles.finishedBadge : isFeeSummary ? styles.paidBadge : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      {isFeeSummary && (
        <div
          className={styles.billingNotice}
          role="status"
          tabIndex={-1}
          ref={noticeRef}
        >
          <h2 className={styles.billingNoticeTitle}>One-time payment</h2>
          <p className={styles.billingNoticeText}>
            The launch fee was paid once at launch. It doesn&apos;t renew.
          </p>
        </div>
      )}

      {isFinished && (
        <div
          className={`${styles.billingNotice} ${styles.finishedNotice}`}
          role="status"
          tabIndex={-1}
          ref={noticeRef}
        >
          <h2 className={styles.billingNoticeTitle}>Build finished</h2>
          <p className={styles.billingNoticeText}>
            Your one-time launch payment receipt is still available.
          </p>
        </div>
      )}

      {!isFinished && (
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
      )}

      {!isActiveSubscription && !isFinished && (
        <div className={styles.backToBillingActions}>
          <Link className={styles.buttonLink} to="/settings/billing">
            Back to Project Billing
          </Link>
        </div>
      )}

      {showLaunchPayments && (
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
                <p className={styles.cardSubtitle}>
                  {isFinished
                    ? "Only projects you launch appear here."
                    : launchPayments.summary}
                </p>
              </div>
            </div>

            <div className={styles.launchPanel}>
              <div className={styles.projectHeader}>
                <span className={launchBadgeClassName}>
                  {launchPaymentStatus}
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
                {!isFinished && (
                  <Button variant="secondary" onClick={onViewFeeDetails}>
                    View fee details
                  </Button>
                )}
                {!isFinished && (
                  <p className={styles.helperText}>
                    {isFeeSummary
                      ? "Collaborators aren't charged to join or contribute."
                      : launchPayments.creatorNote}
                  </p>
                )}
                {isFinished ? (
                  <Link className={styles.textButton} to="/discover">
                    Browse other projects
                  </Link>
                ) : (
                  <button
                    className={styles.textButton}
                    type="button"
                    onClick={onFinishBuilding}
                  >
                    Finish building
                  </button>
                )}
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
  const [view, setView] = useState("billing");
  const [activeModal, setActiveModal] = useState(null);
  const [isFinishing, setIsFinishing] = useState(false);
  const [finishError, setFinishError] = useState("");
  const noticeRef = useRef(null);
  const skipFocusRestoreRef = useRef(false);
  const shouldRestoreModalFocus = useCallback(
    () => !skipFocusRestoreRef.current,
    [],
  );
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({
    key: null,
    status: "loading",
    data: null,
    error: null,
  });

  const closeModal = () => {
    if (isFinishing) return;
    setActiveModal(null);
    setFinishError("");
  };

  const openFeeDetails = () => {
    skipFocusRestoreRef.current = false;
    setActiveModal("feeDetails");
  };

  const openFinishConfirmation = () => {
    skipFocusRestoreRef.current = false;
    setFinishError("");
    setActiveModal("finish");
  };

  const viewPaymentSummary = () => {
    skipFocusRestoreRef.current = true;
    setView("feeSummary");
    setActiveModal(null);
  };

  const confirmFinish = async () => {
    setFinishError("");
    setIsFinishing(true);
    try {
      const result = await finishBillingBuild();
      if (result?.buildStatus !== "finished") {
        throw new Error("The build could not be marked as finished.");
      }
      skipFocusRestoreRef.current = true;
      setView("finished");
      setActiveModal(null);
    } catch (error) {
      console.error("Failed to finish billing build:", error);
      setFinishError(
        getErrorMessage(error, {
          fallback: "The build could not be finished. Please try again.",
        }),
      );
    } finally {
      setIsFinishing(false);
    }
  };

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

  useEffect(() => {
    if (view === "billing") return;

    noticeRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [view]);

  const status = result.key === attempt ? result.status : "loading";
  const loadError = result.key === attempt ? result.error : null;
  const isSubscriptionOnly =
    status === "ready" && result.data.subscription.status !== "active";
  const isLaunchPaymentView = view !== "billing";

  return (
    <div className={`${styles.page} ${styles.projectBillingPage}`}>
      <header className={styles.intro}>
        <p className={styles.breadcrumb}>Settings / Billing</p>
        <h1 className={styles.heading}>Project Billing</h1>
        <p className={styles.description}>
          {isLaunchPaymentView
            ? "Review your one-time project launch payments and receipts."
            : isSubscriptionOnly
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
              <ProjectBillingContent
                billing={result.data}
                view={view}
                onViewFeeDetails={openFeeDetails}
                onFinishBuilding={openFinishConfirmation}
                noticeRef={noticeRef}
              />
            )}
          </div>
        </>
      )}

      {status === "ready" && activeModal === "feeDetails" && (
        <Modal
          label="PROJECT LAUNCH FEE"
          closeLabel="Close"
          title="About the launch fee"
          onClose={closeModal}
          shouldRestoreFocus={shouldRestoreModalFocus}
          actions={
            <>
              <Button onClick={viewPaymentSummary}>
                View payment summary
              </Button>
              <Button variant="secondary" onClick={closeModal}>
                Go back
              </Button>
            </>
          }
        >
          <div className={styles.launchModalContent}>
            <p className={styles.launchModalText}>
              The creator paid {result.data.launchPayments.fee} once to launch{" "}
              {result.data.launchPayments.projectName}.
            </p>
            <div className={`${styles.billingNotice} ${styles.modalNotice}`}>
              <h3 className={styles.billingNoticeTitle}>
                Payment type: One-time
              </h3>
              <p className={styles.billingNoticeText}>
                Joining and contributing are free.
              </p>
            </div>
          </div>
        </Modal>
      )}

      {status === "ready" && activeModal === "finish" && (
        <Modal
          label="PROJECT LAUNCH FEE"
          closeLabel="Close"
          title="Finish this build?"
          onClose={closeModal}
          isBusy={isFinishing}
          shouldRestoreFocus={shouldRestoreModalFocus}
          actions={
            <>
              <Button
                onClick={confirmFinish}
                loading={isFinishing}
                loadingText="Finishing build..."
              >
                Confirm finish
              </Button>
              <Button
                variant="secondary"
                onClick={closeModal}
                disabled={isFinishing}
              >
                Go back
              </Button>
            </>
          }
        >
          <div className={styles.launchModalContent}>
            <p className={styles.launchModalText}>
              Finish work on {result.data.launchPayments.projectName}. Your
              launch payment receipt will stay in your payment history.
            </p>
            <div className={`${styles.billingNotice} ${styles.modalNotice}`}>
              <h3 className={styles.billingNoticeTitle}>
                Status after confirming: Finished
              </h3>
              <p className={styles.billingNoticeText}>
                Finishing a build doesn&apos;t trigger a charge.
              </p>
            </div>
            {finishError && (
              <Alert variant="error" title="Build could not be finished">
                {finishError}
              </Alert>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

export default ProjectBilling;

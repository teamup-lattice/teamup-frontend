import { useEffect, useState } from "react";
import Button from "../../../components/Button";
import Input from "../../../components/Input";
import Textarea from "../../../components/Textarea";
import useSimulatedAction from "../../../hooks/useSimulatedAction";
import { getMyProfile } from "../../../services/dashboardService";
import styles from "./HelpContact.module.css";

const SUPPORT_EMAIL = "teamupsupport1@gmail.com";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPTY_PROFILE = { name: "", email: "" };
const INITIAL_CONTACT_FORM = { ...EMPTY_PROFILE, message: "" };
const INITIAL_ISSUE_FORM = {
  ...EMPTY_PROFILE,
  category: "Bug Report",
  details: "",
};

function validateIdentity({ name, email }) {
  const errors = {};
  const trimmedEmail = email.trim();

  if (!name.trim()) errors.name = "Enter your full name.";
  if (!trimmedEmail) {
    errors.email = "Enter your email address.";
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = "Enter a valid email address.";
  }

  return errors;
}

function validateContactForm(form) {
  const errors = validateIdentity(form);
  if (!form.message.trim()) {
    errors.message = "Enter your message before submitting.";
  }
  return errors;
}

function validateIssueForm(form) {
  const errors = validateIdentity(form);
  if (!form.details.trim()) {
    errors.details = "Enter your message before submitting.";
  }
  return errors;
}

function HelpContact() {
  const [activeTab, setActiveTab] = useState("contact");
  const [contactForm, setContactForm] = useState(INITIAL_CONTACT_FORM);
  const [issueForm, setIssueForm] = useState(INITIAL_ISSUE_FORM);
  const [contactErrors, setContactErrors] = useState({});
  const [issueErrors, setIssueErrors] = useState({});
  const [copyStatus, setCopyStatus] = useState("idle");
  const contactSubmission = useSimulatedAction();
  const issueSubmission = useSimulatedAction();

  const isIssueReport = activeTab === "issue";
  const activeForm = isIssueReport ? issueForm : contactForm;
  const activeErrors = isIssueReport ? issueErrors : contactErrors;
  const activeSubmission = isIssueReport ? issueSubmission : contactSubmission;
  const isSubmitting = activeSubmission.status === "saving";
  const isSubmitted = activeSubmission.status === "done";
  const submitFailed = activeSubmission.status === "failed";

  useEffect(() => {
    if (!import.meta.env.VITE_API_URL) return undefined;

    let isMounted = true;

    getMyProfile()
      .then((response) => {
        const profile = {
          name: response?.user?.name ?? "",
          email: response?.user?.email ?? "",
        };

        if (!isMounted) return;

        setContactForm((current) => ({ ...current, ...profile }));
        setIssueForm((current) => ({ ...current, ...profile }));
      })
      .catch((error) => {
        console.error("Failed to load account details for support:", error);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  function handleFieldChange(event) {
    const { name, value } = event.target;

    if (isIssueReport) {
      setIssueForm((current) => ({ ...current, [name]: value }));
      setIssueErrors((current) => ({ ...current, [name]: "" }));
      if (submitFailed) issueSubmission.reset();
      return;
    }

    setContactForm((current) => ({ ...current, [name]: value }));
    setContactErrors((current) => ({ ...current, [name]: "" }));
    if (submitFailed) contactSubmission.reset();
  }

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("unavailable");
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    const formErrors = isIssueReport
      ? validateIssueForm(issueForm)
      : validateContactForm(contactForm);
    const fieldOrder = isIssueReport
      ? ["name", "email", "details"]
      : ["name", "email", "message"];

    if (isIssueReport) {
      setIssueErrors(formErrors);
    } else {
      setContactErrors(formErrors);
    }

    const firstInvalidField = fieldOrder.find((field) => formErrors[field]);
    if (firstInvalidField) {
      document.getElementById(firstInvalidField)?.focus();
      return;
    }

    // No support API is available yet; use the shared mock action flow.
    activeSubmission.run();
  }

  function handleAnotherMessage() {
    if (isIssueReport) {
      issueSubmission.reset();
      setIssueErrors({});
      setIssueForm((current) => ({ ...current, details: "" }));
      return;
    }

    contactSubmission.reset();
    setContactErrors({});
    setContactForm((current) => ({ ...current, message: "" }));
  }

  return (
    <div className={styles.page}>
      <div className={styles.main}>
        <div className={styles.intro}>
          <h1 className={styles.heading}>Help &amp; Contact</h1>
          <p className={styles.description}>
            Get help with your account, projects, and TeamUp features.
          </p>
        </div>

        <section className={styles.emailCard} aria-labelledby="teamup-email-heading">
          <div className={styles.emailDetails}>
            <h2 className={styles.emailHeading} id="teamup-email-heading">
              Email TeamUp
            </h2>
            <a className={styles.emailAddress} href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>
          </div>
          <button
            className={styles.copyButton}
            type="button"
            onClick={handleCopyEmail}
          >
            {copyStatus === "copied" ? "Copied" : "Copy email"}
          </button>
          <span className={styles.visuallyHidden} aria-live="polite">
            {copyStatus === "copied"
              ? "Support email copied."
              : copyStatus === "unavailable"
                ? "Clipboard access is unavailable. Select and copy the email address."
                : ""}
          </span>
        </section>

        <section className={styles.formCard} aria-labelledby="help-form-heading">
          <div className={styles.tabs} role="tablist" aria-label="Support request type">
            <button
              className={`${styles.tab} ${activeTab === "contact" ? styles.tabActive : ""}`}
              id="contact-support-tab"
              type="button"
              role="tab"
              aria-selected={activeTab === "contact"}
              aria-controls="support-form-panel"
              onClick={() => setActiveTab("contact")}
            >
              Contact Support
            </button>
            <button
              className={`${styles.tab} ${activeTab === "issue" ? styles.tabActive : ""}`}
              id="report-issue-tab"
              type="button"
              role="tab"
              aria-selected={activeTab === "issue"}
              aria-controls="support-form-panel"
              onClick={() => setActiveTab("issue")}
            >
              Report an Issue
            </button>
          </div>

          <div
            className={styles.formPanel}
            id="support-form-panel"
            role="tabpanel"
            aria-labelledby={isIssueReport ? "report-issue-tab" : "contact-support-tab"}
          >
            {isSubmitted && (
              <div className={styles.successNotice} role="status">
                <h3 className={styles.successHeading}>
                  {isIssueReport ? "Issue reported" : "Message sent"}
                </h3>
                <p className={styles.successText}>
                  We&apos;ll follow up at {activeForm.email}.
                </p>
              </div>
            )}
            {submitFailed && (
              <p className={styles.submitError} role="alert">
                We couldn&apos;t send your {isIssueReport ? "report" : "message"}. Try again or
                email TeamUp directly.
              </p>
            )}
            <h2 className={styles.formHeading} id="help-form-heading">
              {isIssueReport ? "Tell us what went wrong" : "How can we help?"}
            </h2>
            <p className={styles.formDescription}>
              {isIssueReport
                ? "Include what you expected and what actually happened."
                : "Your name and email are filled in from your TeamUp account."}
            </p>

            <form className={styles.form} onSubmit={handleSubmit} noValidate>
              <div className={styles.fields}>
                <Input
                  id="name"
                  label="Full Name"
                  name="name"
                  value={activeForm.name}
                  onChange={handleFieldChange}
                  required
                  error={activeErrors.name}
                  autoComplete="name"
                  disabled={isSubmitting || isSubmitted}
                />
                <Input
                  id="email"
                  label="Email Address"
                  name="email"
                  type="email"
                  value={activeForm.email}
                  onChange={handleFieldChange}
                  required
                  error={activeErrors.email}
                  autoComplete="email"
                  disabled={isSubmitting || isSubmitted}
                />
              </div>

              {isIssueReport ? (
                <>
                  <div className={styles.categoryField}>
                    <Input
                      id="category"
                      label="Inquiry Category"
                      name="category"
                      value={issueForm.category}
                      onChange={handleFieldChange}
                      disabled={isSubmitting || isSubmitted}
                    />
                  </div>
                  <div className={styles.messageField}>
                    <Textarea
                      id="details"
                      label="Issue details"
                      name="details"
                      value={isSubmitted ? "" : issueForm.details}
                      onChange={handleFieldChange}
                      placeholder="What happened? Include steps to reproduce the issue."
                      required
                      error={issueErrors.details}
                      rows={3}
                      disabled={isSubmitting || isSubmitted}
                    />
                  </div>
                </>
              ) : (
                <div className={styles.messageField}>
                  <Textarea
                    id="message"
                    label="Message Body"
                    name="message"
                    value={isSubmitted ? "" : contactForm.message}
                    onChange={handleFieldChange}
                    placeholder="Share what you need help with..."
                    required
                    error={contactErrors.message}
                    rows={3}
                    disabled={isSubmitting || isSubmitted}
                  />
                </div>
              )}

              <div className={styles.formActions}>
                {isSubmitted ? (
                  <Button type="button" onClick={handleAnotherMessage}>
                    Send another message
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    loading={isSubmitting}
                    loadingText="Submitting..."
                  >
                    {isIssueReport ? "Submit report" : "Submit"}
                  </Button>
                )}
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}

export default HelpContact;

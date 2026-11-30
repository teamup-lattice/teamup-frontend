import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Alert from "../../../../components/Alert";
import Button from "../../../../components/Button";
import Skeleton from "../../../../components/Skeleton";
import {
  getProjectContributions,
  saveOwnReview,
  updateContribution,
} from "../../../../services/contributionsService";
import { getErrorMessage } from "../../../../services/errorMessage";
import DoneTaskList from "../../shared/DoneTaskList";
import StatusTag, { getContributionStatusLabel } from "../../shared/StatusTag";
import { useContribution } from "../../shared/useContribution";
import { useContributionContext } from "../../shared/useContributionContext";
import { SEP, formatDate } from "../../workspaceFormat";
import shared from "../shared.module.css";
import ReviewCard from "./ReviewCard";
import styles from "./ContributionSummary.module.css";

// "My contribution summary": a member reviews the wording of their own
// contribution (built from their saved Done tasks) and saves it as Reviewed.
// A teammate then confirms it on the Teammate confirmation screen.
function ContributionSummary() {
  const { loading, members, me, ownerName, doneTasksOf } = useContributionContext();
  const { projectId } = useParams();
  const { search } = useLocation();
  const navigate = useNavigate();

  const input = useMemo(
    () =>
      loading
        ? null
        : {
            member: me,
            members: members.length > 0 ? members : [me],
            tasks: doneTasksOf(me),
            ownerName,
          },
    [loading, me, members, doneTasksOf, ownerName],
  );

  const { isLoading, data, error, retry, update } = useContribution({
    projectId,
    input,
  });

  const contributionParam = useMemo(
    () => new URLSearchParams(search).get("contribution"),
    [search],
  );
  const [lookupAttempt, setLookupAttempt] = useState(0);
  const [lookupResult, setLookupResult] = useState({
    key: null,
    status: "idle",
    error: "",
  });
  const lookupKey = contributionParam
    ? `${contributionParam}|${lookupAttempt}`
    : null;

  useEffect(() => {
    if (!contributionParam || loading) return undefined;
    let isCurrent = true;

    getProjectContributions(projectId)
      .then((contributions) => {
        if (!isCurrent) return;
        const contribution = contributions.find(
          (item) => item.id === String(contributionParam),
        );
        const memberId =
          contribution?.member?.user?.id ??
          contribution?.member?.userId ??
          contribution?.member?.id;
        const currentUserId = me?.user?.id ?? me?.userId ?? me?.id;
        const isAuthor = Boolean(
          memberId &&
            currentUserId &&
            String(memberId) === String(currentUserId),
        );

        if (contribution && memberId && !isAuthor) {
          navigate(
            `/projects/${projectId}/workspace/contributions/review/${encodeURIComponent(memberId)}`,
            { replace: true },
          );
          return;
        }

        setLookupResult({ key: lookupKey, status: "done", error: "" });
      })
      .catch((lookupError) => {
        if (!isCurrent) return;
        console.error("Failed to resolve contribution link:", lookupError);
        setLookupResult({
          key: lookupKey,
          status: "error",
          error: getErrorMessage(lookupError, {
            fallback: "Something went wrong. Try again.",
          }),
        });
      });

    return () => {
      isCurrent = false;
    };
  }, [contributionParam, loading, lookupKey, me, navigate, projectId]);

  const lookupPending =
    Boolean(contributionParam) &&
    (loading || lookupResult.key !== lookupKey);
  const lookupError =
    contributionParam && lookupResult.status === "error"
      ? lookupResult.error
      : "";

  const [saveStatus, setSaveStatus] = useState("idle"); // idle | saving | error
  const [saveErrorMessage, setSaveErrorMessage] = useState("");
  const [resubmitStatus, setResubmitStatus] = useState("idle"); // idle | resubmitting | error
  const [resubmitErrorMessage, setResubmitErrorMessage] = useState("");
  const [justSaved, setJustSaved] = useState(false);
  const [resubmitted, setResubmitted] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const savingRef = useRef(false);
  const resubmittingRef = useRef(false);

  useEffect(() => {
    if (!resubmitted) return undefined;
    const timer = setTimeout(() => setResubmitted(false), 5000);
    return () => clearTimeout(timer);
  }, [resubmitted]);

  const workspacePath = `/projects/${projectId}/workspace`;
  const completionPath = `${workspacePath}/completion${search}`;

  async function handleSave(review) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaveStatus("saving");
    setSaveErrorMessage("");
    setJustSaved(false);
    try {
      const saved = await saveOwnReview(projectId, me.id, review, {
        existingId: data.contributionId,
      });
      update(saved);
      setFormVersion((version) => version + 1);
      setSaveStatus("idle");
      setJustSaved(true);
    } catch (saveError) {
      console.error("Failed to save own review:", saveError);
      if (saveError?.contributionId) {
        update({ contributionId: saveError.contributionId });
      }
      setSaveErrorMessage(saveError.message || "Couldn't save your review");
      setSaveStatus("error");
      savingRef.current = false;
    }
  }

  async function handleResubmit(review) {
    if (resubmittingRef.current) return;
    resubmittingRef.current = true;
    setResubmitStatus("resubmitting");
    setResubmitErrorMessage("");
    setJustSaved(false);
    setResubmitted(false);
    try {
      const saved = await updateContribution(projectId, data.contributionId, {
        title: review.summary,
        description: review.note,
      });
      update({
        summary: saved.title || review.summary,
        note: saved.description ?? review.note,
        status: saved.status,
        isChangesRequested: false,
        acknowledged: false,
        reviewedOn: "",
        memberAcknowledgedAt: null,
      });
      setFormVersion((version) => version + 1);
      setResubmitStatus("idle");
      setResubmitted(true);
    } catch (resubmitError) {
      console.error("Failed to resubmit contribution:", resubmitError);
      setResubmitErrorMessage(
        getErrorMessage(resubmitError, {
          fallback: "Couldn't resubmit your contribution. Try again.",
        }),
      );
      setResubmitStatus("error");
    } finally {
      resubmittingRef.current = false;
    }
  }

  if (isLoading || lookupPending) {
    return (
      <div aria-busy="true">
        <h2 className={shared.title}>My contribution summary</h2>
        <p className={styles.srOnly} role="status">
          Loading your contribution summary…
        </p>

        <div aria-hidden="true">
          <div className={shared.small}>
            <Skeleton variant="row" width="42%" height="var(--space-3)" />
          </div>
          <div className={styles.statusRow}>
            <Skeleton variant="bar" width="128px" height="28px" />
          </div>

          <div className={styles.layout}>
            <div className={styles.column}>
              <article className={shared.card}>
                <div className={styles.person}>
                  <Skeleton variant="avatar" />
                  <Skeleton
                    variant="row"
                    width="40%"
                    height="var(--space-3)"
                  />
                </div>

                <div className={styles.formStack}>
                  <div className={styles.skeletonStack}>
                    <Skeleton
                      variant="title"
                      width="38%"
                      height="var(--space-4)"
                    />
                    <Skeleton variant="bar" width="100%" height="96px" />
                  </div>
                  <div className={styles.skeletonStack}>
                    <Skeleton
                      variant="title"
                      width="30%"
                      height="var(--space-4)"
                    />
                    <Skeleton variant="bar" width="100%" height="64px" />
                  </div>
                </div>

                <div className={styles.noteBox}>
                  <div className={styles.skeletonStack}>
                    <Skeleton
                      variant="row"
                      width="82%"
                      height="var(--space-3)"
                    />
                    <Skeleton
                      variant="row"
                      width="64%"
                      height="var(--space-3)"
                    />
                  </div>
                </div>

                <div className={styles.actions}>
                  <Skeleton variant="button" width="140px" />
                  <Skeleton variant="button" width="120px" />
                </div>
              </article>
            </div>

            <section className={styles.column}>
              <div className={shared.cardTitle}>
                <Skeleton
                  variant="title"
                  width="52%"
                  height="var(--space-5)"
                />
              </div>
              <article className={shared.card}>
                {[0, 1, 2].map((index) => (
                  <div className={styles.skeletonTaskRow} key={index}>
                    <Skeleton
                      variant="title"
                      width="68%"
                      height="var(--space-4)"
                    />
                    <Skeleton
                      variant="row"
                      width="46%"
                      height="var(--space-3)"
                    />
                    <Skeleton
                      variant="row"
                      width="32%"
                      height="var(--space-3)"
                    />
                  </div>
                ))}
              </article>
            </section>
          </div>
        </div>
      </div>
    );
  }

  if (lookupError) {
    return (
      <div>
        <h2 className={shared.title}>My contribution summary</h2>
        <Alert variant="error" title="Couldn't open contribution">
          {lookupError}
        </Alert>
        <Button
          fullWidth
          onClick={() => setLookupAttempt((count) => count + 1)}
        >
          Retry
        </Button>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div>
        <h2 className={shared.title}>My contribution summary</h2>
        <Alert variant="error" title="Couldn't load your contribution summary">
          {error || "Something went wrong. Try again."}
        </Alert>
        <Button fullWidth onClick={retry}>
          Retry
        </Button>
      </div>
    );
  }

  const taskCount = data.tasks.length;
  const isReviewed = Boolean(
    data.reviewedOn || data.acknowledged || data.memberAcknowledgedAt,
  );
  const isConfirmed = Boolean(data.confirmedBy);

  const reviews = Array.isArray(data.reviews) ? data.reviews : [];
  const latestReview = [...reviews].sort((a, b) => {
    const aTime = Date.parse(a.createdAt);
    const bTime = Date.parse(b.createdAt);
    return (Number.isNaN(bTime) ? 0 : bTime) - (Number.isNaN(aTime) ? 0 : aTime);
  })[0] ?? null;

  const isChangesRequested = Boolean(data.isChangesRequested);
  // A changes-requested contribution stays editable even after the member
  // acknowledged the earlier wording; resubmitting clears that acknowledgement.
  const isLocked = isConfirmed || (isReviewed && !isChangesRequested);
  const lockedReason = isConfirmed ? "confirmed" : "reviewed";

  if (taskCount === 0) {
    return (
      <div>
        <h2 className={shared.title}>My contribution summary</h2>
        <p className={shared.small}>
          {data.member}
          {SEP}
          {data.role}
        </p>
        <div className={styles.banner}>
          <Alert variant="info" title="No Done tasks yet">
            Your contribution summary is built from saved Done tasks. Mark a task Done with
            evidence, then come back to review your wording.
          </Alert>
        </div>
        <div className={styles.actions}>
          <Button onClick={() => navigate(`${workspacePath}/tasks${search}`)}>Go to Tasks</Button>
          <Button variant="secondary" onClick={() => navigate(completionPath)}>
            Back to Project completion
          </Button>
        </div>
      </div>
    );
  }

  let banner = null;
  if (isChangesRequested) {
    banner = (
      <Alert
        variant="warning"
        title={`Changes requested${latestReview?.reviewer?.name ? ` by ${latestReview.reviewer.name}` : ""}`}
      >
        {latestReview?.note || "A teammate requested changes to your contribution wording."}
      </Alert>
    );
  } else if (isConfirmed) {
    banner = (
      <Alert variant="success" title={`Confirmed by ${data.confirmedBy}`}>
        {data.confirmedBy} confirmed your contribution wording on {formatDate(data.confirmedOn)}.
        This is a teammate confirmation of wording, not a verified impact claim.
      </Alert>
    );
  } else if (resubmitted) {
    banner = (
      <Alert variant="success" title="Contribution resubmitted">
        Your revised wording is back in review. Acknowledge it again below so{" "}
        {data.reviewer} can confirm it.
      </Alert>
    );
  } else if (justSaved) {
    banner = (
      <Alert variant="success" title="Contribution reviewed">
        Your wording is saved. Awaiting {data.reviewer} to confirm it.
      </Alert>
    );
  }

  return (
    <div>
      <h2 className={shared.title}>My contribution summary</h2>
      <p className={shared.small}>
        {data.member}
        {SEP}
        {data.role}
      </p>

      {banner && <div className={styles.banner}>{banner}</div>}

      {!isConfirmed && (
        <p className={styles.statusRow}>
          <StatusTag
            status={getContributionStatusLabel({
              status: isConfirmed ? "CONFIRMED" : "PENDING_REVIEW",
              reviews,
            })}
          />
        </p>
      )}

      <div className={styles.layout}>
        <div className={styles.column}>
          <ReviewCard
            key={formVersion}
            saved={{ summary: data.summary, note: data.note }}
            locked={isLocked}
            lockedReason={lockedReason}
            taskCount={taskCount}
            reviewer={data.reviewer}
            status={isChangesRequested ? resubmitStatus : saveStatus}
            errorMessage={
              isChangesRequested ? resubmitErrorMessage : saveErrorMessage
            }
            resubmit={isChangesRequested}
            onSave={isChangesRequested ? handleResubmit : handleSave}
            onCancel={() => navigate(completionPath)}
          />
        </div>

        <section className={styles.column} aria-labelledby="own-tasks-title">
          <h3 id="own-tasks-title" className={shared.cardTitle}>
            Saved Done tasks{SEP}
            {taskCount}
          </h3>
          <DoneTaskList
            tasks={data.tasks}
            projectId={projectId}
            taskPath={(taskId) => `${workspacePath}/tasks/${taskId}${search}`}
          />
        </section>
      </div>
    </div>
  );
}

export default ContributionSummary;

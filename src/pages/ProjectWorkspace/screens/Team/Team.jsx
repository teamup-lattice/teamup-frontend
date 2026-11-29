import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Alert from "../../../../components/Alert";
import Button from "../../../../components/Button";
import EmptyState from "../../../../components/EmptyState";
import Input from "../../../../components/Input";
import Skeleton from "../../../../components/Skeleton";
import Textarea from "../../../../components/Textarea";
import { getErrorMessage } from "../../../../services/errorMessage";
import { leaveWorkspaceProject } from "../../../../services/workspaceMembersService";
import { useWorkspace } from "../../useWorkspace";
import styles from "./Team.module.css";

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function MemberSummaryModal({ member, onClose }) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    previousFocusRef.current = document.activeElement;
    closeButtonRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
      const previous = previousFocusRef.current;
      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus();
      }
    };
  }, []);

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }

    if (event.key !== "Tab") return;

    const items = Array.from(
      dialogRef.current?.querySelectorAll(FOCUSABLE) ?? [],
    );
    if (items.length === 0) return;

    const first = items[0];
    const last = items[items.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const handleOverlayClick = (event) => {
    if (event.target === event.currentTarget) onClose();
  };

  const isOwner = member.accessLevel === "OWNER";
  const roleLabel = member.role || (isOwner ? "Project owner" : "");
  const accessLabel = member.accessLevel
    ? member.accessLevel.charAt(0) + member.accessLevel.slice(1).toLowerCase()
    : "Not provided";
  const initial = (member.name || "?").charAt(0).toUpperCase();

  return (
    <div className={styles.modalOverlay} onClick={handleOverlayClick}>
      <div
        className={styles.modalDialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-summary-title"
        ref={dialogRef}
        onKeyDown={handleKeyDown}
      >
        <div className={styles.modalHeader}>
          <div className={styles.modalIdentity}>
            <div className={styles.modalAvatar} aria-hidden="true">
              {initial}
            </div>
            <h3 className={styles.modalTitle} id="member-summary-title">
              {member.name || "Member"}
            </h3>
            {roleLabel && <p className={styles.modalRole}>{roleLabel}</p>}
          </div>
          <button
            type="button"
            className={styles.modalClose}
            onClick={onClose}
            ref={closeButtonRef}
            aria-label="Close member summary"
          >
            ×
          </button>
        </div>

        <div className={styles.modalBody}>
          <span
            className={`${styles.accessBadge} ${
              isOwner ? styles.accessOwner : styles.accessMember
            }`}
          >
            {accessLabel}
          </span>

          <dl className={styles.stats}>
            <div className={styles.statCard}>
              <dt className={styles.statLabel}>Joined</dt>
              <dd className={styles.statValue}>
                {member.acceptedDate || "Date not provided"}
              </dd>
            </div>
            <div className={styles.statCard}>
              <dt className={styles.statLabel}>Open tasks</dt>
              <dd className={styles.statValue}>
                {member.openTaskCount != null
                  ? member.openTaskCount
                  : "Not provided"}
              </dd>
            </div>
            {member.hoursPerWeek != null && (
              <div className={styles.statCard}>
                <dt className={styles.statLabel}>Hours per week</dt>
                <dd className={styles.statValue}>
                  {member.hoursPerWeek} h / week
                </dd>
              </div>
            )}
          </dl>
        </div>

        <div className={styles.modalActions}>
          <Button type="button" fullWidth onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

function Team() {
  const {
    isOwner,
    canManageMembers,
    members,
    project,
    currentUser,
    workspaceLoading,
    workspaceError,
    membersLoading,
    membersError,
    retryWorkspace,
  } = useWorkspace();
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [editingMember, setEditingMember] = useState(null);
  const [draftRole, setDraftRole] = useState("");
  const [summaryMember, setSummaryMember] = useState(null);

  const [isConfirmingLeave, setIsConfirmingLeave] = useState(false);
  const [leaveReason, setLeaveReason] = useState("");
  const [isLeaving, setIsLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState("");

  const handleLeaveProject = async () => {
    if (isLeaving) return;
    setIsLeaving(true);
    setLeaveError("");
    try {
      await leaveWorkspaceProject(projectId, { reason: leaveReason });
      navigate("/projects");
    } catch (error) {
      setLeaveError(
        getErrorMessage(error, {
          fallback: "Failed to leave project.",
          byStatus: {
            404: "Project or membership not found. You may have already been removed.",
            409: "The project owner cannot leave the project.",
          },
        }),
      );
      setIsLeaving(false);
    }
  };

  const resetEdit = () => {
    setEditingMember(null);
    setDraftRole("");
  };

  const openEdit = (member) => {
    setEditingMember(String(member.id));
    setDraftRole(member.role);
  };

  const confirmRoleSave = () => {
    setEditingMember(null);
  };

  if (workspaceLoading || membersLoading) {
    return (
      <section className={styles.page}>
        <h2 className={styles.pageTitle}>Team</h2>
        <p role="status">Loading team members…</p>
        <div className={styles.loadingList}>
          <Skeleton />
          <Skeleton />
        </div>
      </section>
    );
  }

  if (workspaceError || membersError) {
    return (
      <section className={styles.page}>
        <h2 className={styles.pageTitle}>Team</h2>
        <Alert variant="error" title="Couldn't load team members">
          {workspaceError || membersError}
        </Alert>
        <Button fullWidth onClick={retryWorkspace}>
          Retry
        </Button>
      </section>
    );
  }

  return (
    <section className={styles.page}>
      <h2 className={styles.pageTitle}>Team</h2>
      <p className={styles.subtitle}>{members.length} joined members</p>

      {members.length === 0 && (
        <EmptyState title="No active members" text="There are no active members to show." />
      )}

      {members.map((member) => {
        const isEditing = editingMember === String(member.id);
        const isMemberOwner =
          member.accessLevel === "OWNER" ||
          (project.ownerId != null &&
            String(member.userId) === String(project.ownerId));
        const isCurrentUser =
          Boolean(currentUser?.id) &&
          String(member.userId) === String(currentUser.id);
        if (isEditing) {
          return (
            <div key={member.id} className={styles.memberCard}>
              <div className={styles.memberHeader}>
                <div className={styles.avatar}>{(member.name || "?").charAt(0)}</div>
                <div>
                  <h3 className={styles.memberName}>{member.name}</h3>
                  <p className={styles.memberRole}>Editing role</p>
                </div>
              </div>

              <Input label="Member" value={member.name} disabled />
              <Input
                label="Role"
                required
                value={draftRole}
                onChange={(event) => setDraftRole(event.target.value)}
              />
              <Button type="button" fullWidth onClick={confirmRoleSave}>Confirm role changes</Button>
              <Button type="button" variant="secondary" fullWidth onClick={resetEdit}>Cancel</Button>
            </div>
          );
        }

        return (
          <div key={member.id} className={styles.memberCard}>
            <div className={styles.memberHeader}>
              <div className={styles.avatar}>{(member.name || "?").charAt(0)}</div>
              <p className={styles.memberName}>
                {member.name}
                {member.role ? ` · ${member.role}` : ""}
              </p>
            </div>

            {member.role && <p className={styles.memberRole}>{member.role}</p>}
            <p className={styles.memberResponsibilities}>
              Access level: {member.accessLevel || "Not provided"}
            </p>
            <p className={styles.metaLine}>
              Joined {member.acceptedDate || "Date not provided"}
              {member.hoursPerWeek != null &&
                ` · ${member.hoursPerWeek} h / week`}
              {member.openTaskCount != null &&
                ` · ${member.openTaskCount} open tasks`}
            </p>
            <button
              type="button"
              className={styles.linkButton}
              onClick={() => setSummaryMember(member)}
            >
              View member summary
            </button>

            {isOwner && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  disabled
                  title="Role editing is coming soon"
                  onClick={() => openEdit(member)}
                >
                  Edit role
                </Button>
              </>
            )}

            {canManageMembers && !isMemberOwner && (
              <Link
                className={styles.linkButton}
                to={`./release-role?member=${encodeURIComponent(member.id)}`}
              >
                Review release of {member.name}&apos;s role
              </Link>
            )}

            {isCurrentUser && !isMemberOwner && !isOwner && (
              <div style={{ marginTop: "8px" }}>
                {isConfirmingLeave ? (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                      padding: "16px",
                      border: "1px solid var(--color-border-subtle)",
                      borderRadius: "8px",
                      background: "var(--color-card)",
                    }}
                  >
                    <Alert variant="warning" title="Leave project?">
                      You will be removed from this project and your active tasks will be unassigned.
                    </Alert>
                    {leaveError && (
                      <Alert variant="error" title="Couldn't leave project">
                        {leaveError}
                      </Alert>
                    )}
                    <Textarea
                      label="Reason for leaving (optional)"
                      placeholder="Add an optional reason (max 500 characters)"
                      value={leaveReason}
                      maxLength={500}
                      helperText={`${500 - leaveReason.length} characters left`}
                      onChange={(event) => setLeaveReason(event.target.value)}
                      disabled={isLeaving}
                    />
                    <div style={{ display: "flex", gap: "12px" }}>
                      <Button
                        type="button"
                        variant="secondary"
                        fullWidth
                        onClick={() => {
                          setIsConfirmingLeave(false);
                          setLeaveReason("");
                          setLeaveError("");
                        }}
                        disabled={isLeaving}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        fullWidth
                        onClick={handleLeaveProject}
                        loading={isLeaving}
                        loadingText="Leaving…"
                      >
                        Confirm leave
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="danger"
                    fullWidth
                    onClick={() => {
                      setIsConfirmingLeave(true);
                      setLeaveError("");
                    }}
                  >
                    Leave project
                  </Button>
                )}
              </div>
            )}
          </div>
        );
      })}

      {summaryMember && (
        <MemberSummaryModal
          member={summaryMember}
          onClose={() => setSummaryMember(null)}
        />
      )}
    </section>
  );
}

export default Team;

import { useState } from "react";
import { getErrorMessage } from "../services/errorMessage";
import { downloadEvidenceFile } from "../services/evidenceDownload";
import styles from "./EvidenceDownloadLink.module.css";

function EvidenceDownloadLink({
  url,
  name,
  fileType,
  className,
  target = "_blank",
  rel = "noopener noreferrer",
  children,
}) {
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  async function handleClick(event) {
    event.preventDefault();
    if (status === "downloading") return;

    setStatus("downloading");
    setError("");

    try {
      await downloadEvidenceFile(url, { name, fileType });
      setStatus("idle");
    } catch (downloadError) {
      setStatus("error");
      setError(
        getErrorMessage(downloadError, {
          fallback: "Couldn't download this file. Try again.",
          network:
            "Couldn't download this file. Check your connection and try again.",
        }),
      );
    }
  }

  return (
    <>
      <a
        className={className}
        href={url}
        target={target}
        rel={rel}
        onClick={handleClick}
        aria-busy={status === "downloading"}
        aria-disabled={status === "downloading"}
      >
        {status === "downloading" ? "Downloading…" : children}
      </a>
      {error && (
        <span className={styles.error} role="alert">
          {error}
        </span>
      )}
    </>
  );
}

export default EvidenceDownloadLink;

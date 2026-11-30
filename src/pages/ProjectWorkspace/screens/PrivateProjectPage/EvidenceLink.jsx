import EvidenceDownloadLink from "../../../../components/EvidenceDownloadLink";
import { isCloudinaryRawUrl } from "../../../../services/evidenceDownload";

// Opens a saved file or link in a new tab. Mock files use url "#"; those
// are inert until the backend returns real (signed) urls.
function EvidenceLink({ evidence, className, children }) {
  const isPlaceholder = !evidence.url || evidence.url === "#";

  if (!isPlaceholder && isCloudinaryRawUrl(evidence.url)) {
    return (
      <EvidenceDownloadLink
        url={evidence.url}
        name={evidence.name || evidence.title}
        fileType={evidence.type}
        className={className}
      >
        {children}
      </EvidenceDownloadLink>
    );
  }

  return (
    <a
      className={className}
      href={isPlaceholder ? "#" : evidence.url}
      target={isPlaceholder ? undefined : "_blank"}
      rel={isPlaceholder ? undefined : "noopener noreferrer"}
      onClick={isPlaceholder ? (event) => event.preventDefault() : undefined}
    >
      {children}
    </a>
  );
}

export default EvidenceLink;

import { Copy, Download, FileText } from "lucide-react";
import toast from "react-hot-toast";

import Modal from "../ui/Modal";
import Button from "../ui/Button";
import { triggerMarkdownDownload } from "../../api/report.api";

export default function ReportModal({
  open,
  onClose,
  title = "Report Preview",
  filename = "verifylog-report.md",
  content = "",
  loading = false,
  error = ""
}) {
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      toast.success("Markdown report copied to clipboard");
    } catch {
      toast.error("Unable to copy report content");
    }
  };

  const handleDownload = () => {
    triggerMarkdownDownload(content, filename);
    toast.success(`Downloading ${filename}`);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description="Safe plain-text Markdown preview. Raw HTML is never executed."
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="secondary"
            disabled={loading || !content}
            onClick={handleCopy}
          >
            <Copy size={14} />
            Copy Markdown
          </Button>
          <Button
            disabled={loading || !content}
            onClick={handleDownload}
          >
            <Download size={14} />
            Download .md
          </Button>
        </>
      }
    >
      {loading && (
        <div className="space-y-3 py-4">
          <div className="h-5 w-1/2 animate-pulse rounded bg-background" />
          <div className="h-48 animate-pulse rounded-lg bg-background" />
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
          {error}
        </div>
      )}

      {!loading && !error && content && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs text-muted">
            <FileText size={14} className="text-primary" />
            <span className="font-mono text-foreground">{filename}</span>
          </div>

          <pre className="max-h-[55vh] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-border bg-background p-4 font-mono text-xs leading-relaxed text-foreground">
            {content}
          </pre>
        </div>
      )}
    </Modal>
  );
}

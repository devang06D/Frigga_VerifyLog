import { useState } from "react";
import { Plus, Trash2, AlertTriangle, ShieldAlert } from "lucide-react";

import {
  AI_TOOLS,
  ACTIVITY_CATEGORIES,
  RISK_INDICATOR_OPTIONS
} from "../../config/constants";
import Input from "../ui/Input";
import Select from "../ui/Select";
import Textarea from "../ui/Textarea";
import Button from "../ui/Button";
import Badge from "../ui/Badge";
import Card from "../ui/Card";

const DEFAULT_INDICATORS = Object.fromEntries(
  RISK_INDICATOR_OPTIONS.map(option => [option.key, false])
);

export default function ActivityForm({
  initialValues = null,
  isEditing = false,
  submitting = false,
  serverError = "",
  onSubmit,
  onCancel,
  submitLabel
}) {
  const [form, setForm] = useState(() => ({
    title: initialValues?.title || "",
    aiTool: initialValues?.aiTool || "Code0",
    customToolName: initialValues?.customToolName || "",
    promptSummary: initialValues?.promptSummary || "",
    aiContribution: initialValues?.aiContribution || "",
    manualChanges: initialValues?.manualChanges || "",
    category: initialValues?.category || "frontend",
    filesTouched:
      Array.isArray(initialValues?.filesTouched) && initialValues.filesTouched.length > 0
        ? initialValues.filesTouched
        : [""],
    indicators: {
      ...DEFAULT_INDICATORS,
      ...(initialValues?.indicators || {})
    }
  }));

  const [fileInput, setFileInput] = useState("");
  const [errors, setErrors] = useState({});

  const updateField = (name, value) => {
    setForm(prev => ({
      ...prev,
      [name]: value,
      ...(name === "aiTool" && value !== "Other" ? { customToolName: "" } : {})
    }));
    setErrors(prev => ({ ...prev, [name]: "" }));
  };

  const toggleIndicator = (key) => {
    setForm(prev => ({
      ...prev,
      indicators: {
        ...prev.indicators,
        [key]: !prev.indicators[key]
      }
    }));
  };

  const addFilePath = () => {
    const trimmed = fileInput.trim();
    if (!trimmed) return;
    if (trimmed.length > 500) {
      setErrors(prev => ({
        ...prev,
        filesTouched: "Each file path must not exceed 500 characters."
      }));
      return;
    }

    const cleanedExisting = form.filesTouched.filter(f => f.trim().length > 0);
    if (cleanedExisting.length >= 100) {
      setErrors(prev => ({
        ...prev,
        filesTouched: "Maximum of 100 files per activity."
      }));
      return;
    }

    setForm(prev => ({
      ...prev,
      filesTouched: [...cleanedExisting, trimmed]
    }));
    setFileInput("");
    setErrors(prev => ({ ...prev, filesTouched: "" }));
  };

  const updateFileAt = (index, value) => {
    setForm(prev => ({
      ...prev,
      filesTouched: prev.filesTouched.map((item, i) => (i === index ? value : item))
    }));
    setErrors(prev => ({ ...prev, filesTouched: "" }));
  };

  const removeFileAt = (index) => {
    setForm(prev => ({
      ...prev,
      filesTouched: prev.filesTouched.filter((_, i) => i !== index)
    }));
  };

  const validate = () => {
    const nextErrors = {};
    if (form.title.trim().length < 3) {
      nextErrors.title = "Title must be at least 3 characters.";
    }
    if (form.aiTool === "Other" && !form.customToolName.trim()) {
      nextErrors.customToolName = "Specify the AI tool name when selecting Other.";
    }
    if (form.promptSummary.trim().length < 10) {
      nextErrors.promptSummary = "Prompt summary must be at least 10 characters.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;

    const files = [
      ...form.filesTouched.map(f => f.trim()).filter(Boolean),
      ...(fileInput.trim() ? [fileInput.trim()] : [])
    ].slice(0, 100);

    const payload = {
      title: form.title.trim(),
      aiTool: form.aiTool,
      customToolName: form.aiTool === "Other" ? form.customToolName.trim() : "",
      promptSummary: form.promptSummary.trim(),
      aiContribution: form.aiContribution.trim(),
      manualChanges: form.manualChanges.trim(),
      category: form.category,
      filesTouched: files,
      indicators: form.indicators
    };

    onSubmit?.(payload);
  };

  const filesList = form.filesTouched.filter((_, idx) => idx >= 0);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {isEditing && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning"
        >
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Editing resets verification progress</p>
            <p className="mt-1 text-xs text-warning/90">
              Saving changes to this activity recalculates its server-side risk assessment, regenerates the verification checklist, and resets coverage back to 0%.
            </p>
          </div>
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {serverError}
        </div>
      )}

      {/* Core Information */}
      <Card className="space-y-5">
        <div className="border-b border-border pb-3">
          <h2 className="text-base font-semibold text-foreground">
            Activity Overview
          </h2>
          <p className="mt-1 text-xs text-muted">
            Risk level, risk score, verification coverage, policy, and timestamps are calculated exclusively by the server.
          </p>
        </div>

        <Input
          label="Activity title"
          placeholder="e.g. Implement JWT authentication middleware"
          value={form.title}
          onChange={e => updateField("title", e.target.value)}
          error={errors.title}
          minLength={3}
          maxLength={150}
          required
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="AI tool used"
            value={form.aiTool}
            onChange={e => updateField("aiTool", e.target.value)}
            options={AI_TOOLS.map(tool => ({ value: tool, label: tool }))}
            required
          />

          <Select
            label="Activity category"
            value={form.category}
            onChange={e => updateField("category", e.target.value)}
            options={ACTIVITY_CATEGORIES.map(cat => ({
              value: cat.value,
              label: `${cat.label} (base: ${cat.baseRisk})`
            }))}
            helperText="Base risk is automatically determined by category and may escalate based on files or indicators."
            required
          />
        </div>

        {form.aiTool === "Other" && (
          <Input
            label="Custom AI tool name"
            placeholder="e.g. Local Ollama Model"
            value={form.customToolName}
            onChange={e => updateField("customToolName", e.target.value)}
            error={errors.customToolName}
            maxLength={80}
            required
          />
        )}

        <Textarea
          label="Prompt summary"
          placeholder="Summarize the task or prompt provided to the AI assistant (minimum 10 characters)..."
          value={form.promptSummary}
          onChange={e => updateField("promptSummary", e.target.value)}
          error={errors.promptSummary}
          rows={3}
          maxLength={5000}
          helperText={`${form.promptSummary.length}/5000 characters · Do not paste secrets, tokens, or credentials.`}
          required
        />

        <Textarea
          label="AI-generated contribution"
          placeholder="Describe the code, configuration, tests, or documentation generated by the AI assistant..."
          value={form.aiContribution}
          onChange={e => updateField("aiContribution", e.target.value)}
          rows={4}
          maxLength={10000}
          helperText={`${form.aiContribution.length}/10000 characters`}
        />

        <Textarea
          label="Manual changes applied"
          placeholder="Document any manual edits, refactors, or corrections made to the AI output (required for Modified & Accepted reviews)..."
          value={form.manualChanges}
          onChange={e => updateField("manualChanges", e.target.value)}
          rows={3}
          maxLength={10000}
          helperText={`${form.manualChanges.length}/10000 characters`}
        />
      </Card>

      {/* Files Touched */}
      <Card className="space-y-4">
        <div className="border-b border-border pb-3">
          <h2 className="text-base font-semibold text-foreground">
            Files Touched
          </h2>
          <p className="mt-1 text-xs text-muted">
            Add relative file paths modified by this activity. The backend scans paths (e.g. auth, db, migrations, Dockerfile, package.json) for automatic risk escalation.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex-1">
            <Input
              aria-label="Add file path"
              placeholder="e.g. server/src/middleware/auth.middleware.js"
              value={fileInput}
              onChange={e => setFileInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addFilePath();
                }
              }}
              maxLength={500}
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={addFilePath}
            className="sm:self-start"
          >
            <Plus size={15} />
            Add file
          </Button>
        </div>

        {errors.filesTouched && (
          <p className="text-xs text-danger">{errors.filesTouched}</p>
        )}

        {filesList.some(item => item.trim().length > 0) && (
          <ul className="space-y-2">
            {filesList.map((file, index) => {
              if (!file.trim() && filesList.length === 1) return null;
              return (
                <li
                  key={index}
                  className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2"
                >
                  <input
                    type="text"
                    aria-label={`File path ${index + 1}`}
                    value={file}
                    onChange={e => updateFileAt(index, e.target.value)}
                    maxLength={500}
                    className="flex-1 bg-transparent font-mono text-xs text-foreground focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeFileAt(index)}
                    aria-label={`Remove file path ${file}`}
                    className="rounded p-1 text-muted hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* Risk Indicators */}
      <Card className="space-y-4">
        <div className="flex items-start gap-2.5 border-b border-border pb-3">
          <ShieldAlert size={18} className="mt-0.5 shrink-0 text-warning" />
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Risk Indicators
            </h2>
            <p className="mt-1 text-xs text-muted">
              Declare applicable impact areas honestly. Checked indicators may escalate the final server risk level and add mandatory verification checks.
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {RISK_INDICATOR_OPTIONS.map(option => {
            const checked = Boolean(form.indicators[option.key]);
            return (
              <label
                key={option.key}
                className={
                  checked
                    ? "flex cursor-pointer items-start gap-3 rounded-xl border border-primary/50 bg-primary/5 p-3.5 transition-colors"
                    : "flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background p-3.5 transition-colors hover:border-slate-500"
                }
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleIndicator(option.key)}
                  className="mt-1 h-4 w-4 rounded border-border accent-primary"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {option.label}
                    </span>
                    <Badge value={option.risk} className="text-[10px] px-2 py-0" />
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {option.description}
                  </p>
                </div>
              </label>
            );
          })}
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={submitting}>
          {submitLabel || (isEditing ? "Save changes" : "Create activity & classify risk")}
        </Button>
      </div>
    </form>
  );
}

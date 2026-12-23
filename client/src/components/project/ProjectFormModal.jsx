import { useState } from "react";
import toast from "react-hot-toast";

import Modal from "../ui/Modal";
import Input from "../ui/Input";
import Textarea from "../ui/Textarea";
import Button from "../ui/Button";
import { projectApi } from "../../api/project.api";
import { getApiError } from "../../utils/apiError";
import { getEntityId, isValidGithubUrl } from "../../utils/format";

function ProjectFormBody({ teamId, project, onSaved, onClose, submitting, setSubmitting }) {
  const isEditing = Boolean(project);
  const [name, setName] = useState(project?.name || "");
  const [description, setDescription] = useState(project?.description || "");
  const [repositoryUrl, setRepositoryUrl] = useState(project?.repositoryUrl || "");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedUrl = repositoryUrl.trim();
    const nextErrors = {};

    if (trimmedName.length < 2) {
      nextErrors.name = "Project name must be at least 2 characters.";
    }

    if (trimmedUrl && !isValidGithubUrl(trimmedUrl)) {
      nextErrors.repositoryUrl =
        "Use a valid GitHub repository URL (https://github.com/owner/repo).";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setError("");
    setFieldErrors({});

    try {
      const payload = {
        name: trimmedName,
        description: description.trim(),
        repositoryUrl: trimmedUrl
      };

      const data = isEditing
        ? await projectApi.update(teamId, getEntityId(project), payload)
        : await projectApi.create(teamId, payload);

      toast.success(
        isEditing ? "Project updated successfully" : `Project "${trimmedName}" created`
      );
      onSaved?.(data.project);
      onClose?.();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form id="project-form" onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div role="alert" className="rounded-lg border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          {error}
        </div>
      )}

      <Input
        label="Project name"
        placeholder="e.g. Auth Service Rewrite"
        value={name}
        onChange={e => {
          setName(e.target.value);
          setFieldErrors(prev => ({ ...prev, name: "" }));
        }}
        error={fieldErrors.name}
        minLength={2}
        maxLength={100}
        required
        autoFocus
      />

      <Textarea
        label="Description"
        placeholder="Brief overview of the codebase and verification scope"
        value={description}
        onChange={e => setDescription(e.target.value)}
        maxLength={1000}
        rows={3}
        helperText={`${description.length}/1000 characters`}
      />

      <Input
        label="GitHub repository URL"
        type="url"
        placeholder="https://github.com/organization/repository"
        value={repositoryUrl}
        onChange={e => {
          setRepositoryUrl(e.target.value);
          setFieldErrors(prev => ({ ...prev, repositoryUrl: "" }));
        }}
        error={fieldErrors.repositoryUrl}
        maxLength={300}
      />
      <p className="-mt-2 text-xs text-muted">
        Optional configuration. Automated GitHub commit synchronization is planned for a later phase.
      </p>
      <input type="submit" hidden disabled={submitting} />
    </form>
  );
}

export default function ProjectFormModal({
  open,
  onClose,
  teamId,
  project = null,
  onSaved
}) {
  const isEditing = Boolean(project);
  const [submitting, setSubmitting] = useState(false);

  return (
    <Modal
      open={open}
      onClose={submitting ? undefined : onClose}
      title={isEditing ? "Edit project" : "Create project"}
      description={
        isEditing
          ? "Update project details or GitHub repository configuration."
          : "Create a project inside the active team to track AI-assisted activities."
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="project-form" loading={submitting}>
            {isEditing ? "Save changes" : "Create project"}
          </Button>
        </>
      }
    >
      {open && (
        <ProjectFormBody
          key={getEntityId(project) || "new"}
          teamId={teamId}
          project={project}
          onSaved={onSaved}
          onClose={onClose}
          submitting={submitting}
          setSubmitting={setSubmitting}
        />
      )}
    </Modal>
  );
}

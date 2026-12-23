import { useState } from "react";
import toast from "react-hot-toast";

import Modal from "../ui/Modal";
import Input from "../ui/Input";
import Textarea from "../ui/Textarea";
import Button from "../ui/Button";
import { teamApi } from "../../api/team.api";
import { getApiError } from "../../utils/apiError";

function CreateTeamFormBody({ onCreated, onClose, setSubmitting }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError("Team name must be at least 2 characters.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const data = await teamApi.create({
        name: trimmedName,
        description: description.trim()
      });
      toast.success(`Team "${trimmedName}" created`);
      onCreated?.(data.team);
      onClose?.();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form id="create-team-form" onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div role="alert" className="rounded-lg border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          {error}
        </div>
      )}

      <Input
        label="Team name"
        placeholder="e.g. Platform Engineering"
        value={name}
        onChange={e => setName(e.target.value)}
        minLength={2}
        maxLength={80}
        required
        autoFocus
      />

      <Textarea
        label="Description"
        placeholder="Optional summary of this team's scope or products"
        value={description}
        onChange={e => setDescription(e.target.value)}
        maxLength={500}
        rows={3}
        helperText={`${description.length}/500 characters`}
      />
    </form>
  );
}

export default function CreateTeamModal({ open, onClose, onCreated }) {
  const [submitting, setSubmitting] = useState(false);

  return (
    <Modal
      open={open}
      onClose={submitting ? undefined : onClose}
      title="Create a new team"
      description="Teams isolate projects, AI activities, member roles, and review workflows."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="create-team-form" loading={submitting}>
            Create team
          </Button>
        </>
      }
    >
      {open && (
        <CreateTeamFormBody
          onCreated={onCreated}
          onClose={onClose}
          setSubmitting={setSubmitting}
        />
      )}
    </Modal>
  );
}

import { useState } from "react";
import { Mail } from "lucide-react";
import toast from "react-hot-toast";

import Modal from "../ui/Modal";
import Input from "../ui/Input";
import Select from "../ui/Select";
import Button from "../ui/Button";
import { teamApi } from "../../api/team.api";
import { getApiError } from "../../utils/apiError";

const ROLE_OPTIONS = [
  { value: "developer", label: "Developer — create, edit & verify activities" },
  { value: "reviewer", label: "Reviewer — inspect & review others' activities" }
];

function AddMemberFormBody({ teamId, onAdded, onClose, setSubmitting }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("developer");
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Enter a valid registered email address.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await teamApi.addMember(teamId, { email: trimmedEmail, role });
      toast.success("Member added to team");
      onAdded?.();
      onClose?.();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form id="add-member-form" onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div role="alert" className="rounded-lg border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          {error}
        </div>
      )}

      <Input
        label="User email address"
        type="email"
        icon={Mail}
        placeholder="colleague@example.com"
        value={email}
        onChange={e => setEmail(e.target.value)}
        required
        autoFocus
      />

      <Select
        label="Team role"
        value={role}
        onChange={e => setRole(e.target.value)}
        options={ROLE_OPTIONS}
        helperText="Owners are assigned at team creation and cannot be duplicated or removed."
      />
    </form>
  );
}

export default function AddMemberModal({ open, onClose, teamId, onAdded }) {
  const [submitting, setSubmitting] = useState(false);

  return (
    <Modal
      open={open}
      onClose={submitting ? undefined : onClose}
      title="Add team member"
      description="Add an existing registered VerifyLog user by email address."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="add-member-form" loading={submitting}>
            Add member
          </Button>
        </>
      }
    >
      {open && (
        <AddMemberFormBody
          key={teamId || "member"}
          teamId={teamId}
          onAdded={onAdded}
          onClose={onClose}
          setSubmitting={setSubmitting}
        />
      )}
    </Modal>
  );
}

import { useState } from "react";

import {
  Link,
  useNavigate
} from "react-router-dom";

import {
  User,
  Mail,
  Lock,
  ArrowRight,
  AlertCircle
} from "lucide-react";

import toast from "react-hot-toast";

import useAuth from "../../hooks/useAuth";

import { getApiError } from "../../utils/apiError";

import AuthLayout from "../../components/layout/AuthLayout";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";

export default function Register() {

  const { register } = useAuth();

  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: ""
  });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = event => {

    const { name, value } = event.target;

    setForm(previous => ({
      ...previous,
      [name]: value
    }));

    setErrors(previous => ({
      ...previous,
      [name]: ""
    }));

    setServerError("");
  };

  const validateForm = () => {

    const nextErrors = {};

    if (form.name.trim().length < 2) {

      nextErrors.name =
        "Name must contain at least 2 characters.";

    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {

      nextErrors.email =
        "Enter a valid email address.";

    }

    if (form.password.length < 8) {

      nextErrors.password =
        "Password must contain at least 8 characters.";

    } else if (
      new TextEncoder().encode(form.password).length > 72
    ) {

      nextErrors.password =
        "Password must not exceed 72 bytes.";

    }

    if (form.password !== form.confirmPassword) {

      nextErrors.confirmPassword =
        "Passwords do not match.";

    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async event => {

    event.preventDefault();

    if (!validateForm()) return;

    setLoading(true);
    setServerError("");

    try {

      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password
      });

      toast.success("Your VerifyLog account is ready");

      navigate("/dashboard", { replace: true });

    } catch (error) {

      setServerError(getApiError(error));

    } finally {

      setLoading(false);
    }
  };

  return (

    <AuthLayout>

      <div className="mb-8">

        <h1 className="text-3xl font-bold tracking-tight">

          Create your account

        </h1>

        <p className="mt-2 text-sm text-muted">

          Start tracking and verifying AI-assisted development.

        </p>

      </div>

      {serverError && (

        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger"
        >

          <AlertCircle size={18} className="shrink-0" />

          {serverError}

        </div>

      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >

        <Input
          label="Full name"
          name="name"
          icon={User}
          placeholder="Enter your name"
          autoComplete="name"
          value={form.name}
          onChange={handleChange}
          error={errors.name}
          maxLength={80}
          required
        />

        <Input
          label="Email address"
          name="email"
          type="email"
          icon={Mail}
          placeholder="you@example.com"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          required
        />

        <Input
          label="Password"
          name="password"
          type="password"
          icon={Lock}
          placeholder="At least 8 characters"
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          required
        />

        <Input
          label="Confirm password"
          name="confirmPassword"
          type="password"
          icon={Lock}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
          required
        />

        <Button
          type="submit"
          loading={loading}
          size="lg"
          className="w-full"
        >

          Create account

          <ArrowRight size={18} />

        </Button>

      </form>

      <p className="mt-8 text-center text-sm text-muted">

        Already have an account?{" "}

        <Link
          to="/login"
          className="font-semibold text-primary hover:underline"
        >

          Sign in

        </Link>

      </p>

    </AuthLayout>
  );
}
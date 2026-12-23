import { useState } from "react";

import {
  Link,
  useNavigate,
  useLocation
} from "react-router-dom";

import {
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

export default function Login() {

  const { login } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    email: "",
    password: ""
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = event => {

    const { name, value } = event.target;

    setForm(previous => ({
      ...previous,
      [name]: value
    }));

    setError("");
  };

  const handleSubmit = async event => {

    event.preventDefault();

    setLoading(true);
    setError("");

    try {

      const user = await login({
        email: form.email.trim(),
        password: form.password
      });

      toast.success(`Welcome back, ${user.name}`);

      const destination =
        location.state?.from?.pathname;

      navigate(
        destination?.startsWith("/") &&
        !destination.startsWith("//")
          ? destination
          : "/dashboard",
        { replace: true }
      );

    } catch (error) {

      setError(getApiError(error));

    } finally {

      setLoading(false);
    }
  };

  return (

    <AuthLayout>

      <div className="mb-8">

        <h1 className="text-3xl font-bold tracking-tight">

          Welcome back

        </h1>

        <p className="mt-2 text-sm text-muted">

          Sign in to your engineering workspace.

        </p>

      </div>

      {error && (

        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger"
        >

          <AlertCircle size={18} className="shrink-0" />

          {error}

        </div>

      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >

        <Input
          label="Email address"
          name="email"
          type="email"
          icon={Mail}
          placeholder="you@example.com"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          required
        />

        <Input
          label="Password"
          name="password"
          type="password"
          icon={Lock}
          placeholder="Enter your password"
          autoComplete="current-password"
          value={form.password}
          onChange={handleChange}
          required
        />

        <Button
          type="submit"
          loading={loading}
          size="lg"
          className="w-full"
        >

          Sign in

          <ArrowRight size={18} />

        </Button>

      </form>

      <p className="mt-8 text-center text-sm text-muted">

        New to VerifyLog?{" "}

        <Link
          to="/register"
          className="font-semibold text-primary hover:underline"
        >

          Create an account

        </Link>

      </p>

    </AuthLayout>
  );
}
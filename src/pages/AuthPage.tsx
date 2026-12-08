import { useState } from "react";

import LoginForm from "../components/LoginForm";
import RegisterForm from "../components/RegisterForm";

export default function AuthPage() {
  const [showRegister, setShowRegister] =
    useState(false);

  return (
    <div className="auth-card">

      {!showRegister ? (
        <>
          <LoginForm />

          <p>
            Don't have an account?
          </p>

          <button
            onClick={() =>
              setShowRegister(true)
            }
          >
            Register
          </button>
        </>
      ) : (
        <>
          <RegisterForm />

          <button
            onClick={() =>
              setShowRegister(false)
            }
          >
            Back to Login
          </button>
        </>
      )}

    </div>
  );
}
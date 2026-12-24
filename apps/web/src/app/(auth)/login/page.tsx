'use client';

import React, { useState } from 'react';
import Link from 'next/link';

import Field from '../../../components/field';
import { api } from '../../../lib/api';
import { applyTheme } from '../../../lib/theme';
import AuthShell from '../auth-shell';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    await api.login({ email: email.trim(), password });
    // Bring the chosen theme to this device; not worth failing a login over
    await api
      .getSettings()
      .then((res) => applyTheme(res.data.theme))
      .catch(() => undefined);
  };

  return (
    <AuthShell
      title="Log in"
      submitLabel="Log in"
      onSubmit={handleLogin}
      footer={
        <>
          New to Evident?{' '}
          <Link href="/register" className="font-semibold text-pen underline">
            Create an account
          </Link>
        </>
      }
    >
      <Field
        label="Email"
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={setEmail}
      />
      <Field
        label="Password"
        type="password"
        required
        autoComplete="current-password"
        value={password}
        onChange={setPassword}
      />
    </AuthShell>
  );
}

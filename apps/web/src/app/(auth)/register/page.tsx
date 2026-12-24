'use client';

import React, { useState } from 'react';
import Link from 'next/link';

import Field from '../../../components/field';
import { api } from '../../../lib/api';
import AuthShell from '../auth-shell';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const handleRegister = async () => {
    if (password !== confirm) throw new Error('The passwords do not match.');
    await api.register({
      email: email.trim(),
      password,
      ...(name.trim() ? { displayName: name.trim() } : {}),
    });
  };

  return (
    <AuthShell
      title="Create your account"
      submitLabel="Create account"
      onSubmit={handleRegister}
      footer={
        <>
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-pen underline">
            Log in
          </Link>
        </>
      }
    >
      <Field
        label="Name (optional)"
        maxLength={255}
        autoComplete="name"
        value={name}
        onChange={setName}
      />
      <Field
        label="Email"
        type="email"
        required
        autoComplete="email"
        hint="You log in with it. A forgotten password cannot be reset yet, so keep it safe."
        value={email}
        onChange={setEmail}
      />
      <Field
        label="Password"
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        hint="At least 8 characters."
        value={password}
        onChange={setPassword}
      />
      <Field
        label="Repeat password"
        type="password"
        required
        autoComplete="new-password"
        value={confirm}
        onChange={setConfirm}
      />
    </AuthShell>
  );
}

'use client';

import React, { useEffect, useState } from 'react';

import { api } from '../lib/api';

import { Notice } from './ui';

/** Warns that results are canned demo data because the server has no AI key. */
export default function DemoBanner() {
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    api
      .getAiStatus()
      .then((res) => setDemo(res.data.demo))
      .catch(() => undefined); // the banner is optional information
  }, []);

  if (!demo) return null;
  return (
    <Notice tone="warning">
      <p>
        <strong>Demo mode.</strong> This server has no AI key, so only a few example sentences get a
        verdict and recordings produce sample text. Set{' '}
        <code className="font-mono">GROQ_API_KEY</code> (free),{' '}
        <code className="font-mono">GEMINI_API_KEY</code> or{' '}
        <code className="font-mono">OPENAI_API_KEY</code> to check real content.
      </p>
    </Notice>
  );
}

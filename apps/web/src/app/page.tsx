import React from 'react';
import Link from 'next/link';
import { VerificationVerdict } from '@evident/shared';

import HeroDemo from '../components/hero-demo';
import Icon, { IconName } from '../components/icon';
import { button, Logo } from '../components/ui';
import VerdictBadge from '../components/verdict-badge';

const WRAP = 'max-w-6xl mx-auto px-4 sm:px-6';
const TITLE = 'text-3xl sm:text-4xl font-bold tracking-tight text-balance';

const VERDICTS: [VerificationVerdict, string][] = [
  [VerificationVerdict.TRUE, 'The sources support it.'],
  [VerificationVerdict.MOSTLY_TRUE, 'Right in substance, with a detail off.'],
  [VerificationVerdict.PARTLY_TRUE, 'One part holds up, another does not.'],
  [VerificationVerdict.MISLEADING, 'It gives a wrong impression.'],
  [VerificationVerdict.FALSE, 'The sources contradict it.'],
  [
    VerificationVerdict.NOT_ENOUGH_EVIDENCE,
    'The sources do not settle it, so Evident does not guess.',
  ],
];

const INPUTS: [IconName, string, string][] = [
  ['text', 'Text', 'Paste an article or a speech, or open a text file.'],
  [
    'audio',
    'Recordings',
    'Upload a podcast or a video of up to 50 MB. It is turned into text first.',
  ],
  ['mic', 'Live speech', 'Let it listen during a debate. Claims are checked while people talk.'],
];

const STEPS = [
  ['Find the claims', 'Statements of fact are picked out. Opinions and small talk are left alone.'],
  ['Look them up', 'Each claim is searched on Wikipedia, and the best matching passages are kept.'],
  [
    'Judge them',
    'An AI compares the claim with those passages. It can only cite pages that were found.',
  ],
];

export default function HomePage() {
  return (
    <div className="font-sans">
      <div className="bg-[#2340d9] text-white">
        <header className={`${WRAP} py-5 flex items-center justify-between`}>
          <Logo inverted />
          <Link
            href="/login"
            className="px-4 py-2 rounded-lg text-sm font-semibold hover:bg-white/15 transition-colors"
          >
            Log in
          </Link>
        </header>
        <div
          className={`${WRAP} grid lg:grid-cols-[6fr_7fr] gap-10 lg:gap-16 items-center pt-8 pb-16 lg:pt-16 lg:pb-28`}
        >
          <div className="space-y-7">
            <h1 className="text-[2.6rem] sm:text-6xl xl:text-7xl font-extrabold tracking-[-0.035em] leading-[0.98] text-balance">
              Check what people say against real sources
            </h1>
            <p className="max-w-md text-lg leading-relaxed text-[#dfe5ff]">
              Evident marks the factual claims in a speech, podcast or article and tells you which
              ones hold up, and why.
            </p>
            <Link
              href="/register"
              className="inline-flex rounded-lg bg-white px-6 py-3.5 font-bold text-[#2340d9] hover:bg-[#e6ebff] transition-colors active:translate-y-px"
            >
              Create an account
            </Link>
          </div>
          <HeroDemo />
        </div>
      </div>

      <main>
        <section className={`${WRAP} py-20 lg:py-28 grid lg:grid-cols-[2fr_3fr] gap-10 lg:gap-16`}>
          <div className="space-y-4">
            <h2 className={TITLE}>Not everything is simply true or false</h2>
            <p className="max-w-sm leading-relaxed text-muted">
              Every claim gets one of six verdicts, with a reason in plain words.
            </p>
          </div>
          <dl className="divide-y divide-line">
            {VERDICTS.map(([verdict, meaning]) => (
              <div
                key={verdict}
                className="grid sm:grid-cols-[13rem_1fr] gap-x-6 gap-y-1.5 items-center py-4 first:pt-0"
              >
                <dt className="flex">
                  <VerdictBadge verdict={verdict} />
                </dt>
                <dd className="text-lg">{meaning}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="bg-field">
          <div className={`${WRAP} py-20 lg:py-28 space-y-12`}>
            <h2 className={TITLE}>Bring it in the way you have it</h2>
            <ul className="space-y-8">
              {INPUTS.map(([icon, name, text]) => (
                <li
                  key={name}
                  className="grid grid-cols-[2.5rem_1fr] md:grid-cols-[2.5rem_16rem_1fr] items-baseline gap-x-4 gap-y-1"
                >
                  <Icon name={icon} className="h-7 w-7 self-center text-pen" />
                  <h3 className="text-2xl font-bold tracking-tight">{name}</h3>
                  <p className="max-md:col-start-2 text-lg leading-relaxed text-muted">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={`${WRAP} py-20 lg:py-28 space-y-12`}>
          <h2 className={TITLE}>How a claim is checked</h2>
          <ol className="grid md:grid-cols-3 gap-10">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="space-y-2">
                <h3 className="text-xl font-bold tracking-tight">
                  {i + 1}. {title}
                </h3>
                <p className="leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ol>
          <p className="max-w-2xl text-lg leading-relaxed">
            An AI writes the verdicts and it can be wrong. That is why the sources are always there
            to open: read them before you rely on a verdict.
          </p>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className={`${WRAP} py-10 flex flex-wrap items-center justify-between gap-6`}>
          <Logo />
          <Link href="/register" className={button.primary}>
            Create an account
          </Link>
        </div>
      </footer>
    </div>
  );
}

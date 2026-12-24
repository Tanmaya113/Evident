import { Injectable } from '@nestjs/common';
import { VerificationVerdict } from '@evident/shared';

import {
  AiProvider,
  ClaimResult,
  EvidenceItem,
  VerificationResult,
} from '../interfaces/ai-provider.interface';

/** Marks every verdict that did not come from a real AI check. */
const DEMO_ANSWER = 'Demo answer: ';

/** Whether an explanation was written by this provider. */
export function isDemoExplanation(explanation: string): boolean {
  return /^Demo (answer|mode):/.test(explanation);
}

/** Lower case, without punctuation, spacing differences or a leading "the". */
function normalize(claim: string): string {
  return claim
    .toLowerCase()
    .replace(/[^\p{L}\p{N}%°]+/gu, ' ')
    .trim()
    .replace(/^the /, '');
}

/**
 * The only sentences that get a canned verdict. Matching on words inside a
 * claim would also "confirm" its opposite ("Tokyo is not the capital…").
 */
const EXAMPLES = new Set(
  [
    'The Constitution of India came into force on 26 January 1950',
    'Narendra Modi became Prime Minister in 2014',
    'Narendra Modi became Prime Minister of India in 2014',
    'Water boils at 100°C at sea level',
    'Water boils at 100 degrees Celsius at sea level',
    'Antarctica is the largest desert',
    'Antarctica is the largest desert in the world',
    'The President of India appoints the Chief Justice of India',
    'DNA carries genetic information',
    'DNA contains genetic information',
    'The Earth revolves around the Sun',
    'Mount Everest is the tallest mountain on Earth',
    'Mount Everest is the tallest mountain in the world',
    'The Amazon River flows through Brazil',
    'Tokyo is the capital of Japan',
    'The Reserve Bank of India issues currency',
    'Bitcoin was launched in 2009',
    'Bitcoin was created in 2009',
    'Inflation measures changes in prices',
    'TypeScript is a superset of JavaScript',
    'Linux is open source',
    'Linux is open-source software',
    'PostgreSQL is a relational database',
    'The Sun revolves around the Earth',
    'India is located in Europe',
    'India is in Europe',
    'Water freezes at 50°C',
    'Albert Einstein invented the telephone',
    'Vaccines cause autism',
    'Python was created by Elon Musk',
    'The Pacific Ocean is the smallest ocean',
    'Humans only use 10% of their brains',
    'Lightning never strikes the same place twice',
    'Coffee completely dehydrates you',
    'The Great Wall of China is visible from space',
    'Vitamin C prevents the common cold',
    'The Sahara is the largest desert',
    'AI will replace every software engineer in the next few years',
  ].map(normalize),
);

@Injectable()
export class MockProvider implements AiProvider {
  /**
   * Deterministically extract factual claims from a transcript.
   */
  async detectClaims(transcript: string): Promise<ClaimResult[]> {
    await Promise.resolve();
    if (!transcript || !transcript.trim()) {
      return [];
    }

    const rawSentences = transcript
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      // Notes in brackets, such as the sample transcript's, are not speech
      .filter((s) => s.length > 5 && !s.startsWith('['));

    if (rawSentences.length === 0) {
      return [
        {
          text: transcript.trim(),
          position: 1,
        },
      ];
    }

    return rawSentences.map((text, idx) => ({
      text,
      position: idx + 1,
    }));
  }

  /** Canned verdict for an example sentence; anything else is not judged. */
  async verifyClaim(
    claim: string,
    sources: EvidenceItem[] = [],
  ): Promise<VerificationResult> {
    await Promise.resolve();
    const example = EXAMPLES.has(normalize(claim))
      ? this.exampleVerdict(claim.toLowerCase())
      : null;
    if (example) {
      return { ...example, explanation: DEMO_ANSWER + example.explanation };
    }

    // Without an AI provider nothing can weigh the evidence, so say so and
    // hand over whatever the search found instead of guessing a verdict.
    return {
      verdict: VerificationVerdict.NOT_ENOUGH_EVIDENCE,
      confidence: 0,
      explanation:
        'Demo mode: no AI provider is configured, so this claim was not judged.' +
        (sources.length > 0
          ? ' The passages below were found by searching for it.'
          : ''),
      evidence: sources,
    };
  }

  private exampleVerdict(lower: string): VerificationResult | null {
    // ── 1. OBJECTIVELY TRUE CLAIMS ──────────────────────────────────────────
    if (
      lower.includes('constitution of india') &&
      lower.includes('26 january 1950')
    ) {
      return {
        verdict: VerificationVerdict.TRUE,
        confidence: 99,
        explanation:
          'The Constitution of India officially came into effect on 26 January 1950, establishing India as a sovereign democratic republic.',
        evidence: [
          {
            title: 'Constitution of India - Official Archives',
            publisher: 'Government of India Legislative Department',
            url: 'https://legislative.gov.in/constitution-of-india',
            snippet:
              'The Constitution of India was adopted by the Constituent Assembly on 26 November 1949 and came into force on 26 January 1950.',
          },
        ],
      };
    }

    if (lower.includes('modi') && lower.includes('2014')) {
      return {
        verdict: VerificationVerdict.TRUE,
        confidence: 99,
        explanation:
          'Narendra Modi took office as the 14th Prime Minister of India on 26 May 2014 following the general election victory.',
        evidence: [
          {
            title: 'Prime Minister Office of India',
            publisher: 'PMO India',
            url: 'https://www.pmindia.gov.in/en/former-prime-ministers/',
            snippet:
              'Narendra Modi was sworn in as Prime Minister of India on May 26, 2014.',
          },
        ],
      };
    }

    if (
      lower.includes('water boils at 100') ||
      lower.includes('100°c at sea level')
    ) {
      return {
        verdict: VerificationVerdict.TRUE,
        confidence: 100,
        explanation:
          'Standard physical chemistry establishes that pure water boils at exactly 100°C (212°F) under standard atmospheric pressure (1 atm at sea level).',
        evidence: [
          {
            title: 'IUPAC Gold Book - Boiling Point of Pure Water',
            publisher: 'International Union of Pure and Applied Chemistry',
            url: 'https://goldbook.iupac.org/terms/B00699',
            snippet:
              'The boiling point of water at 1 atm standard sea-level atmospheric pressure is 100 degrees Celsius.',
          },
        ],
      };
    }

    if (lower.includes('antarctica') && lower.includes('largest desert')) {
      return {
        verdict: VerificationVerdict.TRUE,
        confidence: 98,
        explanation:
          'Geographically, Antarctica is classified as a polar desert covering approximately 14 million square kilometers, making it the largest desert on Earth by land area.',
        evidence: [
          {
            title: 'USGS Polar Desert Research',
            publisher: 'United States Geological Survey',
            url: 'https://www.usgs.gov/faqs/what-largest-desert-world',
            snippet:
              'Antarctica is the largest desert in the world, receiving less than 50mm of precipitation per year.',
          },
        ],
      };
    }

    if (
      lower.includes('president of india appoints') ||
      lower.includes('chief justice of india')
    ) {
      return {
        verdict: VerificationVerdict.TRUE,
        confidence: 99,
        explanation:
          'Under Article 124(2) of the Constitution of India, the President of India officially appoints the Chief Justice of India.',
        evidence: [
          {
            title: 'Supreme Court of India Appointment Rules',
            publisher: 'Ministry of Law and Justice, India',
            url: 'https://main.sci.gov.in/jurisdiction',
            snippet:
              'The Chief Justice of India and Judges of the Supreme Court are appointed by the President under clause (2) of Article 124 of the Constitution.',
          },
        ],
      };
    }

    if (lower.includes('dna') && lower.includes('genetic')) {
      return {
        verdict: VerificationVerdict.TRUE,
        confidence: 99,
        explanation:
          'Deoxyribonucleic acid (DNA) is the molecule that carries biological genetic instructions for the development and functioning of all known living organisms.',
        evidence: [
          {
            title: 'National Human Genome Research Institute',
            publisher: 'NIH National Institutes of Health',
            url: 'https://www.genome.gov/genetics-glossary/Deoxyribonucleic-Acid',
            snippet:
              'DNA contains the biological instructions that make each species unique.',
          },
        ],
      };
    }

    if (
      lower.includes('earth revolves around the sun') &&
      !lower.includes('sun revolves')
    ) {
      return {
        verdict: VerificationVerdict.TRUE,
        confidence: 100,
        explanation:
          'Astronomical observation confirms heliocentrism: Earth completes one orbital revolution around the Sun approximately every 365.25 days.',
        evidence: [
          {
            title: 'NASA Solar System Exploration',
            publisher: 'NASA',
            url: 'https://solarsystem.nasa.gov/planets/earth/in-depth/',
            snippet:
              'Earth orbits the Sun at an average distance of about 93 million miles (150 million kilometers).',
          },
        ],
      };
    }

    if (lower.includes('mount everest') && lower.includes('tallest')) {
      return {
        verdict: VerificationVerdict.TRUE,
        confidence: 100,
        explanation:
          'Mount Everest has the highest elevation above sea level (8,848.86 meters), making it the highest mountain peak above sea level on Earth.',
        evidence: [
          {
            title: 'National Geographic Everest Survey',
            publisher: 'National Geographic Society',
            url: 'https://www.nationalgeographic.com/environment/article/mount-everest',
            snippet:
              'Mount Everest reaches an official height of 8,848.86 meters above sea level.',
          },
        ],
      };
    }

    if (lower.includes('amazon river') && lower.includes('brazil')) {
      return {
        verdict: VerificationVerdict.TRUE,
        confidence: 99,
        explanation:
          'The Amazon River flows across northern South America, primarily through Brazil where it empties into the Atlantic Ocean.',
        evidence: [
          {
            title: 'Encyclopaedia Britannica Amazon River',
            publisher: 'Encyclopaedia Britannica',
            url: 'https://www.britannica.com/place/Amazon-River',
            snippet:
              'The main stem of the Amazon River flows through Peru, Colombia, and Brazil.',
          },
        ],
      };
    }

    if (lower.includes('tokyo') && lower.includes('capital of japan')) {
      return {
        verdict: VerificationVerdict.TRUE,
        confidence: 100,
        explanation:
          'Tokyo is the official capital city and seat of government of Japan.',
        evidence: [
          {
            title: 'Tokyo Metropolitan Government',
            publisher: 'Tokyo Metropolitan Government',
            url: 'https://www.metro.tokyo.lg.jp/english/',
            snippet:
              'Tokyo is the capital of Japan and the center of its government.',
          },
        ],
      };
    }

    if (lower.includes('reserve bank of india') && lower.includes('currency')) {
      return {
        verdict: VerificationVerdict.TRUE,
        confidence: 99,
        explanation:
          'Under the Reserve Bank of India Act 1934, the RBI is the sole authority empowered to issue currency notes in India.',
        evidence: [
          {
            title: 'RBI Currency Management',
            publisher: 'Reserve Bank of India',
            url: 'https://www.rbi.org.in/scripts/FS_Overview.aspx',
            snippet:
              'The Reserve Bank of India manages currency in India under Section 22 of the RBI Act 1934.',
          },
        ],
      };
    }

    if (lower.includes('bitcoin') && lower.includes('2009')) {
      return {
        verdict: VerificationVerdict.TRUE,
        confidence: 100,
        explanation:
          'The Bitcoin network launched on 3 January 2009 when Satoshi Nakamoto mined the genesis block (block number 0).',
        evidence: [
          {
            title: 'Bitcoin Whitepaper & Genesis History',
            publisher: 'Bitcoin.org',
            url: 'https://bitcoin.org/bitcoin.pdf',
            snippet:
              'The Bitcoin protocol and software were released open source in January 2009.',
          },
        ],
      };
    }

    if (lower.includes('inflation measures changes')) {
      return {
        verdict: VerificationVerdict.TRUE,
        confidence: 98,
        explanation:
          'In economics, inflation is defined as the general increase in prices and fall in the purchasing value of money over time.',
        evidence: [
          {
            title: 'IMF Economic Terms - Inflation',
            publisher: 'International Monetary Fund',
            url: 'https://www.imf.org/en/Publications/fan-notes/Issues/2016/12/31/Inflation',
            snippet:
              'Inflation measures how much more expensive a set of goods and services has become over a certain period.',
          },
        ],
      };
    }

    if (
      lower.includes('typescript') &&
      lower.includes('superset of javascript')
    ) {
      return {
        verdict: VerificationVerdict.TRUE,
        confidence: 100,
        explanation:
          'TypeScript is a strongly typed programming language developed by Microsoft that compiles directly to JavaScript.',
        evidence: [
          {
            title: 'TypeScript Official Documentation',
            publisher: 'Microsoft TypeScript Team',
            url: 'https://www.typescriptlang.org/docs/',
            snippet:
              'TypeScript is a typed superset of JavaScript that compiles to plain JavaScript.',
          },
        ],
      };
    }

    if (
      lower.includes('linux is open-source') ||
      lower.includes('linux is open source')
    ) {
      return {
        verdict: VerificationVerdict.TRUE,
        confidence: 100,
        explanation:
          'The Linux kernel is licensed under the GNU General Public License (GPLv2), making it free and open-source software.',
        evidence: [
          {
            title: 'The Linux Foundation',
            publisher: 'Linux Foundation',
            url: 'https://www.linuxfoundation.org/about',
            snippet:
              'Linux is an open-source operating system kernel created by Linus Torvalds in 1991.',
          },
        ],
      };
    }

    if (lower.includes('postgresql is a relational database')) {
      return {
        verdict: VerificationVerdict.TRUE,
        confidence: 100,
        explanation:
          'PostgreSQL is an open-source object-relational database management system (ORDBMS) emphasizing extensibility and SQL compliance.',
        evidence: [
          {
            title: 'PostgreSQL Global Development Group',
            publisher: 'PostgreSQL Official Documentation',
            url: 'https://www.postgresql.org/about/',
            snippet:
              'PostgreSQL is a powerful, open-source object-relational database system.',
          },
        ],
      };
    }

    // ── 2. OBJECTIVELY FALSE CLAIMS ─────────────────────────────────────────
    if (lower.includes('sun revolves around the earth')) {
      return {
        verdict: VerificationVerdict.FALSE,
        confidence: 99,
        explanation:
          'Scientific consensus and astronomical observation disprove geocentrism. The Earth revolves around the Sun, not vice versa.',
        evidence: [
          {
            title: 'NASA Solar System Dynamics',
            publisher: 'NASA Jet Propulsion Laboratory',
            url: 'https://solarsystem.nasa.gov/planets/earth/',
            snippet:
              'Earth travels around the Sun in an elliptical orbit. The Sun does not revolve around Earth.',
          },
        ],
      };
    }

    if (
      lower.includes('india is located in europe') ||
      lower.includes('india is in europe')
    ) {
      return {
        verdict: VerificationVerdict.FALSE,
        confidence: 100,
        explanation:
          'Geographical data confirms that India is a country located in South Asia, not Europe.',
        evidence: [
          {
            title: 'United Nations Statistics Division - Geographic Regions',
            publisher: 'United Nations',
            url: 'https://unstats.un.org/unsd/methodology/m49/',
            snippet:
              'India is geographically classified in the Southern Asia subregion of Asia.',
          },
        ],
      };
    }

    if (lower.includes('water freezes at 50')) {
      return {
        verdict: VerificationVerdict.FALSE,
        confidence: 100,
        explanation:
          'Pure water freezes into ice at 0°C (32°F) under standard atmospheric pressure, not 50°C.',
        evidence: [
          {
            title: 'NIST Chemistry WebBook - Freezing Point of Water',
            publisher: 'National Institute of Standards and Technology',
            url: 'https://webbook.nist.gov/chemistry/',
            snippet:
              'The standard freezing point of pure liquid water at 1 atm pressure is 0 degrees Celsius.',
          },
        ],
      };
    }

    if (lower.includes('albert einstein invented the telephone')) {
      return {
        verdict: VerificationVerdict.FALSE,
        confidence: 99,
        explanation:
          'Albert Einstein was a theoretical physicist known for the theory of relativity. Alexander Graham Bell is credited with patenting the first practical telephone in 1876.',
        evidence: [
          {
            title: 'Library of Congress Invention Records',
            publisher: 'US Library of Congress',
            url: 'https://www.loc.gov/item/today-in-history/march-10/',
            snippet:
              'Alexander Graham Bell was awarded the patent for the telephone in March 1876.',
          },
        ],
      };
    }

    if (lower.includes('vaccines cause autism')) {
      return {
        verdict: VerificationVerdict.FALSE,
        confidence: 99,
        explanation:
          'Extensive epidemiological research involving millions of children has conclusively shown no causal link or association between vaccines (including MMR) and autism.',
        evidence: [
          {
            title: 'CDC Vaccine Safety Research',
            publisher: 'Centers for Disease Control and Prevention',
            url: 'https://www.cdc.gov/vaccinesafety/concerns/autism.html',
            snippet:
              'Studies have shown there is no link between receiving vaccines and developing autism.',
          },
          {
            title: 'World Health Organization Statement on MMR Safety',
            publisher: 'World Health Organization',
            url: 'https://www.who.int/news-room/fact-sheets/detail/autism-spectrum-disorders',
            snippet:
              'Epidemiological data shows no evidence of a link between MMR vaccine and autism spectrum disorders.',
          },
        ],
      };
    }

    if (lower.includes('python was created by elon musk')) {
      return {
        verdict: VerificationVerdict.FALSE,
        confidence: 100,
        explanation:
          'Python was created by Dutch programmer Guido van Rossum in 1989 and first released in 1991. Elon Musk had no involvement in creating Python.',
        evidence: [
          {
            title: 'Python Software Foundation History',
            publisher: 'Python Software Foundation',
            url: 'https://www.python.org/doc/essays/blurb/',
            snippet:
              'Python was created by Guido van Rossum and first released in 1991.',
          },
        ],
      };
    }

    if (lower.includes('pacific ocean is the smallest ocean')) {
      return {
        verdict: VerificationVerdict.FALSE,
        confidence: 99,
        explanation:
          'The Pacific Ocean is the largest and deepest ocean on Earth. The Arctic Ocean is the smallest ocean.',
        evidence: [
          {
            title: 'NOAA National Ocean Service',
            publisher: 'National Oceanic and Atmospheric Administration',
            url: 'https://oceanservice.noaa.gov/facts/smallest-ocean.html',
            snippet:
              "The Arctic Ocean is the smallest and shallowest of the world's five major oceans.",
          },
        ],
      };
    }

    // ── 3. MISLEADING / URBAN LEGEND CLAIMS ───────────────────────────────
    if (
      lower.includes('10% of their brains') ||
      lower.includes('10 percent of their brain')
    ) {
      return {
        verdict: VerificationVerdict.MISLEADING,
        confidence: 95,
        explanation:
          'Neuroimaging and brain damage studies demonstrate that humans use virtually every part of the brain, and most of the brain is active almost all the time.',
        evidence: [
          {
            title: 'Harvard Medical School Neurological Myth Busting',
            publisher: 'Harvard Health Publishing',
            url: 'https://www.health.harvard.edu/mind-and-mood/do-people-only-use-10-percent-of-their-brain',
            snippet:
              'Functional magnetic resonance imaging (fMRI) shows that nearly the entire brain is active during daily tasks.',
          },
        ],
      };
    }

    if (
      lower.includes('lightning') &&
      lower.includes('never strikes the same place twice')
    ) {
      return {
        verdict: VerificationVerdict.MISLEADING,
        confidence: 90,
        explanation:
          'Lightning often strikes the same location multiple times. Tall structures such as the Empire State Building are struck by lightning dozens of times per year.',
        evidence: [
          {
            title: 'National Weather Service Lightning Safety',
            publisher: 'National Weather Service',
            url: 'https://www.weather.gov/safety/lightning-myths',
            snippet:
              'Lightning frequently strikes the same place repeatedly, especially tall, pointed, isolated objects.',
          },
        ],
      };
    }

    if (lower.includes('coffee completely dehydrates')) {
      return {
        verdict: VerificationVerdict.MISLEADING,
        confidence: 88,
        explanation:
          'While caffeine has a mild diuretic effect, the water content in coffee counteracts fluid loss, contributing to daily fluid intake rather than causing total dehydration.',
        evidence: [
          {
            title: 'Mayo Clinic Nutrition Q&A',
            publisher: 'Mayo Clinic',
            url: 'https://www.mayoclinic.org/healthy-lifestyle/nutrition-and-healthy-eating/expert-answers/caffeinated-drinks/faq-20057965',
            snippet:
              'Caffeinated drinks do not increase dehydration beyond the volume of fluid ingested.',
          },
        ],
      };
    }

    // ── 4. PARTLY TRUE CLAIMS ─────────────────────────────────────────────
    if (lower.includes('great wall') && lower.includes('visible from space')) {
      return {
        verdict: VerificationVerdict.PARTLY_TRUE,
        confidence: 85,
        explanation:
          'Astronauts and NASA confirm the Great Wall of China is generally not visible to the naked human eye from low Earth orbit without magnification, due to its narrow width and matching natural materials.',
        evidence: [
          {
            title: 'NASA Earth Observatory Statement',
            publisher: 'NASA',
            url: 'https://earthobservatory.nasa.gov/features/GreatWall',
            snippet:
              'The wall can be photographed from space under specific lighting conditions, but is virtually impossible to distinguish with the naked eye.',
          },
        ],
      };
    }

    if (
      lower.includes('vitamin c') &&
      lower.includes('prevents the common cold')
    ) {
      return {
        verdict: VerificationVerdict.PARTLY_TRUE,
        confidence: 80,
        explanation:
          'Cochrane systematic reviews show regular Vitamin C supplementation does not prevent colds in the general population, though it may slightly reduce cold duration and severity.',
        evidence: [
          {
            title: 'Cochrane Systematic Review on Vitamin C for Colds',
            publisher: 'Cochrane Database of Systematic Reviews',
            url: 'https://www.cochranelibrary.com/cdsr/doi/10.1002/14651858.CD000980.pub4/full',
            snippet:
              'Vitamin C failed to reduce the incidence of colds in the general population, but reduced duration by 8% in adults.',
          },
        ],
      };
    }

    if (lower.includes('sahara is the largest desert')) {
      return {
        verdict: VerificationVerdict.PARTLY_TRUE,
        confidence: 85,
        explanation:
          'The Sahara is the largest HOT desert in the world. However, overall Antarctica is the largest desert on Earth.',
        evidence: [
          {
            title: 'Encyclopaedia Britannica Desert Comparisons',
            publisher: 'Encyclopaedia Britannica',
            url: 'https://www.britannica.com/place/Sahara-desert-Africa',
            snippet:
              "The Sahara is the world's largest hot desert, whereas Antarctica is the largest polar desert.",
          },
        ],
      };
    }

    // ── 5. SPECULATIVE / NOT ENOUGH EVIDENCE CLAIMS ───────────────────────
    if (
      lower.includes('ai will replace every software engineer') ||
      lower.includes('ai completely replaces programmers')
    ) {
      return {
        verdict: VerificationVerdict.NOT_ENOUGH_EVIDENCE,
        confidence: 40,
        explanation:
          'Future labor market projections regarding AI replacement of software engineers remain speculative and unproven by current empirical economic evidence.',
        evidence: [
          {
            title: 'OECD Future of Work Forecasts',
            publisher: 'OECD Economic Outlook',
            url: 'https://www.oecd.org/future-of-work/',
            snippet:
              'Impact of AI on software development workforce remains ongoing with mixed empirical indicators.',
          },
        ],
      };
    }

    return null;
  }
}

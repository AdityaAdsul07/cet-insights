import type { PlayableQuestion, QuestionRow } from '@/types/database';
import snapshotData from '@/data/pyq-snapshot.json';

/**
 * Dev-only sample question text + options + diagram URLs keyed by real q_id
 * from questions_clean.csv. Used ONLY when:
 * 1) Running in local preview without Supabase credentials, or
 * 2) Explicitly enabled in development mode when the real DB has null question_text.
 */
interface DevQuestionPatch {
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  image_url?: string;
}

export const DEV_QUESTION_PATCHES: Record<string, DevQuestionPatch> = {
  // === PHYSICS (11 questions, including diagram samples) ===
  'CET2026-A11S1-001': {
    question_text:
      'In a simple pendulum experiment, the length $l$ is measured with $0.13\\%$ uncertainty and the time for $50$ oscillations is $75\\text{ s}$ using a stopwatch of least count $0.1\\text{ s}$. What is the percentage error in $g = \\frac{4\\pi^2 l}{T^2}$?',
    option_a: '$0.27\\%$',
    option_b: '$0.40\\%$',
    option_c: '$0.53\\%$',
    option_d: '$0.13\\%$',
  },
  'CET2026-A11S1-002': {
    question_text:
      'A particle moves along a straight line with constant acceleration passing points $A$, $B$, and $C$ with speeds $v_A = 3\\text{ m/s}$, $v_B = 6\\text{ m/s}$, and $v_C = 9\\text{ m/s}$. If $AB = 60\\text{ m}$, find the distance $BC$.',
    option_a: '$100\\text{ m}$',
    option_b: '$80\\text{ m}$',
    option_c: '$120\\text{ m}$',
    option_d: '$90\\text{ m}$',
  },
  'CET2026-A11S1-003': {
    question_text:
      'A particle of mass $m$ moves in a circle of radius $r$ such that its centripetal acceleration varies with time $t$ as $a_c = k^2 r t^2$, where $k$ is a constant. The power delivered to the particle by the net force at time $t$ is:',
    option_a: '$2mk^2 r^2 t$',
    option_b: '$mk^2 r^2 t$',
    option_c: '$\\frac{1}{2}mk^2 r^2 t$',
    option_d: '$mk r^2 t^2$',
  },
  'CET2026-A11S1-004': {
    question_text:
      'The position vector of a particle at time $t$ is $\\vec{r} = (a\\cos\\omega t)\\hat{i} + (a\\sin\\omega t)\\hat{j}$. The angle between the velocity vector and the position vector is:',
    option_a: '$0^\\circ$',
    option_b: '$45^\\circ$',
    option_c: '$90^\\circ$',
    option_d: '$180^\\circ$',
  },
  'CET2026-A11S1-005': {
    question_text:
      'Two light springs of force constants $K_1$ and $K_2$ are connected in series and pulled by a force $F$ at the free end. The total extension produced is:',
    option_a: '$\\frac{F}{K_1 + K_2}$',
    option_b: '$\\frac{F(K_1 - K_2)}{K_1 K_2}$',
    option_c: '$F(K_1 + K_2)$',
    option_d: '$\\frac{F}{K_1} + \\frac{F}{K_2}$',
  },
  'CET2026-A11S1-006': {
    question_text:
      'A flywheel initially rotating at $10\\text{ rps}$ comes to rest in $30\\text{ s}$ under uniform angular retardation. The magnitude of its angular deceleration is:',
    option_a: '$\\frac{2\\pi}{3}\\text{ rad/s}^2$',
    option_b: '$\\frac{\\pi}{3}\\text{ rad/s}^2$',
    option_c: '$2\\pi\\text{ rad/s}^2$',
    option_d: '$\\frac{4\\pi}{3}\\text{ rad/s}^2$',
  },
  'CET2026-A11S1-007': {
    question_text:
      'A rigid body rotates at $5\\text{ rps}$ and has rotational kinetic energy $500\\text{ J}$. Taking $\\pi^2 \\approx 10$, its moment of inertia about the axis of rotation is:',
    option_a: '$0.5\\text{ kg m}^2$',
    option_b: '$1\\text{ kg m}^2$',
    option_c: '$2\\text{ kg m}^2$',
    option_d: '$4\\text{ kg m}^2$',
  },
  'CET2026-A11S1-008': {
    question_text:
      'Consider two statements about acceleration due to gravity $g$:\n(I) $g$ decreases both above and below the Earth’s surface.\n(II) For small values, $g$ at height $h$ equals $g$ at depth $d$ when $h = d$.\nWhich option is correct?',
    option_a: 'Both I and II are true',
    option_b: 'Both I and II are false',
    option_c: 'I is true, II is false',
    option_d: 'I is false, II is true',
  },
  'CET2026-A11S1-009': {
    question_text:
      'Two identical spherical raindrops each falling with terminal velocity $V$ and radius $r$ coalesce to form a single larger drop of radius $R$. The new terminal velocity $V\'$ is:',
    option_a: '$V\\cdot\\frac{R^2}{r^2}$',
    option_b: '$V\\cdot\\frac{R}{r}$',
    option_c: '$2V$',
    option_d: '$V\\cdot\\frac{r^2}{R^2}$',
  },
  'CET2026-A11S1-015': {
    question_text:
      'An ideal gas undergoes the cyclic process $A \\to B \\to C \\to D \\to A$ shown in the $P$-$V$ diagram above. The net work done by the gas in one complete cycle is:',
    option_a: '$2P_0 V_0$',
    option_b: '$4P_0 V_0$',
    option_c: '$8P_0 V_0$',
    option_d: '$6P_0 V_0$',
    image_url: '/diagrams/pv-cycle.svg',
  },
  'CET2026-A11S1-026': {
    question_text:
      'The variation of electric potential $V$ with position $x$ along a line is shown above across regions $1, 2, 3,$ and $4$. Compare the electric field values $E_2$ and $E_4$ in regions $2$ and $4$:',
    option_a: '$E_2 > E_4$',
    option_b: '$E_2 = E_4$',
    option_c: '$E_2 < E_4$',
    option_d: '$E_2 = E_4 = 0$',
    image_url: '/diagrams/v-x-graph.svg',
  },

  // === CHEMISTRY (11 questions) ===
  'CET2026-A11S1-051': {
    question_text:
      'Given the atomic mass of sulphur is $32\\text{ u}$ and $1\\text{ u} = 1.66 \\times 10^{-24}\\text{ g}$, what is the mass of $100$ atoms of sulphur?',
    option_a: '$5.314 \\times 10^{-21}\\text{ g}$',
    option_b: '$3.2 \\times 10^{-22}\\text{ g}$',
    option_c: '$5.314 \\times 10^{-23}\\text{ g}$',
    option_d: '$1.66 \\times 10^{-21}\\text{ g}$',
  },
  'CET2026-A11S1-052': {
    question_text:
      'Among ${}^{24}_{12}\\text{Mg}$, ${}^{27}_{13}\\text{Al}$, ${}^{9}_{4}\\text{Be}$, and ${}^{12}_{6}\\text{C}$, which nuclide contains exactly $14$ neutrons?',
    option_a: '${}^{24}_{12}\\text{Mg}$',
    option_b: '${}^{27}_{13}\\text{Al}$',
    option_c: '${}^{9}_{4}\\text{Be}$',
    option_d: '${}^{12}_{6}\\text{C}$',
  },
  'CET2026-A11S1-053': {
    question_text:
      'Which of the following Group 16 hydrides is the strongest reducing agent?',
    option_a: '$\\text{H}_2\\text{O}$',
    option_b: '$\\text{H}_2\\text{S}$',
    option_c: '$\\text{H}_2\\text{Se}$',
    option_d: '$\\text{H}_2\\text{Te}$',
  },
  'CET2026-A11S1-054': {
    question_text:
      'According to VSEPR theory, what is the molecular geometry of $\\text{IF}_5$ ($sp^3d^2$ hybridised central atom with one lone pair)?',
    option_a: 'Trigonal bipyramidal',
    option_b: 'Octahedral',
    option_c: 'See-saw',
    option_d: 'Square pyramidal',
  },
  'CET2026-A11S1-055': {
    question_text:
      'According to the kinetic molecular theory of ideal gases, the average translational kinetic energy of gas molecules depends only on:',
    option_a: 'Pressure',
    option_b: 'Molar mass',
    option_c: 'Absolute temperature',
    option_d: 'Volume of the container',
  },
  'CET2026-A11S1-056': {
    question_text:
      'For the reaction $\\text{CH}_3\\text{OH} + \\text{HCl} \\to \\text{CH}_3\\text{Cl} + \\text{H}_2\\text{O}$, bond enthalpies are $E(\\text{C–O})=335$, $E(\\text{O–H})=463$, $E(\\text{H–Cl})=431$, $E(\\text{C–Cl})=326\\text{ kJ/mol}$. Find $\\Delta H$ of the reaction.',
    option_a: '$-23\\text{ kJ/mol}$',
    option_b: '$+23\\text{ kJ/mol}$',
    option_c: '$-46\\text{ kJ/mol}$',
    option_d: '$+112\\text{ kJ/mol}$',
  },
  'CET2026-A11S1-057': {
    question_text:
      '$1\\text{ mol}$ of an ideal gas expands isothermally and reversibly at $300\\text{ K}$ so that its pressure drops from $P_1$ to $P_2 = P_1 / 10$. Taking $R = 8.314\\text{ J mol}^{-1}\\text{K}^{-1}$, the work done $W$ is:',
    option_a: '$-5.744\\text{ kJ}$',
    option_b: '$+5.744\\text{ kJ}$',
    option_c: '$-2.494\\text{ kJ}$',
    option_d: '$-11.49\\text{ kJ}$',
  },
  'CET2026-A11S1-058': {
    question_text:
      'When an ideal gas undergoes an isothermal process, which thermodynamic quantity must equal zero?',
    option_a: '$\\Delta S$',
    option_b: '$\\Delta U$',
    option_c: '$q$',
    option_d: '$W$',
  },
  'CET2026-A11S1-059': {
    question_text:
      'Which of the following salts dissolves in water to form an acidic aqueous solution ($\\text{pH} < 7$)?',
    option_a: '$\\text{NaCl}$',
    option_b: '$\\text{CH}_3\\text{COONa}$',
    option_c: '$\\text{K}_2\\text{CO}_3$',
    option_d: '$\\text{CuCl}_2$',
  },
  'CET2026-A11S1-060': {
    question_text:
      'An aqueous solution of $\\text{Na}_2\\text{CO}_3$ is basic because:',
    option_a: '$\\text{CO}_3^{2-}$ undergoes anionic hydrolysis to produce $\\text{OH}^-$',
    option_b: '$\\text{Na}^+$ reacts strongly with water to give $\\text{H}^+$',
    option_c: 'Both ions remain completely unhydrolysed',
    option_d: '$\\text{Na}_2\\text{CO}_3$ is a strong acid',
  },
  'CET2026-A11S1-061': {
    question_text:
      'What is the nature of an aqueous solution of $\\text{CuSO}_4$ at $298\\text{ K}$?',
    option_a: 'Neutral ($\\text{pH} = 7$)',
    option_b: 'Basic ($\\text{pH} > 7$)',
    option_c: 'Acidic ($\\text{pH} < 7$)',
    option_d: 'Amphoteric',
  },

  // === MATHEMATICS (11 questions) ===
  'CET2026-A11S1-101': {
    question_text:
      'Let $A = \\{1, 2, 3, 4, 5\\}$. Which of the following quantified statements is NOT true?',
    option_a: '$\\exists x \\in A$ such that $x + 3 = 8$',
    option_b: '$\\forall x \\in A,\\; x + 2 < 8$',
    option_c: '$\\exists x \\in A$ such that $x^2 = 16$',
    option_d: '$\\exists x \\in A$ such that $x + 2 < 3$',
  },
  'CET2026-A11S1-102': {
    question_text:
      'What is the principal argument $\\theta \\in (-\\pi, \\pi]$ of the complex number $z = -1 + i\\sqrt{3}$?',
    option_a: '$\\frac{\\pi}{3}$',
    option_b: '$-\\frac{\\pi}{3}$',
    option_c: '$\\frac{5\\pi}{6}$',
    option_d: '$\\frac{2\\pi}{3}$',
  },
  'CET2026-A11S1-103': {
    question_text:
      'In how many ways can $5$ boys and $3$ girls be seated in a row of $8$ seats so that all girls occupy odd-numbered places?',
    option_a: '$1440$',
    option_b: '$2880$',
    option_c: '$720$',
    option_d: '$5760$',
  },
  'CET2026-A11S1-104': {
    question_text:
      'The value of $\\tan(x - 9\\pi)$ for any $x$ where $\\tan x$ is defined is:',
    option_a: '$-\\tan x$',
    option_b: '$\\cot x$',
    option_c: '$\\tan x$',
    option_d: '$-\\cot x$',
  },
  'CET2026-A11S1-105': {
    question_text:
      'The principal solutions of $\\csc\\theta = -2$ in $[0, 2\\pi)$ are:',
    option_a: '$\\frac{\\pi}{6}, \\frac{5\\pi}{6}$',
    option_b: '$\\frac{4\\pi}{3}, \\frac{5\\pi}{3}$',
    option_c: '$\\frac{7\\pi}{6}, \\frac{11\\pi}{6}$',
    option_d: '$\\frac{2\\pi}{3}, \\frac{5\\pi}{3}$',
  },
  'CET2026-A11S1-106': {
    question_text:
      'Find the equation of the straight line passing through the intersection of $x + y = 3$ and $2x - y = 0$, and having $x$-intercept $3$.',
    option_a: '$x - y = 3$',
    option_b: '$x + y = 3$',
    option_c: '$2x + y = 6$',
    option_d: '$x + 2y = 3$',
  },
  'CET2026-A11S1-107': {
    question_text:
      'If $x^2 - y^2 - 4x + 6y + k - 6 = 0$ represents a pair of straight lines, find their point of intersection.',
    option_a: '$(-2, 3)$',
    option_b: '$(2, 3)$',
    option_c: '$(2, -3)$',
    option_d: '$(3, 2)$',
  },
  'CET2026-A11S1-108': {
    question_text:
      'A circle passes through $(2, 3)$ and $(0, 5)$ and its centre lies on the line $4x - y - 3 = 0$. What is the equation of the circle?',
    option_a: '$x^2 + y^2 - 4x - 10y + 25 = 0$',
    option_b: '$x^2 + y^2 - 4x - 10y + 21 = 0$',
    option_c: '$x^2 + y^2 + 4x - 10y + 25 = 0$',
    option_d: '$x^2 + y^2 - 2x - 5y + 12 = 0$',
  },
  'CET2026-A11S1-109': {
    question_text:
      'Evaluate $\\lim_{x \\to 0} \\frac{1}{1 + e^{1/x}}$:',
    option_a: '$0$',
    option_b: '$1$',
    option_c: '$\\frac{1}{2}$',
    option_d: 'Does not exist',
  },
  'CET2026-A11S1-110': {
    question_text:
      'If the statement $(p \\land \\sim r) \\to (q \\to r)$ is false, then the truth values of $p \\to q$ and $q \\to p$ are respectively:',
    option_a: 'T, T',
    option_b: 'T, F',
    option_c: 'F, T',
    option_d: 'F, F',
  },
  'CET2026-A11S1-111': {
    question_text:
      'Which of the following is logically equivalent to $(p \\lor q) \\to \\sim r$?',
    option_a: '$(p \\land q) \\lor \\sim r$',
    option_b: '$(\\sim p \\lor \\sim q) \\land \\sim r$',
    option_c: '$(\\sim p \\land \\sim q) \\lor \\sim r$',
    option_d: '$(\\sim p \\land \\sim q) \\land r$',
  },
};

export function getSnapshotQuestions(): QuestionRow[] {
  return snapshotData as QuestionRow[];
}

export function getDevSeedQuestions(): PlayableQuestion[] {
  const base = snapshotData as QuestionRow[];
  const patched: PlayableQuestion[] = [];
  for (const row of base) {
    const patch = DEV_QUESTION_PATCHES[row.q_id];
    if (!patch || !row.is_active || !row.correct_option) continue;
    patched.push({
      ...row,
      question_text: patch.question_text,
      option_a: patch.option_a,
      option_b: patch.option_b,
      option_c: patch.option_c,
      option_d: patch.option_d,
      image_url: patch.image_url ?? row.image_url,
      correct_option: row.correct_option,
    });
  }
  return patched;
}

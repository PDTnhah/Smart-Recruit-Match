// Runs the allocation engines for the simulation (US-6.4 AC-3, AC-4; AD-7; US-5.9). The simulation
// never re-implements Deferred Acceptance, the global assignment or the tie-break rules: this script
// builds the engine's input from a scenario file and calls `deferredAcceptance`, `globalAssignment`,
// `buildCompareAt`, `buildRankKeyAt`, `computeCapacity`, `checkStability` and `checkOptimality` from
// the build of apps/api. Reads {"requests": [...]} as JSON on stdin and writes one result per
// request on stdout. Needs `pnpm --filter @srm/api build`.
//
// Requests:
//   {"op": "allocate", "scenario": {...}, "repeat": n}
//     → {capacity, held, unassigned, rank_order, stability, timings_ms, global_assignment}
//       (global_assignment: {held, unassigned, objective_x100, optimality, timings_ms})
//   {"op": "check", "scenario": {...}, "assignments": {"<method>": {"<student>": "<jd>"}}}
//     → {"<method>": {ok, violations}}
import { dirname, join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath, pathToFileURL } from 'node:url';

const domain = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'apps', 'api', 'dist', 'modules', 'allocation', 'domain', 'index.js');
const {
  buildCompareAt,
  buildRankKeyAt,
  checkOptimality,
  checkStability,
  compareCodeUnits,
  computeCapacity,
  deferredAcceptance,
  globalAssignment,
} = await import(pathToFileURL(domain).href);

/** The engine's input for a scenario; C_j comes from `computeCapacity` and must match the file. */
function engineInput(scenario) {
  const capacity = new Map();
  for (const jd of scenario.jds) {
    const seats = computeCapacity({ quota: jd.quota, accepted: 0, inProcess: 0, k: scenario.k });
    if (seats !== jd.capacity) {
      throw new Error(`JD ${jd.id}: the scenario says C_j = ${jd.capacity}, computeCapacity gives ${seats}`);
    }
    capacity.set(jd.id, seats);
  }
  const rankKeys = new Map(scenario.jds.map((jd) => [jd.id, new Map()]));
  const preferences = new Map();
  for (const student of scenario.students) {
    preferences.set(
      student.id,
      student.preferences.map((pref) => pref.jd),
    );
    for (const pref of student.preferences) {
      const keys = rankKeys.get(pref.jd);
      if (!keys) throw new Error(`student ${student.id} lists unknown JD ${pref.jd}`);
      keys.set(student.id, {
        demoted: false, // one round, nobody declined an offer before (BR-16)
        sFinal: pref.s_final,
        sTest: pref.s_test,
        sCv: pref.s_cv,
        gpa: student.gpa,
        submittedAt: pref.submitted_at,
        studentCode: student.code,
      });
    }
  }
  return { preferences, capacity, compareAt: buildCompareAt(rankKeys), rankKeyAt: buildRankKeyAt(rankKeys), rankKeys };
}

const toObject = (map) => Object.fromEntries([...map].sort(([a], [b]) => compareCodeUnits(a, b)));

function timed(fn) {
  const start = performance.now();
  const value = fn();
  return { value, ms: performance.now() - start };
}

function allocate({ scenario, repeat = 1 }) {
  const { rankKeys, ...input } = engineInput(scenario);
  const runs = Array.from({ length: Math.max(1, repeat) }, () => timed(() => deferredAcceptance(input)));
  const result = runs[0].value;
  const stability = timed(() => checkStability(input, result));
  // Each JD's students best first, by the engine's own comparator (AC-4).
  const rankOrder = new Map(
    [...rankKeys].map(([jd, keys]) => [jd, [...keys.keys()].sort((a, b) => input.compareAt(jd, a, b))]),
  );
  return {
    capacity: toObject(input.capacity),
    held: toObject(result.held),
    unassigned: result.unassigned,
    rank_order: toObject(rankOrder),
    stability: stability.value,
    timings_ms: {
      deferred_acceptance: runs.map((run) => run.ms),
      check_stability: stability.ms,
    },
    global_assignment: allocateGlobal(input, repeat),
  };
}

/** The global assignment of US-5.9 on the same input, with its own check (AGENTS › Invariant 9). */
function allocateGlobal(input, repeat) {
  const runs = Array.from({ length: Math.max(1, repeat) }, () => timed(() => globalAssignment(input)));
  const result = runs[0].value;
  const optimality = timed(() => checkOptimality(input, result, result.duals));
  return {
    held: toObject(result.held),
    unassigned: result.unassigned,
    objective_x100: result.objective.sFinal,
    optimality: optimality.value,
    timings_ms: {
      global_assignment: runs.map((run) => run.ms),
      check_optimality: optimality.ms,
    },
  };
}

/** `checkStability` of any method's assignment, so every method is judged by the same function (AC-8). */
function check({ scenario, assignments }) {
  const input = engineInput(scenario);
  const reports = {};
  for (const [method, assignment] of Object.entries(assignments)) {
    const held = new Map(scenario.jds.map((jd) => [jd.id, []]));
    for (const [student, jd] of Object.entries(assignment)) {
      const list = held.get(jd);
      if (!list) throw new Error(`${method} assigns ${student} to unknown JD ${jd}`);
      list.push(student);
    }
    reports[method] = checkStability(input, { held });
  }
  return reports;
}

const ops = { allocate, check };

let raw = '';
for await (const chunk of process.stdin) raw += chunk;
const { requests } = JSON.parse(raw);
process.stdout.write(
  JSON.stringify(
    requests.map((request) => {
      if (!(request.op in ops)) throw new Error(`unknown op ${request.op}`);
      return ops[request.op](request);
    }),
  ),
);

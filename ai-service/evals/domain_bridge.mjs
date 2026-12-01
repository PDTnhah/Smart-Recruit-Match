// Calls the TypeScript domain functions the evaluation must not rewrite in Python (US-6.3, AD-2):
// the code verdicts of a CV × JD pair (matching/domain/judge-pair), S_cv of a pair (pair-scv) and the
// Grader's handoff rule (assessment/domain/needs-human). Reads {"fn", "calls", "shared"} as JSON on
// stdin and writes one result per call on stdout. Needs `pnpm --filter @srm/api build`; it only
// reads the build and touches no database.
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const api = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'apps', 'api');
const root = join(api, 'dist', 'modules');
const load = async (path) => import(pathToFileURL(join(root, path)).href);
const loadShared = async () => import(pathToFileURL(createRequire(join(api, 'package.json')).resolve('@srm/shared')).href);

// One essay in a paper with one settled MCQ, as decideNeedsHuman wants a whole paper. θ_test is far
// away, so NEAR_THRESHOLD (a rule about the whole session) never fires: only the answer's own
// reasons are judged here.
const FAR_THRESHOLD_X100 = -1_000_000;

/**
 * The taxonomy `SkillCatalogService.taxonomy()` would give for the dataset's catalogue:
 * [{name, aliases, group, family?, implies?: [names]}], ids in file order.
 */
async function taxonomyOf(catalogue) {
  const { skillMatchKey, zoneOf } = await loadShared();
  const { implicationClosure } = await load('skills/domain/implications.js');
  const idByKey = new Map(catalogue.map((row, index) => [skillMatchKey(row.name), index + 1]));
  const edges = catalogue.flatMap((row, index) =>
    (row.implies ?? []).map((name) => {
      const impliedSkillId = idByKey.get(skillMatchKey(name));
      if (impliedSkillId === undefined) throw new Error(`${row.name} implies ${name}, not in the catalogue`);
      return { skillId: index + 1, impliedSkillId };
    }),
  );
  const ids = catalogue.map((_, index) => index + 1);
  const closure = implicationClosure(edges, ids);
  return catalogue.map((row, index) => ({
    skillId: index + 1,
    canonicalName: row.name,
    nameKey: skillMatchKey(row.name),
    aliasKeys: (row.aliases ?? []).map(skillMatchKey),
    group: row.group ?? 'OTHER',
    family: row.family ?? null,
    zone: zoneOf(row.family ?? null),
    impliedSkillIds: closure.get(index + 1) ?? [],
  }));
}

const handlers = {
  // As RunMatchingService judges each pair: hard filter, then every verdict code gives (US-3.2).
  async judgePair({ catalogue }) {
    const { indexTaxonomy } = await load('matching/domain/taxonomy-index.js');
    const { buildSkillEvidence } = await load('matching/domain/skill-evidence.js');
    const { hardFilterFacts } = await load('matching/domain/student-facts.js');
    const { judgePair } = await load('matching/domain/judge-pair.js');
    const index = indexTaxonomy(await taxonomyOf(catalogue));
    return ({ profile, student, jd, refDate, weights }) => {
      const date = new Date(refDate);
      const cv = { facts: hardFilterFacts(student, profile, date), evidence: buildSkillEvidence(profile, index, date) };
      return judgePair(cv, jd, index, weights);
    };
  },
  async pairScv() {
    const { pairScv } = await load('matching/domain/pair-scv.js');
    return ({ pair, requirements, weights }) => pairScv(pair, requirements, weights);
  },
  async rulesVersion() {
    const { RULES_VERSION } = await load('matching/domain/rules-version.js');
    return () => RULES_VERSION;
  },
  async decideNeedsHuman() {
    const { decideNeedsHuman } = await load('assessment/domain/needs-human.js');
    return ({ maxPoints, passes }) =>
      decideNeedsHuman({
        paper: [
          { questionId: 2, type: 'MCQ', skill: 'x', maxPoints: 1 },
          { questionId: 1, type: 'ESSAY', skill: 'x', maxPoints },
        ],
        weights: { A: 50, B: 50 },
        settled: new Map([[2, 100]]),
        essays: [{ questionId: 1, maxPoints, passes }],
        thetaTestX100: FAR_THRESHOLD_X100,
      });
  },
};

let input = '';
for await (const chunk of process.stdin) input += chunk;
const { fn, calls, shared } = JSON.parse(input);
if (!(fn in handlers)) throw new Error(`unknown function ${fn}`);
const run = await handlers[fn](shared ?? {});
process.stdout.write(JSON.stringify(calls.map(run)));

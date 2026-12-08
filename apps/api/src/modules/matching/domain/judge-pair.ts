import type {
  HardFilterFacts,
  IneligibleReason,
  JdRequirements,
  MatchCodeCriteria,
  PositionGroup,
} from '@srm/shared';
import { gapsOf } from './gaps.js';
import { checkHardFilters } from './hard-filter.js';
import { scoreLanguage } from './language-score.js';
import { majorMatch } from './major-match.js';
import type { CvSkillEvidence } from './skill-evidence.js';
import { skillFit, type SkillFitWeights } from './skill-fit.js';
import { matchSkills } from './skill-match.js';
import type { TaxonomyIndex } from './taxonomy-index.js';
import { zoneCoverage } from './zone-profile.js';

/** A CV as a run reads it: the student's facts, and the skill evidence built once per CV. */
export interface MatchingCv {
  facts: HardFilterFacts;
  evidence: CvSkillEvidence;
}

/** The confirmed requirements of one JD version. */
export interface MatchingJd {
  requirements: JdRequirements;
  positionGroup: PositionGroup;
}

/**
 * The code part of a pair. `eligible` and `ineligibleReasons` are the hard filter; the verdicts and
 * skill_fit are computed either way, so a pair the student chose despite a failed condition can be
 * scored (CONTEXT D73). Only an eligible pair competes for the top M.
 */
export interface PairJudgement {
  eligible: boolean;
  /** One per failed hard condition; empty when eligible. */
  ineligibleReasons: IneligibleReason[];
  criteria: MatchCodeCriteria;
  skillFitX100: number;
}

/**
 * The code part of one CV × JD pair (US-3.2 AC-1, FR-14, FR-40, CONTEXT D42, D73): the hard filter,
 * then every verdict code judges, the coverage by zone, the gaps and skill_fit. The project score
 * of the Matching Agent comes later; S_cv needs both (AD-2).
 */
export function judgePair(
  cv: MatchingCv,
  jd: MatchingJd,
  taxonomy: TaxonomyIndex,
  weights: SkillFitWeights,
): PairJudgement {
  const filter = checkHardFilters(cv.facts, jd.requirements.hard_conditions);
  const verdicts = matchSkills(jd.requirements, cv.evidence, taxonomy);
  const majors = jd.requirements.hard_conditions.majors;
  return {
    eligible: filter.eligible,
    ineligibleReasons: filter.ineligibleReasons,
    criteria: {
      ...verdicts,
      education: majorMatch({ majors, positionGroup: jd.positionGroup }, cv.facts.major),
      language: scoreLanguage(jd.requirements, cv.facts.languageCertificates),
      zones: zoneCoverage(jd.requirements, verdicts, taxonomy),
      gaps: gapsOf(verdicts),
    },
    skillFitX100: skillFit(jd.requirements, verdicts, weights),
  };
}

# Canonical Product Decision Record — AI Educational Platform

**Scope:** product and educational design only.

**Provenance markers:** **[PO]** product-owner decision · **[JUDG]** my judgment under delegated
authority · **[REC]** my recommendation, accepted but not separately confirmed · **[OPEN]** undecided.

**Reliability.** Every [PO] entry was stated explicitly during this design process; none is inferred.
The limitation is coverage, not accuracy: parts of this process took place outside this conversation, so
decisions may exist that were never stated here. Nothing has been invented to fill those gaps.

**Supersessions are marked explicitly.** No prior product-owner decision has been altered silently.

| Decision area | Status |
|---|---|
| **Partition Granularity** | **FINALIZED** — Part 1. Closed to further review |
| **Exam Priority Mode (O-1)** | **SETTLED** — Part 7 |
| **Exam-ready target (O-2)** | **SETTLED** — Part 8 |
| All other areas | Confirmed, reconciled, or open as marked |

---

# PART 1 — PARTITION GRANULARITY · **FINALIZED** **[JUDG]**

**Section-level partition, provisional on granularity, bidirectionally adjustable, with ordinal weight
classes and explicit uncertainty states.**

## R-A — Admission

A section is admitted as a Partition cell if and only if it passes the **deliverable test** (R-B).
Admission is a real gate: a section that fails R-B is excluded, not admitted provisionally.

What is provisional is **granularity, not membership**.

| Status | Meaning |
|---|---|
| `Admitted / Unreviewed` | Passed the deliverable test. Split and merge review not yet performed |
| `Admitted / Reviewed` | R-C and R-D applied, with written justification recorded |
| `Admitted / Contested` | R-C or R-D applied and found genuinely unclear. Remains at finer granularity |

The section structure supplies the initial granularity hypothesis. R-B decides membership immediately;
R-C and R-D refine granularity later.

## R-B — Exclusion of prerequisite-only content

If no plausible exam question has the section's content as its **deliverable**, the section is excluded
from the Partition and registered as a **prerequisite**.

The operative distinction is **used in** versus **asked as**. §5-1 (matrix and vector review) is excluded:
matrix algebra is used inside exam questions and is never the thing asked for.

Educational importance is never a ground for admission.

## R-C — Splitting

A cell splits if and only if **all four** hold:

1. the cell contains two or more distinct assessable deliverables; **and**
2. the distinction has **independent exam relevance**; **and**
3. clause 2 is supported by admissible evidence; **and**
4. **the distinction cannot be adequately expressed as a Tag on the undivided cell.**

**Admissible evidence for clause 2:** separate treatment in the source material (separate worked examples,
separate exercises, separate boxed results, an emphasis mark on one and not the other); separate
appearance in past assessments; separate listing in a course scope statement.

Source-material separation is **evidence for** clause 2. It does not establish it by itself — an author
may separate material for expository reasons that carry no assessment consequence.

**Clause 4 is evaluated before the split is finalized, not afterwards.** Where a Tag preserves the
distinction, the Tag is used and the cell is not divided: this keeps evidence pooled, avoids inventing two
weights where the exam may carry one, and is cheaply reversible, since Tags prune without disturbing
coverage, weight or evidence routing.

Learner evidence is inadmissible throughout.

## R-D — Merging

Two cells merge if and only if **both** hold:

1. a weakness in either leads to the **same educational intervention**; **and**
2. the distinction has **no independent exam relevance**.

Supporting but never sufficient: same deliverable, same failure mode.

**Never grounds for merging:** shared mathematical tools; habitual co-assessment in the same question;
sparse learner evidence; the learner's available study time; `Unisolable` status.

R-C and R-D are duals: both turn on independent exam relevance, in opposite directions.

## R-E — Weight classes and evidence independence

Weight is an **ordinal class** — `core`, `standard`, `peripheral`, `Unweighted`. Never numeric, never
divided, never summed.

A class is assigned only where **two independent exam-side observables agree**.

### The independence test: provenance, not label

**Two observables are independent only if they originate in separate acts of information creation, by
separate intent.** Shared family labels are not sufficient, and differing family labels are not
sufficient either. The governing question is: *did someone perform two distinct acts, for two distinct
purposes, each of which happens to signal importance?*

| Provenance | Observables arising from it | Independence |
|---|---|---|
| **Authoring the source material** | Page count, worked examples, in-text exercises, boxed results, margin emphasis marks | **All one observable.** They all derive from a single authoring act. Emphasis markers are a deliberate signal *within* that act, not a separate act |
| **Setting assessments** | Appearance in assignments; appearance in past papers | Independent of authoring. Separate assessment events are independent of each other |
| **Declaring course scope** | Unit or chapter membership in a scope statement | Independent of both |

Consequences, applied strictly:

- **All source-material signals collapse to a single observable.** This supersedes the earlier
  four-family scheme, under which notes volume and notes emphasis counted as two. They do not: the
  professor wrote the notes once.
- A class therefore requires corroboration from **at least one non-authoring provenance**.
- Where two independent provenances cannot be established, the class is **`Unweighted`**. No weight is
  invented. `Unweighted` is expected to be common, and that is the correct conservative outcome.

### Uncertainty flags

- `Scope-Unconfirmed` — unknown whether the cell is examined at all. Uncertainty **widens** scope: admit
  and flag, never exclude.
- `Unweighted` — in scope, but no defensible class. Means *unknown*, not *low*, and **raises** the cell's
  claim on a probe.

### Split and merge: re-class, never aggregate

Neither operation is arithmetic, because an ordinal scale supports neither sums nor averages.

- **On split:** each child is classed independently from its own observables. The parent's class is a
  prior, not a budget; a child may exceed it where the split reveals the parent was under-classed.
- **On merge:** the merged cell is classed afresh from observables about the merged content **as a whole**.
  The former class of each member is retained as a **non-authoritative component annotation**. Only the
  cell class drives coverage and prioritization; the component record preserves the knowledge that one
  part was peripheral.

Taking the highest member class is rejected: it would silently promote peripheral content to core.

## R-F — `Unassessed` versus `Unisolable`

Two **orthogonal axes**. Every cell carries a value on each.

| Axis | Values | Describes | Whose problem |
|---|---|---|---|
| **Evidence state** | `Unassessed` · `Partially evidenced` · `Evidenced` | Evidence **volume** | Planner — schedule a probe |
| **Isolation state** | `Isolated` · `Unisolable` (group named) | Evidence **attribution** | Content — author an isolating question |

- `Unisolable` generates a **content task**, never a study task.
- Where a cell is both `Unassessed` and `Unisolable`, **the content task precedes the probe** — probing an
  unisolable cell yields group evidence, not cell evidence.
- An unisolable cell can never individually reach the strongest readiness state.
- `Unisolable` is never a ground for merging.

## R-G — Attribution groups are not Partition objects

**An evidence-attribution group is a construct of the evidence layer. It is never a Partition entity.**
It carries no exam weight, no coverage of its own, and no membership in the demand model. The Partition
remains exactly the set of admitted cells.

Double-counting is prevented by **token identity**, not by changing the unit of coverage:

- **Independence token.** One attempt yields one token. Where the attempt is attributable only to a group,
  every member cell records *the same token identifier*. Any count of distinct tokens across cells
  therefore yields one, not N. Members hold a reference, never a copy.
- **Coverage** remains a property of Partition cells, counted over cells. A cell whose only evidence
  arrives through a group is recorded as covered **by shared attribution**, flagged as such, and
  contributes its shared token — so the coverage figure neither inflates (one attempt reading as N) nor
  understates (a probed region reading as unprobed).
- **Readiness and mastery.** No member cell may display independent mastery on group evidence. The group's
  state is shown on each member as an **inherited ceiling**, explicitly attributed to the group and
  explicitly naming the cells it cannot be separated from. A member's own demonstrated state remains
  whatever isolated evidence supports — which, absent an isolating question, is none.
- **Weight.** Weight is assigned to the member cells under R-E, as always. The group has none.

## R-H — Uncertain classification and disagreement

A cell whose split or merge call is genuinely unclear is stamped `Contested` and **remains at the finer
granularity**. The costs are asymmetric: a wrongly-split cell wastes effort; a wrongly-merged cell hides a
weakness.

A `Contested` cell may never be merged as a tidying action. It is resolved only by an **external exam-side
fact** — a scope clarification, a past paper, an actual exam — and is first in line when one arrives.

Every non-default action (exclusion, split, merge) carries **one sentence of justification citing
exam-side facts only**. A justification citing evidence volume, study time or convenience is void. For a
single maintainer this is the only available control on drift: it does not prevent inconsistency, it makes
it visible.

---

# PART 2 — OPERATIONAL PROCEDURE

**Gate 0 — Layer.** Before creating anything:

| Question | Object |
|---|---|
| A region of the exam? | **Partition cell** |
| Something the learner produces? | **Task class** |
| True or false about a question without changing what is produced? | **Tag** |

Where a candidate could be a cell or a Tag, **choose the Tag**.

**Gate 1 — Scope.** In assumed scope? If unknown, admit and flag `Scope-Unconfirmed`.

**Gate 2 — Deliverable.** Apply R-B. Exclude as prerequisite, or admit as `Unreviewed`.

**Gate 3 — Split.** Apply R-C, **including clause 4 (Tag preference) before the split is finalized**.
Repeat on each child until none splits.

**Gate 4 — Merge.** Apply R-D against sibling and adjacent cells.

**Gate 5 — Collapse check.** A cell with exactly one Task Class, where that Task Class serves only that
cell, indicates the Partition and Task Class layers have collapsed there. Re-run Gate 4.

**Gate 6 — Weight class.** Apply R-E, including the provenance-independence test.

**Gate 7 — Justify.** One exam-side sentence per exclusion, split, merge.

**Gate 8 — Stamp.** `Reviewed` or `Contested`.

**Standing constraints.** Learner evidence is inadmissible at Gates 2, 3, 4 and 6. Study-time capacity is
inadmissible everywhere — the Partition describes the exam; the **study surface** is a selection from it,
and the learner works a planner queue, never the Partition. Coverage and weight exist only at the
Partition layer. Task Classes may serve several cells without duplication. Tags create neither coverage
nor weight; their influence is on **confidence**, not size.

---

# PART 3 — CONFIRMED PRODUCT-OWNER DECISIONS

**3.0 Superseded track.** An earlier approved critique recommended cutting the study planner entirely and
freezing platform authoring. The direction later changed; the planner was reinstated. **Those decisions
are superseded and not live**, recorded so the reversal is visible rather than silent.

**3.1 Platform and learning experience [PO].** Hybrid platform — dashboard, courses, lessons, exercises,
planner, interactive AI — with sidebar navigation; dedicated assistant plus context-aware assistance;
guided but non-linear sessions; adaptive behaviour with explanations for significant changes in guidance;
evidence-based mastery rather than completion percentages; dedicated proof workspace linked to its
concepts and theorems; questions as shared entities reachable from lessons and an independent question
bank; problem-solving support spanning Socratic tutoring, progressive hints, step-by-step and direct
explanation.

**3.2 Assessment and mastery [PO].** Five performance dimensions: answer correctness, reasoning quality,
method selection, independence / help required, **transfer ability**. Mastery is an evidence-based profile
at three levels — skill, question-type, topic — with states `Not Assessed`, `Emerging`, `Developing`,
`Proficient`, `Durable`. Evidence confidence and recency are tracked separately. **A single poor
performance must not automatically erase prior mastery evidence.**

**3.3 Study planner [PO].** Semi-autonomous. Revision uses baseline spaced intervals adjusted by learning
evidence. Conflicts: preserve essential and time-sensitive activities, reschedule transferable ones,
reassess optional ones, present alternative scenarios where significant conflicts remain. Repeatedly
postponed activities are reassessed rather than carried forward indefinitely.

**3.4 Planner objective [PO].** Primary: progress through deep learning and the curriculum prerequisite
structure. Exam performance may temporarily become dominant as an assessment approaches. Retention is a
protective constraint, not an objective. Entry to and exit from Exam Priority Mode use a hybrid policy
over time remaining, confirmed exam scope, topic importance and weighting, evidence-based mastery,
remaining learning workload, and critical prerequisite weaknesses.

**3.5 Exam readiness basis [PO].** Readiness is determined by demonstrated ability to perform relevant
academic tasks, not by assigning a uniform mastery label to every topic. Evidence may include independent
problem solving, method recognition and selection, mathematical reasoning and justification, proof
reconstruction, **performance on modified or unfamiliar variants**, and retention and consistency over
time. Not every dimension applies to every question. The assessment must distinguish **demonstrated
weakness**, **insufficient evidence**, and **a dimension not relevant to the question**.

**3.6 Exam demand model — levels [PO].** Coarse-first, refined selectively. Level 1: baseline coverage
across the whole known or assumed exam scope. Level 2: specific task class × required skill, introduced
where diagnostic detail is needed. Level 3: specific problem conditions, variants and contextual
requirements, reserved for important, sensitive or diagnostically difficult areas.

**3.7 Evidence anchoring [PO].** Evidence belongs to a specific learner attempt on a specific question,
not to a demand node, topic or category. Demand classifications are views over the underlying evidence.
One attempt may inform several skills, question types or demand cells, but remains one attempt and must
not be counted as several independent performances. The product must distinguish evidence that genuinely
supports a skill, evidence that is relevant but insufficient, and evidence that cannot be reinterpreted at
a finer level because the original attempt did not contain the necessary information.

**3.8 Attempt-time capture [PO].** Three layers. **Layer 1, every attempt:** outcome, problem-solving
conditions, amount and type of assistance received, the learner's submitted response or work. **Layer 2:**
structured error tags, observations about mathematical decisions and reasoning, and the ability to record
new or unclassified errors rather than forcing every error into a predefined vocabulary. **Layer 3,
selective:** more complete analysis of individual mathematical decisions and reasoning steps, for
high-value or high-weight questions, proofs, known mathematical traps, and situations where greater
diagnostic precision is educationally important. The system must distinguish what was **directly
observed**, what the AI **inferred or interpreted**, and what the learner **explicitly confirmed or
disputed**. Learners are not required to produce a detailed structured explanation for every problem.

> **Supersession, explicit.** The original wording triggered Layer 2 "when sufficient evidence is
> available". The product owner has confirmed that **diagnostic capture needs are decided before the
> attempt**. The later statement governs. Reason the earlier wording was replaced: capture determines what
> evidence exists and so cannot be conditioned on evidence already existing; an opportunistic trigger
> makes diagnostic density a function of how much the learner happened to write.

**3.9 Demand model geometry [PO].** Partition plus Task Classes plus Composable Tags, not a strict
hierarchical tree. Partition is authoritative for exam coverage and weighting. Task Classes are
performance requirements or deliverables and may serve several Partition cells. Tags are conditions,
mathematical structures and traps applying across task classes, and **create no coverage and no weight**.
Question categories are attributes of questions, not Partition dimensions. Prerequisites may carry derived
learning priority but **do not become exam-coverage cells**. Attempt-anchored evidence may inform multiple
targets while retaining **one independence token per attempt**. Readiness assessments **preserve the
demand-model version** that produced them.

**3.10 Partition granularity.** Section-level partition with selective merging **[PO]**, with final
judgment on granularity delegated; resolved and **FINALIZED** in Part 1 **[JUDG]**.

---

# PART 4 — RECONCILED RULES

Where a recommendation appeared to conflict with an approved decision, the reconciliation is recorded
here. None of these revises a product-owner decision.

**4.1 Transfer ability — assessment model preserved.** Transfer **remains an approved assessment
dimension** (3.2, 3.5), evidenced through relationships across attempts using deliberately changed or
novel variants. The clarification does not reopen it: **transfer evidence cannot be produced by capture
within a single attempt.** It requires two or more attempts on the same underlying skill, with different
surfaces and no intervening exposure. The **scheduler's role is probe selection** — choosing an unseen
variant, after a gap, from a variant family not yet burned for this learner — and the question bank must
track which items and families are burned. Capture records the attempt; scheduling creates the conditions
under which that attempt constitutes transfer evidence.

**4.2 Mastery revocation reconciled with non-erasure.** Both rules hold, because they govern different
objects.

- **Evidence is never erased.** Prior evidence remains permanently (3.2).
- **State is recomputed** from all evidence, including new failures.
- **A single incidental poor performance cannot by itself demote a state** (3.2).
- A **deliberate probe failure** is a distinct class of evidence: a planned test of a standing claim, under
  controlled conditions, on an unseen variant. Demotion requires **either** a probe failure corroborated by
  a second independent signal, **or** a probe failure against a claim whose supporting evidence is stale.

**4.3 Weighted floor reconciled with separate coverage and performance.** The floor is **not an aggregate
and produces no number** — it is a **selector**. Readiness reporting has three outputs, never merged:

1. **Coverage** — how much of the demand surface has evidence, and in which states.
2. **Performance** — where evidence exists, what it says, per cell.
3. **The floor** — a pointer to the single highest-weight cell with the weakest or thinnest evidence,
   used as the headline.

No composite readiness score exists.

**4.4 Prerequisite propagation — separate vocabulary, separate scale.** Exam weight is a property of
Partition cells **only**. Prerequisites are not cells and therefore have **no exam weight and no coverage,
ever**: a mastered prerequisite adds nothing to exam coverage; an unmastered one subtracts nothing.

Prerequisites carry a **priority tier** — `blocking`, `supporting`, `background` — deliberately distinct
vocabulary from the weight classes (`core`, `standard`, `peripheral`) so the two can never be confused,
compared or summed. Priority tiers affect the **planner's ordering**; weight classes affect the
**readiness map**. Backward propagation from examined cells sets the tier, never a weight.

**4.5 Arithmetic slips — isolated versus repeated.** A slip is **non-diagnostic for the conceptual skill**
within which it occurred, always; it never lowers method-selection or reasoning evidence. Slips accumulate
on **their own axis: execution reliability**. A pattern of slips across unrelated cells constitutes
evidence of an execution problem — separately remediable, and genuinely costly in an exam. The approved
distinction between isolated slips and conceptual errors is preserved; repeated slips become diagnostic of
execution, not of concept.

---

# PART 5 — GENUINELY UNRESOLVED

- **O-3** Confirmed exam scope and current weights. No reliable quantitative source exists. **[OPEN]**
- **O-4** Whether the product withholds assistance at some point in order to generate evidence collected
  under exam-like conditions. **[OPEN]**
- **O-5** Multi-exam arbitration across concurrent courses. **[OPEN]**
- **O-6** Whether post-exam performance is captured as evidence. **[REC, not confirmed]**

All Partition Granularity questions are closed. The former transfer-ability item is closed (see 4.1).

---

# PART 6 — ACCEPTED RECOMMENDATIONS **[REC]**

- Separation of content authoring, live tutoring and bookkeeping as distinct capabilities.
- Mastery may be revoked under the conditions in 4.2; never granted by accumulation alone.
- Readiness reported per 4.3.
- Observed, inferred, confirmed and **disputed** are four provenance states, not three; a disputed
  diagnosis never becomes confirmed by attrition.
- Raw learner work is preserved verbatim, since tags are interpretations under today's vocabulary and raw
  work can be re-read under tomorrow's.
- The rate of unclassified errors, and of unclassified questions, are health signals for the error
  vocabulary and the demand model respectively.

# PART 7 — EXAM PRIORITY MODE (O-1) · **SETTLED** **[JUDG]**

Decision authority was treated as delegated, on the same footing as Part 1. If that was not the
intent, this reverts to **[REC]** and nothing downstream depends on which it is.

## 7.1 Urgency is two-dimensional

Urgency is **time pressure × readiness gap**, not a single escalating scalar.

The strongest case for one dimension is that a predicted *shortfall* already folds both in. It does
not: shortfall is only interpretable against the time left, so that scalar is a ratio of the two
axes — and a ratio loses the distinction that matters most. A large gap at fourteen days means work
hard; the same gap at two days means abandon deliberately. One number cannot say both.

The consequence is that **Consolidation and Triage are distinct states**, not two readings of one
escalation. Both are maximum urgency; they are near opposites.

| | **Gap small** | **Gap moderate** | **Gap large** |
|---|---|---|---|
| **No date known** | Normal | Normal | Normal |
| **Far** | Exam aware | Exam aware | Exam focused |
| **Near** | Exam aware | Exam focused | Exam focused |
| **Close** | **Consolidation** | Exam focused | **Triage** |
| **Imminent** | **Consolidation** | **Triage** | **Triage** |

## 7.2 The policy form is gated bands with hysteresis

- **Not a weighted sum.** 3.1 requires explaining significant changes in guidance, and a weighted sum
  cannot say why an item ranked third.
- **Not lexicographic.** Explainable, but it flips on a one-day boundary crossing.
- **Gated bands**, which are explainable and stable, with **hysteresis** to answer their brittleness:
  a band once entered requires a margin before it relaxes. Escalation is immediate; de-escalation is
  not. The learner can be told "you entered Exam focused when the gap passed X; it relaxes at X − m".

## 7.3 Autonomy boundaries

| Transition | Behaviour |
|---|---|
| Ranking changes inside an agreed day | Silent |
| Band escalation, and de-escalation | Automatic, announced once, with its reason |
| Entry to **Triage** | **Requires confirmation** — it means naming what will not be covered |
| Entry to Consolidation | Automatic, announced, because it *reduces* load and would otherwise read as a fault |
| Exit at the exam date | Automatic and unconditional, whatever the readiness |
| Changing the mastery profile, or declaring the learner ready | **Never automatic.** The system reports evidence; "ready" is a judgment with consequences it does not bear |

## 7.4 Dependency on O-2, and what is assumed meanwhile

The readiness-gap axis needs a target state per weight class, which is **O-2 and still open**. Until
it is settled the planner uses a conservative default — `proficient` on core cells, `developing`
elsewhere, `durable` reserved as a semester goal — recorded as an implementation assumption in one
reversible block, not as a product decision.

Scope and dates are **O-3**. With no exam date the planner stays in Normal and says so; it never
invents a deadline.


# PART 8 — EXAM-READY TARGET (O-2) · **SETTLED** **[JUDG]**

## 8.1 The question needed reshaping before it could be answered

O-2 asks which *state* counts as exam-ready per weight class. A state alone cannot answer it,
because `proficient` in this model means repeated unaided success and says nothing about the
**conditions** under which that success happened. Two untimed, open-book solves reach it.

Exam readiness is therefore a **(state, conditions)** pair, not a state.

## 8.2 Durable is never an exam bar

`durable` requires unaided successes separated by a real retention gap. For material taught last
week, with an exam a fortnight away, it is not merely demanding — it is **unreachable in the time
available**. Setting it as the bar would hold the readiness gap at its maximum no matter how much
work was done, and peg the planner in Triage permanently.

`durable` stays a **semester goal**. It is never the target for any weight class.

## 8.3 The targets

| Weight class | State | Conditions |
|---|---|---|
| `core` | `proficient` | **at least one exam-like attempt** — unaided, timed, closed-book |
| `standard` | `proficient` | none |
| `peripheral` | `developing` | none |
| `unweighted` | `proficient` | none |

## 8.4 Why `unweighted` takes the standard bar rather than the core one

**The bar defines what competence means; the weight defines how much it matters.** Not knowing a
cell's weight is uncertainty about its importance, not about what knowing it would look like.

R-E already makes uncertainty raise a cell's claim on a *probe*. Raising the *bar* as well would
count the same uncertainty twice — and with scope unconfirmed (O-3), where every cell is
unweighted, it would hold the gap at maximum regardless of effort.

Uncertainty drives **what gets scheduled**, not **how high the bar sits**.

## 8.5 Consequence: the core bar has to be reachable

Requiring an exam-like attempt is only honest if the product can produce one. Practice exam mode
now records its attempts as timed and closed-book, against the same item keys the rest of the
platform uses — so a question whose solution was already revealed cannot launder itself into
exam-like evidence by appearing on a practice paper.

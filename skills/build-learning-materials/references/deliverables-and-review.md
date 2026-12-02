# Deliverables and review

These are defaults for the four-part learning package. Explicit user preferences override them. Keep a common objective map, but separate the learning experiences.

## Interactive textbook

- Chapter entry states purpose, prerequisites, outcomes and estimated effort; mark estimates as estimates.
- Provide collapsible navigation, persistent reading preference and wide reading space. Essential content remains easy to find after collapsing.
- Introduce abbreviations with full names and conceptual meaning before use. Explain why a concept exists before configuration or procedures.
- Give each panel a clear learning job. Use short connected explanations, labeled diagrams and progressive disclosure. Do not replace long prose with equally overwhelming grids of cards or hide necessary explanations in accordions.
- Prefer interactions that teach a mechanism: predict → change one condition → observe → explain. Show initial/default, changed and boundary states when meaningful. Label simplified models and their limits.
- Use contrast and labels, not color alone; semantic controls, keyboard navigation, visible focus, responsive layouts and reduced motion. Do not autoplay attention-demanding animations.
- Include mistakes/diagnosis, assessment-relevant distinctions, and authentic applications. Facts alone are insufficient when the goal is decision making.

## Dedicated practice

Start each mission with the problem, goal, expected final artifact/evidence, prerequisites and why the exercise matters. Show one step at a time with previous/next/jump, progress and resumable notes; preserve access to the full sequence or export.

Each step has: action → meaning of relevant inputs/options → expected observation → interpretation → recovery or next step. Ask for predictions and observations; clicking “done” is not proof of successful execution.

Choose the medium according to target performance. Software/operations labs can use CLI if suitable or requested; explain commands and significant flags. Interpretation practice may use documents or data; language practice may use recorded speech or writing; procedural learning may need demonstration and rehearsal. Never impose terminal work on nontechnical subjects.

For executable labs, distinguish local from remote actions, prerequisites, authentication, costs and effects. Include identity/context checks, safe retry/resume, cleanup and evidence of completion. Protect existing files and credentials, propagate failures, use bounded readiness checks and explain partial failure. Mock or simulated tasks must be labeled. Writing instructions does not authorize running them against external systems.

Progress from a worked example to guided practice to an unfamiliar task. Use a rubric or expected evidence for open responses; avoid implying automated grading can assess reasoning when it cannot.

## Dedicated Quiz

At start offer **learning mode** (explicit submission then explanation per item) and **test mode** (answers, correctness and explanations withheld until finish). These are learning preferences; actual exam format may differ.

Show one question card with previous/next/skip. Provide a question palette identifying current, unseen, visited-unanswered, selected-but-unsubmitted and submitted states. Allow revisiting. Define answer-editing behavior clearly. Selection is distinct from submission.

On finish list pending question numbers and offer return or explicit finish. Explain treatment of unsubmitted items and denominator. After finishing provide overall results and all explanations, with optional incorrect/unanswered filters. Explain why each alternative fits or fails, link remediation to the taught objective and include a transfer variant where useful.

Question content follows researched assessment demands; use writing, calculation or performance rubrics when MCQ is insufficient. Match exact multi-select behavior and validate scoring. Novel questions must be original, not copied proprietary exam items.

Persist records with schema/version and export/import. Validate imports; protect old or malformed records from silent overwrites. In test mode withhold visible feedback and accessibility announcements until finish. A local HTML quiz is not a secure examination platform; do not claim answer secrecy against source inspection.

## Standalone short review videos

Produce independent playable media, with captions/transcript and meaningful names. A separate library can link or play them; their meaning must not depend on the textbook or an earlier clip.

Make two explicitly labeled purposes:
- Summary: concept cue → mechanism/visual → decisive distinction → useful example or limit.
- Retrieval: self-contained question/scenario → deliberate thinking pause → answer with reason → changed condition or recall cue.

Keep one coherent retrieval target per clip. Adjust length to the concept; 30–90 seconds is a starting range, not a restriction that justifies omitting a critical condition. Use readable text, synchronized narration/visuals and accurate captions. Provide replay/pause; consider silent viewing. Avoid implying that a short clip can replace initial conceptual learning.

Choose tools after checking actual rendering/audio/video capabilities and rights to assets. If rendering is unavailable, deliver the script/storyboard as an explicitly incomplete video deliverable and describe the blocker. Do not substitute an HTML animation and label it an exported video. Publishing is a separate action requiring authorization.

## Review gates

| Dimension | Evidence to inspect |
|---|---|
| Coverage | Source/objective map; omissions and conflicts explained |
| Teaching | Jargon prerequisites, mechanism diagrams, worked examples, fading support, unfamiliar task |
| Accuracy | Authoritative sources for consequential/current claims; calculations/examples checked; boundaries explicit |
| Practice | Valid steps, results, failures and recovery; actual vs mock validation identified |
| UI | Rendered desktop/mobile screens; reading width, cognitive load, keyboard/focus, navigation and local delivery |
| Quiz | Answer combinations, no premature feedback, skip/revisit/finish, persistence and import/export |
| Media | Playback/decoding, visual legibility, caption timing, independent comprehensibility |
| Learning | Learner explains and performs a novel task; delayed retrieval when feasible |

Record concrete findings and repairs, not merely “review passed.” Separate functionality, content accuracy and learning effectiveness. If no learner trial or real environment run occurred, say so. A chapter may be useful without covering the whole qualification; show the remaining curriculum. Deliver a clean entry point and package with valid relative links; exclude development debris and stop temporary task processes.

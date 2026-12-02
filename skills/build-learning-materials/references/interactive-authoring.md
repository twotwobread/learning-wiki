# Mechanism-first interactive authoring

Keep navigation and learning controls stable. Do not impose the same diagram or the same number of activities on every concept.

Before code, specify each concept's relationship: containment, directed transfer, state transition, sequence, or comparison. Diagram edges must name what crosses/changes; do not turn unordered alternatives into arrows. Prefer adjacent explanations and labeled semantic diagrams over lists labeled as diagrams.

Represent a chapter as an ordered sequence of typed learning blocks. Place a worked example, prediction, experiment and self-explanation next to the concept they teach. Reduce guidance before the unfamiliar independent task; a chapter-level checklist of present components is insufficient.

A simulation must declare inputs, state, computation rules, evidence outputs and exclusions. Separate its pure domain model from UI. Test counterexamples and boundary conditions; a blocked action cannot create successful state. Show whether a result belongs to current settings or a previous run. A button revealing a predetermined explanation is an answer reveal, not a simulation.

Keep subject-specific models in the course package, separate from generic UI. Typed renderer/schema, assessment engine, runtime persistence and media production are separate responsibilities. Reuse verified tools through explicit adapters rather than mixing all logic in a giant generator.

For feedback pilots provide a direct local entry point, contextual feedback capture, optional configuration/result snapshot and file export. Clearly state storage scope and whether anything is transmitted. Preserve existing materials and learner records. Verify storage-denied exports from in-memory state.

Do not claim a whole course meets a pilot's quality because it uses the same template. Validate one representative learning slice against prior successful examples before broad migration. Report functional verification separately from observed explanation, delayed recall and transfer performance.

When a workspace contains `learning-materials/README.md` and `studio/schema/README.md`, inspect these implementation contracts before changing its generator. The renderer may be only partially migrated; preserve explicit compatibility adapters until replaced and tested.

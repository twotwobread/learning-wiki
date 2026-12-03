# Local course contract

`source/lesson.json`:

- id: stable course identity; revision: content version; profile: technical/certification/paper; status: draft or reviewed (author decision, not a build certification).
- title, objectives: strings; sources: dated primary-source locators. Add a sources block so readers can inspect evidence. The builder does not verify factual accuracy.
- blocks: ordered learning activities. Each has id, kind, title, content (local HTML path relative to source). Kinds: explanation, worked-example, guided-practice, simulation, independent-task, retrieval, sources. IDs must be unique.
- questions: id, section (block ID), objective (zero-based objective index), stem, options, correct (zero-based indices), explanations (one per option). Empty list is visibly unfinished. Quiz records include course identity plus a hash of the question bank; incompatible imports or stored records are rejected and preserved for export. Changes to wording/answers also change that hash. Keep stable IDs for navigation, but do not expect automatic migration between banks.
- lab: null or title, goal, artifact, prerequisites, challenge, nonempty steps. Each step: title, purpose, command, meaning, expected, question, recovery. The supplied view is for technical CLI practice; replace it locally for other performance types.
- clips: kind (summary/retrieval), title, video, transcript; local media paths under assets/. Render actual media with a suitable tool before registration. Keep subtitles with the media; adapt the local review renderer to attach tracks when needed.

Optional `cover`: `{ "question": "What should the learner be able to explain?", "image": "assets/model.svg", "alt": "What relationship the figure shows" }`. All strings; if an image is provided it must be a real local asset with nonblank alternative text. Without artwork the desktop cover links the first three blocks instead. The textbook's title and first-section link are derived from the lesson; quizzes, labs and record keys do not depend on cover metadata. Do not put credentials, remote images or stock topic art in the cover.

Optional block.diagram has type, caption, nodes and edges:

```json
{"type":"flow","caption":"입력이 처리되는 관계의 예","nodes":[{"id":"a","label":"Input","x":150,"y":150},{"id":"b","label":"Output","x":700,"y":150}],"edges":[{"from":"a","to":"b","label":"transform"}]}
```

flow/state use explicit SVG coordinates within 900×380; labels must fit. Edges require a relationship label. State nodes are rounded. Self-transition curves and complex crossings need a purpose-built component. containment uses node.parent (root is absent/null), no edges; comparison uses label/detail and no arrows. Do not represent containment or alternatives as a sequence. For richer diagrams author trusted HTML/SVG in the content fragment and test its layout.

A simulation block additionally requires simulation: {view, scripts, scope}. view is an HTML fragment; scripts are local source/assets/*.js paths loaded after the page. Keep pure domain calculation and UI in separate files. Code must use unique DOM IDs and expose `window.getSimulationSnapshot()` only if a serializable, non-sensitive snapshot should accompany feedback. It must not execute external actions by default. Describe inputs, state, rule semantics, evidence and excluded cases beside the controls.

Memo fields use `data-note="stable-objective-id"`. Feedback exports schemaVersion, lesson, lessonRevision, entries (section/category/text/time/page/optional simulation), draft and visible notes, plus notes from all lab steps on the lab page. Each feedback entry has its own storage key so concurrent tabs cannot replace each other's entries. Legacy feedback arrays remain readable and unchanged. Failed storage writes retain feedback and lab notes in memory for export while the tab remains open; reloading cannot recover unsaved memory. Records remain in the browser; export is manual. A generated project has unique identity to avoid unrelated course collisions. Quiz imports are validated by the runtime; this is a learning interface, not a secure examination platform.

Output policy: validate before writing; new destination only, parent must exist and must be outside source and studio (including symlink aliases); no replacement of user files or earlier previews. This prevents recursive asset copying. source/content fragments are trusted author HTML. source/assets is copied as local course assets, excluding symlinks. Local script and media URLs are percent-encoded without changing filenames. Do not put credentials, private quiz records or external document dumps in assets.

Build failures emit JSON with `code` and `message` to stderr and exit 1. Codes include OUTPUT_OVERLAP, OUTPUT_EXISTS, SOURCE_PATH_ESCAPE, SOURCE_SYMLINK, SOURCE_NOT_FOUND and INVALID_LESSON; filesystem failures use errno names. Quiz import status exposes `data-code`, including QUIZ_IDENTITY_MISMATCH, INVALID_QUIZ_RECORD and INVALID_QUIZ_ANSWER. Test failure codes rather than translated display messages.

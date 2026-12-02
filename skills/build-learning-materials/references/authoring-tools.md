# Portable authoring kit

Resolve paths relative to this installed skill, never the current project. Node.js 22+ creates the project; Python 3.10+ standard library builds previews. Browsing/research, subject model authorship, browser automation, speech and video encoding are separate capabilities: discover them before promising a result. No dependencies are downloaded automatically.

1. Research the learner/topic and choose technical, certification or paper profile using learning-profiles.md.
2. Run `node "<absolute-skill-path>/scripts/create-course.mjs" "<new-project-directory>" technical` (or certification / paper). The parent must exist. Existing directories, files and symlinks are rejected without changes.
3. Read the created `studio/CONTRACT.md`. Author `source/lesson.json`, explanation fragments and project-owned assets/models. Profile selection records instructional intent; it does not generate a domain-specific learning sequence automatically. Design the block order from the profile and actual prerequisites.
4. Build with `python3 -B "<project>/studio/build.py" "<project>/source" "<project>/preview"`. Use a new output directory for each revision. Existing output is never overwritten; export learner records before moving between preview URLs.
5. Open preview/index.html. Separate practice, quiz and independent-video pages are linked. An unfilled component is visibly labeled as unfinished. The static output needs no server or installed skill.
6. Inspect real screens and behavior, not only build success. Verify question scoring, draft/submitted state, feedback timing, keyboard/mobile, persistence/export and simulation boundary cases. No browser automation or media renderer is silently assumed to be installed.

The studio supplies four semantic diagram types, author-supplied simulation modules, a quiz engine, stepwise technical practice and contextual feedback. It does not infer a model from prose, automatically research facts, execute practice commands, render videos or measure learner effectiveness. For nontechnical practice, adapt the local practice view to the target performance rather than imposing command-line exercises.

For videos use a tool verified available in the current environment, render standalone summary and retrieval media with captions/transcripts, then register them in lesson.clips. The review page links finished local media only. Storyboards are not finished video. Narration services may transmit text; follow the user's authorization and source confidentiality constraints.

HTML fragments and simulation JS are trusted authored code; the builder is not a sanitizer or sandbox for untrusted course packages. Validate sourced material before turning it into executable code. Source/asset symlinks and traversal paths are rejected. Global skill updates do not rewrite projects copied earlier; changes to project-owned studio code need explicit review and verification.

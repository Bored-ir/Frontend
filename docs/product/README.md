# Product source inputs

Available inputs are the approved frontend policy (preserved at root as `AGENTS.md`) and the supplied
frontend bootstrap prompt, followed by authorized UI-kit repair/extension and compliance work.
These inputs do not replace the original functional specification. ADR 0002 records the supplied
Figma file name; the approval URL/revision and product acceptance evidence remain unestablished.

Missing inputs:

- Original functional specification and its revision/acceptance criteria.
- `SWE Course Project - Master Metrics & Track Rubric (2).xlsx`, referenced by the policy but not supplied.
- Approved clickable Figma, component library, desktop/mobile flows and repository reference.
- Agreed backend API/authentication contract and authorized test environment.
- Hosted CI results, required-check activation, branch protection and team contributor attribution.
  A local workflow now exists; remote execution/protection state remains unverified.

See [the current CI implementation](../ci-requirements.md) and
[rubric status](../rubric-coverage.md). The frontend can prepare tooling, reusable presentation,
recovery states and tests independently. Product approvals, backend contracts and human reviews
require their respective owners; missing evidence must not be replaced with invented approvals.

The user's floating-sidebar exploration request supplies six local PNG references and authorizes
five isolated, reusable design configurations. See [the gallery scope](sidebar-designs.md).
This design-review work does not establish Figma approval, select a production variation or add
product/API workflows.

`sources/` is reserved with a marker. No original FS/rubric was available to copy, and no unrelated
replacement was downloaded. Add supplied originals byte-for-byte when appropriate, recording their
revision and provenance. Confirm permissions before committing design/source files. Product screens
remain pending design and contract decisions; tooling work can proceed independently.

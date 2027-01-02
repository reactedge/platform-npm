---
name: widget-journey
description: Add or review ReactEdge widget journey tracking, host feature-seen binding, request correlation, retry identifiers, operational outcomes and optional analytics. Use when adapting the ContactUs journey to another widget.
---

# Widget journey

Follow [common](../common/SKILL.md) and [events-binding](../events-binding/SKILL.md).
Use [ContactUs](https://github.com/reactedge/widget-contactus) as the reference.
Read its src/state/ContactJourney/contactJourney.ts, src/activity/Model/{Observability,Analytics}.ts
and tests/contactus.spec.ts. MCP create_widget copies the canonical models from
packages/widget-template/<variant>/src/activity/Model/ into src/activity/Model/.
For existing widgets compare both files, preserve any local changes for review,
and sync the unchanged originals from the matching template. Run validate_structure before wiring
the adapter. Never import another widget at runtime.

## Map the feature

Inspect capability.json, the resolved config, host adapter and API handler.
Derive these decisions from the existing contracts. Ask only about unresolved choices.

- Which host element receives feature-seen after visibility and consent?
- Which user action starts meaningful interaction? What constitutes a new operation?
- Which request accepts correlationId and an optional operation ID? Which response proves success?
- Which runtime integration supplies journeyUrl? Which analytics events are approved?

Record the host signal in signals.consumes and each observable outcome in useCases.
Keep optional tracking independent of required business configuration. Validate
runtime inputs in bootstrap/config. Document the host trigger and endpoint contract.
Never infer a journey endpoint from a submission URL.

## Implement one small adapter

Keep feature decisions in src/state/<Feature>Journey/. Leave src/activity/ generic.
Create one stable journey per mounted instance and configuration. Bind the actual
host with bindVisitEvent(host, journey.visit) and return its cleanup. Mount, automatic
selection and prefill do not count as visits or edits.

| Transition | Operational tracking | Optional analytics |
| --- | --- | --- |
| Host confirms visibility and consent | Call visit once per journey via the helper | Activate analytics.visit() only under the host's analytics policy |
| Meaningful user edit | resetOperation() when intent changes | publishOnce for the agreed start event |
| Valid request attempt | prepareRequest(endpoint, base) immediately before dispatch | publish the agreed attempt event |
| Confirmed business outcome | complete() on success or failed() on rejection or exception | Track conversion only if separately specified |

Expose domain methods such as edit and submissionUrl to the controller. Keep
fetch, validation and UI state in their existing owners. Preserve method, body,
headers and existing query parameters. For read-only interactions omit irrelevant
transitions. Never invent a request to record completion.

Use createObservability(journeyUrl, operationIdParam) only with API-supported
parameters. ContactUs uses submissionId. Reuse it for unchanged retries and
rotate it after an edit while retaining correlationId. The helper has one pending
flag. For overlapping operations design per-request outcome handling before reuse.

Operational POST bodies contain only event, correlationId and sequence.
Use feature-seen, feature-complete and feature-failed. Keep analytics gated
independently with createAnalytics(enabled, staticAttributes). ContactUs uses
form_start once and form_submit per attempt. Choose names appropriate to the
target. Never send field values, credentials or correlation IDs to analytics.

## Prove the integration

Map each outcome to a test. Exercise the packaged widget in its host where possible.

- Before consent, on a child event, or after cleanup, no activation. Duplicate host signals produce one seen event. Two instances remain isolated.
- Without journeyUrl or UUID support the business URL stays unchanged. Test analytics alone, observability alone, both and neither.
- Confirm ordered sequence numbers, matching request correlation, unchanged retry IDs, rotation after edits and one outcome per prepared request. Include HTTP errors and network rejection.
- Failed telemetry and a throwing dataLayer must leave the feature usable. Assert exact payloads and no personal data.
- Run the widget's targeted tests and mise run widget-package -- <widget>. Report evidence and any unverified host/API assumptions. Keep tagging and publishing separate from verification.

# 3. Rules first, language models optional and free

**Status:** accepted, 2026-12-23

**Context.** The owner asked for free services only, no payment card, no key in the repository, and an app that keeps working when a provider changes its offer. Free offers change without notice.

**Decision.** Every educational step has an engine made of written rules that gives a complete result: extracting concepts, writing questions, marking, diagnosing, planning, quoting an answer. A language model may improve a step when it is available, and its output must pass the same checks before anyone sees it: a schema, the verifier, and for a doubtful written answer two different models and an arbiter. The verifier refuses numbers and terms that the source does not have, and leaves out a sentence when less than half of its words are the source's. That stops what comes from elsewhere. It cannot stop a wrong sentence that is built from the right words.

**Models complete a mark. They do not create one.** They are asked only when the rules have found something right in the answer, two different ones must agree, and each must quote the learner. All three conditions come from trying it: on 46 answers marked by a person the rules agree on 43, a live model of four billion parameters took that down to 41 and gave full marks to three wrong answers, and even two live models agreed on such a mark. In all 17 wrong answers of the set the rules had found nothing. With a single model named, marking stays with the rules.

All calls go through `ai/gateway.py`. It refuses a provider that needs a card, one that may train on what is sent (unless the owner allows it), and any model outside the list. It keeps per-minute and daily counts in the database, moves on to the next model when one fails, rests a provider for as long as it asks after `429`, asks once more when a reply does not match the schema, and records every call. `402 Payment required` stops the provider for an hour and is never answered with a payment.

**What the providers' own pages said on 2026-12-23**

| Provider | Free without a card | May train on what is sent | Used by default when named | Source |
|---|---|---|---|---|
| Ollama, on this computer | yes | no, nothing leaves | yes | <https://docs.ollama.com/api/openai-compatibility> |
| Groq | yes | keeps no prompts by default, logs up to 30 days for faults and abuse; the page does not mention training | yes, at the lower of the published limits | <https://console.groq.com/docs/your-data>, <https://console.groq.com/docs/rate-limits> |
| OpenRouter, `:free` models | yes, 20 a minute and 50 a day | asked to deny with `data_collection: "deny"` | yes | <https://openrouter.ai/docs/api/reference/limits>, <https://openrouter.ai/docs/guides/privacy/provider-logging> |
| Mistral, Experiment plan | yes, with a phone number | yes, unless turned off in the account | refused | <https://help.mistral.ai/en/articles/455206-how-can-i-try-the-api-for-free-with-the-experiment-plan> |
| Gemini, free tier | yes | yes, and people may read it; 18 and over; no personal data | refused | <https://ai.google.dev/gemini-api/terms> |
| Cerebras | reported to need a payment method | not read | always refused | <https://inference-docs.cerebras.ai/support/rate-limits> |

**Consequences.** Without any key the app is complete, and answers from the tutor are quotations. With a key they are phrased. No provider key was available while building, so the online services were **not** called: the gateway is tested against a local server that speaks the same protocol (`tests/unit/test_gateway.py`). One free model was run on the computer itself, and changed five things here: [what a live model did](../reports/live-model.md).

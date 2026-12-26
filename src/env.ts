import { defineEnvVars } from "@sveltejs/kit/env";

// Kit 3 exposes ONLY the variables declared here, through `$app/env/private`
// and `$app/env/public`. `$env/dynamic/*` still resolves, but it is now a view
// of this same list: a variable read anywhere in src/ and missing from this
// file is undefined even when Netlify sets it. The build says so in a warning
// and nothing fails; scripts/kit-config.test.ts does.
//
// This site reads none: it has no form, so the ingest and Turnstile variables
// went with /contact.
export const variables = defineEnvVars({});

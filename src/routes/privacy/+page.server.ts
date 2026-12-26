import services from "virtual:privacy-services";
import { loadSiteConfig } from "$lib/site-config";
import { PRIVACY_POLICY_DRAFT } from "$lib/privacy/policy";
import type { PageServerLoad } from "./$types";

export const prerender = false;

export const load: PageServerLoad = () => {
  const values = loadSiteConfig().privacy ?? {};
  return {
    title: "Privacy Policy",
    noindex: PRIVACY_POLICY_DRAFT,
    privacy: {
      legalName: values.legalName,
      contactEmail: values.contactEmail,
      effectiveDate: values.effectiveDate,
      draft: PRIVACY_POLICY_DRAFT,
      services,
    },
  };
};

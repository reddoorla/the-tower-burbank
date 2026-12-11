/**
 * Test-only (`*.test-helpers.ts`, never imported by a slice): the render
 * variants the colour gates share, theme-tokens.test.ts and
 * ground-contrast.test.ts. A site can reach each of these through the editor,
 * so each one is rendered and read:
 *
 *  - each mock as drawn, and each top-level select option on it;
 *  - a "filled" mock (filledPrimary), with each top-level select option on it;
 *  - on the filled mock: each top-level Number at 0 and at a positive value
 *    (a colour that switches on a zero count is reached);
 *  - on the filled mock: every option of every select inside a group field
 *    (applied to every row, so a status cell renders in each state);
 *  - on the filled mock: each group field emptied, so its `{:else}` renders;
 *  - on the filled mock: each Text, StructuredText, Image, Link or Number field
 *    inside a group row emptied (or at 0 and a positive value), on every row,
 *    and each Boolean inside a row both ways;
 *  - on the filled mock: each boolean both ways;
 *  - on the filled mock: each Text, StructuredText, Image or Link emptied in
 *    turn, so a video with a poster and no video, and the other one-empty
 *    states, render.
 *
 * Not reached here: states a mock cannot produce through the API shape. Those
 * are listed in docs/band-set.md ("not covered by the colour gates").
 */

export type FieldDef = {
  type: string;
  config: { options?: string[]; fields?: Record<string, FieldDef> };
};
export type Mock = Record<string, unknown>;

const models = import.meta.glob<{
  variations: { primary: Record<string, FieldDef> }[];
}>("./*/model.json", { eager: true });

/** Values the "filled" renders give an empty field (an image and a link with a URL). */
export const SAMPLE_IMAGE = {
  dimensions: { width: 1600, height: 900 },
  alt: "Sample image",
  copyright: null,
  url: "https://images.prismic.io/the-tower-burbank/mock.jpg?auto=format,compress",
  id: "mock",
  edit: { x: 0, y: 0, zoom: 1, background: "transparent" },
};
export const SAMPLE_LINK = { link_type: "Web", url: "https://example.com/", target: "_blank" };

/** Each top-level select option, applied to one mock in turn. */
export function selectVariants(
  fields: Map<string, FieldDef>,
  label: string,
  base: Mock,
): [string, Mock][] {
  return [...fields]
    .filter(([, field]) => field.type === "Select")
    .flatMap(([name, field]) =>
      (field.config.options ?? []).map((option): [string, Mock] => [
        `${label} ${name}=${option}`,
        { ...base, primary: { ...(base.primary as Mock), [name]: option } },
      ]),
    );
}

/** Every primary field of a slice's model, across its variations (first wins). */
export function fieldsOf(dir: string): Map<string, FieldDef> {
  const fields = new Map<string, FieldDef>();
  for (const variation of models[`./${dir}/model.json`]?.variations ?? []) {
    for (const [name, field] of Object.entries(variation.primary)) {
      if (!fields.has(name)) fields.set(name, field);
    }
  }
  return fields;
}

/** A value a site's editor could fill a field with, for the "filled" renders. */
export function sampleValue(field: FieldDef): unknown {
  switch (field.type) {
    case "Text":
      return "Sample text";
    case "StructuredText":
      return [{ type: "paragraph", text: "Sample text", spans: [] }];
    case "Image":
      return SAMPLE_IMAGE;
    case "Link":
      return SAMPLE_LINK;
    case "Select":
      return field.config.options?.[0] ?? null;
    case "Group":
      return [sampleRow(field)];
    default:
      return null;
  }
}

export function sampleRow(field: FieldDef): Mock {
  return Object.fromEntries(
    Object.entries(field.config.fields ?? {}).map(([name, sub]) => [name, sampleValue(sub)]),
  );
}

/** The value a field takes when the editor leaves it empty. */
export function emptyValue(field: FieldDef): unknown {
  if (field.type === "Link") return { link_type: "Any" };
  if (field.type === "StructuredText" || field.type === "Group") return [];
  return null;
}

export function isEmptyValue(field: FieldDef, value: unknown): boolean {
  if (field.type === "Image" || field.type === "Link")
    return !(value as { url?: string } | null)?.url;
  if (field.type === "Group" || field.type === "StructuredText") {
    return !Array.isArray(value) || value.length === 0;
  }
  return value === null || value === undefined || value === "";
}

/**
 * The primary with every empty Text, StructuredText, Image, Link and Group
 * carrying a sample value, so the optional branches (a heading, a poster, a
 * link, a group row) render. Selects, booleans and numbers keep the mock's
 * value: their options and both values have variants of their own.
 */
export function filledPrimary(fields: Map<string, FieldDef>, primary: Mock): Mock {
  const out: Mock = { ...primary };
  for (const [name, field] of fields) {
    if (["Select", "Boolean", "Number"].includes(field.type)) continue;
    if (field.type === "Group") {
      const rows = Array.isArray(out[name]) && out[name].length ? (out[name] as Mock[]) : [];
      const filledRows = (rows.length ? rows : [sampleRow(field)]).map((row) =>
        filledRow(field, row),
      );
      out[name] = filledRows;
    } else if (isEmptyValue(field, out[name])) {
      out[name] = sampleValue(field);
    }
  }
  return out;
}

export function filledRow(field: FieldDef, row: Mock): Mock {
  const out: Mock = { ...row };
  for (const [name, sub] of Object.entries(field.config.fields ?? {})) {
    if (["Select", "Boolean", "Number"].includes(sub.type)) continue;
    if (isEmptyValue(sub, out[name])) out[name] = sampleValue(sub);
  }
  return out;
}

export function withPrimary(source: Mock, changes: Mock): Mock {
  return { ...source, primary: { ...(source.primary as Mock), ...changes } };
}

/** The two values a Number takes in a render: zero, and the mock's own value when positive, else 1. */
function numberValues(current: unknown): number[] {
  return [0, typeof current === "number" && current > 0 ? current : 1];
}

/** Every render of one mock, each on its own label (see the header). */
export function renderVariants(dir: string, mock: Mock, index: number): [string, Mock][] {
  const fields = fieldsOf(dir);
  const label = `mock ${index} (${String(mock.variation)})`;
  const full = withPrimary(mock, filledPrimary(fields, mock.primary as Mock));
  const fullPrimary = full.primary as Mock;
  const out: [string, Mock][] = [
    [label, mock],
    ...selectVariants(fields, label, mock),
    [`${label} filled`, full],
    ...selectVariants(fields, `${label} filled`, full),
  ];
  for (const [name, field] of fields) {
    if (field.type === "Group") {
      const rows = fullPrimary[name] as Mock[];
      out.push([`${label} filled ${name} emptied`, withPrimary(full, { [name]: [] as Mock[] })]);
      for (const [sub, subField] of Object.entries(field.config.fields ?? {})) {
        if (subField.type === "Select") {
          for (const option of subField.config.options ?? []) {
            out.push([
              `${label} filled ${name}.${sub}=${option}`,
              withPrimary(full, { [name]: rows.map((row) => ({ ...row, [sub]: option })) }),
            ]);
          }
        } else if (subField.type === "Number") {
          for (const value of numberValues(rows[0]?.[sub])) {
            out.push([
              `${label} filled ${name}.${sub}=${value}`,
              withPrimary(full, { [name]: rows.map((row) => ({ ...row, [sub]: value })) }),
            ]);
          }
        } else if (subField.type === "Boolean") {
          for (const value of [true, false]) {
            out.push([
              `${label} filled ${name}.${sub}=${value}`,
              withPrimary(full, { [name]: rows.map((row) => ({ ...row, [sub]: value })) }),
            ]);
          }
        } else {
          out.push([
            `${label} filled ${name}.${sub} empty`,
            withPrimary(full, {
              [name]: rows.map((row) => ({ ...row, [sub]: emptyValue(subField) })),
            }),
          ]);
        }
      }
    }
    if (field.type === "Number") {
      for (const value of numberValues(fullPrimary[name])) {
        out.push([`${label} filled ${name}=${value}`, withPrimary(full, { [name]: value })]);
      }
    }
    if (field.type === "Boolean") {
      for (const value of [true, false]) {
        out.push([`${label} filled ${name}=${value}`, withPrimary(full, { [name]: value })]);
      }
    }
    if (["Text", "StructuredText", "Image", "Link"].includes(field.type)) {
      out.push([`${label} filled ${name} empty`, withPrimary(full, { [name]: emptyValue(field) })]);
    }
  }
  return out;
}

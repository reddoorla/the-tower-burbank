// The Tower's home page, band by band, as the live Blux page has it
// (https://www.thetowerburbank.com, captured 2026-12-10 into matching/spec/capture/).
// Every string is carried exactly as the live page writes it, typos and all:
// a content fix is the client's (see docs/launch-handoff.md). Images are named by
// their Blux media file (`img("<uuid>.<ext>")`); scripts/seed/seed-home.mjs
// uploads each original and puts the Prismic asset in its place.
//
// Where a band's text came from: the band inventory in the home base
// (plans/2026-12-10-p1-145-tbp-blux/tower-research/band-inventory.md, section 3),
// checked against matching/spec/capture/pages/.

/** A placeholder for an image field, filled by the seed from the media library. */
/**
 * @param {string} file
 * @param {{ rect: [number, number, number, number] }} [crop] the crop the live page serves
 */
export const img = (file, crop) => (crop ? { __img: file, __crop: crop.rect } : { __img: file });
/** A placeholder for a link-to-media field (the film), filled by the seed. */
/** @param {string} file */
export const media = (file) => ({ __media: file });

/** @param {string} text */
const p = (text) => ({ type: "paragraph", text, spans: [] });
/** @param {string} text */
const h2 = (text) => ({ type: "heading2", text, spans: [] });
/** @param {string} url */
const web = (url) => ({ link_type: "Web", url, target: "_blank" });

/** The film, re-encoded by `reddoor-maint video --profile player` (see the seed's header). */
export const FILM = "the-tower-film-720.mp4";
export const FILM_POSTER = "the-tower-film-poster.jpg";

export const HOME = {
  title: [{ type: "heading1", text: "The Tower", spans: [] }],
  // Live <title> is "The Tower - The Tower"; og:title is "The Tower".
  meta_title: "The Tower",
  meta_description: null,
  meta_image: img("0b71e457-9fda-4eac-a728-d1ac7c74d309.jpg"),
  slices: [
    // Band 0: two photos side by side.
    {
      slice_type: "video_hero",
      variation: "photo_pair",
      primary: {
        anchor: null,
        image_left: img("0b71e457-9fda-4eac-a728-d1ac7c74d309.jpg"),
        image_right: img("54ecd8d5-0c8d-4fd4-8826-ceb3a8c52792.jpg"),
      },
      items: [],
    },
    // Band 1 (/#1, "Vision").
    {
      slice_type: "feature_split",
      variation: "default",
      primary: {
        anchor: "vision",
        eyebrow: "the tower",
        eyebrow_level: "h1",
        show_rule: true,
        heading: [h2("Stand above the rest")],
        heading_size: "large",
        image: {},
        image_side: "right",
        ground: "band-diagonal",
      },
      items: [],
    },
    // Band 2.
    {
      slice_type: "intro_text",
      variation: "default",
      primary: {
        anchor: null,
        body: [
          p(
            "The Tower is an iconic asset, offering panoramic views in every direction, unrivaled visibility and notable distinction.",
          ),
          p(
            "Located in the heart of the media capital of the world, The Tower is in close proximity to the three largest major studios in the world.",
          ),
        ],
        logo: img("7c6c1d9e-a06a-42ce-8d53-dbeab04cd353.png"),
        caption: "Burbank",
      },
      items: [],
    },
    // Band 3 (/#3, "Amenities").
    {
      slice_type: "photo_band",
      variation: "default",
      primary: { anchor: "amenities", image: img("a83f06e5-2299-44e3-8115-bae4a19bc629.jpg") },
      items: [],
    },
    // Band 4a.
    {
      slice_type: "amenity_grid",
      variation: "default",
      primary: {
        anchor: null,
        statement: [h2("Creative.\nModern.\nInnovative")],
        ground: "band-rise-10",
        amenities: [
          { icon: img("11c5ff49-17f1-4bbc-a60e-47cb7f3dd8f7.png"), label: "On-site Gym" },
          { icon: img("e5aedea2-3c7f-41fe-b010-bd8360782e33.png"), label: "Coffee bar" },
          { icon: img("d2091c5d-9dae-42e6-a0c7-f4fc84ece573.png"), label: "recreation" },
          { icon: img("b1de3d93-6fc9-47a1-8b1a-8e12bcbc029c.png"), label: "valet service" },
          { icon: img("70f39fe8-99b2-45c2-822a-94ad038ab279.png"), label: "EV Charging" },
        ],
      },
      items: [],
    },
    // Band 4b: the slider (4.0 s fade on the live page).
    {
      slice_type: "gallery_slider",
      variation: "default",
      primary: {
        anchor: null,
        label: "Life at The Tower",
        interval_ms: 4000,
        ground: "band-rise-10",
        slides: [
          {
            image: img("58d53ac4-c37e-4d6f-9e95-0d75ecfb01ae.jpg"),
            body: [
              p(
                "Renew and recover with exclusive access to a state-of-the-art FIT Health Club with full-service locker rooms in a spa-like atmosphere. Balance your work with private training or group classes like yoga, Pilates and spin.",
              ),
            ],
          },
          {
            image: img("f2c7f8e0-28cf-4b2b-9a3c-0cf916808565.jpg"),
            body: [
              p(
                "Energize your morning with delectable offerings from Olive & Thyme downstairs, or choose from dozens of restaurants and retail steps away on Riverside Drive, around the Media District and into Toluca Lake.",
              ),
            ],
          },
          {
            image: img("60064498-e3be-4eba-9df2-60c62935751e.jpg"),
            body: [
              p(
                "Think outside your office walls to get in the game, recharge your creativity and enjoy friendly competition with coworkers.",
              ),
            ],
          },
        ],
      },
      items: [],
    },
    // Band 5.
    {
      slice_type: "feature_split",
      variation: "default",
      primary: {
        anchor: null,
        eyebrow: null,
        eyebrow_level: "none",
        show_rule: false,
        heading: [h2("bold\nand\nbeautiful")],
        heading_size: "xlarge",
        image: img("11f9e0a1-f22b-4237-857d-a71993a659d8.jpg"),
        image_side: "left",
        ground: "band-diagonal-2",
      },
      items: [],
    },
    // Band 7. Tower-Info.png's baked-in text is carried as figures (LEDGER line).
    {
      slice_type: "stats",
      variation: "default",
      primary: {
        anchor: null,
        heading: "A One-of-a-Kind Opportunity",
        rows: [
          {
            icon: img("a5789808-55d3-4aec-bdaa-9220abe93265.png"),
            label: [p("Signage Opportunity")],
          },
          {
            icon: img("deb9a7d6-5da3-4789-bb82-91c6e2d5e7a0.png"),
            label: [p("32 floors of panoramic views")],
          },
          {
            icon: img("f3492871-73dd-4f6a-be57-81b57d369ab8.png"),
            label: [p("490,000 SF OF SOPHISTICATED,\nMODERN WORKPLACE")],
          },
          {
            icon: img("9d9c88d3-4d3e-4b71-aacc-c545baaca8bb.png"),
            label: [p("LEED GOLD CERTIFIED")],
          },
        ],
        // The live page serves this file cropped (`crop:1952x2450x0x0`): the
        // original's bottom 576px hold a suite table it never shows.
        illustration: img("503ecf5b-aedf-4788-a3cd-8a04d70e124e.png", { rect: [0, 0, 1952, 2450] }),
        figures: [
          { label: "TOTAL", value: "490,000 SF" },
          { label: "AVAILABLE", value: "3,000 SF to 19,300 SF" },
          { label: "", value: "Contiguous to 38,500" },
        ],
        ground: "band-rise-40",
      },
      items: [],
    },
    // Band 8 (/#8, "Burbank").
    {
      slice_type: "quote_band",
      variation: "default",
      primary: {
        anchor: "burbank",
        quote: "Be part of the community among the biggest names in entertainment.",
        ground: "band-quote",
      },
      items: [],
    },
    // Band 9a.
    {
      slice_type: "property_within",
      variation: "default",
      primary: {
        anchor: null,
        eyebrow: "a property within",
        logo: img("b640649d-05cf-40c1-9edc-f3fc9d427c76.png"),
        video: media(FILM),
        poster: img(FILM_POSTER),
        video_title: "The Burbank Portfolio film",
        body: [
          p(
            "A collection of 13 buildings offering premier office space among the biggest names in entertainment. Explore 3,200,000 SF of endless possibilities.",
          ),
        ],
        presented_label: "presented by",
        partners: [
          { logo: img("cfc17af2-ff1f-40a4-a5bf-4123cd5f355c.png"), link: { link_type: "Any" } },
          { logo: img("966adedb-0315-4afd-b070-8c89f8792267.png"), link: { link_type: "Any" } },
        ],
      },
      items: [],
    },
    // Band 9b.
    {
      slice_type: "media_rows",
      variation: "default",
      primary: {
        anchor: null,
        eyebrow: "local amenities",
        heading: "A city full of possibilities",
        body: [
          p(
            "Burbank offers a wide range of opportunities from its network of world-renowned studios, accessible airport, and recreational activities.",
          ),
        ],
        ground: "band-rise-soft",
        rows: [
          {
            image: img("1b813e48-72a6-4b86-b270-9703389f493b.jpg"),
            fit: "contain",
            text: "Be part of the community among the biggest names in entertainment.",
          },
          {
            image: img("fe158433-701e-4188-96d8-30adb77afa95.jpg"),
            fit: "cover",
            text: "Fly, surf, ski, all within an hour away. Plus every business partner is around the corner.",
          },
          {
            image: img("e835c477-e407-49a3-abab-a5f7f89a0030.jpg"),
            fit: "contain",
            text: "Day or night, Burbank delights with vibrant energy and one-of-a-kind character.",
          },
        ],
      },
      items: [],
    },
    // Band 10.
    {
      slice_type: "section_title",
      variation: "default",
      primary: {
        anchor: null,
        heading: "EVERYTHING WITHIN REACH",
        show_rule: true,
        height: "compact",
        uppercase: true,
      },
      items: [],
    },
    // Band 11 (/#11, "Contact Us"): every property in the live address grid.
    {
      slice_type: "burbank_map",
      variation: "default",
      primary: {
        anchor: "contact",
        map_label: "Map of The Burbank Portfolio and nearby amenities",
        highlight: "The Tower",
        properties: [
          {
            name: "The Pointe",
            address: [p("2900 West Alameda Ave"), p("Burbank, CA 91505")],
            link: web("http://www.thepointeburbank.com/"),
          },
          {
            name: "The Tower",
            address: [p("3900 West Alameda Ave"), p("Burbank, CA 91505")],
            link: web("http://www.thetowerburbank.com/"),
          },
          {
            name: "The Pinnacle I",
            address: [p("3400 West Olive Ave"), p("Burbank, CA 91505")],
            link: web("https://www.thepinnacleburbank.com/"),
          },
          {
            name: "The Pinnacle II",
            address: [p("3300 West Olive Ave"), p("Burbank, CA 91505")],
            link: web("https://www.thepinnacleburbank.com/"),
          },
          {
            name: "3800 Alameda",
            address: [p("3800 Alameda Ave"), p("Burbank, CA 91505")],
            link: web("https://www.theburbankportfolio.com/3800-alameda"),
          },
          {
            name: "Media Studios",
            address: [
              p("3100 Thornton Ave"),
              p("2255 & 2233 Ontario Ave"),
              p("3333 & 3355 Empire Ave"),
              p("Burbank, CA 91504"),
            ],
            link: web("https://www.mediastudiosburbank.com/"),
          },
          {
            name: "Central Park",
            address: [p("3500 West Olive Ave"), p("Burbank, CA 91505")],
            link: web("https://www.theburbankportfolio.com/central-park"),
          },
        ],
      },
      items: [],
    },
    // Band 12.
    {
      slice_type: "section_title",
      variation: "default",
      primary: {
        anchor: null,
        heading: "COME BE A PART OF IT.",
        show_rule: false,
        height: "tall",
        uppercase: false,
      },
      items: [],
    },
    // Footer. Todd Doney's shown and dialled numbers disagree on the live page;
    // both are carried as they are (docs/launch-handoff.md). The live "A Property
    // Within" logo (TBP-Outline-Web.png) answers HTTP 500, so no logo is set and
    // the label is the link.
    {
      slice_type: "leasing_footer",
      variation: "default",
      primary: {
        anchor: null,
        logo: img("7c6c1d9e-a06a-42ce-8d53-dbeab04cd353.png"),
        team_label: "Leasing Team",
        contacts: [
          {
            name: "Todd Doney",
            phone_display: "213.613.3330",
            phone_href: "213.593.1360",
            email: "Todd.Doney@cbre.com",
            license: "Lic. 00852254",
          },
          {
            name: "Doug Marlow",
            phone_display: "818.502.6707",
            phone_href: "818.502.6707",
            email: "Doug.Marlow@cbre.com",
            license: "Lic. 00950434",
          },
        ],
        within_label: "A Property Within",
        within_logo: {},
        within_link: web("https://www.theburbankportfolio.com/"),
      },
      items: [],
    },
  ],
};

/**
 * Images a band shows next to a text label that says the same thing: on the
 * page their alt is empty so a screen reader does not hear it twice. The media
 * library keeps the written description.
 */
export const DECORATIVE_IN_PLACE = new Set([
  "11c5ff49-17f1-4bbc-a60e-47cb7f3dd8f7.png",
  "e5aedea2-3c7f-41fe-b010-bd8360782e33.png",
  "d2091c5d-9dae-42e6-a0c7-f4fc84ece573.png",
  "b1de3d93-6fc9-47a1-8b1a-8e12bcbc029c.png",
  "70f39fe8-99b2-45c2-822a-94ad038ab279.png",
  "a5789808-55d3-4aec-bdaa-9220abe93265.png",
  "deb9a7d6-5da3-4789-bb82-91c6e2d5e7a0.png",
  "f3492871-73dd-4f6a-be57-81b57d369ab8.png",
  "9d9c88d3-4d3e-4b71-aacc-c545baaca8bb.png",
]);

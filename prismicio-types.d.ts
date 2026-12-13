import type * as prismic from "@prismicio/client";

type Simplify<T> = { [KeyType in keyof T]: T[KeyType] };


type PickContentRelationshipFieldData<
	TRelationship extends prismic.CustomTypeModelFetchCustomTypeLevel1 | prismic.CustomTypeModelFetchCustomTypeLevel2 | prismic.CustomTypeModelFetchGroupLevel1 | prismic.CustomTypeModelFetchGroupLevel2,
	TData extends Record<string, prismic.AnyRegularField | prismic.GroupField | prismic.NestedGroupField | prismic.SliceZone>,
	TLang extends string
> = |
	// Content relationship fields
	{
		[TSubRelationship in Extract<
			TRelationship["fields"][number], prismic.CustomTypeModelFetchContentRelationshipLevel1
		> as TSubRelationship["id"]]:
			ContentRelationshipFieldWithData<TSubRelationship["customtypes"], TLang>;
	} &
	// Group
	{
		[TGroup in Extract<
			TRelationship["fields"][number], prismic.CustomTypeModelFetchGroupLevel1 | prismic.CustomTypeModelFetchGroupLevel2
		> as TGroup["id"]]:
			TData[TGroup["id"]] extends prismic.GroupField<infer TGroupData>
				? prismic.GroupField<PickContentRelationshipFieldData<TGroup, TGroupData, TLang>>
				: never
	} &
	// Other fields
	{
		[TFieldKey in Extract<TRelationship["fields"][number], string>]:
			TFieldKey extends keyof TData ? TData[TFieldKey] : never;
	};

type ContentRelationshipFieldWithData<
	TCustomType extends readonly (prismic.CustomTypeModelFetchCustomTypeLevel1 | string)[] | readonly (prismic.CustomTypeModelFetchCustomTypeLevel2 | string)[],
	TLang extends string = string
> = {
	[ID in Exclude<TCustomType[number], string>["id"]]:
		prismic.ContentRelationshipField<
			ID,
			TLang,
			PickContentRelationshipFieldData<
				Extract<TCustomType[number], { id: ID }>,
				Extract<prismic.Content.AllDocumentTypes, { type: ID }>["data"],
				TLang
			>
		>
}[Exclude<TCustomType[number], string>["id"]];

/**
 * Item in *form replies → replies*
 */
export interface FormRepliesDocumentDataRepliesItem {
	/**
	 * form field in *form replies → replies*
	 *
	 * - **Field Type**: Select
	 * - **Placeholder**: Pick the form this reply answers — one row per form
	 * - **API ID Path**: form_replies.replies[].form_type
	 * - **Documentation**: https://prismic.io/docs/fields/select
	 */
	form_type: prismic.SelectField<"contact" | "inquiry" | "newsletter" | "rsvp" | "reserve">;
	
	/**
	 * subject field in *form replies → replies*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: Subject line of the email the visitor receives
	 * - **API ID Path**: form_replies.replies[].subject
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	subject: prismic.KeyTextField;
	
	/**
	 * body field in *form replies → replies*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: What the visitor reads. Bold, italic, links and lists are sent; other formatting is not.
	 * - **API ID Path**: form_replies.replies[].body
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	body: prismic.RichTextField;
}

/**
 * Content for form replies documents
 */
interface FormRepliesDocumentData {
	/**
	 * replies field in *form replies*
	 *
	 * - **Field Type**: Group
	 * - **Placeholder**: *None*
	 * - **API ID Path**: form_replies.replies[]
	 * - **Tab**: Main
	 * - **Documentation**: https://prismic.io/docs/fields/repeatable-group
	 */
	replies: prismic.GroupField<Simplify<FormRepliesDocumentDataRepliesItem>>;
	
	/**
	 * signature field in *form replies*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: Sign-off appended to every reply, whatever the form
	 * - **API ID Path**: form_replies.signature
	 * - **Tab**: Main
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	signature: prismic.RichTextField;
}

/**
 * form replies document from Prismic
 *
 * - **API ID**: `form_replies`
 * - **Repeatable**: `false`
 * - **Documentation**: https://prismic.io/docs/content-modeling
 *
 * @typeParam Lang - Language API ID of the document.
 */
export type FormRepliesDocument<Lang extends string = string> = prismic.PrismicDocumentWithoutUID<Simplify<FormRepliesDocumentData>, "form_replies", Lang>;

type PageDocumentDataSlicesSlice = LeadTextSlice | TextColumnsSlice | AccordionSlice | RichTextSlice | HeroSlice | MediaTextSlice | SectionGridSlice | TestimonialSlice | CtaBannerSlice | VideoHeroSlice | FeatureSplitSlice | IntroTextSlice | PhotoBandSlice | AmenityGridSlice | GallerySliderSlice | StatsSlice | QuoteBandSlice | PropertyWithinSlice | PresentedBySlice | MediaRowsSlice | SectionTitleSlice | BurbankMapSlice | LeasingFooterSlice | BuildingCardsSlice | StackingPlanSlice

/**
 * Content for Page documents
 */
interface PageDocumentData {
	/**
	 * Title field in *Page*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: page.title
	 * - **Tab**: Main
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	title: prismic.RichTextField;
	
	/**
	 * Slice Zone field in *Page*
	 *
	 * - **Field Type**: Slice Zone
	 * - **Placeholder**: *None*
	 * - **API ID Path**: page.slices[]
	 * - **Tab**: Main
	 * - **Documentation**: https://prismic.io/docs/slices
	 */
	slices: prismic.SliceZone<PageDocumentDataSlicesSlice>;/**
	 * Meta Title field in *Page*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: A title of the page used for social media and search engines
	 * - **API ID Path**: page.meta_title
	 * - **Tab**: SEO & Metadata
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	meta_title: prismic.KeyTextField;
	
	/**
	 * Meta Description field in *Page*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: A brief summary of the page
	 * - **API ID Path**: page.meta_description
	 * - **Tab**: SEO & Metadata
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	meta_description: prismic.KeyTextField;
	
	/**
	 * Meta Image field in *Page*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: page.meta_image
	 * - **Tab**: SEO & Metadata
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	meta_image: prismic.ImageField<never>;
}

/**
 * Page document from Prismic
 *
 * - **API ID**: `page`
 * - **Repeatable**: `true`
 * - **Documentation**: https://prismic.io/docs/content-modeling
 *
 * @typeParam Lang - Language API ID of the document.
 */
export type PageDocument<Lang extends string = string> = prismic.PrismicDocumentWithUID<Simplify<PageDocumentData>, "page", Lang>;

export type AllDocumentTypes = FormRepliesDocument | PageDocument;

/**
 * Item in *Accordion → Default → Primary → items*
 */
export interface AccordionSliceDefaultPrimaryItemsItem {
	/**
	 * title field in *Accordion → Default → Primary → items*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. About the project
	 * - **API ID Path**: accordion.default.primary.items[].title
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	title: prismic.KeyTextField;
	
	/**
	 * body field in *Accordion → Default → Primary → items*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: accordion.default.primary.items[].body
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	body: prismic.KeyTextField;
}

/**
 * Primary content in *Accordion → Default → Primary*
 */
export interface AccordionSliceDefaultPrimary {
	/**
	 * items field in *Accordion → Default → Primary*
	 *
	 * - **Field Type**: Group
	 * - **Placeholder**: *None*
	 * - **API ID Path**: accordion.default.primary.items[]
	 * - **Documentation**: https://prismic.io/docs/fields/repeatable-group
	 */
	items: prismic.GroupField<Simplify<AccordionSliceDefaultPrimaryItemsItem>>;
	
	/**
	 * allowMultiple field in *Accordion → Default → Primary*
	 *
	 * - **Field Type**: Boolean
	 * - **Placeholder**: *None*
	 * - **Default Value**: true
	 * - **API ID Path**: accordion.default.primary.allowMultiple
	 * - **Documentation**: https://prismic.io/docs/fields/boolean
	 */
	allowMultiple: prismic.BooleanField;
}

/**
 * Default variation for Accordion Slice
 *
 * - **API ID**: `default`
 * - **Description**: A list of collapsible disclosure items
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type AccordionSliceDefault = prismic.SharedSliceVariation<"default", Simplify<AccordionSliceDefaultPrimary>, never>;

/**
 * Slice variation for *Accordion*
 */
type AccordionSliceVariation = AccordionSliceDefault

/**
 * Accordion Shared Slice
 *
 * - **API ID**: `accordion`
 * - **Description**: Accordion
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type AccordionSlice = prismic.SharedSlice<"accordion", AccordionSliceVariation>;

/**
 * Item in *AmenityGrid → Default → Primary → amenities*
 */
export interface AmenityGridSliceDefaultPrimaryAmenitiesItem {
	/**
	 * icon field in *AmenityGrid → Default → Primary → amenities*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: amenity_grid.default.primary.amenities[].icon
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	icon: prismic.ImageField<never>;
	
	/**
	 * label field in *AmenityGrid → Default → Primary → amenities*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. On-site Gym
	 * - **API ID Path**: amenity_grid.default.primary.amenities[].label
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	label: prismic.KeyTextField;
}

/**
 * Primary content in *AmenityGrid → Default → Primary*
 */
export interface AmenityGridSliceDefaultPrimary {
	/**
	 * anchor field in *AmenityGrid → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. amenities
	 * - **API ID Path**: amenity_grid.default.primary.anchor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	anchor: prismic.KeyTextField;
	
	/**
	 * statement field in *AmenityGrid → Default → Primary*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: amenity_grid.default.primary.statement
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	statement: prismic.RichTextField;
	
	/**
	 * ground (theme token) field in *AmenityGrid → Default → Primary*
	 *
	 * - **Field Type**: Select
	 * - **Placeholder**: *None*
	 * - **Default Value**: band-rise-10
	 * - **API ID Path**: amenity_grid.default.primary.ground
	 * - **Documentation**: https://prismic.io/docs/fields/select
	 */
	ground: prismic.SelectField<"band-rise-10" | "band-fade-down", "filled">;
	
	/**
	 * amenities field in *AmenityGrid → Default → Primary*
	 *
	 * - **Field Type**: Group
	 * - **Placeholder**: *None*
	 * - **API ID Path**: amenity_grid.default.primary.amenities[]
	 * - **Documentation**: https://prismic.io/docs/fields/repeatable-group
	 */
	amenities: prismic.GroupField<Simplify<AmenityGridSliceDefaultPrimaryAmenitiesItem>>;
}

/**
 * Default variation for AmenityGrid Slice
 *
 * - **API ID**: `default`
 * - **Description**: Statement on the left, icon grid (3 + 2 at desktop, one column on phones) on the right
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type AmenityGridSliceDefault = prismic.SharedSliceVariation<"default", Simplify<AmenityGridSliceDefaultPrimary>, never>;

/**
 * Slice variation for *AmenityGrid*
 */
type AmenityGridSliceVariation = AmenityGridSliceDefault

/**
 * AmenityGrid Shared Slice
 *
 * - **API ID**: `amenity_grid`
 * - **Description**: A three-line statement beside a white panel of amenity icons with labels
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type AmenityGridSlice = prismic.SharedSlice<"amenity_grid", AmenityGridSliceVariation>;

/**
 * Item in *BuildingCards → Default → Primary → cards*
 */
export interface BuildingCardsSliceDefaultPrimaryCardsItem {
	/**
	 * image field in *BuildingCards → Default → Primary → cards*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: building_cards.default.primary.cards[].image
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	image: prismic.ImageField<never>;
	
	/**
	 * name field in *BuildingCards → Default → Primary → cards*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. The Pinnacle I
	 * - **API ID Path**: building_cards.default.primary.cards[].name
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	name: prismic.KeyTextField;
	
	/**
	 * address field in *BuildingCards → Default → Primary → cards*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: building_cards.default.primary.cards[].address
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	address: prismic.RichTextField;
	
	/**
	 * square_feet field in *BuildingCards → Default → Primary → cards*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. 120,000 SF (leave empty if unknown)
	 * - **API ID Path**: building_cards.default.primary.cards[].square_feet
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	square_feet: prismic.KeyTextField;
	
	/**
	 * link field in *BuildingCards → Default → Primary → cards*
	 *
	 * - **Field Type**: Link
	 * - **Placeholder**: *None*
	 * - **API ID Path**: building_cards.default.primary.cards[].link
	 * - **Documentation**: https://prismic.io/docs/fields/link
	 */
	link: prismic.LinkField<string, string, unknown, prismic.FieldState, never>;
}

/**
 * Primary content in *BuildingCards → Default → Primary*
 */
export interface BuildingCardsSliceDefaultPrimary {
	/**
	 * anchor field in *BuildingCards → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. buildings (optional)
	 * - **API ID Path**: building_cards.default.primary.anchor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	anchor: prismic.KeyTextField;
	
	/**
	 * heading field in *BuildingCards → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. The Buildings
	 * - **API ID Path**: building_cards.default.primary.heading
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	heading: prismic.KeyTextField;
	
	/**
	 * cards field in *BuildingCards → Default → Primary*
	 *
	 * - **Field Type**: Group
	 * - **Placeholder**: *None*
	 * - **API ID Path**: building_cards.default.primary.cards[]
	 * - **Documentation**: https://prismic.io/docs/fields/repeatable-group
	 */
	cards: prismic.GroupField<Simplify<BuildingCardsSliceDefaultPrimaryCardsItem>>;
}

/**
 * Default variation for BuildingCards Slice
 *
 * - **API ID**: `default`
 * - **Description**: A heading over a 1, 2 or 3 column grid of building cards
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type BuildingCardsSliceDefault = prismic.SharedSliceVariation<"default", Simplify<BuildingCardsSliceDefaultPrimary>, never>;

/**
 * Slice variation for *BuildingCards*
 */
type BuildingCardsSliceVariation = BuildingCardsSliceDefault

/**
 * BuildingCards Shared Slice
 *
 * - **API ID**: `building_cards`
 * - **Description**: Cards for each building: photo, name, address, square footage and a link
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type BuildingCardsSlice = prismic.SharedSlice<"building_cards", BuildingCardsSliceVariation>;

/**
 * Item in *BurbankMap → Default → Primary → properties*
 */
export interface BurbankMapSliceDefaultPrimaryPropertiesItem {
	/**
	 * name field in *BurbankMap → Default → Primary → properties*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: The Tower
	 * - **API ID Path**: burbank_map.default.primary.properties[].name
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	name: prismic.KeyTextField;
	
	/**
	 * address field in *BurbankMap → Default → Primary → properties*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: One line per paragraph
	 * - **API ID Path**: burbank_map.default.primary.properties[].address
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	address: prismic.RichTextField;
	
	/**
	 * link field in *BurbankMap → Default → Primary → properties*
	 *
	 * - **Field Type**: Link
	 * - **Placeholder**: Website
	 * - **API ID Path**: burbank_map.default.primary.properties[].link
	 * - **Documentation**: https://prismic.io/docs/fields/link
	 */
	link: prismic.LinkField<string, string, unknown, prismic.FieldState, never>;
}

/**
 * Primary content in *BurbankMap → Default → Primary*
 */
export interface BurbankMapSliceDefaultPrimary {
	/**
	 * anchor field in *BurbankMap → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. contact, for /#contact
	 * - **API ID Path**: burbank_map.default.primary.anchor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	anchor: prismic.KeyTextField;
	
	/**
	 * map label field in *BurbankMap → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: Accessible name, e.g. Map of The Burbank Portfolio and nearby amenities
	 * - **API ID Path**: burbank_map.default.primary.map_label
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	map_label: prismic.KeyTextField;
	
	/**
	 * highlight field in *BurbankMap → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: This site's placemark name in the portfolio layer, e.g. The Tower. Several names: separate them with commas, e.g. Pinnacle I, The Pointe. Case and spaces around a comma do not matter.
	 * - **API ID Path**: burbank_map.default.primary.highlight
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	highlight: prismic.KeyTextField;
	
	/**
	 * properties field in *BurbankMap → Default → Primary*
	 *
	 * - **Field Type**: Group
	 * - **Placeholder**: *None*
	 * - **API ID Path**: burbank_map.default.primary.properties[]
	 * - **Documentation**: https://prismic.io/docs/fields/repeatable-group
	 */
	properties: prismic.GroupField<Simplify<BurbankMapSliceDefaultPrimaryPropertiesItem>>;
}

/**
 * Default variation for BurbankMap Slice
 *
 * - **API ID**: `default`
 * - **Description**: MapLibre map of the portfolio and nearby amenities, with the property list
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type BurbankMapSliceDefault = prismic.SharedSliceVariation<"default", Simplify<BurbankMapSliceDefaultPrimary>, never>;

/**
 * Slice variation for *BurbankMap*
 */
type BurbankMapSliceVariation = BurbankMapSliceDefault

/**
 * BurbankMap Shared Slice
 *
 * - **API ID**: `burbank_map`
 * - **Description**: The Burbank Portfolio map: legend tabs over the portfolio's layers, and the property list
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type BurbankMapSlice = prismic.SharedSlice<"burbank_map", BurbankMapSliceVariation>;

/**
 * Primary content in *CtaBanner → Default → Primary*
 */
export interface CtaBannerSliceDefaultPrimary {
	/**
	 * heading field in *CtaBanner → Default → Primary*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: e.g. Ready to start your project?
	 * - **API ID Path**: cta_banner.default.primary.heading
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	heading: prismic.RichTextField;
	
	/**
	 * buttonLabel field in *CtaBanner → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. Talk with us
	 * - **API ID Path**: cta_banner.default.primary.buttonLabel
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	buttonLabel: prismic.KeyTextField;
	
	/**
	 * buttonLink field in *CtaBanner → Default → Primary*
	 *
	 * - **Field Type**: Link
	 * - **Placeholder**: *None*
	 * - **API ID Path**: cta_banner.default.primary.buttonLink
	 * - **Documentation**: https://prismic.io/docs/fields/link
	 */
	buttonLink: prismic.LinkField<string, string, unknown, prismic.FieldState, never>;
	
	/**
	 * background (theme token) field in *CtaBanner → Default → Primary*
	 *
	 * - **Field Type**: Select
	 * - **Placeholder**: *None*
	 * - **Default Value**: light
	 * - **API ID Path**: cta_banner.default.primary.background
	 * - **Documentation**: https://prismic.io/docs/fields/select
	 */
	background: prismic.SelectField<"light" | "dark" | "white", "filled">;
}

/**
 * Default variation for CtaBanner Slice
 *
 * - **API ID**: `default`
 * - **Description**: Full-bleed band with a headline and one call-to-action link
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type CtaBannerSliceDefault = prismic.SharedSliceVariation<"default", Simplify<CtaBannerSliceDefaultPrimary>, never>;

/**
 * Slice variation for *CtaBanner*
 */
type CtaBannerSliceVariation = CtaBannerSliceDefault

/**
 * CtaBanner Shared Slice
 *
 * - **API ID**: `cta_banner`
 * - **Description**: CtaBanner
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type CtaBannerSlice = prismic.SharedSlice<"cta_banner", CtaBannerSliceVariation>;

/**
 * Primary content in *FeatureSplit → Default → Primary*
 */
export interface FeatureSplitSliceDefaultPrimary {
	/**
	 * eyebrow field in *FeatureSplit → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: feature_split.default.primary.eyebrow
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	eyebrow: prismic.KeyTextField;
	
	/**
	 * eyebrow level field in *FeatureSplit → Default → Primary*
	 *
	 * - **Field Type**: Select
	 * - **Placeholder**: *None*
	 * - **Default Value**: none
	 * - **API ID Path**: feature_split.default.primary.eyebrow_level
	 * - **Documentation**: https://prismic.io/docs/fields/select
	 */
	eyebrow_level: prismic.SelectField<"h1" | "none", "filled">;
	
	/**
	 * show rule field in *FeatureSplit → Default → Primary*
	 *
	 * - **Field Type**: Boolean
	 * - **Placeholder**: *None*
	 * - **Default Value**: true
	 * - **API ID Path**: feature_split.default.primary.show_rule
	 * - **Documentation**: https://prismic.io/docs/fields/boolean
	 */
	show_rule: prismic.BooleanField;
	
	/**
	 * heading field in *FeatureSplit → Default → Primary*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: feature_split.default.primary.heading
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	heading: prismic.RichTextField;
	
	/**
	 * heading size field in *FeatureSplit → Default → Primary*
	 *
	 * - **Field Type**: Select
	 * - **Placeholder**: *None*
	 * - **Default Value**: large
	 * - **API ID Path**: feature_split.default.primary.heading_size
	 * - **Documentation**: https://prismic.io/docs/fields/select
	 */
	heading_size: prismic.SelectField<"large" | "xlarge", "filled">;
	
	/**
	 * image field in *FeatureSplit → Default → Primary*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: feature_split.default.primary.image
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	image: prismic.ImageField<never>;
	
	/**
	 * image side field in *FeatureSplit → Default → Primary*
	 *
	 * - **Field Type**: Select
	 * - **Placeholder**: *None*
	 * - **Default Value**: right
	 * - **API ID Path**: feature_split.default.primary.image_side
	 * - **Documentation**: https://prismic.io/docs/fields/select
	 */
	image_side: prismic.SelectField<"left" | "right", "filled">;
	
	/**
	 * ground field in *FeatureSplit → Default → Primary*
	 *
	 * - **Field Type**: Select
	 * - **Placeholder**: *None*
	 * - **Default Value**: band-diagonal
	 * - **API ID Path**: feature_split.default.primary.ground
	 * - **Documentation**: https://prismic.io/docs/fields/select
	 */
	ground: prismic.SelectField<"band-diagonal" | "band-diagonal-2", "filled">;
	
	/**
	 * anchor field in *FeatureSplit → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: feature_split.default.primary.anchor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	anchor: prismic.KeyTextField;
}

/**
 * Default variation for FeatureSplit Slice
 *
 * - **API ID**: `default`
 * - **Description**: Eyebrow, optional white rule, and a heading on a gradient; the photo sits on the side named by image_side
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type FeatureSplitSliceDefault = prismic.SharedSliceVariation<"default", Simplify<FeatureSplitSliceDefaultPrimary>, never>;

/**
 * Slice variation for *FeatureSplit*
 */
type FeatureSplitSliceVariation = FeatureSplitSliceDefault

/**
 * FeatureSplit Shared Slice
 *
 * - **API ID**: `feature_split`
 * - **Description**: Half text on a gradient ground, half photo (or an empty white half when there is no photo): eyebrow, optional rule, heading
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type FeatureSplitSlice = prismic.SharedSlice<"feature_split", FeatureSplitSliceVariation>;

/**
 * Item in *GallerySlider → Default → Primary → slides*
 */
export interface GallerySliderSliceDefaultPrimarySlidesItem {
	/**
	 * image field in *GallerySlider → Default → Primary → slides*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: gallery_slider.default.primary.slides[].image
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	image: prismic.ImageField<never>;
	
	/**
	 * body field in *GallerySlider → Default → Primary → slides*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: gallery_slider.default.primary.slides[].body
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	body: prismic.RichTextField;
}

/**
 * Primary content in *GallerySlider → Default → Primary*
 */
export interface GallerySliderSliceDefaultPrimary {
	/**
	 * anchor field in *GallerySlider → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. life
	 * - **API ID Path**: gallery_slider.default.primary.anchor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	anchor: prismic.KeyTextField;
	
	/**
	 * label (accessible name of the carousel) field in *GallerySlider → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. Life at The Tower
	 * - **API ID Path**: gallery_slider.default.primary.label
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	label: prismic.KeyTextField;
	
	/**
	 * interval_ms field in *GallerySlider → Default → Primary*
	 *
	 * - **Field Type**: Number
	 * - **Placeholder**: 4000 (0 = no autoplay)
	 * - **API ID Path**: gallery_slider.default.primary.interval_ms
	 * - **Documentation**: https://prismic.io/docs/fields/number
	 */
	interval_ms: prismic.NumberField;
	
	/**
	 * ground (theme token) field in *GallerySlider → Default → Primary*
	 *
	 * - **Field Type**: Select
	 * - **Placeholder**: *None*
	 * - **Default Value**: band-rise-10
	 * - **API ID Path**: gallery_slider.default.primary.ground
	 * - **Documentation**: https://prismic.io/docs/fields/select
	 */
	ground: prismic.SelectField<"band-rise-10" | "none", "filled">;
	
	/**
	 * slides field in *GallerySlider → Default → Primary*
	 *
	 * - **Field Type**: Group
	 * - **Placeholder**: *None*
	 * - **API ID Path**: gallery_slider.default.primary.slides[]
	 * - **Documentation**: https://prismic.io/docs/fields/repeatable-group
	 */
	slides: prismic.GroupField<Simplify<GallerySliderSliceDefaultPrimarySlidesItem>>;
}

/**
 * Default variation for GallerySlider Slice
 *
 * - **API ID**: `default`
 * - **Description**: Photo beside a white panel with a rule and paragraph; cross-fades on an interval (0 = no autoplay)
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type GallerySliderSliceDefault = prismic.SharedSliceVariation<"default", Simplify<GallerySliderSliceDefaultPrimary>, never>;

/**
 * Slice variation for *GallerySlider*
 */
type GallerySliderSliceVariation = GallerySliderSliceDefault

/**
 * GallerySlider Shared Slice
 *
 * - **API ID**: `gallery_slider`
 * - **Description**: A fading slideshow of photos, each beside a white text panel
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type GallerySliderSlice = prismic.SharedSlice<"gallery_slider", GallerySliderSliceVariation>;

/**
 * Primary content in *Hero → Default → Primary*
 */
export interface HeroSliceDefaultPrimary {
	/**
	 * heading field in *Hero → Default → Primary*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: hero.default.primary.heading
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	heading: prismic.RichTextField;
	
	/**
	 * body field in *Hero → Default → Primary*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: hero.default.primary.body
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	body: prismic.RichTextField;
	
	/**
	 * background_image field in *Hero → Default → Primary*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: hero.default.primary.background_image
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	background_image: prismic.ImageField<never>;
	
	/**
	 * cta_label field in *Hero → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: hero.default.primary.cta_label
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	cta_label: prismic.KeyTextField;
	
	/**
	 * cta_link field in *Hero → Default → Primary*
	 *
	 * - **Field Type**: Link
	 * - **Placeholder**: *None*
	 * - **API ID Path**: hero.default.primary.cta_link
	 * - **Documentation**: https://prismic.io/docs/fields/link
	 */
	cta_link: prismic.LinkField<string, string, unknown, prismic.FieldState, never>;
}

/**
 * Default variation for Hero Slice
 *
 * - **API ID**: `default`
 * - **Description**: Background image with heading, body, and CTA
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type HeroSliceDefault = prismic.SharedSliceVariation<"default", Simplify<HeroSliceDefaultPrimary>, never>;

/**
 * Slice variation for *Hero*
 */
type HeroSliceVariation = HeroSliceDefault

/**
 * Hero Shared Slice
 *
 * - **API ID**: `hero`
 * - **Description**: Full-bleed hero with background media and heading/CTA
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type HeroSlice = prismic.SharedSlice<"hero", HeroSliceVariation>;

/**
 * Primary content in *IntroText → Default → Primary*
 */
export interface IntroTextSliceDefaultPrimary {
	/**
	 * body field in *IntroText → Default → Primary*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: intro_text.default.primary.body
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	body: prismic.RichTextField;
	
	/**
	 * logo field in *IntroText → Default → Primary*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: intro_text.default.primary.logo
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	logo: prismic.ImageField<never>;
	
	/**
	 * caption field in *IntroText → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: intro_text.default.primary.caption
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	caption: prismic.KeyTextField;
	
	/**
	 * anchor field in *IntroText → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: intro_text.default.primary.anchor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	anchor: prismic.KeyTextField;
}

/**
 * Default variation for IntroText Slice
 *
 * - **API ID**: `default`
 * - **Description**: Paragraphs on the left half; logo and caption centred on the right half
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type IntroTextSliceDefault = prismic.SharedSliceVariation<"default", Simplify<IntroTextSliceDefaultPrimary>, never>;

/**
 * Slice variation for *IntroText*
 */
type IntroTextSliceVariation = IntroTextSliceDefault

/**
 * IntroText Shared Slice
 *
 * - **API ID**: `intro_text`
 * - **Description**: Intro paragraphs beside a logo with a caption, on a gradient ground (the Tower's band 2)
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type IntroTextSlice = prismic.SharedSlice<"intro_text", IntroTextSliceVariation>;

/**
 * Primary content in *LeadText → Default → Primary*
 */
export interface LeadTextSliceDefaultPrimary {
	/**
	 * eyebrow field in *LeadText → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. The Challenge
	 * - **API ID Path**: lead_text.default.primary.eyebrow
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	eyebrow: prismic.KeyTextField;
	
	/**
	 * body field in *LeadText → Default → Primary*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: lead_text.default.primary.body
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	body: prismic.RichTextField;
}

/**
 * Default variation for LeadText Slice
 *
 * - **API ID**: `default`
 * - **Description**: An eyebrow label above a lead paragraph
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type LeadTextSliceDefault = prismic.SharedSliceVariation<"default", Simplify<LeadTextSliceDefaultPrimary>, never>;

/**
 * Slice variation for *LeadText*
 */
type LeadTextSliceVariation = LeadTextSliceDefault

/**
 * LeadText Shared Slice
 *
 * - **API ID**: `lead_text`
 * - **Description**: LeadText
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type LeadTextSlice = prismic.SharedSlice<"lead_text", LeadTextSliceVariation>;

/**
 * Item in *LeasingFooter → Default → Primary → contacts*
 */
export interface LeasingFooterSliceDefaultPrimaryContactsItem {
	/**
	 * name field in *LeasingFooter → Default → Primary → contacts*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: leasing_footer.default.primary.contacts[].name
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	name: prismic.KeyTextField;
	
	/**
	 * phone_display field in *LeasingFooter → Default → Primary → contacts*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: as shown, e.g. 213.613.3330
	 * - **API ID Path**: leasing_footer.default.primary.contacts[].phone_display
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	phone_display: prismic.KeyTextField;
	
	/**
	 * phone_href field in *LeasingFooter → Default → Primary → contacts*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: as dialled, e.g. 213.593.1360 (spaces are removed)
	 * - **API ID Path**: leasing_footer.default.primary.contacts[].phone_href
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	phone_href: prismic.KeyTextField;
	
	/**
	 * email field in *LeasingFooter → Default → Primary → contacts*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: leasing_footer.default.primary.contacts[].email
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	email: prismic.KeyTextField;
	
	/**
	 * license field in *LeasingFooter → Default → Primary → contacts*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. Lic. 00852254
	 * - **API ID Path**: leasing_footer.default.primary.contacts[].license
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	license: prismic.KeyTextField;
}

/**
 * Primary content in *LeasingFooter → Default → Primary*
 */
export interface LeasingFooterSliceDefaultPrimary {
	/**
	 * anchor field in *LeasingFooter → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. leasing (optional)
	 * - **API ID Path**: leasing_footer.default.primary.anchor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	anchor: prismic.KeyTextField;
	
	/**
	 * logo field in *LeasingFooter → Default → Primary*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: leasing_footer.default.primary.logo
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	logo: prismic.ImageField<never>;
	
	/**
	 * team_label field in *LeasingFooter → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. Leasing Team
	 * - **API ID Path**: leasing_footer.default.primary.team_label
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	team_label: prismic.KeyTextField;
	
	/**
	 * contacts field in *LeasingFooter → Default → Primary*
	 *
	 * - **Field Type**: Group
	 * - **Placeholder**: *None*
	 * - **API ID Path**: leasing_footer.default.primary.contacts[]
	 * - **Documentation**: https://prismic.io/docs/fields/repeatable-group
	 */
	contacts: prismic.GroupField<Simplify<LeasingFooterSliceDefaultPrimaryContactsItem>>;
	
	/**
	 * within_label field in *LeasingFooter → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. A Property Within
	 * - **API ID Path**: leasing_footer.default.primary.within_label
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	within_label: prismic.KeyTextField;
	
	/**
	 * within_logo field in *LeasingFooter → Default → Primary*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: leasing_footer.default.primary.within_logo
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	within_logo: prismic.ImageField<never>;
	
	/**
	 * within_link field in *LeasingFooter → Default → Primary*
	 *
	 * - **Field Type**: Link
	 * - **Placeholder**: *None*
	 * - **API ID Path**: leasing_footer.default.primary.within_link
	 * - **Documentation**: https://prismic.io/docs/fields/link
	 */
	within_link: prismic.LinkField<string, string, unknown, prismic.FieldState, never>;
}

/**
 * Default variation for LeasingFooter Slice
 *
 * - **API ID**: `default`
 * - **Description**: Logo beside the leasing team's contact blocks and the property link
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type LeasingFooterSliceDefault = prismic.SharedSliceVariation<"default", Simplify<LeasingFooterSliceDefaultPrimary>, never>;

/**
 * Slice variation for *LeasingFooter*
 */
type LeasingFooterSliceVariation = LeasingFooterSliceDefault

/**
 * LeasingFooter Shared Slice
 *
 * - **API ID**: `leasing_footer`
 * - **Description**: Leasing team contacts with the logo and a link to the property's own site
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type LeasingFooterSlice = prismic.SharedSlice<"leasing_footer", LeasingFooterSliceVariation>;

/**
 * Item in *MediaRows → Default → Primary → rows*
 */
export interface MediaRowsSliceDefaultPrimaryRowsItem {
	/**
	 * image field in *MediaRows → Default → Primary → rows*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: media_rows.default.primary.rows[].image
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	image: prismic.ImageField<never>;
	
	/**
	 * fit field in *MediaRows → Default → Primary → rows*
	 *
	 * - **Field Type**: Select
	 * - **Placeholder**: *None*
	 * - **Default Value**: cover
	 * - **API ID Path**: media_rows.default.primary.rows[].fit
	 * - **Documentation**: https://prismic.io/docs/fields/select
	 */
	fit: prismic.SelectField<"cover" | "contain", "filled">;
	
	/**
	 * text field in *MediaRows → Default → Primary → rows*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. Be part of the community
	 * - **API ID Path**: media_rows.default.primary.rows[].text
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	text: prismic.KeyTextField;
}

/**
 * Primary content in *MediaRows → Default → Primary*
 */
export interface MediaRowsSliceDefaultPrimary {
	/**
	 * anchor field in *MediaRows → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. local
	 * - **API ID Path**: media_rows.default.primary.anchor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	anchor: prismic.KeyTextField;
	
	/**
	 * eyebrow field in *MediaRows → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. local amenities
	 * - **API ID Path**: media_rows.default.primary.eyebrow
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	eyebrow: prismic.KeyTextField;
	
	/**
	 * heading field in *MediaRows → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. A city full of possibilities
	 * - **API ID Path**: media_rows.default.primary.heading
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	heading: prismic.KeyTextField;
	
	/**
	 * body field in *MediaRows → Default → Primary*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: media_rows.default.primary.body
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	body: prismic.RichTextField;
	
	/**
	 * ground (theme token) field in *MediaRows → Default → Primary*
	 *
	 * - **Field Type**: Select
	 * - **Placeholder**: *None*
	 * - **Default Value**: band-rise-soft
	 * - **API ID Path**: media_rows.default.primary.ground
	 * - **Documentation**: https://prismic.io/docs/fields/select
	 */
	ground: prismic.SelectField<"band-rise-soft" | "none", "filled">;
	
	/**
	 * rows field in *MediaRows → Default → Primary*
	 *
	 * - **Field Type**: Group
	 * - **Placeholder**: *None*
	 * - **API ID Path**: media_rows.default.primary.rows[]
	 * - **Documentation**: https://prismic.io/docs/fields/repeatable-group
	 */
	rows: prismic.GroupField<Simplify<MediaRowsSliceDefaultPrimaryRowsItem>>;
}

/**
 * Default variation for MediaRows Slice
 *
 * - **API ID**: `default`
 * - **Description**: Eyebrow, heading and body, then rows of photo (cover or contain) beside a white panel with a rule and a paragraph
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type MediaRowsSliceDefault = prismic.SharedSliceVariation<"default", Simplify<MediaRowsSliceDefaultPrimary>, never>;

/**
 * Slice variation for *MediaRows*
 */
type MediaRowsSliceVariation = MediaRowsSliceDefault

/**
 * MediaRows Shared Slice
 *
 * - **API ID**: `media_rows`
 * - **Description**: An eyebrow, heading and body, then rows of photo beside a white text panel
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type MediaRowsSlice = prismic.SharedSlice<"media_rows", MediaRowsSliceVariation>;

/**
 * Primary content in *MediaText → Image Right → Primary*
 */
export interface MediaTextSliceImageRightPrimary {
	/**
	 * heading field in *MediaText → Image Right → Primary*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: media_text.imageRight.primary.heading
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	heading: prismic.RichTextField;
	
	/**
	 * body field in *MediaText → Image Right → Primary*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: media_text.imageRight.primary.body
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	body: prismic.RichTextField;
	
	/**
	 * media field in *MediaText → Image Right → Primary*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: media_text.imageRight.primary.media
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	media: prismic.ImageField<never>;
}

/**
 * Image Right variation for MediaText Slice
 *
 * - **API ID**: `imageRight`
 * - **Description**: Media on the right, text on the left
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type MediaTextSliceImageRight = prismic.SharedSliceVariation<"imageRight", Simplify<MediaTextSliceImageRightPrimary>, never>;

/**
 * Primary content in *MediaText → Image Left → Primary*
 */
export interface MediaTextSliceImageLeftPrimary {
	/**
	 * heading field in *MediaText → Image Left → Primary*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: media_text.imageLeft.primary.heading
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	heading: prismic.RichTextField;
	
	/**
	 * body field in *MediaText → Image Left → Primary*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: media_text.imageLeft.primary.body
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	body: prismic.RichTextField;
	
	/**
	 * media field in *MediaText → Image Left → Primary*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: media_text.imageLeft.primary.media
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	media: prismic.ImageField<never>;
}

/**
 * Image Left variation for MediaText Slice
 *
 * - **API ID**: `imageLeft`
 * - **Description**: Media on the left, text on the right
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type MediaTextSliceImageLeft = prismic.SharedSliceVariation<"imageLeft", Simplify<MediaTextSliceImageLeftPrimary>, never>;

/**
 * Slice variation for *MediaText*
 */
type MediaTextSliceVariation = MediaTextSliceImageRight | MediaTextSliceImageLeft

/**
 * MediaText Shared Slice
 *
 * - **API ID**: `media_text`
 * - **Description**: Image/video beside rich text
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type MediaTextSlice = prismic.SharedSlice<"media_text", MediaTextSliceVariation>;

/**
 * Primary content in *PhotoBand → Default → Primary*
 */
export interface PhotoBandSliceDefaultPrimary {
	/**
	 * image field in *PhotoBand → Default → Primary*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: photo_band.default.primary.image
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	image: prismic.ImageField<never>;
	
	/**
	 * anchor field in *PhotoBand → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: photo_band.default.primary.anchor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	anchor: prismic.KeyTextField;
}

/**
 * Default variation for PhotoBand Slice
 *
 * - **API ID**: `default`
 * - **Description**: One full-width photo, covering the band
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type PhotoBandSliceDefault = prismic.SharedSliceVariation<"default", Simplify<PhotoBandSliceDefaultPrimary>, never>;

/**
 * Slice variation for *PhotoBand*
 */
type PhotoBandSliceVariation = PhotoBandSliceDefault

/**
 * PhotoBand Shared Slice
 *
 * - **API ID**: `photo_band`
 * - **Description**: A full-bleed photo band, 800px tall at least, with no text (the Tower's band 3)
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type PhotoBandSlice = prismic.SharedSlice<"photo_band", PhotoBandSliceVariation>;

/**
 * Item in *PresentedBy → Default → Primary → partners*
 */
export interface PresentedBySliceDefaultPrimaryPartnersItem {
	/**
	 * logo field in *PresentedBy → Default → Primary → partners*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: presented_by.default.primary.partners[].logo
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	logo: prismic.ImageField<never>;
	
	/**
	 * link field in *PresentedBy → Default → Primary → partners*
	 *
	 * - **Field Type**: Link
	 * - **Placeholder**: *None*
	 * - **API ID Path**: presented_by.default.primary.partners[].link
	 * - **Documentation**: https://prismic.io/docs/fields/link
	 */
	link: prismic.LinkField<string, string, unknown, prismic.FieldState, never>;
}

/**
 * Primary content in *PresentedBy → Default → Primary*
 */
export interface PresentedBySliceDefaultPrimary {
	/**
	 * anchor field in *PresentedBy → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. presented-by (optional)
	 * - **API ID Path**: presented_by.default.primary.anchor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	anchor: prismic.KeyTextField;
	
	/**
	 * label field in *PresentedBy → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. presented by
	 * - **API ID Path**: presented_by.default.primary.label
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	label: prismic.KeyTextField;
	
	/**
	 * partners field in *PresentedBy → Default → Primary*
	 *
	 * - **Field Type**: Group
	 * - **Placeholder**: *None*
	 * - **API ID Path**: presented_by.default.primary.partners[]
	 * - **Documentation**: https://prismic.io/docs/fields/repeatable-group
	 */
	partners: prismic.GroupField<Simplify<PresentedBySliceDefaultPrimaryPartnersItem>>;
	
	/**
	 * ground (theme token) field in *PresentedBy → Default → Primary*
	 *
	 * - **Field Type**: Select
	 * - **Placeholder**: *None*
	 * - **Default Value**: band-rise-soft
	 * - **API ID Path**: presented_by.default.primary.ground
	 * - **Documentation**: https://prismic.io/docs/fields/select
	 */
	ground: prismic.SelectField<"none" | "band-rise-soft", "filled">;
}

/**
 * Default variation for PresentedBy Slice
 *
 * - **API ID**: `default`
 * - **Description**: Uppercase label over a row of partner logos
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type PresentedBySliceDefault = prismic.SharedSliceVariation<"default", Simplify<PresentedBySliceDefaultPrimary>, never>;

/**
 * Slice variation for *PresentedBy*
 */
type PresentedBySliceVariation = PresentedBySliceDefault

/**
 * PresentedBy Shared Slice
 *
 * - **API ID**: `presented_by`
 * - **Description**: A presented-by label over partner logos, as a band of its own
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type PresentedBySlice = prismic.SharedSlice<"presented_by", PresentedBySliceVariation>;

/**
 * Item in *PropertyWithin → Default → Primary → partners*
 */
export interface PropertyWithinSliceDefaultPrimaryPartnersItem {
	/**
	 * logo field in *PropertyWithin → Default → Primary → partners*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: property_within.default.primary.partners[].logo
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	logo: prismic.ImageField<never>;
	
	/**
	 * link field in *PropertyWithin → Default → Primary → partners*
	 *
	 * - **Field Type**: Link
	 * - **Placeholder**: *None*
	 * - **API ID Path**: property_within.default.primary.partners[].link
	 * - **Documentation**: https://prismic.io/docs/fields/link
	 */
	link: prismic.LinkField<string, string, unknown, prismic.FieldState, never>;
}

/**
 * Primary content in *PropertyWithin → Default → Primary*
 */
export interface PropertyWithinSliceDefaultPrimary {
	/**
	 * anchor field in *PropertyWithin → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. amenities (optional)
	 * - **API ID Path**: property_within.default.primary.anchor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	anchor: prismic.KeyTextField;
	
	/**
	 * eyebrow field in *PropertyWithin → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. a property within
	 * - **API ID Path**: property_within.default.primary.eyebrow
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	eyebrow: prismic.KeyTextField;
	
	/**
	 * logo (outlined wordmark) field in *PropertyWithin → Default → Primary*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: property_within.default.primary.logo
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	logo: prismic.ImageField<never>;
	
	/**
	 * video field in *PropertyWithin → Default → Primary*
	 *
	 * - **Field Type**: Link to Media
	 * - **Placeholder**: *None*
	 * - **API ID Path**: property_within.default.primary.video
	 * - **Documentation**: https://prismic.io/docs/fields/link-to-media
	 */
	video: prismic.LinkToMediaField<prismic.FieldState, never>;
	
	/**
	 * captions (WebVTT file, optional) field in *PropertyWithin → Default → Primary*
	 *
	 * - **Field Type**: Link to Media
	 * - **Placeholder**: *None*
	 * - **API ID Path**: property_within.default.primary.captions
	 * - **Documentation**: https://prismic.io/docs/fields/link-to-media
	 */
	captions: prismic.LinkToMediaField<prismic.FieldState, never>;
	
	/**
	 * poster (optional) field in *PropertyWithin → Default → Primary*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: property_within.default.primary.poster
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	poster: prismic.ImageField<never>;
	
	/**
	 * video_title (accessible name of the video) field in *PropertyWithin → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. The Burbank Portfolio film
	 * - **API ID Path**: property_within.default.primary.video_title
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	video_title: prismic.KeyTextField;
	
	/**
	 * body field in *PropertyWithin → Default → Primary*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: property_within.default.primary.body
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	body: prismic.RichTextField;
	
	/**
	 * presented_label field in *PropertyWithin → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. presented by
	 * - **API ID Path**: property_within.default.primary.presented_label
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	presented_label: prismic.KeyTextField;
	
	/**
	 * partners field in *PropertyWithin → Default → Primary*
	 *
	 * - **Field Type**: Group
	 * - **Placeholder**: *None*
	 * - **API ID Path**: property_within.default.primary.partners[]
	 * - **Documentation**: https://prismic.io/docs/fields/repeatable-group
	 */
	partners: prismic.GroupField<Simplify<PropertyWithinSliceDefaultPrimaryPartnersItem>>;
}

/**
 * Default variation for PropertyWithin Slice
 *
 * - **API ID**: `default`
 * - **Description**: Centred eyebrow and logo over a video, then copy beside the presented-by partners
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type PropertyWithinSliceDefault = prismic.SharedSliceVariation<"default", Simplify<PropertyWithinSliceDefaultPrimary>, never>;

/**
 * Slice variation for *PropertyWithin*
 */
type PropertyWithinSliceVariation = PropertyWithinSliceDefault

/**
 * PropertyWithin Shared Slice
 *
 * - **API ID**: `property_within`
 * - **Description**: A Property Within: eyebrow, outlined logo, video, copy and presented-by partners
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type PropertyWithinSlice = prismic.SharedSlice<"property_within", PropertyWithinSliceVariation>;

/**
 * Primary content in *QuoteBand → Default → Primary*
 */
export interface QuoteBandSliceDefaultPrimary {
	/**
	 * quote field in *QuoteBand → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: quote_band.default.primary.quote
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	quote: prismic.KeyTextField;
	
	/**
	 * ground field in *QuoteBand → Default → Primary*
	 *
	 * - **Field Type**: Select
	 * - **Placeholder**: *None*
	 * - **Default Value**: band-quote
	 * - **API ID Path**: quote_band.default.primary.ground
	 * - **Documentation**: https://prismic.io/docs/fields/select
	 */
	ground: prismic.SelectField<"band-quote" | "band-diagonal", "filled">;
	
	/**
	 * anchor field in *QuoteBand → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: quote_band.default.primary.anchor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	anchor: prismic.KeyTextField;
}

/**
 * Default variation for QuoteBand Slice
 *
 * - **API ID**: `default`
 * - **Description**: A centred quote in a blockquote, with the white rule under it
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type QuoteBandSliceDefault = prismic.SharedSliceVariation<"default", Simplify<QuoteBandSliceDefaultPrimary>, never>;

/**
 * Slice variation for *QuoteBand*
 */
type QuoteBandSliceVariation = QuoteBandSliceDefault

/**
 * QuoteBand Shared Slice
 *
 * - **API ID**: `quote_band`
 * - **Description**: A centred quote on a gradient band, with a white rule beneath it (the Tower's band 8)
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type QuoteBandSlice = prismic.SharedSlice<"quote_band", QuoteBandSliceVariation>;

/**
 * Primary content in *RichText → Default → Primary*
 */
export interface RichTextSliceDefaultPrimary {
	/**
	 * content field in *RichText → Default → Primary*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: rich_text.default.primary.content
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	content: prismic.RichTextField;
}

/**
 * Default variation for RichText Slice
 *
 * - **API ID**: `default`
 * - **Description**: Default
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type RichTextSliceDefault = prismic.SharedSliceVariation<"default", Simplify<RichTextSliceDefaultPrimary>, never>;

/**
 * Slice variation for *RichText*
 */
type RichTextSliceVariation = RichTextSliceDefault

/**
 * RichText Shared Slice
 *
 * - **API ID**: `rich_text`
 * - **Description**: RichText
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type RichTextSlice = prismic.SharedSlice<"rich_text", RichTextSliceVariation>;

/**
 * Primary content in *SectionGrid → Default → Primary*
 */
export interface SectionGridSliceDefaultPrimary {
	/**
	 * heading field in *SectionGrid → Default → Primary*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: section_grid.default.primary.heading
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	heading: prismic.RichTextField;
	
	/**
	 * columns field in *SectionGrid → Default → Primary*
	 *
	 * - **Field Type**: Number
	 * - **Placeholder**: 3
	 * - **API ID Path**: section_grid.default.primary.columns
	 * - **Documentation**: https://prismic.io/docs/fields/number
	 */
	columns: prismic.NumberField;
}

/**
 * Primary content in *SectionGrid → Items*
 */
export interface SectionGridSliceDefaultItem {
	/**
	 * item_heading field in *SectionGrid → Items*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: section_grid.items[].item_heading
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	item_heading: prismic.RichTextField;
	
	/**
	 * item_body field in *SectionGrid → Items*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: section_grid.items[].item_body
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	item_body: prismic.RichTextField;
	
	/**
	 * item_media field in *SectionGrid → Items*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: section_grid.items[].item_media
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	item_media: prismic.ImageField<never>;
	
	/**
	 * item_link field in *SectionGrid → Items*
	 *
	 * - **Field Type**: Link
	 * - **Placeholder**: *None*
	 * - **API ID Path**: section_grid.items[].item_link
	 * - **Documentation**: https://prismic.io/docs/fields/link
	 */
	item_link: prismic.LinkField<string, string, unknown, prismic.FieldState, never>;
}

/**
 * Default variation for SectionGrid Slice
 *
 * - **API ID**: `default`
 * - **Description**: Heading plus a grid of item cards
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type SectionGridSliceDefault = prismic.SharedSliceVariation<"default", Simplify<SectionGridSliceDefaultPrimary>, Simplify<SectionGridSliceDefaultItem>>;

/**
 * Slice variation for *SectionGrid*
 */
type SectionGridSliceVariation = SectionGridSliceDefault

/**
 * SectionGrid Shared Slice
 *
 * - **API ID**: `section_grid`
 * - **Description**: N-column grid of card items
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type SectionGridSlice = prismic.SharedSlice<"section_grid", SectionGridSliceVariation>;

/**
 * Primary content in *SectionTitle → Default → Primary*
 */
export interface SectionTitleSliceDefaultPrimary {
	/**
	 * heading field in *SectionTitle → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: section_title.default.primary.heading
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	heading: prismic.KeyTextField;
	
	/**
	 * show rule field in *SectionTitle → Default → Primary*
	 *
	 * - **Field Type**: Boolean
	 * - **Placeholder**: *None*
	 * - **Default Value**: false
	 * - **API ID Path**: section_title.default.primary.show_rule
	 * - **Documentation**: https://prismic.io/docs/fields/boolean
	 */
	show_rule: prismic.BooleanField;
	
	/**
	 * height field in *SectionTitle → Default → Primary*
	 *
	 * - **Field Type**: Select
	 * - **Placeholder**: *None*
	 * - **Default Value**: compact
	 * - **API ID Path**: section_title.default.primary.height
	 * - **Documentation**: https://prismic.io/docs/fields/select
	 */
	height: prismic.SelectField<"compact" | "tall", "filled">;
	
	/**
	 * uppercase field in *SectionTitle → Default → Primary*
	 *
	 * - **Field Type**: Boolean
	 * - **Placeholder**: *None*
	 * - **Default Value**: true
	 * - **API ID Path**: section_title.default.primary.uppercase
	 * - **Documentation**: https://prismic.io/docs/fields/boolean
	 */
	uppercase: prismic.BooleanField;
	
	/**
	 * anchor field in *SectionTitle → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: section_title.default.primary.anchor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	anchor: prismic.KeyTextField;
}

/**
 * Default variation for SectionTitle Slice
 *
 * - **API ID**: `default`
 * - **Description**: A single centred heading; height compact (400px) or tall (600px)
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type SectionTitleSliceDefault = prismic.SharedSliceVariation<"default", Simplify<SectionTitleSliceDefaultPrimary>, never>;

/**
 * Slice variation for *SectionTitle*
 */
type SectionTitleSliceVariation = SectionTitleSliceDefault

/**
 * SectionTitle Shared Slice
 *
 * - **API ID**: `section_title`
 * - **Description**: One centred heading line in a fixed-height white band, with an optional rule above it (the Tower's bands 10 and 12)
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type SectionTitleSlice = prismic.SharedSlice<"section_title", SectionTitleSliceVariation>;

/**
 * Item in *StackingPlan → Default → Primary → floors (top floor first)*
 */
export interface StackingPlanSliceDefaultPrimaryFloorsItem {
	/**
	 * floor field in *StackingPlan → Default → Primary → floors (top floor first)*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. 12
	 * - **API ID Path**: stacking_plan.default.primary.floors[].floor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	floor: prismic.KeyTextField;
	
	/**
	 * suite field in *StackingPlan → Default → Primary → floors (top floor first)*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. 1200
	 * - **API ID Path**: stacking_plan.default.primary.floors[].suite
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	suite: prismic.KeyTextField;
	
	/**
	 * square_feet field in *StackingPlan → Default → Primary → floors (top floor first)*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. 10,000 SF
	 * - **API ID Path**: stacking_plan.default.primary.floors[].square_feet
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	square_feet: prismic.KeyTextField;
	
	/**
	 * status field in *StackingPlan → Default → Primary → floors (top floor first)*
	 *
	 * - **Field Type**: Select
	 * - **Placeholder**: *None*
	 * - **Default Value**: available
	 * - **API ID Path**: stacking_plan.default.primary.floors[].status
	 * - **Documentation**: https://prismic.io/docs/fields/select
	 */
	status: prismic.SelectField<"available" | "leased" | "coming_soon", "filled">;
	
	/**
	 * note field in *StackingPlan → Default → Primary → floors (top floor first)*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: optional, shown under the status
	 * - **API ID Path**: stacking_plan.default.primary.floors[].note
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	note: prismic.KeyTextField;
}

/**
 * Primary content in *StackingPlan → Default → Primary*
 */
export interface StackingPlanSliceDefaultPrimary {
	/**
	 * anchor field in *StackingPlan → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. stacking (optional)
	 * - **API ID Path**: stacking_plan.default.primary.anchor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	anchor: prismic.KeyTextField;
	
	/**
	 * heading (the table caption) field in *StackingPlan → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. Stacking Plan
	 * - **API ID Path**: stacking_plan.default.primary.heading
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	heading: prismic.KeyTextField;
	
	/**
	 * floors (top floor first) field in *StackingPlan → Default → Primary*
	 *
	 * - **Field Type**: Group
	 * - **Placeholder**: *None*
	 * - **API ID Path**: stacking_plan.default.primary.floors[]
	 * - **Documentation**: https://prismic.io/docs/fields/repeatable-group
	 */
	floors: prismic.GroupField<Simplify<StackingPlanSliceDefaultPrimaryFloorsItem>>;
}

/**
 * Default variation for StackingPlan Slice
 *
 * - **API ID**: `default`
 * - **Description**: A captioned table of floors, top floor first
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type StackingPlanSliceDefault = prismic.SharedSliceVariation<"default", Simplify<StackingPlanSliceDefaultPrimary>, never>;

/**
 * Slice variation for *StackingPlan*
 */
type StackingPlanSliceVariation = StackingPlanSliceDefault

/**
 * StackingPlan Shared Slice
 *
 * - **API ID**: `stacking_plan`
 * - **Description**: Floors, suites, square footage and availability as an accessible table
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type StackingPlanSlice = prismic.SharedSlice<"stacking_plan", StackingPlanSliceVariation>;

/**
 * Item in *Stats → Default → Primary → rows*
 */
export interface StatsSliceDefaultPrimaryRowsItem {
	/**
	 * icon field in *Stats → Default → Primary → rows*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: stats.default.primary.rows[].icon
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	icon: prismic.ImageField<never>;
	
	/**
	 * label field in *Stats → Default → Primary → rows*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: stats.default.primary.rows[].label
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	label: prismic.RichTextField;
}

/**
 * Item in *Stats → Default → Primary → figures*
 */
export interface StatsSliceDefaultPrimaryFiguresItem {
	/**
	 * label field in *Stats → Default → Primary → figures*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. TOTAL (may be empty)
	 * - **API ID Path**: stats.default.primary.figures[].label
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	label: prismic.KeyTextField;
	
	/**
	 * value field in *Stats → Default → Primary → figures*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. 490,000 SF
	 * - **API ID Path**: stats.default.primary.figures[].value
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	value: prismic.KeyTextField;
}

/**
 * Primary content in *Stats → Default → Primary*
 */
export interface StatsSliceDefaultPrimary {
	/**
	 * anchor field in *Stats → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. opportunity
	 * - **API ID Path**: stats.default.primary.anchor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	anchor: prismic.KeyTextField;
	
	/**
	 * heading field in *Stats → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. A One-of-a-Kind Opportunity
	 * - **API ID Path**: stats.default.primary.heading
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	heading: prismic.KeyTextField;
	
	/**
	 * rows field in *Stats → Default → Primary*
	 *
	 * - **Field Type**: Group
	 * - **Placeholder**: *None*
	 * - **API ID Path**: stats.default.primary.rows[]
	 * - **Documentation**: https://prismic.io/docs/fields/repeatable-group
	 */
	rows: prismic.GroupField<Simplify<StatsSliceDefaultPrimaryRowsItem>>;
	
	/**
	 * illustration field in *Stats → Default → Primary*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: stats.default.primary.illustration
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	illustration: prismic.ImageField<never>;
	
	/**
	 * figures field in *Stats → Default → Primary*
	 *
	 * - **Field Type**: Group
	 * - **Placeholder**: *None*
	 * - **API ID Path**: stats.default.primary.figures[]
	 * - **Documentation**: https://prismic.io/docs/fields/repeatable-group
	 */
	figures: prismic.GroupField<Simplify<StatsSliceDefaultPrimaryFiguresItem>>;
	
	/**
	 * ground (theme token) field in *Stats → Default → Primary*
	 *
	 * - **Field Type**: Select
	 * - **Placeholder**: *None*
	 * - **Default Value**: band-rise-40
	 * - **API ID Path**: stats.default.primary.ground
	 * - **Documentation**: https://prismic.io/docs/fields/select
	 */
	ground: prismic.SelectField<"band-rise-40" | "band-fade-down", "filled">;
}

/**
 * Default variation for Stats Slice
 *
 * - **API ID**: `default`
 * - **Description**: Heading, rule and icon rows on the left; illustration and figures (as a definition list) on the right
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type StatsSliceDefault = prismic.SharedSliceVariation<"default", Simplify<StatsSliceDefaultPrimary>, never>;

/**
 * Slice variation for *Stats*
 */
type StatsSliceVariation = StatsSliceDefault

/**
 * Stats Shared Slice
 *
 * - **API ID**: `stats`
 * - **Description**: A heading and icon rows beside an illustration with its figures
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type StatsSlice = prismic.SharedSlice<"stats", StatsSliceVariation>;

/**
 * Primary content in *Testimonial → Default → Primary*
 */
export interface TestimonialSliceDefaultPrimary {
	/**
	 * label field in *Testimonial → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. What clients are saying
	 * - **API ID Path**: testimonial.default.primary.label
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	label: prismic.KeyTextField;
	
	/**
	 * quote field in *Testimonial → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: Quote text WITHOUT the “ ” marks — the component draws them
	 * - **API ID Path**: testimonial.default.primary.quote
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	quote: prismic.KeyTextField;
	
	/**
	 * name field in *Testimonial → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. Dana Whitfield
	 * - **API ID Path**: testimonial.default.primary.name
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	name: prismic.KeyTextField;
	
	/**
	 * role field in *Testimonial → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. Director of Operations, Northgate
	 * - **API ID Path**: testimonial.default.primary.role
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	role: prismic.KeyTextField;
	
	/**
	 * avatar field in *Testimonial → Default → Primary*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: testimonial.default.primary.avatar
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	avatar: prismic.ImageField<never>;
}

/**
 * Default variation for Testimonial Slice
 *
 * - **API ID**: `default`
 * - **Description**: An attributed pull quote with an optional avatar/name/role credit
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type TestimonialSliceDefault = prismic.SharedSliceVariation<"default", Simplify<TestimonialSliceDefaultPrimary>, never>;

/**
 * Slice variation for *Testimonial*
 */
type TestimonialSliceVariation = TestimonialSliceDefault

/**
 * Testimonial Shared Slice
 *
 * - **API ID**: `testimonial`
 * - **Description**: Testimonial
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type TestimonialSlice = prismic.SharedSlice<"testimonial", TestimonialSliceVariation>;

/**
 * Item in *TextColumns → Default → Primary → columns*
 */
export interface TextColumnsSliceDefaultPrimaryColumnsItem {
	/**
	 * title field in *TextColumns → Default → Primary → columns*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: text_columns.default.primary.columns[].title
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	title: prismic.KeyTextField;
	
	/**
	 * body field in *TextColumns → Default → Primary → columns*
	 *
	 * - **Field Type**: Rich Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: text_columns.default.primary.columns[].body
	 * - **Documentation**: https://prismic.io/docs/fields/rich-text
	 */
	body: prismic.RichTextField;
}

/**
 * Primary content in *TextColumns → Default → Primary*
 */
export interface TextColumnsSliceDefaultPrimary {
	/**
	 * eyebrow field in *TextColumns → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: e.g. Our Solution
	 * - **API ID Path**: text_columns.default.primary.eyebrow
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	eyebrow: prismic.KeyTextField;
	
	/**
	 * hasTopRule field in *TextColumns → Default → Primary*
	 *
	 * - **Field Type**: Boolean
	 * - **Placeholder**: *None*
	 * - **Default Value**: true
	 * - **API ID Path**: text_columns.default.primary.hasTopRule
	 * - **Documentation**: https://prismic.io/docs/fields/boolean
	 */
	hasTopRule: prismic.BooleanField;
	
	/**
	 * desktopColumns field in *TextColumns → Default → Primary*
	 *
	 * - **Field Type**: Select
	 * - **Placeholder**: *None*
	 * - **Default Value**: 3
	 * - **API ID Path**: text_columns.default.primary.desktopColumns
	 * - **Documentation**: https://prismic.io/docs/fields/select
	 */
	desktopColumns: prismic.SelectField<"2" | "3" | "4", "filled">;
	
	/**
	 * columns field in *TextColumns → Default → Primary*
	 *
	 * - **Field Type**: Group
	 * - **Placeholder**: *None*
	 * - **API ID Path**: text_columns.default.primary.columns[]
	 * - **Documentation**: https://prismic.io/docs/fields/repeatable-group
	 */
	columns: prismic.GroupField<Simplify<TextColumnsSliceDefaultPrimaryColumnsItem>>;
}

/**
 * Default variation for TextColumns Slice
 *
 * - **API ID**: `default`
 * - **Description**: An eyebrow, an optional rule, and a row of text columns
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type TextColumnsSliceDefault = prismic.SharedSliceVariation<"default", Simplify<TextColumnsSliceDefaultPrimary>, never>;

/**
 * Slice variation for *TextColumns*
 */
type TextColumnsSliceVariation = TextColumnsSliceDefault

/**
 * TextColumns Shared Slice
 *
 * - **API ID**: `text_columns`
 * - **Description**: TextColumns
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type TextColumnsSlice = prismic.SharedSlice<"text_columns", TextColumnsSliceVariation>;

/**
 * Primary content in *VideoHero → Default → Primary*
 */
export interface VideoHeroSliceDefaultPrimary {
	/**
	 * video field in *VideoHero → Default → Primary*
	 *
	 * - **Field Type**: Link to Media
	 * - **Placeholder**: *None*
	 * - **API ID Path**: video_hero.default.primary.video
	 * - **Documentation**: https://prismic.io/docs/fields/link-to-media
	 */
	video: prismic.LinkToMediaField<prismic.FieldState, never>;
	
	/**
	 * poster field in *VideoHero → Default → Primary*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: video_hero.default.primary.poster
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	poster: prismic.ImageField<never>;
	
	/**
	 * heading field in *VideoHero → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: video_hero.default.primary.heading
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	heading: prismic.KeyTextField;
	
	/**
	 * heading level field in *VideoHero → Default → Primary*
	 *
	 * - **Field Type**: Select
	 * - **Placeholder**: *None*
	 * - **Default Value**: h2
	 * - **API ID Path**: video_hero.default.primary.heading_level
	 * - **Documentation**: https://prismic.io/docs/fields/select
	 */
	heading_level: prismic.SelectField<"h1" | "h2", "filled">;
	
	/**
	 * anchor field in *VideoHero → Default → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: video_hero.default.primary.anchor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	anchor: prismic.KeyTextField;
}

/**
 * Default variation for VideoHero Slice
 *
 * - **API ID**: `default`
 * - **Description**: Muted, looping, playsinline background video with a poster; it starts on the client only when reduced motion is not requested, and has a pause button
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type VideoHeroSliceDefault = prismic.SharedSliceVariation<"default", Simplify<VideoHeroSliceDefaultPrimary>, never>;

/**
 * Primary content in *VideoHero → Photo pair → Primary*
 */
export interface VideoHeroSlicePhotoPairPrimary {
	/**
	 * image left field in *VideoHero → Photo pair → Primary*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: video_hero.photo_pair.primary.image_left
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	image_left: prismic.ImageField<never>;
	
	/**
	 * image right field in *VideoHero → Photo pair → Primary*
	 *
	 * - **Field Type**: Image
	 * - **Placeholder**: *None*
	 * - **API ID Path**: video_hero.photo_pair.primary.image_right
	 * - **Documentation**: https://prismic.io/docs/fields/image
	 */
	image_right: prismic.ImageField<never>;
	
	/**
	 * anchor field in *VideoHero → Photo pair → Primary*
	 *
	 * - **Field Type**: Text
	 * - **Placeholder**: *None*
	 * - **API ID Path**: video_hero.photo_pair.primary.anchor
	 * - **Documentation**: https://prismic.io/docs/fields/text
	 */
	anchor: prismic.KeyTextField;
}

/**
 * Photo pair variation for VideoHero Slice
 *
 * - **API ID**: `photo_pair`
 * - **Description**: Two photos side by side at desktop, stacked under 768px; both fill 90vh
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type VideoHeroSlicePhotoPair = prismic.SharedSliceVariation<"photo_pair", Simplify<VideoHeroSlicePhotoPairPrimary>, never>;

/**
 * Slice variation for *VideoHero*
 */
type VideoHeroSliceVariation = VideoHeroSliceDefault | VideoHeroSlicePhotoPair

/**
 * VideoHero Shared Slice
 *
 * - **API ID**: `video_hero`
 * - **Description**: Full-width hero band: a muted, looping video with a poster and an optional heading (default), or two photos side by side (photo_pair, the Tower's band 0)
 * - **Documentation**: https://prismic.io/docs/slices
 */
export type VideoHeroSlice = prismic.SharedSlice<"video_hero", VideoHeroSliceVariation>;

declare module "@prismicio/client" {
	interface CreateClient {
		(repositoryNameOrEndpoint: string, options?: prismic.ClientConfig): prismic.Client<AllDocumentTypes>;
	}
	
	interface CreateWriteClient {
		(repositoryNameOrEndpoint: string, options: prismic.WriteClientConfig): prismic.WriteClient<AllDocumentTypes>;
	}
	
	interface CreateMigration {
		(): prismic.Migration<AllDocumentTypes>;
	}
	
	namespace Content {
		export type {
			FormRepliesDocument,
			FormRepliesDocumentData,
			FormRepliesDocumentDataRepliesItem,
			PageDocument,
			PageDocumentData,
			PageDocumentDataSlicesSlice,
			AllDocumentTypes,
			AccordionSlice,
			AccordionSliceDefaultPrimaryItemsItem,
			AccordionSliceDefaultPrimary,
			AccordionSliceVariation,
			AccordionSliceDefault,
			AmenityGridSlice,
			AmenityGridSliceDefaultPrimaryAmenitiesItem,
			AmenityGridSliceDefaultPrimary,
			AmenityGridSliceVariation,
			AmenityGridSliceDefault,
			BuildingCardsSlice,
			BuildingCardsSliceDefaultPrimaryCardsItem,
			BuildingCardsSliceDefaultPrimary,
			BuildingCardsSliceVariation,
			BuildingCardsSliceDefault,
			BurbankMapSlice,
			BurbankMapSliceDefaultPrimaryPropertiesItem,
			BurbankMapSliceDefaultPrimary,
			BurbankMapSliceVariation,
			BurbankMapSliceDefault,
			CtaBannerSlice,
			CtaBannerSliceDefaultPrimary,
			CtaBannerSliceVariation,
			CtaBannerSliceDefault,
			FeatureSplitSlice,
			FeatureSplitSliceDefaultPrimary,
			FeatureSplitSliceVariation,
			FeatureSplitSliceDefault,
			GallerySliderSlice,
			GallerySliderSliceDefaultPrimarySlidesItem,
			GallerySliderSliceDefaultPrimary,
			GallerySliderSliceVariation,
			GallerySliderSliceDefault,
			HeroSlice,
			HeroSliceDefaultPrimary,
			HeroSliceVariation,
			HeroSliceDefault,
			IntroTextSlice,
			IntroTextSliceDefaultPrimary,
			IntroTextSliceVariation,
			IntroTextSliceDefault,
			LeadTextSlice,
			LeadTextSliceDefaultPrimary,
			LeadTextSliceVariation,
			LeadTextSliceDefault,
			LeasingFooterSlice,
			LeasingFooterSliceDefaultPrimaryContactsItem,
			LeasingFooterSliceDefaultPrimary,
			LeasingFooterSliceVariation,
			LeasingFooterSliceDefault,
			MediaRowsSlice,
			MediaRowsSliceDefaultPrimaryRowsItem,
			MediaRowsSliceDefaultPrimary,
			MediaRowsSliceVariation,
			MediaRowsSliceDefault,
			MediaTextSlice,
			MediaTextSliceImageRightPrimary,
			MediaTextSliceImageLeftPrimary,
			MediaTextSliceVariation,
			MediaTextSliceImageRight,
			MediaTextSliceImageLeft,
			PhotoBandSlice,
			PhotoBandSliceDefaultPrimary,
			PhotoBandSliceVariation,
			PhotoBandSliceDefault,
			PresentedBySlice,
			PresentedBySliceDefaultPrimaryPartnersItem,
			PresentedBySliceDefaultPrimary,
			PresentedBySliceVariation,
			PresentedBySliceDefault,
			PropertyWithinSlice,
			PropertyWithinSliceDefaultPrimaryPartnersItem,
			PropertyWithinSliceDefaultPrimary,
			PropertyWithinSliceVariation,
			PropertyWithinSliceDefault,
			QuoteBandSlice,
			QuoteBandSliceDefaultPrimary,
			QuoteBandSliceVariation,
			QuoteBandSliceDefault,
			RichTextSlice,
			RichTextSliceDefaultPrimary,
			RichTextSliceVariation,
			RichTextSliceDefault,
			SectionGridSlice,
			SectionGridSliceDefaultPrimary,
			SectionGridSliceDefaultItem,
			SectionGridSliceVariation,
			SectionGridSliceDefault,
			SectionTitleSlice,
			SectionTitleSliceDefaultPrimary,
			SectionTitleSliceVariation,
			SectionTitleSliceDefault,
			StackingPlanSlice,
			StackingPlanSliceDefaultPrimaryFloorsItem,
			StackingPlanSliceDefaultPrimary,
			StackingPlanSliceVariation,
			StackingPlanSliceDefault,
			StatsSlice,
			StatsSliceDefaultPrimaryRowsItem,
			StatsSliceDefaultPrimaryFiguresItem,
			StatsSliceDefaultPrimary,
			StatsSliceVariation,
			StatsSliceDefault,
			TestimonialSlice,
			TestimonialSliceDefaultPrimary,
			TestimonialSliceVariation,
			TestimonialSliceDefault,
			TextColumnsSlice,
			TextColumnsSliceDefaultPrimaryColumnsItem,
			TextColumnsSliceDefaultPrimary,
			TextColumnsSliceVariation,
			TextColumnsSliceDefault,
			VideoHeroSlice,
			VideoHeroSliceDefaultPrimary,
			VideoHeroSlicePhotoPairPrimary,
			VideoHeroSliceVariation,
			VideoHeroSliceDefault,
			VideoHeroSlicePhotoPair
		}
	}
}
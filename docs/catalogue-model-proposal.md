# Six-catalogue model

The former membership proposal has been superseded by the self-contained
`data/names/catalogues.json`. The six arrays are the runtime source for
discovery, search, details and the wheel. The 800 legacy records remain
unchanged as a backup and do not determine catalogue gender or content.

An entry has its own ID, spelling, gender, localized meaning, origin and
description, sources, and optional editorial categories. The pair
`(tradition, id)` identifies an entry. Traditional use must be independently
supported for every catalogue; the model does not link translated name
families. The interface-language selector remains separate.

Favorites and exclusions use `tradition--id` keys. Entries migrated from the
previous catalogue carry `legacyOwner` so existing unscoped keys can be
assigned to their original entry. Unrecognized old keys are preserved.

The site generates a scoped detail page for each live entry. Existing neutral
legacy shells remain noindex and are not regenerated. Stale scoped pages are
not deleted automatically; the validator reports them for review.

The current collection is small. Non-English etymologies are origin
summaries, rather than full translations of the English explanations;
additional sourced entries and fuller localized content remain necessary.

# Name content audit: inventory and progress

This is a structural inventory, not an individual linguistic review. The
accompanying [per-name inventory](name-audit-inventory.csv) lists every current
record and its missing fields. Its review status does not mean that a name is
incorrect or unsuitable.

## Database baseline

The following figures describe the initial inventory snapshot. The progress
tracker below supersedes its statements about review having not yet begun.

- 800 records, 800 unique IDs and 800 accent-normalized unique names.
- Verified keep decisions: not yet determined.
- Verified removal decisions: not yet determined.
- Records requiring individual review: 800. Existing references have not yet
  been checked against every claim and traditional usage has not been assessed.
- 532 records have an existing origin code matching one of the six selected
  traditions; 268 do not. These numbers are not suitability decisions: origin,
  traditional usage and the existing labels are not interchangeable.

## Information gaps

The following counts are record-level field-presence checks, not assessments
of accuracy. Optional missing information is not necessarily a defect.

| Information | Records without it |
| --- | ---: |
| Meaning | 296 |
| Description | 686 |
| Etymology | 680 |
| Pronunciation | 381 |
| Individual source mapping | 328 |
| Explicit, separately recorded traditional languages of use | 800 |
| Explicit variants field | 800 |

727 records lack at least one of meaning, description, etymology or
pronunciation; their generated detail pages therefore have less information in
at least one of those categories. This does not imply that all 727 need text
added: unsupported fields should remain omitted. Conversely, populated fields
have not yet been verified for correctness.

## Historical baseline findings and review requirements

The following describes the initial inspection, before the membership-based
catalogue and detail-page work. It is retained for audit context.

- Catalogue filters, country pages and related-name ranking use the existing
  `origin` field as both origin and language/tradition. A separate, sourced
  traditional-usage classification is needed before they can reliably follow
  the six-tradition scope.
- Detail pages do not currently expose the individual references recorded in
  the source mapping. An individual URL alone does not establish that it
  supports every claim on a page.
- There are four dedicated country pages; English and Ukrainian have no
  equivalent dedicated page.
- Seasonal touches now include seasonal and selected holiday accents, with a
  saved toggle.
- Questionable meanings, incorrect origin classifications, accepted variants,
  gender and pronunciations remain **unassessed**, not confirmed correct.

## Illustrative source checks

- **Amelia:** [Behind the Name](https://www.behindthename.com/name/amelia)
  documents the spelling's English, Spanish and Italian usage and its
  18th-century English history. Its inclusion has evidence for the selected
  scope, but a full review of every stored claim is still outstanding. Its
  current `german` and `english` origin codes should not be treated as a
  complete list of traditions of use.
- **Astrid:** [Behind the Name](https://www.behindthename.com/name/astrid)
  lists German, French and English usage, in addition to Scandinavian usage.
  The current record has only Norse and Swedish origin codes. Removing it
  solely because neither code is in the six-tradition list would therefore be
  unjustified; traditional establishment still needs individual assessment.

## Source review: initial sample

These are initial checks, not complete verification of every stored claim or
approval to publish these entries in the new catalogues.

| Name | Evidence and outstanding review |
| --- | --- |
| William | [Behind the Name](https://www.behindthename.com/name/william) documents centuries of English usage and the Germanic elements "will" and "helmet". The existing record's English usage and meaning have support; its other claims still need review. |
| Wolfgang | [Behind the Name](https://www.behindthename.com/name/wolfgang) identifies German usage, masculine gender and the Old German elements "wolf" and "path". Its existing `german` classification and displayed meaning have support. |
| Charlotte | [Behind the Name](https://www.behindthename.com/name/charlotte) describes French origin and longstanding French and English usage. This supports independently assessing the same spelling for those two catalogues, not creating equivalent-name links. |
| Leonardo | [Behind the Name](https://www.behindthename.com/name/leonardo) documents the Italian spelling and historical Italian bearers. Its [Leonard entry](https://www.behindthename.com/name/leonard) supports "brave lion". The Italian record's meaning and usage have support; Spanish usage needs separate historical assessment. |
| Santiago | **Meaning corrected:** the previous record said "Supplanter", but [Behind the Name](https://www.behindthename.com/name/santiago) gives the direct meaning as "Saint James", from Spanish *santo* and *Yago*. The correction and individual source were added. Any deeper root meaning must be distinguished from the name's direct meaning. Spanish usage has source support; other claims remain under review. |
| Amelia | **Meaning and etymology require review:** the record states Germanic *amal* means "work". [Behind the Name's Amelia entry](https://www.behindthename.com/name/amelia) identifies it as a variant of Amalia, while its [Amalia entry](https://www.behindthename.com/name/amalia) explains *amal* as "unceasing, vigorous, brave", or as referring to the Amali dynasty. Resolve the discrepancy with additional authoritative sources before changing or presenting either account as certain. |
| Ivan | [Behind the Name](https://www.behindthename.com/name/ivan) lists Ukrainian usage and gives the Ukrainian spelling as Іван. The existing display name is the Latin transliteration `Ivan`; the appropriate spelling and individual traditional-use evidence need review before publication in a Ukrainian catalogue. |
| Tamara | [Behind the Name](https://www.behindthename.com/name/tamara) lists Ukrainian usage and the Ukrainian spelling Тамара. The existing record uses the Latin transliteration `Tamara`; traditional establishment and display spelling require further assessment. |
| Valeria | [Behind the Name](https://www.behindthename.com/name/valeria) lists Ukrainian usage and the Ukrainian spelling Валерія. The existing record uses `Valeria`; traditional establishment and display spelling require further assessment. |

The Ukrainian spelling examples highlight a data-model issue: a single
global display name and one English-oriented pronunciation are insufficient
when catalogue-specific native spellings or pronunciations differ. No
equivalence relationship between different names should be inferred.

No names have been removed or reclassified as a result of this initial
inventory. Each proposed keep, removal or correction requires traceable
individual evidence; ambiguous cases should remain flagged for review.

## Batch progress tracker

The records counted below are in the original database order. A batch review
is preliminary research, not a fully verified publication decision. The
reports explain source limitations, uncertainties and non-exclusive
tradition counts; a missing supported membership is not proof of exclusion.

| Batch | Records | Report | Provisional keep | Manual review | Recommended exclusions |
| --- | --- | --- | ---: | ---: | ---: |
| 1 | 1–50 | [Batch 1](name-batch-001-050.md) | 14 | 36 | 0 |
| 2 | 51–100 | [Batch 2](name-batch-051-100.md) | 18 | 32 | 0 |
| 3 | 101–150 | [Batch 3](name-batch-101-150.md) | 18 | 32 | 0 |
| 4 | 151–200 | [Batch 4](name-batch-151-200.md) | 19 | 31 | 0 |
| 5 (partial) | 201–210 | [Batch 5, first ten](name-batch-201-210.md) | 0 | 10 | 0 |
| 5 (partial) | 211–220 | [Batch 5, next ten](name-batch-211-220.md) | 4 | 6 | 0 |
| Future | 221–800 | Awaiting review | — | — | — |

- **Progress:** 220 of 800 records received a preliminary batch review;
  580 await batch review. Selected-tradition review confirmed 29
  distinct records for at least one membership (not every legacy field or
  potential other tradition). The other 771 records remain unresolved.
- **Combined preliminary decisions:** 73 keep, 147 manual review, 0
  exclusions. These decisions do not alter production data.
- **Combined provisional membership evidence:** French 26, English 47,
  German 19, Italian 15, Spanish 14, Ukrainian 0. Memberships overlap and
  include some records whose overall decision is review. These are evidence
  counts from the preliminary batch reports, not verified catalogue sizes.
- **Production impact of these batches:** the batch reports themselves did
  not remove, replace or reclassify name records. A later provisional wheel
  rollout uses a separate sourced membership file; it does not mean that
  the entire database has been verified.

## Confirmed published memberships

Confirmation is limited to the displayed spelling, traditional usage,
gender, meaning (including explicitly unknown meanings) and etymology in
the specified tradition. It does not assert that every other claim in the
original record or every possible tradition has been verified. Source links
are stored on each membership. In addition to the name reference and root
reference where needed, historical-use evidence includes French historical
usage (Alice and Louis), medieval French records (Quentin), English historical
usage (Emma, Grace, William and Henry), German historical sources (Frieda,
Johanna, Emil and Anton), the 1427 Florence census (Chiara, Leonardo,
Francesco, Alessandro, Lorenzo, Tommaso, Riccardo and Simone), Treccani's Florentine records (Bianca), a
Spanish passenger sample (Lucía, Miguel, Marcos, Manuel, Gonzalo, Santiago
and Diego; accents and some names may have been normalized), and
the Encyclopedia of Modern Ukraine's discussion of regional name forms
(Ганна and Іван).

| Tradition | Girls | Boys |
| --- | --- | --- |
| French | Alice | Louis, Quentin |
| English | Emma, Grace | William, Henry |
| German | Frieda, Johanna | Emil, Anton |
| Italian | Chiara, Bianca | Leonardo, Francesco, Alessandro, Lorenzo, Tommaso, Riccardo, Simone |
| Spanish | Lucía | Miguel, Marcos, Manuel, Gonzalo, Santiago, Diego |
| Ukrainian | Ганна | Іван |

No record has been rejected. Other provisional memberships remain stored
but are not displayed in the public catalogue while they await review.

# Macro confidence acceptance

Confidence estimates and overall A/B/C setup grades require all seven official API Actual fields: Core CPI m/m and y/y, CPI m/m and y/y, Core PPI m/m, PPI m/m and EIA commercial crude inventory change. Each CPI family must have a shared observation month; both PPI fields must share a month. CPI, PPI and weekly oil do not have to share a period.

Partial or conflicting coverage displays Insufficient Macro Data. Available values and coverage remain visible. Manual overrides are unverified and cannot unlock confidence or an overall grade. Manual Forecast estimates do not change verification of Actuals. Genuine zero is valid; missing inputs remain blank. Independent D1 explanations and position sizing remain available.

Retained stale releases remain visibly flagged and retain their verified status; seven complete aligned stale records may still produce a historical model result with the stale warning. This is not a freshness guarantee or new release. API failures retain the last verified snapshot.

All acceptance fixtures are synthetic and served only by localhost tests. No production snapshot, activation setting, Pages setting or provider credential is changed.

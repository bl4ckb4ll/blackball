# Large-employer opportunity map

[Five-employer organization-demand expansion (2026-11-30)](five-employer-maps/2026-11-30/) — Bank of America, IBM, GM, Ford and Uber, with dated seeds and Sun/Earth/Moon assignments.

This directory generalizes the employer work beyond the initial `FAANG/` seed.

The unit is not a job title. The target relation is:

```text
employer
→ business / practice / service line / operating unit
→ team or department
→ hiring or budget authority where public evidence exists
→ work the unit buys
→ current entry gate
→ evidence date and source
```

Different employers expose different public structures:

- technology companies often expose teams and product organizations;
- consultancies expose practices, industries, capabilities, and integrated internal teams;
- banks expose lines of business plus cross-enterprise functions such as technology, operations, risk, finance, and controls;
- manufacturers expose business segments, plants, engineering/manufacturing functions, supply chain, service, and corporate functions;
- facilities/real-estate firms expose client service lines and account organizations rather than a simple product hierarchy;
- media companies may expose consumer brands separately from shared parent-company technology, production and corporate functions;
- game companies may expose publishers, platform groups, studios and technical subsidiaries as separate hiring markets.

Do not normalize those differences away.

## Current seed set

The initial technology cases remain under `../FAANG/` and are now treated as one subset of a larger employer universe. Apple is also indexed here and its team map has been expanded.

Current mapped/seeded employers include:

- Amazon, Anthropic, Meta, Uber, Apple and the other `FAANG/` technology cases;
- IBM;
- Booz Allen Hamilton, McKinsey & Company and Bain & Company;
- JPMorganChase, Capital One and Wells Fargo;
- Stryker and Cummins;
- Walmart corporate;
- CBRE and JLL;
- Daifuku Services America / the ELS recruiting surface;
- Disney and ESPN;
- Nintendo of America;
- Nickelodeon;
- Georgia-Pacific;
- [DTE, Indiana Michigan Power and the crews they bring in for nuclear outages](../education/dream-jobs/nuclear-plant-work.md) · [People and work by site](../education/dream-jobs/nuclear-plant-work.tsv)
- [Quantum Signal AI, Watson Engineering and Heat Treat Equipment](industrial/washtenaw-fabrication-and-welding.md) in Southeast Michigan.

See `catalog.tsv` for the cross-employer index and `entry-gates.tsv` for current explicit access routes.

## Household-name coverage

Brand familiarity is useful as a coverage heuristic, not as evidence that the employer is desirable or accessible. Household names often contain labor markets that are invisible from the consumer product: factories, reliability, maintenance, finance, distribution, facilities, broadcast operations, localization, licensing, data systems and supply chain.

The coverage queue now explicitly tracks media/entertainment, games, consumer manufacturing and household technology so the directory does not drift back toward only software companies.

## Research order

For each employer:

1. identify the public organizational surface;
2. distinguish formal business units from recruiting categories;
3. attach current requisitions to the narrowest supported node;
4. identify explicit early-career, apprenticeship, technician, rotational, or other entry gates;
5. identify named hiring/budget authority only when direct evidence supports it;
6. record the worker's cost before feedback: degree requirement, relocation, unpaid time, full-time program, travel, licensing, clearance, etc.;
7. repeat the snapshot so stale advice becomes visible.

The catalog is successful when it turns "large prestigious employer" into inspectable, dated institutional structure.

## Shift hours and childcare

Include this section when adding or revising any company or job profile. For each job, attach the required report time, end time and days to the specific worksite, role and dated posting or schedule. Keep the range of possible start times, shift choices, rotations and mandatory overtime where documented. A label such as “first shift” or a store's opening hours leaves the worker's report time unknown.

- Check public-school before- and after-care and nearby daycare, including early and overnight care where available. Record earliest drop-off, latest pickup, days, ages, school eligibility, whether a place is available and how children in off-site care get to and from school. Name the area searched and the date.
- For each shift, subtract 90 minutes from the required report time and compare the result with the earliest eligible drop-off. Record the actual minutes between drop-off and clock-in and whether the provider meets the test. Mark gaps in the evidence as unknown.
- Record commute minutes from childcare drop-off to the required reporting point and from shift end to pickup. Use the actual provider and worksite, day and time, and report each travel mode checked. Include handoff, walking, parking or locking a bike, and any transit waits or transfers. Subtract these minutes from the time available on each leg and report the minutes left or the shortfall. Keep the 90-minute result visible alongside those margins. Record first and last transit service, known winter cycling conditions and any dependence on a car or another adult. Mark unresolved trip durations as unknown. For a household scenario with a specified origin, include the home-to-care leg and the required departure time.

Company profiles summarize the evidence by worksite and role. Occupational profiles summarize the postings checked across employers and locations. Show how many schedules are unknown and link to the evidence for each documented shift.

See the [Ann Arbor robotics teleoperator profile](michigan-trades/ann-arbor-robotics-teleoperator.md) and [Blackball issue #222](https://github.com/bl4ckb4ll/blackball/issues/222).

## Agent-systems and coding-agent organizations

A thematic cross-employer map now tracks the organizational layers around coding agents and increasingly autonomous software work:

- [agent-systems/](agent-systems/) — OpenAI/Anthropic-adjacent comparison covering agent harnesses, sandboxing/execution, durable orchestration/state, evals, developer productivity/CI, reliability/observability, security/permissions and research infrastructure.

The map currently includes Anthropic, Cursor, Replit and Cognition, with the detailed OpenAI case under [../FAANG/openai/](../FAANG/openai/).

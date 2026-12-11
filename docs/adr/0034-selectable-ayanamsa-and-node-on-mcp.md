# ADR 0034: Lahiri and the mean node stay the defaults, selectable on MCP

Status: Accepted

## Context

CLAUDE.md fixes the conventions: the Lahiri (Chitrapaksha) ayanamsa and the mean node (the Python reference engine also offers `--true-node`). PR #5 added `ayanamsa` (`lahiri`, `raman`, `krishnamurti`, `yukteshwar`) and `node` (`mean`, `true`) arguments to the MCP chart tools, with Lahiri and the mean node as defaults. Its review asked for that change to be recorded as a deliberate decision.

## Decision

- Lahiri and the mean node stay the defaults everywhere. A call that does not ask for another choice gets exactly the chart it got before.
- On the MCP server only, a caller may choose another ayanamsa or the true node, because MCP users ask for it in conversation.
- A reply computed with another choice names it and says: "Jyotir's readings are verified on Lahiri, mean-node charts." The note goes in every tool's text and in the reasoning trace, from the chart's provenance. The classical texts specify no ayanamsa, so the note says what Jyotir has checked, not what the texts prescribe.
- Readings keep running on a non-Lahiri chart rather than being refused: the rules work on signs, houses and nakshatras and apply the same way on any sidereal zodiac, and KP and Raman users run Parashari rules on their own ayanamsa.
- `match_charts` uses one ayanamsa and one node for both partners and refuses a call that asks for two different ones, since Moon nakshatras from two conventions are not comparable.
- The website is unchanged. Each option doubles what has to be tested and changes what a share link means, and website visitors mostly cannot make the choice. If people ask, the true node comes first, as an advanced setting encoded in the share link and shown on the chart; the Python reference engine's `--true-node` gives an independent check. Ayanamsa stays off the website until there is real demand: there are few published non-Lahiri charts to test against, and a choice invites switching until the wanted result appears.

## Consequences

- The defaults are unchanged, so the fixed conventions in CLAUDE.md still describe every default chart. The engine records the ayanamsa and node used in provenance.
- Non-default MCP output is not covered by the review snapshots, which are Lahiri, mean-node charts; the MCP tests check the shift against Lahiri.
- Other ayanamsas that need star files are not offered, because the engine uses the built-in Moshier ephemeris.

# Profile generators

Node.js sources for the three SVGs in `assets/`:

- `banner.svg`: procedural spiral galaxy, star field, companion galaxy, and meteors.
- `stats.svg`: contributions since `startYear`, current streak, stars, active repositories, and a contribution calendar.
- `contributions.svg`: a snake crossing a 53 by 7 contribution grid.

No runtime dependencies. Requires Node 20 or newer and uses the built-in `fetch`.

## Usage

Run from the repository root:

```sh
node tools/generate.mjs                # all three assets
node tools/generate.mjs banner         # banner only
node tools/generate.mjs stats          # statistics panel
node tools/generate.mjs snake          # decorative snake
node tools/generate.mjs snake --data   # snake with real contribution levels
```

Flags:

- `--out <dir>`: output directory. Defaults to `assets/`.
- `--config <file>`: config path. Defaults to `tools/config.json`.
- `--seed <number>`: override the visual seed for the banner and decorative snake.

`stats` and `snake --data` fetch public GitHub data and do not need a token. If `GITHUB_TOKEN` or `GH_TOKEN` is set, it is used for the repository API to avoid anonymous rate limits.

## Configuration

`tools/config.json` is the single source for:

- `username`, `startYear`, `utcOffsetMinutes`: profile and date window.
- `seed`: deterministic layout for all three assets.
- `colors`: Nocturne Crimson palette and heat scale.
- `banner`: canvas, galaxy, companion, star, and meteor parameters.
- `stats`: panel dimensions, heat grid cell size, and gap.
- `snake`: canvas, grid dimensions, cell size, gap, and cycle duration.

To reuse the package, fork the repository, change `username`, adjust `startYear` and `utcOffsetMinutes`, then run the generator. Keep `assets/*.svg` if you want the same profile layout, or point the README at your own paths.

## Data

Contribution days come from the public GitHub profile calendar at `github.com/users/<username>/contributions`, the same data shown on the profile. Counts include private contributions when that profile setting is enabled. No third-party API is involved. Repository stars and active repository counts come from the GitHub REST API.

Panel definitions:

- Contributions: sum of daily contributions from `startYear` through today.
- Current streak: consecutive days with at least one contribution. Today is skipped while it is still empty.
- Stars: stars across owned, non-fork repositories.
- Active repositories: owned, non-fork, non-archived repositories.

The heat grid covers the same range. The snake's `--data` mode uses the last 53 weeks.

## Animation

The banner uses CSS for star twinkle, meteors, and galaxy rotation, and respects `prefers-reduced-motion`. The snake uses SMIL for the body, head, and per-cell dimming. The statistics panel is static. Banner and snake output is deterministic for a given config and seed.

## Workflow

`.github/workflows/stats.yml` runs every day at 17:00 UTC (00:00 WIB), regenerates `assets/stats.svg`, bumps its README cache key, and commits the result to `main`. The banner and snake are regenerated manually when their source or design changes. Bump their `?v=` cache keys in `README.md` after regenerating.

## License

MIT. See `../LICENSE`.

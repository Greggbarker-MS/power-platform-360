# Scripts

## Refresh data

Run either command:

- `npm run refresh`
- `pwsh scripts/refresh-data.ps1`

The refresh script checks for `pac advisor ask` first, falls back to `pac goviq ask`, runs the nine tenant queries, and writes the combined result to `public/report-data.json`.

## Deploy

Run either command:

- `npm run deploy`
- `pwsh scripts/deploy.ps1`

The deploy script refreshes the data, builds the app, runs `npx ms app deploy`, and prints the Play URL when deployment succeeds.

## Future

Later, this app will move from build-time refresh to an Azure Function endpoint so data can refresh at runtime.

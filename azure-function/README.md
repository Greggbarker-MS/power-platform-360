# Power Platform 360 — Azure Function

HTTP API that fetches Power Platform tenant data using the caller's delegated token.

## Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/refreshData` | Fetches environments, apps, flows from BAP Admin APIs and returns aggregated dashboard JSON |
| POST | `/api/goviq/ask` | (Future) Proxy to GovIQ/Advisor REST API |

## Authentication

Pass the user's Bearer token in the `Authorization` header. The function uses this token to call Power Platform Admin APIs on behalf of the user.

```
Authorization: Bearer eyJ0eXAi...
```

The user must have Power Platform admin permissions (Global Admin, Power Platform Admin, or Dynamics 365 Admin role).

## Local Development

```bash
cd azure-function
npm install
npm run build
npm start
```

Requires [Azure Functions Core Tools](https://learn.microsoft.com/azure/azure-functions/functions-run-local) v4+.

## Deployment

```bash
# Create resources (one-time)
az group create --name rg-pp360-demo --location eastus
az storage account create --name pp360storage --resource-group rg-pp360-demo --sku Standard_LRS
az functionapp create --name pp360-refresh-func --resource-group rg-pp360-demo \
  --storage-account pp360storage --runtime node --runtime-version 22 \
  --functions-version 4 --os-type Linux

# Deploy
npm run deploy
```

## CORS

The function returns `Access-Control-Allow-Origin: *` for local development. Configure proper CORS in the Azure portal for production.

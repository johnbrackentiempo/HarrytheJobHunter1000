# EU Jobs Dashboard

A CV-matched Brussels EU jobs dashboard with separate modes for John and Marco.

## Run Locally

```bash
npm install
npm start
```

Then open:

```text
http://localhost:4173
```

## Deploy On Render

1. Create a new GitHub repository.
2. Upload this whole folder to the repository, including:
   - `public/`
   - `application-kit/`
   - `server.js`
   - `package.json`
   - `render.yaml`
3. In Render, choose **New +** then **Blueprint**.
4. Connect the GitHub repository.
5. Render will read `render.yaml` and create the web service.
6. After deployment, open the Render URL.

## Daily Auto-Updates

The repository includes a GitHub Actions workflow:

```text
.github/workflows/daily-refresh.yml
```

It runs every weekday at 06:30 UTC, refreshes `public/jobs-snapshot.js`, commits the update, and relies on Render auto-deploy to publish the new snapshot.

To make this work:

1. Push the project to GitHub.
2. In GitHub, open **Settings > Actions > General**.
3. Under **Workflow permissions**, choose **Read and write permissions**.
4. In Render, keep **Auto-Deploy** enabled for the service.
5. Optional: add a GitHub repository secret named `RENDER_DEPLOY_HOOK_URL` using Render's deploy hook URL. This forces a Render deploy after each refresh.

You can also run the updater manually in GitHub under **Actions > Daily jobs refresh > Run workflow**.

## Notes

- The dashboard works online at the root URL.
- Application-kit documents are served under `/application-kit/...`.
- The embedded job snapshot is in `public/jobs-snapshot.js`.
- The server also exposes `/api/jobs` for the older live scanner route.
- Daily source coverage is documented in `application-kit/scan-channel-registry.md`.

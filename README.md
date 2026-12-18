# Stormfall Chat — Cloudinary 1-Hour Cleanup

Automatically deletes images and videos uploaded to Cloudinary in the `stormfall_chat` folder once they are older than 1 hour.

## Setup

1. **Set the folder in Cloudinary**
   - Go to **Settings → Upload → Upload presets** and edit **`Main Set`**.
   - Set **Folder** to `stormfall_chat` and save.

2. **Rotate your API secret**
   - Go to **Settings → API Keys** and regenerate your API secret if it was ever shared.

3. **Add GitHub Repository Secrets**
   - In this repo, go to **Settings → Secrets and variables → Actions → New repository secret**.
   - Add:
     - `CLOUDINARY_CLOUD_NAME` — `ewued3p7`
     - `CLOUDINARY_API_KEY` — your API key
     - `CLOUDINARY_API_SECRET` — your API secret

4. **Test it**
   - Go to the **Actions** tab, select **Cloudinary 1-Hour Cleanup**, and click **Run workflow**.
   - After that, GitHub Actions runs it automatically every hour at `:00` UTC.

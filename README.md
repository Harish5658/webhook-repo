# GitHub Webhook Receiver UI

This application automatically captures `"Push"`, `"Pull Request"`, and `"Merge"` actions from a GitHub repository via Webhooks, stores them in MongoDB, and presents them in a minimal, beautiful UI that polls every 15 seconds.

## Stack
- Backend: Flask, Python 3
- Database: MongoDB
- Frontend: HTML/CSS/Vanilla JS with Moment.js

## 1. Setup

### Pre-requisites
- Python 3.8+
- MongoDB instance running locally (port 27017) or a remote URI.
- `ngrok` (to expose your localhost to GitHub webhooks)

### Installation
1. Clone the repository and cd into `webhook-repo`.
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Start the Flask application:
   ```bash
   python app.py
   ```
4. Expose the port using ngrok (in another terminal):
   ```bash
   ngrok http 5000
   ```

## 2. GitHub Configuration (`action-repo`)

1. Go to your `action-repo` on GitHub -> **Settings** -> **Webhooks** -> **Add Webhook**.
2. **Payload URL**: Use your ngrok URL + `/webhook` (e.g., `https://fe12-xxxxx.ngrok.io/webhook`).
3. **Content type**: `application/json` (CRITICAL)
4. Select "Let me select individual events." and pick **Pushes** and **Pull requests**.
5. Save the webhook.

## 3. View the Result
Open your browser to `http://localhost:5000/`. You will see the event stream auto-update as you perform push and PR actions on the repository!

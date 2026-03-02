from flask import Flask, request, jsonify, render_template
from pymongo import MongoClient
import os
import urllib.parse
from dateutil import parser
from datetime import datetime, timezone

app = Flask(__name__)

# Connect to MongoDB
from urllib.parse import quote_plus
username = quote_plus('gurralaharish')
password = quote_plus('Harish@5658')

cluster_url = os.getenv("MONGO_URI", f"mongodb+srv://{username}:{password}@cluster0.5xxzcyt.mongodb.net/?appName=Cluster0")
client = MongoClient(cluster_url)
db = client['github_webhooks']
collection = db['events']

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/events', methods=['GET'])
def get_events():
    # Fetch events, sort by _id descending to get the newest first
    events = list(collection.find({}, {'_id': 0}).sort('_id', -1).limit(50))
    return jsonify(events)

@app.route('/webhook', methods=['POST'])
def webhook():
    event_type = request.headers.get('X-GitHub-Event')
    payload = request.json
    
    if event_type == 'push':
        handle_push(payload)
    elif event_type == 'pull_request':
        handle_pull_request(payload)
        
    return jsonify({"status": "received"}), 200

def get_current_iso_time():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

def handle_push(payload):
    author = payload.get('pusher', {}).get('name')
    if not author:
        author = payload.get('sender', {}).get('login')
        
    ref = payload.get('ref', '')
    to_branch = ref.split('/')[-1] if ref else ''
    request_id = payload.get('after', '')
    
    # Push events often have a head_commit timestamp
    head_commit = payload.get('head_commit', {})
    timestamp = head_commit.get('timestamp') if head_commit else get_current_iso_time()
    
    document = {
        "request_id": str(request_id),
        "author": author,
        "action": "PUSH",
        "from_branch": "",
        "to_branch": to_branch,
        "timestamp": timestamp
    }
    collection.insert_one(document)

def handle_pull_request(payload):
    action = payload.get('action')
    pr = payload.get('pull_request', {})
    
    request_id = str(pr.get('id', ''))
    
    # Author from the sender of PR event
    author = payload.get('sender', {}).get('login', 'Unknown')
    from_branch = pr.get('head', {}).get('ref', '')
    to_branch = pr.get('base', {}).get('ref', '')
    
    if action in ['opened', 'reopened']:
        document = {
            "request_id": request_id,
            "author": author,
            "action": "PULL_REQUEST",
            "from_branch": from_branch,
            "to_branch": to_branch,
            "timestamp": pr.get('created_at', get_current_iso_time())
        }
        collection.insert_one(document)
        
    elif action == 'closed' and pr.get('merged') == True:
        # If merged, it's a MERGE event
        document = {
            "request_id": request_id,
            "author": author, # the person who merged it
            "action": "MERGE",
            "from_branch": from_branch,
            "to_branch": to_branch,
            "timestamp": pr.get('merged_at', get_current_iso_time())
        }
        collection.insert_one(document)

if __name__ == '__main__':
    app.run(debug=True, port=5000)

const REFRESH_INTERVAL = 15000; // 15 seconds
let lastEventsStr = '';

const icons = {
    PUSH: `<svg aria-hidden="true" height="16" viewBox="0 0 16 16" version="1.1" width="16" data-view-component="true" class="octicon octicon-repo-push"><path fill="currentColor" d="M1 2.5A2.5 2.5 0 013.5 0h8.75a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0V1.5h-8a1 1 0 00-1 1v6.708A2.492 2.492 0 013.5 9h3.25a.75.75 0 010 1.5H3.5a1 1 0 100 2h5.75a.75.75 0 010 1.5H3.5A2.5 2.5 0 011 11.5v-9zm13.23 7.79a.75.75 0 001.06-1.06l-2.5-2.5a.75.75 0 00-1.06 0l-2.5 2.5a.75.75 0 101.06 1.06l1.22-1.22v6.68a.75.75 0 001.5 0v-6.68l1.22 1.22z"></path></svg>`,
    PULL_REQUEST: `<svg aria-hidden="true" height="16" viewBox="0 0 16 16" version="1.1" width="16" data-view-component="true" class="octicon octicon-git-pull-request"><path fill="currentColor" d="M7.177 3.073L9.573.677A.25.25 0 0110 .854v4.792a.25.25 0 01-.427.177L7.177 3.427a.25.25 0 010-.354zM3.75 2.5a.75.75 0 100 1.5.75.75 0 000-1.5zm-2.25.75a2.25 2.25 0 113.598 1.807l3.961 3.961A3.75 3.75 0 0110 9.25v-1.5a.75.75 0 011.5 0v1.5a5.25 5.25 0 00-1.54 3.712l-.088-.046a.25.25 0 00-.266.425l1.205.753a.25.25 0 00.266 0l1.205-.753a.25.25 0 00-.266-.425l-.088.046A3.75 3.75 0 018.882 11.5l-3.96-3.961a2.25 2.25 0 11-3.422-4.289zM2.25 12.25a.75.75 0 101.5 0 .75.75 0 00-1.5 0zM12.25 12.25a.75.75 0 101.5 0 .75.75 0 00-1.5 0z"></path></svg>`,
    MERGE: `<svg aria-hidden="true" height="16" viewBox="0 0 16 16" version="1.1" width="16" data-view-component="true" class="octicon octicon-git-merge"><path fill="currentColor" d="M5.029 2.217a2.25 2.25 0 11-2.058 0 2.25 2.25 0 012.058 0zm-.779 1.033a.75.75 0 10-1.5 0 .75.75 0 001.5 0zM5.029 11.783a2.25 2.25 0 11-2.058 0 2.25 2.25 0 012.058 0zm-.779 1.033a.75.75 0 10-1.5 0 .75.75 0 001.5 0zM3.5 5v5a.75.75 0 01-1.5 0V5a.75.75 0 011.5 0zm10.72 4.783a2.25 2.25 0 11-2.058 0 2.25 2.25 0 012.058 0zm-.779 1.033a.75.75 0 10-1.5 0 .75.75 0 001.5 0zm-5.691-8.599a.75.75 0 111.06 1.06l-1.42 1.42h4.51c.69 0 1.25.56 1.25 1.25v2.336a.75.75 0 11-1.5 0V7.17a.25.25 0 00-.25-.25h-4.51l1.42 1.42a.75.75 0 11-1.06 1.06l-2.7-2.7a.75.75 0 010-1.06l2.7-2.7z"></path></svg>`
};

function formatActionText(event) {
    // Requires formatted strings based on the prompt

    // Convert timestamp
    // Format: "1st April 2021 - 9:30 PM UTC"
    const time = moment(event.timestamp).utc().format("Do MMMM YYYY - h:mm A [UTC]");

    if (event.action === "PUSH") {
        return `<strong>${event.author}</strong> pushed to <span class="event-branch">"${event.to_branch}"</span> on ${time}`;
    } else if (event.action === "PULL_REQUEST") {
        return `<strong>${event.author}</strong> submitted a pull request from <span class="event-branch">"${event.from_branch}"</span> to <span class="event-branch">"${event.to_branch}"</span> on ${time}`;
    } else if (event.action === "MERGE") {
        return `<strong>${event.author}</strong> merged branch <span class="event-branch">"${event.from_branch}"</span> to <span class="event-branch">"${event.to_branch}"</span> on ${time}`;
    }
    return 'Unknown Event';
}

function renderEvents(events) {
    const container = document.getElementById('events-container');
    const template = document.getElementById('event-card-template');

    if (!events || events.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                No events found. Waiting for GitHub webhooks...
            </div>
        `;
        return;
    }

    container.innerHTML = ''; // Clear container

    events.forEach((event, index) => {
        const clone = template.content.cloneNode(true);
        const card = clone.querySelector('.event-card');

        // Setup classes
        card.classList.add(`type-${event.action.toLowerCase()}`);

        // Add staggered animation delay
        card.style.animationDelay = `${index * 0.05}s`;

        // Inject icon
        const iconContainer = clone.querySelector('.event-icon');
        iconContainer.innerHTML = icons[event.action] || '';

        // Inject text
        const textContainer = clone.querySelector('.event-text');
        textContainer.innerHTML = formatActionText(event);

        // Inject meta
        const timeDiff = clone.querySelector('.event-time');
        timeDiff.textContent = moment(event.timestamp).fromNow();

        const idBadge = clone.querySelector('.event-id');
        idBadge.textContent = event.request_id.substring(0, 7); // Shorten commit/PR ID if needed

        container.appendChild(clone);
    });
}

function fetchEvents() {
    fetch('/api/events')
        .then(response => {
            if (!response.ok) throw new Error('Network response was not ok');
            return response.json();
        })
        .then(events => {
            const currentStr = JSON.stringify(events);
            // Only re-render if events changed to prevent DOM flicker
            if (currentStr !== lastEventsStr) {
                renderEvents(events);
                lastEventsStr = currentStr;
            }
        })
        .catch(error => {
            console.error('Error fetching events:', error);
            // Don't modify UI on error, just keep showing last known state
            document.querySelector('.status-indicator').classList.add('error');
            document.querySelector('.status-indicator span:last-child').textContent = 'Error';
        });
}

// Initial fetch
document.addEventListener('DOMContentLoaded', () => {
    fetchEvents();

    // Start polling every 15 seconds
    setInterval(fetchEvents, REFRESH_INTERVAL);
});

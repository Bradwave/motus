// Two devices together: one moves the ball, the others see it and plot it for themselves.
// They talk through PeerJS, loaded by the page.

const syncDialog = $('sync-overlay');
const syncStatus = $('sync-status');
let peer = null;
let followers = [];     // connections of the devices that follow this one
let leader = null;      // connection to the device this one follows
let following = false;

function shortId() {
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return Array.from({ length: 5 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
}

// Each device asks for a short code of its own
function connect(message = '') {
    if (peer) return;
    if (!window.Peer) {
        syncStatus.textContent = 'No connection to the internet.';
        return;
    }
    syncStatus.textContent = message;
    peer = new Peer(shortId());
    peer.on('open', id => {
        $('host-id-display').textContent = id;
        $('copy-host-id-btn').disabled = false;
    });
    peer.on('connection', connection => {
        if (following) return connection.close();
        followers.push(connection);
        connection.on('close', () => { followers = followers.filter(other => other !== connection); });
    });
    peer.on('error', error => {
        if (error.type === 'unavailable-id') { // the code is taken: another one
            peer.destroy();
            peer = null;
            connect();
            return;
        }
        if (following) return;
        leader = null;
        syncStatus.textContent = error.type === 'peer-unavailable' ? 'No device has this code.' : `Not connected (${error.type}).`;
    });
}

function follow(id) {
    if (!peer || !id) return;
    syncStatus.textContent = 'Connecting…';
    const connection = leader = peer.connect(id);
    connection.on('open', () => {
        leader = connection;
        setFollowing(true);
        syncDialog.close();
    });
    connection.on('data', data => {
        if (data?.type !== 'sync_state' || !Number.isFinite(data.x) || !Number.isFinite(data.t) || !following) return;
        app.ball.x = data.x;
        if (data.isRec) {
            if (!recording) {
                select(null);
                recording = [];
                showState();
            }
            if (data.t > duration(recording) || !recording.length) recording.push({ t: data.t, x: data.x });
        } else stopRecording();
    });
    connection.on('close', () => {
        if (leader !== connection) return; // it was this device that left
        leave();
        syncDialog.showModal();
        connect('The other device has left.');
    });
}

function setFollowing(on) {
    following = on;
    document.body.classList.toggle('locked', on);
    $('client-indicator').hidden = !on;
}

function leave() {
    stopRecording();
    leader = null;
    followers = [];
    setFollowing(false);
    peer?.destroy();
    peer = null;
    $('host-id-display').textContent = '·····';
    $('copy-host-id-btn').disabled = true;
    syncStatus.textContent = '';
}

// At every frame, to the devices that follow
function share() {
    if (following) return;
    for (const connection of followers) {
        if (connection.open) connection.send({ type: 'sync_state', t: (Date.now() - startedAt) / 1000, x: app.ball.x, isRec: !!recording });
    }
}

$('btn-sync').addEventListener('click', () => {
    syncDialog.showModal();
    connect();
});
$('close-sync-btn').addEventListener('click', () => syncDialog.close());
$('disconnect-btn').addEventListener('click', leave);

$('copy-host-id-btn').addEventListener('click', async () => {
    const button = $('copy-host-id-btn');
    await navigator.clipboard.writeText($('host-id-display').textContent);
    setIcon(button, 'check');
    setTimeout(() => setIcon(button, 'copy'), 1500);
});

$('join').addEventListener('submit', e => {
    e.preventDefault();
    follow($('join-id-input').value.trim().toUpperCase());
});

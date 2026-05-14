// Active chat streams — broadcast to all connected clients
const activeStreams = new Set();

function chat(call) {
  const peerId = `peer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  activeStreams.add(call);
  console.log(`Chat: ${peerId} connected (${activeStreams.size} active)`);

  // Announce join
  broadcast(call, {
    user: 'system',
    text: `${peerId} joined the chat`,
    timestamp: new Date().toISOString(),
  });

  call.on('data', (message) => {
    console.log(`Chat [${message.user || peerId}]: ${message.text}`);
    // Broadcast to all other connected streams
    const outgoing = {
      user: message.user || peerId,
      text: message.text,
      timestamp: message.timestamp || new Date().toISOString(),
    };
    broadcast(call, outgoing);

    // Echo back to sender with acknowledgment
    call.write({
      user: 'server',
      text: `Received: "${message.text}"`,
      timestamp: new Date().toISOString(),
    });
  });

  call.on('end', () => {
    activeStreams.delete(call);
    console.log(`Chat: ${peerId} disconnected (${activeStreams.size} active)`);
    broadcast(call, {
      user: 'system',
      text: `${peerId} left the chat`,
      timestamp: new Date().toISOString(),
    });
    call.end();
  });

  call.on('error', (err) => {
    activeStreams.delete(call);
    console.error(`Chat error (${peerId}):`, err.message);
  });

  call.on('cancelled', () => {
    activeStreams.delete(call);
    console.log(`Chat: ${peerId} cancelled`);
  });
}

function broadcast(sender, message) {
  for (const stream of activeStreams) {
    if (stream !== sender) {
      try {
        stream.write(message);
      } catch (err) {
        // Stream may have closed
      }
    }
  }
}

module.exports = { chat };

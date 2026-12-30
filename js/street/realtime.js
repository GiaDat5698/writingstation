/* =====================================================================
   writingstation — Supabase Realtime WebSocket Client (Zero-Dependency)
   Connects Đường Sách players across devices & browsers using Supabase
   Realtime Broadcast + Presence over the Phoenix Channel v1 protocol.
   Only uses the public publishable key (safe for frontend client code).
   ===================================================================== */

const SUPABASE_PROJECT_REF = 'fvqrzisizbpdjrqfpfxs';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_Ir8LUzrcePVDPdm1xH_D5g_Hpsi67la';
const REALTIME_TOPIC = 'realtime:duong-sach-nguyen-van-binh';
const HEARTBEAT_MS = 25000;
const PRESENCE_MIN_INTERVAL_MS = 25000;
const RECONNECT_STEPS_MS = [1500, 3000, 6000, 12000];

function buildRealtimeWsUrl() {
  return `wss://${SUPABASE_PROJECT_REF}.supabase.co/realtime/v1/websocket?apikey=${encodeURIComponent(SUPABASE_PUBLISHABLE_KEY)}&vsn=1.0.0`;
}

export function createStreetRealtime({
  clientId,
  getPresenceState,
  onMessage,
  onPresenceSync,
  onPresenceJoin,
  onPresenceLeave,
  onStatusChange,
}) {
  let ws = null;
  let refCounter = 1;
  let heartbeatTimer = null;
  let reconnectTimer = null;
  let reconnectAttempt = 0;
  let shouldRun = false;
  let joined = false;
  let status = 'offline';
  let joinRef = null;
  let lastPongTs = 0;
  let lastTrackTs = 0;
  let joinRetryTimer = null;
  let listenersBound = false;

  function nextRef() {
    refCounter += 1;
    return String(refCounter);
  }

  function setStatus(next) {
    if (status === next) return;
    status = next;
    onStatusChange?.(status);
  }

  function sendFrame(frame) {
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    try {
      ws.send(JSON.stringify(frame));
      return true;
    } catch {
      return false;
    }
  }

  function stopTimers() {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (joinRetryTimer) {
      clearTimeout(joinRetryTimer);
      joinRetryTimer = null;
    }
  }

  function handleWakeUp() {
    if (!shouldRun) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (!ws || ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
      reconnectAttempt = 0;
      openSocket();
      return;
    }
    if (ws.readyState === WebSocket.OPEN && joined) {
      if (Date.now() - lastPongTs > 45000) {
        try {
          ws.close();
        } catch {
          // 'close' handler will reconnect
        }
        return;
      }
      sendFrame({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: nextRef() });
      trackPresence();
      send({ type: 'hello', ...(getPresenceState?.() || {}) });
    }
  }

  function bindWindowListeners() {
    if (listenersBound || typeof window === 'undefined') return;
    listenersBound = true;
    window.addEventListener('online', handleWakeUp);
    window.addEventListener('focus', handleWakeUp);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleWakeUp);
    }
  }

  function unbindWindowListeners() {
    if (!listenersBound || typeof window === 'undefined') return;
    listenersBound = false;
    window.removeEventListener('online', handleWakeUp);
    window.removeEventListener('focus', handleWakeUp);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleWakeUp);
    }
  }

  function scheduleReconnect() {
    if (!shouldRun || reconnectTimer) return;
    const delay = RECONNECT_STEPS_MS[Math.min(reconnectAttempt, RECONNECT_STEPS_MS.length - 1)];
    reconnectAttempt += 1;
    setStatus('connecting');
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      if (shouldRun) openSocket();
    }, delay);
  }

  function trackPresence(force = false) {
    if (!joined) return false;
    const now = Date.now();
    if (!force && now - lastTrackTs < PRESENCE_MIN_INTERVAL_MS) return false;
    const state = typeof getPresenceState === 'function' ? getPresenceState() : null;
    if (!state) return false;
    lastTrackTs = now;
    return sendFrame({
      topic: REALTIME_TOPIC,
      event: 'presence',
      payload: {
        type: 'presence',
        event: 'track',
        payload: { ...state, senderId: clientId, ts: now },
      },
      ref: nextRef(),
      join_ref: joinRef,
    });
  }

  function send(payload) {
    if (!joined || !payload || typeof payload !== 'object') return false;
    return sendFrame({
      topic: REALTIME_TOPIC,
      event: 'broadcast',
      payload: {
        type: 'broadcast',
        event: 'street',
        payload: { ...payload, senderId: clientId, ts: Date.now() },
      },
      ref: nextRef(),
      join_ref: joinRef,
    });
  }

  function extractPresenceMeta(entry) {
    if (!entry || !Array.isArray(entry.metas) || entry.metas.length === 0) return null;
    return entry.metas[entry.metas.length - 1];
  }

  function handlePresenceState(payload) {
    if (!payload || typeof payload !== 'object') return;
    const list = [];
    for (const [key, entry] of Object.entries(payload)) {
      if (key === clientId) continue;
      const meta = extractPresenceMeta(entry);
      if (meta && meta.senderId !== clientId) {
        list.push({ id: meta.senderId || key, ...meta });
      }
    }
    onPresenceSync?.(list);
  }

  function handlePresenceDiff(payload) {
    if (!payload || typeof payload !== 'object') return;
    if (payload.joins && typeof payload.joins === 'object') {
      for (const [key, entry] of Object.entries(payload.joins)) {
        if (key === clientId) continue;
        const meta = extractPresenceMeta(entry);
        if (meta && meta.senderId !== clientId) {
          onPresenceJoin?.({ id: meta.senderId || key, ...meta });
        }
      }
    }
    if (payload.leaves && typeof payload.leaves === 'object') {
      for (const [key, entry] of Object.entries(payload.leaves)) {
        if (key === clientId) continue;
        const meta = extractPresenceMeta(entry);
        onPresenceLeave?.((meta && meta.senderId) || key);
      }
    }
  }

  function openSocket() {
    if (typeof WebSocket === 'undefined') {
      setStatus('offline');
      return;
    }
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    setStatus('connecting');
    joined = false;

    let socket;
    try {
      socket = new WebSocket(buildRealtimeWsUrl());
    } catch {
      setStatus('offline');
      scheduleReconnect();
      return;
    }
    ws = socket;

    socket.addEventListener('open', () => {
      if (ws !== socket) return;
      reconnectAttempt = 0;
      lastPongTs = Date.now();
      joinRef = nextRef();
      sendFrame({
        topic: REALTIME_TOPIC,
        event: 'phx_join',
        payload: {
          config: {
            broadcast: { ack: false, self: false },
            presence: { key: clientId },
          },
        },
        ref: joinRef,
        join_ref: joinRef,
      });

      if (heartbeatTimer) clearInterval(heartbeatTimer);
      heartbeatTimer = setInterval(() => {
        if (!ws || ws.readyState !== WebSocket.OPEN) return;
        if (Date.now() - lastPongTs > 55000) {
          try {
            ws.close();
          } catch {
            // 'close' handler will reconnect
          }
          return;
        }
        sendFrame({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: nextRef() });
      }, HEARTBEAT_MS);
    });

    socket.addEventListener('message', (event) => {
      if (ws !== socket || typeof event.data !== 'string') return;
      lastPongTs = Date.now();
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }

      if (msg.event === 'phx_reply' && msg.ref === joinRef) {
        if (msg.payload?.status === 'ok') {
          joined = true;
          setStatus('online');
          trackPresence(true);
          send({ type: 'hello', ...(getPresenceState?.() || {}) });
          if (joinRetryTimer) clearTimeout(joinRetryTimer);
          joinRetryTimer = setTimeout(() => {
            joinRetryTimer = null;
            if (joined && shouldRun) {
              // Broadcast-only retry (presence is already tracked; avoids presence rate limits)
              send({ type: 'hello', ...(getPresenceState?.() || {}) });
            }
          }, 1200);
        } else {
          setStatus('offline');
          scheduleReconnect();
        }
        return;
      }

      if (msg.event === 'broadcast' && msg.payload?.event === 'street' && msg.payload?.payload) {
        const inner = msg.payload.payload;
        if (inner.senderId && inner.senderId !== clientId) {
          onMessage?.(inner);
        }
        return;
      }

      if (msg.event === 'presence_state') {
        handlePresenceState(msg.payload);
        return;
      }

      if (msg.event === 'presence_diff') {
        handlePresenceDiff(msg.payload);
        return;
      }

      if (msg.event === 'phx_error' || msg.event === 'phx_close') {
        joined = false;
        setStatus('offline');
      }
    });

    socket.addEventListener('close', () => {
      if (ws !== socket) return;
      ws = null;
      joined = false;
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
      if (shouldRun) {
        setStatus('connecting');
        scheduleReconnect();
      } else {
        setStatus('offline');
      }
    });

    socket.addEventListener('error', () => {
      // 'close' event handles reconnect cleanly
    });
  }

  function connect() {
    shouldRun = true;
    bindWindowListeners();
    openSocket();
  }

  function disconnect() {
    shouldRun = false;
    unbindWindowListeners();
    stopTimers();
    if (ws) {
      if (joined) {
        send({ type: 'bye' });
        sendFrame({ topic: REALTIME_TOPIC, event: 'phx_leave', payload: {}, ref: nextRef(), join_ref: joinRef });
      }
      const oldWs = ws;
      ws = null;
      joined = false;
      try {
        oldWs.close();
      } catch {
        // Ignore
      }
    }
    setStatus('offline');
  }

  return {
    connect,
    disconnect,
    send,
    trackPresence,
    getStatus: () => status,
  };
}

// One hub for every open app page. A save anywhere sends it "sync", and it passes that to every page, which then pulls at once.
// Hibernating sockets: an idle page costs nothing, and the keep-alive "ping" is answered without waking the hub.
export class Hub {
  constructor(state) {
    this.state = state;
    state.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  async fetch(request) {
    if (request.headers.get("upgrade") === "websocket") {
      const [page, hub] = Object.values(new WebSocketPair());
      this.state.acceptWebSocket(hub);
      return new Response(null, { status: 101, webSocket: page });
    }
    for (const ws of this.state.getWebSockets()) try { ws.send("sync"); } catch {}
    return new Response(null, { status: 204 });
  }
  webSocketClose(ws, code) { try { ws.close(code, ""); } catch {} }
}

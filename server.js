import http, { request } from "http";
import fs from "fs";
import { WebSocketServer, WebSocket } from "ws";

const PORT = 3001;

const server = http.createServer((req, res) => {
  const files = {
    "/": { path: "./public/index.html", type: "text/html" },
    "/script.js": { path: "./public/script.js", type: "text/javascript" },
  };
  const file = files[req.url];

  if (!file) {
    res.writeHead(404);
    res.end("Invalid Request");
    return;
  }

  fs.readFile(file.path, (err, data) => {
    if (err) {
      res.writeHead(500);
      res.end("Error Loading");
      return;
    }
    res.writeHead(200, { "Content-type": file.type });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });
//every time a new client connects, a new instance of the "connection" callback is created
//therefore username is unique for every callback (eg,  socket.on("close") )
wss.on("connection", (socket, req) => {
  // =>socket is also unique for every client

  //new URL(relative url, base url)
  //URL.searchParams.get("key") gets value of key from url
  const username = new URL(req.url, "http://localhost").searchParams.get(
    "username",
  );

  wss.clients.forEach((client) => {
    if (client.readyState == WebSocket.OPEN) {
      //client !== socket if wnat to exclude sender
      client.send(
        JSON.stringify({ type: "system", text: `${username} joined` }),
      );
    }
  });

  socket.on("message", (msg) => {
    const msg_obj = JSON.parse(msg);
    const username = msg_obj.username;
    const text = msg_obj.text;

    wss.clients.forEach((client) => {
      client.send(
        JSON.stringify({
          type: "chat",
          username,
          text,
        }),
      );
    });
  });
  socket.on("close", () => {
    wss.clients.forEach((client) => {
      client.send(JSON.stringify({ type: "system", text: `${username} left` }));
    });
  });
  wss.on("error", (err) => {
    console.log("Error:", err);
  });
});
server.listen(PORT, () => {
  console.log("Chat server running at http://localhost:3001");
});

const express = require('express');
const mc = require('minecraft-protocol');
const app = express();

const MC_HOST = 'harbor.mcsh.gg'; // Replace with your MCServerHost IP
const MC_PORT = 25565;                // Replace with your server's port

// Check if server is already online
app.get('/status', (req, res) => {
  mc.ping({ host: MC_HOST, port: MC_PORT, closeTimeout: 3000 }, (err, result) => {
    if (err || !result) return res.json({ online: false });
    // MCServerHost's sleep proxy often reports 0 max players or a "sleeping" version name
    const isSleeping = result.version?.name?.toLowerCase().includes('sleep') || result.players?.max === 0;
    res.json({ online: !isSleeping });
  });
});

// Send a dummy login packet to trigger MCServerHost auto-start
app.post('/wake', (req, res) => {
  const client = mc.createClient({
    host: MC_HOST,
    port: MC_PORT,
    username: 'WakeUpBot',
    auth: 'offline',
    connectTimeout: 5000
  });
  client.on('error', () => {}); // Expected when the sleeping server rejects/boots
  client.on('end', () => {});
  setTimeout(() => {
    client.end();
    res.json({ message: 'Wake-up signal sent! Wait ~45 seconds for EaglerXServer to load.' });
  }, 2000);
});

app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <body style="font-family: sans-serif; text-align: center; margin-top: 50px;">
      <h2>Minecraft Server Waker</h2>
      <button id="wakeBtn" onclick="wakeServer()" style="padding: 15px 30px; font-size: 18px;" disabled>Checking status...</button>
      <p id="msg"></p>
      <script>
        const btn = document.getElementById('wakeBtn');
        const msg = document.getElementById('msg');

        async function checkStatus() {
          const res = await fetch('/status');
          const data = await res.json();
          if (data.online) {
            btn.innerText = 'Server is already running';
            btn.disabled = true;
          } else {
            btn.innerText = 'Wake Up Server';
            btn.disabled = false;
          }
        }

        async function wakeServer() {
          btn.disabled = true;
          btn.innerText = 'Waking up...';
          const res = await fetch('/wake', { method: 'POST' });
          const data = await res.json();
          msg.innerText = data.message;
        }

        checkStatus();
        setInterval(checkStatus, 10000);
      </script>
    </body>
    </html>
  `);
});

app.listen(process.env.PORT || 3000);

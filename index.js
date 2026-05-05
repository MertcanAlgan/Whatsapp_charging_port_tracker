const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const cors = require('cors');
const dotenv = require('dotenv');

const { GoogleGenerativeAI } = require('@google/generative-ai');

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Mevcut modelleri listeleyen ve bir tanesini seçen fonksiyon
async function setupModel() {
    try {
        // Doğrudan API üzerinden modelleri çekmeye çalışıyoruz
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`);
        const data = await response.json();
        
        console.log('\n--- KULLANILABİLİR AI MODELLERİ ---');
        if (data.models) {
            data.models.forEach(m => {
                console.log(`Model: ${m.name} (Desteklenen Metotlar: ${m.supportedGenerationMethods.join(', ')})`);
            });
            
            // Kota sorunlarını aşmak için en stabil olan gemini-pro-latest modelini zorluyoruz
            const stableModel = data.models.find(m => m.name.includes('gemini-pro-latest'));
            const selectedModel = stableModel ? 'gemini-pro-latest' : 'gemini-pro';

            console.log(`\n[KOTA DOSTU SEÇİM] Şuan seçilen model: ${selectedModel}`);
            return genAI.getGenerativeModel({ model: selectedModel });
        } else {
            console.log('Modeller listelenemedi. Hata:', data);
        }
    } catch (err) {
        console.error('Model listesi alınırken hata:', err.message);
    }
    // Hata durumunda varsayılan
    return genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
}

let model;
setupModel().then(m => model = m);

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// AI Processing Function
async function processMessageWithAI(messageText, quotedText = "") {
    const prompt = `
    Sen bir şarj istasyonu takip asistanısın. WhatsApp grubundan gelen mesajları analiz edip şarj portu durumlarını JSON formatında döndürmelisin.
    
    KURAL: Sadece geçerli bir JSON döndür. Başka açıklama yapma.
    JSON Yapısı:
    {
      "port": number (1, 2, 3 veya 4),
      "status": "occupied" veya "vacant",
      "estimated_release": "HH:mm" veya null,
      "is_update": boolean (bir önceki durumu güncelliyorsa true)
    }

    Yeni Mesaj: "${messageText}"
    Alıntılanan Mesaj: "${quotedText}"
    `;

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        // JSON'ı temizle (bazen AI markdown bloğu içinde gönderiyor)
        const cleanJson = text.replace(/```json|```/g, '').trim();
        return JSON.parse(cleanJson);
    } catch (error) {
        console.error('AI Processing Error:', error);
        return null;
    }
}

// WhatsApp Client Setup
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        args: ['--no-sandbox'],
    }
});

client.on('qr', (qr) => {
    console.log('QR RECEIVED. Scan this with your WhatsApp:');
    qrcode.generate(qr, { small: true });
});

client.on('ready', async () => {
    console.log('WhatsApp Client is ready!');
    
    // Mevcut grupları listele (Grup ismini tam olarak bulmak için)
    const chats = await client.getChats();
    const groups = chats.filter(chat => chat.isGroup);
    console.log('\n--- MEVCUT GRUPLARINIZ ---');
    groups.forEach(g => console.log(`Grup Adı: "${g.name}"`));
    console.log('--------------------------\n');
    console.log(`Şu an dinlenen grup: "${process.env.TARGET_GROUP_NAME}"\n`);
});

client.on('message_create', async (msg) => {
    try {
        // Boş mesajları (bazı sistem mesajları veya medya mesajları) atla
        if (!msg.body && !msg.hasMedia) return;

        const chat = await msg.getChat();
        const targetGroupName = process.env.TARGET_GROUP_NAME;
        
        // Gönderen bilgisini al
        const contact = await msg.getContact();
        const sender = contact.pushname || contact.name || msg.from;

        console.log(`[DEBUG] Yeni Mesaj Oluştu!`);
        console.log(`- Kaynak (Chat Adı): "${chat.name}"`);
        console.log(`- Gönderen: "${sender}"`);
        console.log(`- Metin: "${msg.body}"`);
        console.log(`- Grup mu?: ${chat.isGroup}`);
        console.log(`- ID: ${msg.from}`);

        if (chat.isGroup && chat.name === targetGroupName) {
            console.log(`[OK] Hedef grup "${targetGroupName}" eşleşti! İşleniyor...`);
            
            let quotedText = "";
            if (msg.hasQuotedMsg) {
                const quotedMsg = await msg.getQuotedMessage();
                quotedText = quotedMsg.body;
            }

            const aiResult = await processMessageWithAI(msg.body, quotedText);
            
            if (aiResult) {
                console.log('[AI BAŞARILI] Veri:', aiResult);
                io.emit('port_update', aiResult);
            }
        } else if (chat.isGroup) {
            console.log(`[SKIP] "${chat.name}" grubu filtrelendi.`);
        } else {
            console.log(`[SKIP] Bireysel mesaj filtrelendi.`);
        }
    } catch (err) {
        console.error('[HATA] Mesaj işleme sırasında hata:', err.message);
    }
});

io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);
    
    socket.on('disconnect', () => {
        console.log('User disconnected');
    });
});

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    client.initialize();
});

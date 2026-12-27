// Gerekli kütüphaneleri projeye dahil ediyoruz
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Tarayıcıdan gelen JSON ve form verilerini okuyabilmek için
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 'public' klasöründeki HTML, CSS ve JS dosyalarını dışarıya açıyoruz
app.use(express.static(path.join(__dirname, 'public')));

// SQLite veritabanına bağlan (dosya yoksa otomatik oluşturur)
const db = new sqlite3.Database('./database.db', (err) => {
    if (err) {
        console.error('Veritabanı bağlantı hatası:', err.message);
    } else {
        console.log('SQLite veritabanına başarıyla bağlanıldı.');
    }
});

// Antrenmanlar tablosunu oluştur (eğer zaten yoksa)
db.run(`CREATE TABLE IF NOT EXISTS antrenmanlar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hareket TEXT NOT NULL,
    set_sayisi INTEGER NOT NULL,
    tekrar_sayisi INTEGER NOT NULL,
    tarih TEXT NOT NULL,
    notlar TEXT
)`);

// --- API ADRESLERİ (CRUD İŞLEMLERİ) ---

// 1. TÜM ANTRENMANLARI LİSTELE (READ)
app.get('/api/antrenmanlar', (req, res) => {
    db.all('SELECT * FROM antrenmanlar ORDER BY id DESC', [], (err, rows) => {
        if (err) {
            return res.status(500).json({ hata: 'Veriler getirilemedi.' });
        }
        res.json(rows);
    });
});

// 2. TEK BİR ANTRENMAN GETİR (Düzenleme sayfası için)
app.get('/api/antrenmanlar/:id', (req, res) => {
    const id = req.params.id;
    db.get('SELECT * FROM antrenmanlar WHERE id = ?', [id], (err, row) => {
        if (err) {
            return res.status(500).json({ hata: 'Veritabanı hatası.' });
        }
        if (!row) {
            return res.status(404).json({ hata: 'Kayıt bulunamadı.' });
        }
        res.json(row);
    });
});

// 3. YENİ ANTRENMAN EKLE (CREATE)
app.post('/api/antrenmanlar', (req, res) => {
    const { hareket, set_sayisi, tekrar_sayisi, tarih, notlar } = req.body;

    // Hata Kontrolü: Zorunlu alanlar boş mu veya sayılar 0'dan küçük/eşit mi?
    if (!hareket || !set_sayisi || !tekrar_sayisi || !tarih) {
        return res.status(400).json({ hata: 'Lütfen tüm zorunlu alanları doldurun.' });
    }
    if (set_sayisi <= 0 || tekrar_sayisi <= 0) {
        return res.status(400).json({ hata: 'Set ve tekrar sayısı 0’dan büyük olmalıdır.' });
    }

    const sql = 'INSERT INTO antrenmanlar (hareket, set_sayisi, tekrar_sayisi, tarih, notlar) VALUES (?, ?, ?, ?, ?)';
    db.run(sql, [hareket, set_sayisi, tekrar_sayisi, tarih, notlar || ''], function(err) {
        if (err) {
            return res.status(500).json({ hata: 'Kayıt eklenirken hata oluştu.' });
        }
        res.status(201).json({ mesaj: 'Antrenman başarıyla eklendi.', id: this.lastID });
    });
});

// 4. ANTRENMAN GÜNCELLE (UPDATE)
app.put('/api/antrenmanlar/:id', (req, res) => {
    const id = req.params.id;
    const { hareket, set_sayisi, tekrar_sayisi, tarih, notlar } = req.body;

    // Hata Kontrolü
    if (!hareket || !set_sayisi || !tekrar_sayisi || !tarih) {
        return res.status(400).json({ hata: 'Lütfen tüm zorunlu alanları doldurun.' });
    }
    if (set_sayisi <= 0 || tekrar_sayisi <= 0) {
        return res.status(400).json({ hata: 'Set ve tekrar sayısı 0’dan büyük olmalıdır.' });
    }

    const sql = 'UPDATE antrenmanlar SET hareket = ?, set_sayisi = ?, tekrar_sayisi = ?, tarih = ?, notlar = ? WHERE id = ?';
    db.run(sql, [hareket, set_sayisi, tekrar_sayisi, tarih, notlar || '', id], function(err) {
        if (err) {
            return res.status(500).json({ hata: 'Güncelleme hatası.' });
        }
        if (this.changes === 0) {
            return res.status(404).json({ hata: 'Güncellenecek kayıt bulunamadı.' });
        }
        res.json({ mesaj: 'Antrenman başarıyla güncellendi.' });
    });
});

// 5. ANTRENMAN SİL (DELETE)
app.delete('/api/antrenmanlar/:id', (req, res) => {
    const id = req.params.id;
    db.run('DELETE FROM antrenmanlar WHERE id = ?', [id], function(err) {
        if (err) {
            return res.status(500).json({ hata: 'Silme hatası.' });
        }
        if (this.changes === 0) {
            return res.status(404).json({ hata: 'Silinecek kayıt bulunamadı.' });
        }
        res.json({ mesaj: 'Antrenman silindi.' });
    });
});

// Sunucuyu başlat
app.listen(PORT, () => {
    console.log(`Sunucu çalışıyor: http://localhost:${PORT}`);
});
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Veritabanı bağlantısı
const db = new sqlite3.Database('./database.db', (err) => {
  if (err) {
    console.error('Veritabanı bağlantı hatası:', err.message);
  } else {
    console.log('SQLite veritabanına bağlanıldı.');
  }
});

// Tabloları oluştur
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS antrenmanlar (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hareket TEXT NOT NULL,
      set_sayisi INTEGER NOT NULL,
      tekrar INTEGER NOT NULL,
      tarih TEXT NOT NULL,
      notlar TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS kullanicilar (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kullanici_adi TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      sifre TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS oneriler (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      isim TEXT NOT NULL,
      mesaj TEXT NOT NULL,
      tarih TEXT NOT NULL
    )
  `);
});

// --- ANTRENMAN CRUD API ---
app.get('/api/antrenmanlar', (req, res) => {
  db.all('SELECT * FROM antrenmanlar ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ hata: err.message });
    res.json(rows);
  });
});

app.get('/api/antrenmanlar/:id', (req, res) => {
  db.get('SELECT * FROM antrenmanlar WHERE id = ?', [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ hata: err.message });
    if (!row) return res.status(404).json({ hata: 'Kayıt bulunamadı.' });
    res.json(row);
  });
});

app.post('/api/antrenmanlar', (req, res) => {
  const { hareket, set_sayisi, tekrar, tarih, notlar } = req.body;
  if (!hareket || !set_sayisi || !tekrar || !tarih || set_sayisi < 1 || tekrar < 1) {
    return res.status(400).json({ hata: 'Lütfen tüm zorunlu alanları geçerli şekilde doldurun.' });
  }
  const sql = 'INSERT INTO antrenmanlar (hareket, set_sayisi, tekrar, tarih, notlar) VALUES (?, ?, ?, ?, ?)';
  db.run(sql, [hareket, set_sayisi, tekrar, tarih, notlar || ''], function (err) {
    if (err) return res.status(500).json({ hata: err.message });
    res.json({ id: this.lastID, mesaj: 'Antrenman eklendi.' });
  });
});

app.put('/api/antrenmanlar/:id', (req, res) => {
  const { hareket, set_sayisi, tekrar, tarih, notlar } = req.body;
  if (!hareket || !set_sayisi || !tekrar || !tarih || set_sayisi < 1 || tekrar < 1) {
    return res.status(400).json({ hata: 'Lütfen tüm zorunlu alanları geçerli şekilde doldurun.' });
  }
  const sql = 'UPDATE antrenmanlar SET hareket = ?, set_sayisi = ?, tekrar = ?, tarih = ?, notlar = ? WHERE id = ?';
  db.run(sql, [hareket, set_sayisi, tekrar, tarih, notlar || '', req.params.id], function (err) {
    if (err) return res.status(500).json({ hata: err.message });
    res.json({ mesaj: 'Antrenman güncellendi.' });
  });
});

app.delete('/api/antrenmanlar/:id', (req, res) => {
  db.run('DELETE FROM antrenmanlar WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ hata: err.message });
    res.json({ mesaj: 'Antrenman silindi.' });
  });
});

// --- KULLANICI KAYIT / GİRİŞ API ---
app.post('/api/kayit', (req, res) => {
  const { kullanici_adi, email, sifre } = req.body;
  if (!kullanici_adi || !email || !sifre || sifre.length < 4) {
    return res.status(400).json({ hata: 'Tüm alanları doldurun (şifre en az 4 karakter olmalı).' });
  }
  const sql = 'INSERT INTO kullanicilar (kullanici_adi, email, sifre) VALUES (?, ?, ?)';
  db.run(sql, [kullanici_adi.trim(), email.trim(), sifre], function (err) {
    if (err) {
      return res.status(400).json({ hata: 'Bu kullanıcı adı veya e-posta zaten kayıtlı.' });
    }
    res.json({ id: this.lastID, kullanici_adi: kullanici_adi.trim(), mesaj: 'Kayıt başarılı!' });
  });
});

app.post('/api/giris', (req, res) => {
  const { email, sifre } = req.body;
  if (!email || !sifre) {
    return res.status(400).json({ hata: 'E-posta ve şifre giriniz.' });
  }
  const sql = 'SELECT id, kullanici_adi, email FROM kullanicilar WHERE email = ? AND sifre = ?';
  db.get(sql, [email.trim(), sifre], (err, user) => {
    if (err) return res.status(500).json({ hata: err.message });
    if (!user) return res.status(401).json({ hata: 'E-posta veya şifre hatalı.' });
    res.json({ user, mesaj: 'Giriş başarılı!' });
  });
});

// --- FİKİR VE ÖNERİLER API ---
app.post('/api/oneriler', (req, res) => {
  const { isim, mesaj } = req.body;
  if (!isim || !mesaj) {
    return res.status(400).json({ hata: 'İsim ve mesaj alanları zorunludur.' });
  }
  const tarih = new Date().toLocaleDateString('tr-TR');
  const sql = 'INSERT INTO oneriler (isim, mesaj, tarih) VALUES (?, ?, ?)';
  db.run(sql, [isim.trim(), mesaj.trim(), tarih], function (err) {
    if (err) return res.status(500).json({ hata: err.message });
    res.json({ id: this.lastID, mesaj: 'Öneriniz alındı, teşekkürler!' });
  });
});

app.get('/api/oneriler', (req, res) => {
  db.all('SELECT * FROM oneriler ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ hata: err.message });
    res.json(rows);
  });
});

app.listen(PORT, () => {
  console.log(`Sunucu http://localhost:${PORT} adresinde çalışıyor.`);
});

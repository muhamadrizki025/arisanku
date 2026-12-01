/* ArisanKu web app — reads the realm over the Gno.land RPC, writes through the Adena wallet.
 * No backend, no build step: plain JS talking to the chain.
 *   reads : abci_query vm/qeval  (CircleCount, CircleJSON, TrustScore, TotalPaidOut)
 *           abci_query vm/qrender (round history and debts tables from Render)
 *   writes: window.adena.DoContract with a /vm.m_call message (Pay/PayDebt attach `send`)
 * realms: v2 (default, rules 2.0.0) at .../arisanku/v2; the original v1 realm stays
 *         readable and usable with ?v=1 (it holds the first demo circles).
 */
'use strict';
(() => {
  const REALM_V1 = 'gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku';
  const IS_V1 = new URLSearchParams(location.search).get('v') === '1';
  const IS_TOUCH = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const CFG = {
    chainId: 'onyx-1',
    chainName: 'Gno.land Onyx testnet',
    rpc: 'https://rpc.onyx.testnets.gno.land:443',
    gnoweb: 'https://onyx.testnets.gno.land',
    pkg: IS_V1 ? REALM_V1 : REALM_V1 + '/v2',
    lib: 'gno.land/p/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisan/v0',
    gasFee: 50000,          // ugnot (onyx gas price is 1ugnot / 1000 gas)
    gasWanted: 30000000,
    refreshMs: 15000,
  };
  const RPATH = CFG.pkg.replace(/^gno\.land/, '');
  const LIMITS = { minC: 100000, maxC: 1e12, minM: 2, maxM: 12, minP: 1, maxP: 31 * 24 * 60, name: 40, nick: 16 };
  const SEAT_COLORS = ['#c2412d', '#2f8a5b', '#2b3f6b', '#b9771a', '#7a4a22', '#8e3b6e', '#1f7a8c', '#5d6b2f', '#a4462c', '#3d5a99', '#6b4e9b', '#2d6a4f'];

  // ------------------------------------------------------------------ i18n
  const T = {
    id: {
      tagline: 'arisan tanpa bandar',
      'nav.home': 'Beranda', 'nav.new': 'Buat arisan', 'nav.me': 'Arisanku', 'nav.how': 'Cara kerja',
      'footer.line': 'arisan tanpa bandar. Semua data dibaca langsung dari realm di Gno.land.',
      'footer.small': 'Testnet demo (onyx-1), bukan nasihat keuangan. Dibuat untuk Gnome Tavern Hackathon (Gno.land × DoraHacks).',
      'w.connect': 'Hubungkan Adena', 'w.connecting': 'Menghubungkan…', 'w.disconnect': 'Putuskan',
      'hero.kicker': 'Live di Gno.land testnet',
      'hero.title': 'Arisan tanpa <em>bandar</em>.',
      'hero.lead': 'Kumpulkan iuran bersama keluarga, kantor, atau warga RT. Uangnya dipegang realm, bukan orang. Pemenang dipilih dengan aturan publik dan pot langsung dibayar di transaksi yang sama.',
      'hero.start': 'Mulai arisan', 'hero.how': 'Cara kerjanya',
      'k1': 'Semua bayar iuran', 'k1.s': 'Tombol Bayar mengirim tepat sejumlah iuran ke realm.',
      'k2': 'Realm memegang pot', 'k2.s': 'Tidak ada bandar. Kode realm terbuka dan bisa diaudit.',
      'k3': 'Pemenang langsung dibayar', 'k3.s': 'Giliran atau kocok. Pot dikirim di transaksi yang sama.',
      'stat.circles': 'arisan dibuat', 'stat.members': 'anggota unik', 'stat.rounds': 'putaran selesai', 'stat.paid': 'dibayar ke pemenang',
      'sec.mine': 'Arisan kamu', 'sec.open': 'Terbuka, ayo gabung', 'sec.running': 'Sedang berjalan', 'sec.finished': 'Selesai',
      'empty.open': 'Belum ada arisan terbuka. Jadilah yang pertama!', 'empty.mine': 'Kamu belum ikut arisan apa pun.',
      'st.open': 'Terbuka', 'st.running': 'Berjalan', 'st.finished': 'Selesai', 'st.cancelled': 'Dibatalkan', 'st.closed': 'Ditutup',
      'mode.giliran': 'Giliran', 'mode.kocok': 'Kocok', 'mode.giliran.l': 'Giliran (urutan tetap)', 'mode.kocok.l': 'Kocok (undian acak)',
      'card.per': '/ putaran', 'card.pot': 'pot', 'card.seats': '{a}/{b} kursi', 'card.paid': '{a}/{b} sudah bayar', 'card.done': '{n} pemenang', 'card.you': 'Kamu ikut',
      'card.round': 'putaran {a}/{b}',
      'f.iuran': 'Iuran', 'f.iuran.s': 'per anggota, per putaran', 'f.pot': 'Pot', 'f.pot.s': 'diterima tiap pemenang', 'f.round': 'Putaran', 'f.members': 'Anggota',
      'f.period': 'Lama putaran', 'f.deadline': 'Batas bayar', 'f.held': 'Dipegang realm', 'f.held.s': 'iuran putaran ini', 'f.mode': 'Cara undi', 'f.creator': 'Dibuat oleh',
      'cd.left': '{d} lagi', 'cd.passed': 'lewat {d}',
      'wh.round': 'Putaran {a} / {b}', 'wh.open': 'Kursi {a} / {b}', 'wh.done': 'Selesai',
      'lg.unpaid': 'belum bayar', 'lg.paid': 'sudah bayar', 'lg.won': 'sudah dapat', 'lg.debt': 'utang', 'lg.next': 'giliran berikut', 'lg.empty': 'kursi kosong',
      'a.title': 'Aksi', 'a.nick': 'Nama panggilan (opsional)', 'a.nick.ph': 'mis. Sari',
      'a.join': 'Gabung arisan ini', 'a.joinc': 'Hubungkan Adena untuk gabung', 'a.full': 'Kursi penuh',
      'a.pay': 'Bayar iuran {x}', 'a.draw': 'Kocok & bayar pemenang', 'a.drawg': 'Tentukan pemenang & bayar', 'a.start': 'Mulai sekarang', 'a.cancel': 'Batalkan arisan', 'a.leave': 'Keluar',
      'a.settle': 'Lunasi {x}', 'a.settleFor': 'Lunasi utang ini',
      'h.paid': 'Kamu sudah bayar putaran ini. Tinggal tunggu undian.',
      'h.late': 'Batas bayar sudah lewat. Kamu masih bisa bayar sebelum ada yang menekan undi (dicatat terlambat).',
      'h.drawWait': 'Undian terbuka saat semua sudah bayar atau batas bayar lewat ({d}).',
      'h.drawReady': 'Siap diundi! Siapa saja boleh menekan tombol ini. Yang belum bayar akan berutang ke pemenang.',
      'h.drawAll': 'Semua sudah bayar. Siapa saja boleh menekan undi.',
      'h.openMember': 'Kamu sudah di arisan ini. Arisan mulai otomatis saat kursi penuh.',
      'h.openCreator': 'Kamu pembuatnya. Arisan mulai otomatis saat penuh, atau mulai sekarang dengan anggota yang ada (min. 2).',
      'h.finished': 'Arisan selesai: setiap anggota sudah menerima pot tepat sekali.',
      'h.won': 'Kamu sudah dapat di putaran {r}. Tetap bayar iuran sampai semua dapat giliran ya.',
      'h.debt': 'Kamu punya utang di arisan ini. Lunasi supaya bisa menang.',
      'h.next': 'Giliran berikutnya: {n} (asal sudah bayar dan tidak berutang).',
      'h.kocok': 'Kandidat undian: anggota yang sudah bayar, belum pernah dapat, dan tidak berutang.',
      'h.cancelled': 'Arisan ini dibatalkan sebelum mulai. Tidak ada dana yang ditahan.',
      'h.closed': 'Arisan ini ditutup: 3 putaran berturut-turut tidak ada anggota yang belum dapat yang membayar. Semua iuran sudah dikembalikan; utang yang tersisa tetap bisa dilunasi.',
      'v1.banner': 'Kamu melihat realm v1 (arsip demo pertama).', 'v1.banner.t': 'Arisan baru dibuat di realm v2 dengan aturan yang lebih aman.', 'v1.go2': 'Buka v2',
      'v1.card': 'Arsip realm v1', 'v1.card.t': '4 arisan demo pertama (58 transaksi, 24 GNOT dibayar) ada di realm v1 yang tetap aktif.', 'v1.open': 'Lihat arsip v1',
      'alt': 'atau lakukan lewat gnoweb', 'readonly': 'Tanpa dompet? Kamu tetap bisa melihat semuanya.',
      's.members': 'Anggota', 's.history': 'Riwayat putaran', 's.debts': 'Utang (debts)', 's.share': 'Ajak teman', 's.data': 'Data on-chain',
      'm.you': 'kamu', 'm.paid': 'sudah bayar', 'm.unpaid': 'belum bayar', 'm.won': 'dapat P{r}', 'm.debt': '{n} utang', 'm.trust': 'skor amanah',
      'hist.won': '<b>{n}</b> menerima <b>{p}</b>', 'hist.netted': '({x} langsung melunasi utangnya)', 'hist.roll': 'Tidak ada yang berhak menang: iuran dikembalikan, putaran diulang',
      'hist.sub': '{paid} membayar · tidak bayar: {missed} · blok {b}', 'hist.none': 'Belum ada putaran yang diundi.',
      'debt.row': '<b>{d}</b> berutang <b>{x}</b> ke <b>{c}</b> (putaran {r})', 'debt.settled': 'lunas', 'debt.none': 'Tidak ada utang. Semua tertib!',
      'debt.note': 'Iuran yang terlewat menjadi utang langsung ke pemenang putaran itu. Siapa saja boleh melunasi (misalnya keluarga).',
      'share.wa': 'Bagikan ke WhatsApp', 'share.copy': 'Salin tautan', 'share.copied': 'Tautan disalin!',
      'share.msg': 'Yuk ikut arisan "{n}" di ArisanKu: iuran {x} per putaran, {s} kursi ({m}). Uangnya dipegang realm di Gno.land, bukan bandar. Gabung di sini: {u}',
      'data.gnoweb': 'Lihat di gnoweb', 'data.json': 'CircleJSON({id})', 'data.scan': 'Realm di Gnoscan',
      'back': '← Semua arisan', 'notfound': 'Arisan #{id} tidak ditemukan.',
      'new.title': 'Buat arisan baru', 'new.lead': 'Kamu otomatis jadi anggota #1. Bagikan tautannya, arisan mulai sendiri saat kursi penuh.',
      'new.name': 'Nama arisan', 'new.name.ph': 'mis. Arisan Ibu-ibu RT 05', 'new.nick': 'Nama panggilan kamu', 'new.iuran': 'Iuran per putaran (GNOT)',
      'new.size': 'Jumlah anggota (= jumlah putaran)', 'new.period': 'Lama tiap putaran', 'new.custom': 'menit (kustom)', 'new.mode': 'Cara menentukan pemenang',
      'new.giliran.d': 'Urutan gabung. Bisa ditebak, tanpa perlu percaya siapa pun.', 'new.kocok.d': 'Undian acak dari entropi on-chain, seperti mengocok gulungan nama.',
      'new.summary': 'Setiap anggota membayar <b>{x}</b> tiap putaran selama <b>{n}</b> putaran, total <b>{t}</b>, dan menerima pot <b>{t}</b> tepat sekali.',
      'new.submit': 'Buat arisan on-chain', 'new.preview': 'Pratinjau',
      'p.5': '5 menit', 'p.60': '1 jam', 'p.1440': '1 hari', 'p.10080': '1 minggu', 'p.43200': '30 hari',
      'v.name': 'Nama 1–40 karakter: huruf, angka, spasi dan - _ . , \' & !', 'v.nick': 'Maks. 16 karakter: huruf, angka, spasi dan - _ . , \' & !',
      'v.iuran': 'Iuran minimal 0.1 GNOT, maksimal 6 desimal.', 'v.size': '2 sampai 12 anggota.', 'v.period': '1 menit sampai 31 hari.',
      'me.title': 'Arisanku', 'me.lead': 'Hubungkan dompet Adena untuk melihat arisan, utang, dan skor amanah kamu.',
      'mem.title': 'Profil anggota', 'mem.score': 'skor amanah', 'mem.otm': 'Tepat waktu / terlambat / terlewat', 'mem.wins': 'Pot diterima',
      'mem.circles': 'Arisan diikuti', 'mem.settled': 'Utang dilunasi', 'mem.contrib': 'Total iuran', 'mem.recv': 'Total diterima', 'mem.open': 'Utang belum lunas',
      'mem.list': 'Arisan anggota ini', 'mem.rule': 'Skor mulai 50: +5 bayar tepat waktu, +2 terlambat, +4 utang dilunasi, −15 putaran terlewat (0–100). Bisa dibaca realm lain lewat TrustScore(addr).',
      'mem.isyou': 'Ini kamu',
      'tx.wait': 'Konfirmasi transaksi <b>{f}</b> di Adena…', 'tx.ok': '<b>{f}</b> berhasil di blok {h}.', 'tx.view': 'Lihat di Gnoscan', 'tx.fail': 'Transaksi gagal: {e}',
      'win.title': '{n} menang!', 'win.body': 'Pot <b>{p}</b> langsung dikirim realm ke dompet pemenang di transaksi yang sama.', 'win.ok': 'Mantap!',
      'roll.toast': 'Tidak ada yang berhak menang. Iuran dikembalikan, putaran diulang.',
      'b.noadena': 'Mode baca saja', 'b.noadena.t': 'Pasang dompet Adena (dan ambil GNOT testnet gratis dari faucet) untuk gabung, bayar, dan mengundi.', 'b.install': 'Pasang Adena', 'b.noadena.m': 'Adena saat ini berupa ekstensi browser di laptop/PC. Di HP kamu bisa melihat semuanya; untuk gabung dan bayar, buka link ini di laptop dengan Adena (dan ambil GNOT testnet gratis dari faucet).', 'b.copy': 'Salin link',
      'b.net': 'Dompet tidak di jaringan onyx-1', 'b.net.t': 'ArisanKu berjalan di Gno.land testnet Onyx.', 'b.switch': 'Ganti ke onyx-1',
      'b.rpc': 'Tidak bisa menghubungi RPC Gno.land', 'b.rpc.t': 'Mencoba lagi otomatis…',
      'install.title': 'Pasang dompet Adena', 'install.body': 'ArisanKu memakai Adena, dompet untuk Gno.land. Setelah dipasang: buat akun, pilih jaringan Onyx (onyx-1), ambil GNOT testnet dari faucet, lalu muat ulang halaman ini.', 'install.go': 'Buka adena.app', 'install.faucet': 'Faucet Onyx', 'close': 'Tutup',
      'err.network': 'Ganti jaringan dompet ke onyx-1 dulu.', 'err.rpc': 'RPC tidak menjawab',
      'live': 'blok #{h}', 'updated': 'diperbarui {s} dtk lalu',
      'how.title': 'Cara kerja ArisanKu',
      'how.what': 'Apa itu arisan?',
      'how.what.p': 'Arisan adalah cara menabung bersama yang sudah turun-temurun di Indonesia. Sekelompok orang sepakat pada iuran tetap. Setiap putaran semua membayar, lalu satu anggota yang belum pernah dapat membawa pulang seluruh pot, sampai setiap anggota dapat tepat sekali. Di negara lain dikenal sebagai tanda, hui, susu, chit fund, atau tontine.',
      'how.problem': 'Masalahnya: bandar',
      'how.problem.p': 'Biasanya ada bandar yang memegang uang dan mengocok nama. Kalau bandar kabur, uang semua ikut hilang. Anggota yang sudah dapat juga sering berhenti membayar.',
      'how.steps': 'Alurnya',
      'how.s1': '<b>Buat atau gabung arisan.</b> Tentukan iuran, jumlah anggota, lama putaran, dan cara undi. Arisan mulai sendiri saat kursi penuh.',
      'how.s2': '<b>Bayar iuran.</b> Tombol Bayar mengirim tepat sejumlah iuran ke realm. Realm yang memegang, bukan orang.',
      'how.s3': '<b>Undi.</b> Saat semua sudah bayar atau batas bayar lewat, siapa saja boleh menekan Undi. Pemenang menerima pot di transaksi yang sama.',
      'how.s4': '<b>Yang telat tidak menghambat.</b> Iuran yang terlewat menjadi utang publik ke pemenang. Yang tidak berutang menang lebih dulu; kalau yang berutang akhirnya menang, pot melunasi utangnya dulu ke pemberi utang, sisanya untuk dia. Arisan selalu bisa selesai.',
      'how.s5': '<b>Selesai.</b> Setelah N putaran, setiap anggota sudah dapat tepat sekali. Reputasi tiap alamat tercatat on-chain.',
      'how.cmp': 'Arisan biasa vs ArisanKu',
      'how.c.h1': '', 'how.c.h2': 'Arisan biasa', 'how.c.h3': 'ArisanKu',
      'how.c1': 'Pemegang uang|bandar|realm (escrow GNOT)', 'how.c2': 'Penentu pemenang|bandar mengocok|aturan publik: giliran atau kocok',
      'how.c3': 'Pembayaran pot|kapan bandar mau|di transaksi yang sama', 'how.c4': 'Anggota tidak bayar|putaran macet|utang publik ke pemenang',
      'how.c5': 'Tidak ada yang berhak|—|iuran dikembalikan, putaran diulang', 'how.c6': 'Reputasi|kata orang|skor amanah on-chain',
      'how.limits': 'Batasan yang jujur',
      'how.limits.p': 'Undian kocok memakai entropi SHA-256 dari setiap gabung, bayar dan undian itu sendiri. Bisa diaudit dan tidak dikendalikan satu orang, tapi bukan VRF: untuk nominal besar pakai mode Giliran. Saat ini hanya GNOT native, di testnet onyx-1. Bukan nasihat keuangan.',
      'how.tech': 'Untuk developer',
      'how.tech.p': 'Web app ini tidak punya backend. Data dibaca langsung dari RPC Gno.land lewat <code>vm/qeval</code> (CircleJSON, TrustScore, TotalPaidOut) dan <code>vm/qrender</code> (Render realm). Transaksi dikirim lewat Adena sebagai pesan <code>/vm.m_call</code>. Semua fitur juga bisa dipakai langsung di gnoweb.',
    },
    en: {
      tagline: 'arisan tanpa bandar · no organiser needed',
      'nav.home': 'Home', 'nav.new': 'Start a circle', 'nav.me': 'My circles', 'nav.how': 'How it works',
      'footer.line': 'arisan without an organiser. Everything here is read straight from the realm on Gno.land.',
      'footer.small': 'Testnet demo (onyx-1), not financial advice. Built for the Gnome Tavern Hackathon (Gno.land × DoraHacks).',
      'w.connect': 'Connect Adena', 'w.connecting': 'Connecting…', 'w.disconnect': 'Disconnect',
      'hero.kicker': 'Live on Gno.land testnet',
      'hero.title': 'Arisan, without the <em>bandar</em>.',
      'hero.lead': 'Save together with family, co-workers or neighbours. The money sits in a realm, not with a person. The winner is picked by a public rule and the pot is paid out in the same transaction.',
      'hero.start': 'Start a circle', 'hero.how': 'How it works',
      'k1': 'Everyone pays the iuran', 'k1.s': 'The Pay button sends exactly the iuran to the realm.',
      'k2': 'The realm holds the pot', 'k2.s': 'No organiser. The realm code is open and auditable.',
      'k3': 'The winner is paid instantly', 'k3.s': 'Fixed turns or a draw. The pot moves in the same transaction.',
      'stat.circles': 'circles created', 'stat.members': 'unique members', 'stat.rounds': 'rounds decided', 'stat.paid': 'paid to winners',
      'sec.mine': 'Your circles', 'sec.open': 'Open, join now', 'sec.running': 'Running', 'sec.finished': 'Finished',
      'empty.open': 'No open circles right now. Start the first one!', 'empty.mine': 'You have not joined a circle yet.',
      'st.open': 'Open', 'st.running': 'Running', 'st.finished': 'Finished', 'st.cancelled': 'Cancelled', 'st.closed': 'Closed',
      'mode.giliran': 'Giliran', 'mode.kocok': 'Kocok', 'mode.giliran.l': 'Giliran (fixed turns)', 'mode.kocok.l': 'Kocok (random draw)',
      'card.per': '/ round', 'card.pot': 'pot', 'card.seats': '{a}/{b} seats', 'card.paid': '{a}/{b} paid', 'card.done': '{n} winners', 'card.you': 'You\'re in',
      'card.round': 'round {a}/{b}',
      'f.iuran': 'Iuran', 'f.iuran.s': 'per member, per round', 'f.pot': 'Pot', 'f.pot.s': 'paid to each winner', 'f.round': 'Round', 'f.members': 'Members',
      'f.period': 'Round length', 'f.deadline': 'Pay by', 'f.held': 'Held by the realm', 'f.held.s': 'this round\'s iuran', 'f.mode': 'Winner rule', 'f.creator': 'Created by',
      'cd.left': '{d} left', 'cd.passed': 'passed {d} ago',
      'wh.round': 'Round {a} / {b}', 'wh.open': 'Seats {a} / {b}', 'wh.done': 'Finished',
      'lg.unpaid': 'not paid', 'lg.paid': 'paid', 'lg.won': 'already won', 'lg.debt': 'debt', 'lg.next': 'next turn', 'lg.empty': 'empty seat',
      'a.title': 'Actions', 'a.nick': 'Nickname (optional)', 'a.nick.ph': 'e.g. Sari',
      'a.join': 'Join this circle', 'a.joinc': 'Connect Adena to join', 'a.full': 'Circle is full',
      'a.pay': 'Pay iuran {x}', 'a.draw': 'Draw & pay the winner', 'a.drawg': 'Decide the round & pay', 'a.start': 'Start now', 'a.cancel': 'Cancel circle', 'a.leave': 'Leave',
      'a.settle': 'Settle {x}', 'a.settleFor': 'Settle this debt',
      'h.paid': 'You have paid this round. Now wait for the draw.',
      'h.late': 'The deadline has passed. You can still pay until someone draws (recorded as late).',
      'h.drawWait': 'The draw opens when everyone has paid or the deadline passes ({d}).',
      'h.drawReady': 'Ready to draw! Anyone can press this. Members who did not pay will owe the winner.',
      'h.drawAll': 'Everyone has paid. Anyone can press Draw.',
      'h.openMember': 'You are in this circle. It starts by itself when the last seat is taken.',
      'h.openCreator': 'You created this circle. It starts by itself when full, or start now with the members you have (min. 2).',
      'h.finished': 'Circle finished: every member received the pot exactly once.',
      'h.won': 'You won in round {r}. Keep paying until everyone has had their turn.',
      'h.debt': 'You have an open debt in this circle. Settle it to stay eligible to win.',
      'h.next': 'Next in turn: {n} (if they paid and have no debt).',
      'h.kocok': 'Draw candidates: members who paid, have not won yet and have no open debt.',
      'h.cancelled': 'This circle was cancelled before it started. No funds were held.',
      'h.closed': 'This circle was closed: for 3 rounds in a row no member still waiting for a turn paid. Every payment was refunded; any open debts can still be settled.',
      'v1.banner': 'You are viewing the v1 realm (the first demo archive).', 'v1.banner.t': 'New circles are created on the v2 realm, which has safer rules.', 'v1.go2': 'Open v2',
      'v1.card': 'v1 realm archive', 'v1.card.t': 'The first 4 demo circles (58 transactions, 24 GNOT paid out) live on the v1 realm, which stays live.', 'v1.open': 'Open the v1 archive',
      'alt': 'or do it in gnoweb', 'readonly': 'No wallet? You can still see everything.',
      's.members': 'Members', 's.history': 'Round history', 's.debts': 'Debts (utang)', 's.share': 'Invite friends', 's.data': 'On-chain data',
      'm.you': 'you', 'm.paid': 'paid', 'm.unpaid': 'not paid', 'm.won': 'won R{r}', 'm.debt': '{n} debt', 'm.trust': 'trust score',
      'hist.won': '<b>{n}</b> received <b>{p}</b>', 'hist.netted': '({x} of it paid off their debts)', 'hist.roll': 'Nobody was eligible: payers refunded, round repeated',
      'hist.sub': '{paid} paid · missed: {missed} · block {b}', 'hist.none': 'No round has been decided yet.',
      'debt.row': '<b>{d}</b> owes <b>{x}</b> to <b>{c}</b> (round {r})', 'debt.settled': 'settled', 'debt.none': 'No debts. Everyone paid on time!',
      'debt.note': 'A missed iuran becomes a debt owed straight to that round\'s winner. Anyone can settle it (family often does).',
      'share.wa': 'Share on WhatsApp', 'share.copy': 'Copy link', 'share.copied': 'Link copied!',
      'share.msg': 'Join my arisan "{n}" on ArisanKu: {x} per round, {s} seats ({m}). The money sits in a Gno.land realm, not with an organiser. Join here: {u}',
      'data.gnoweb': 'Open in gnoweb', 'data.json': 'CircleJSON({id})', 'data.scan': 'Realm on Gnoscan',
      'back': '← All circles', 'notfound': 'Circle #{id} not found.',
      'new.title': 'Start a new circle', 'new.lead': 'You become member #1. Share the link; the circle starts by itself when every seat is taken.',
      'new.name': 'Circle name', 'new.name.ph': 'e.g. Arisan Office Floor 3', 'new.nick': 'Your nickname', 'new.iuran': 'Iuran per round (GNOT)',
      'new.size': 'Members (= number of rounds)', 'new.period': 'Round length', 'new.custom': 'minutes (custom)', 'new.mode': 'How the winner is chosen',
      'new.giliran.d': 'Join order. Fully predictable, no trust needed.', 'new.kocok.d': 'Random draw from on-chain entropy, like shaking the name jar.',
      'new.summary': 'Each member pays <b>{x}</b> per round for <b>{n}</b> rounds, <b>{t}</b> in total, and receives the <b>{t}</b> pot exactly once.',
      'new.submit': 'Create circle on-chain', 'new.preview': 'Preview',
      'p.5': '5 min', 'p.60': '1 hour', 'p.1440': '1 day', 'p.10080': '1 week', 'p.43200': '30 days',
      'v.name': 'Name 1–40 characters: letters, digits, spaces and - _ . , \' & !', 'v.nick': 'Up to 16 characters: letters, digits, spaces and - _ . , \' & !',
      'v.iuran': 'Iuran at least 0.1 GNOT, up to 6 decimals.', 'v.size': '2 to 12 members.', 'v.period': '1 minute to 31 days.',
      'me.title': 'My circles', 'me.lead': 'Connect your Adena wallet to see your circles, debts and trust score.',
      'mem.title': 'Member profile', 'mem.score': 'trust score', 'mem.otm': 'On time / late / missed', 'mem.wins': 'Pots received',
      'mem.circles': 'Circles joined', 'mem.settled': 'Debts settled', 'mem.contrib': 'Contributed', 'mem.recv': 'Received', 'mem.open': 'Open debts',
      'mem.list': 'This member\'s circles', 'mem.rule': 'Score starts at 50: +5 on-time payment, +2 late, +4 settled debt, −15 missed round (0–100). Any realm can read it with TrustScore(addr).',
      'mem.isyou': 'This is you',
      'tx.wait': 'Confirm <b>{f}</b> in Adena…', 'tx.ok': '<b>{f}</b> confirmed in block {h}.', 'tx.view': 'View on Gnoscan', 'tx.fail': 'Transaction failed: {e}',
      'win.title': '{n} wins!', 'win.body': 'The realm sent the <b>{p}</b> pot straight to the winner\'s wallet in the same transaction.', 'win.ok': 'Nice!',
      'roll.toast': 'Nobody was eligible. Payers were refunded and the round repeats.',
      'b.noadena': 'Read-only mode', 'b.noadena.t': 'Install the Adena wallet (and get free testnet GNOT from the faucet) to join, pay and draw.', 'b.install': 'Get Adena', 'b.noadena.m': 'Adena is a desktop browser extension for now. You can see everything on your phone; to join and pay, open this link on a laptop with Adena (and get free testnet GNOT from the faucet).', 'b.copy': 'Copy link',
      'b.net': 'Your wallet is not on onyx-1', 'b.net.t': 'ArisanKu runs on the Gno.land Onyx testnet.', 'b.switch': 'Switch to onyx-1',
      'b.rpc': 'Can\'t reach the Gno.land RPC', 'b.rpc.t': 'Retrying automatically…',
      'install.title': 'Install the Adena wallet', 'install.body': 'ArisanKu uses Adena, the wallet for Gno.land. Once installed: create an account, pick the Onyx network (onyx-1), get testnet GNOT from the faucet, then reload this page.', 'install.go': 'Open adena.app', 'install.faucet': 'Onyx faucet', 'close': 'Close',
      'err.network': 'Switch your wallet to onyx-1 first.', 'err.rpc': 'RPC did not answer',
      'live': 'block #{h}', 'updated': 'updated {s}s ago',
      'how.title': 'How ArisanKu works',
      'how.what': 'What is an arisan?',
      'how.what.p': 'An arisan is Indonesia\'s rotating savings circle. A group agrees on a fixed contribution (iuran). Every round everyone pays in and one member who hasn\'t won yet takes the whole pot home, until every member has received it exactly once. Elsewhere it\'s called tanda, hui, susu, chit fund or tontine.',
      'how.problem': 'The problem: the bandar',
      'how.problem.p': 'Off-chain, an organiser (bandar) holds the cash and shakes the jar of names. If the bandar runs off, everyone\'s money is gone. Members who already won also tend to stop paying.',
      'how.steps': 'The flow',
      'how.s1': '<b>Start or join a circle.</b> Pick the iuran, the number of members, the round length and the winner rule. It starts by itself when full.',
      'how.s2': '<b>Pay your iuran.</b> The Pay button sends exactly the iuran to the realm. The realm holds it, not a person.',
      'how.s3': '<b>Draw.</b> Once everyone has paid or the deadline has passed, anyone can press Draw. The winner receives the pot in that same transaction.',
      'how.s4': '<b>Late payers can\'t stall the group.</b> A missed iuran becomes a public debt owed to the winner. Debt-free members win first; if a debtor wins later, the pot pays their debts to the creditors before they get the rest, so every circle can finish.',
      'how.s5': '<b>Done.</b> After N rounds every member has won exactly once. Every address keeps an on-chain reputation.',
      'how.cmp': 'Classic arisan vs ArisanKu',
      'how.c.h1': '', 'how.c.h2': 'Classic arisan', 'how.c.h3': 'ArisanKu',
      'how.c1': 'Who holds the money|the bandar|the realm (GNOT escrow)', 'how.c2': 'Who picks the winner|the bandar shakes a jar|a public rule: giliran or kocok',
      'how.c3': 'Payout|whenever the bandar likes|in the same transaction', 'how.c4': 'Someone doesn\'t pay|the round stalls|public debt owed to the winner',
      'how.c5': 'Nobody eligible|—|payers refunded, round repeats', 'how.c6': 'Reputation|word of mouth|on-chain trust score',
      'how.limits': 'Honest limits',
      'how.limits.p': 'The kocok draw uses SHA-256 entropy mixed by every join, payment and the draw itself. It is auditable and no single person controls it, but it is not a VRF: for large amounts use Giliran mode. Native GNOT only for now, on the onyx-1 testnet. Not financial advice.',
      'how.tech': 'For developers',
      'how.tech.p': 'This web app has no backend. It reads straight from the Gno.land RPC with <code>vm/qeval</code> (CircleJSON, TrustScore, TotalPaidOut) and <code>vm/qrender</code> (the realm\'s Render), and sends transactions through Adena as <code>/vm.m_call</code> messages. Everything also works directly in gnoweb.',
    },
  };

  // ------------------------------------------------------------------ state
  const S = {
    lang: localStorage.getItem('ak.lang') || ((navigator.language || '').toLowerCase().startsWith('id') ? 'id' : 'en'),
    circles: new Map(), count: 0, paidOut: 0, rounds: null, height: null,
    online: true, lastSync: 0, loaded: false,
    detail: new Map(), trust: new Map(), member: new Map(),
    wallet: { addr: null, chain: null, balance: null, busy: false },
    drafts: {}, form: null, view: '',
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function t(k, v) {
    let s = (T[S.lang] && T[S.lang][k]) ?? T.en[k] ?? k;
    if (v) for (const [a, b] of Object.entries(v)) s = s.split('{' + a + '}').join(b);
    return s;
  }
  const short = (a) => (a && a.length > 14 ? a.slice(0, 6) + '…' + a.slice(-4) : a || '');
  function gnot(u) {
    u = Math.round(Number(u) || 0);
    const neg = u < 0; u = Math.abs(u);
    const w = Math.floor(u / 1e6), f = String(u % 1e6).padStart(6, '0').replace(/0+$/, '');
    return (neg ? '−' : '') + w.toLocaleString('en-US') + (f ? '.' + f : '') + ' GNOT';
  }
  function dur(sec) {
    sec = Math.max(0, Math.floor(sec));
    const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const id = S.lang === 'id';
    const U = id ? { d: ' hari', h: ' jam', m: ' mnt', s: ' dtk' } : { d: 'd', h: 'h', m: 'm', s: 's' };
    if (d) return d + U.d + (h ? ' ' + h + U.h : '');
    if (h) return h + U.h + (m ? ' ' + m + U.m : '');
    if (m) return m + U.m + (s && m < 10 ? ' ' + s + U.s : '');
    return s + U.s;
  }
  function periodLabel(sec) {
    const id = S.lang === 'id';
    const mins = Math.round(sec / 60);
    if (mins % 10080 === 0) { const w = mins / 10080; return id ? w + ' minggu' : w + (w > 1 ? ' weeks' : ' week'); }
    if (mins % 1440 === 0) { const d = mins / 1440; return id ? d + ' hari' : d + (d > 1 ? ' days' : ' day'); }
    if (mins % 60 === 0) { const h = mins / 60; return id ? h + ' jam' : h + (h > 1 ? ' hours' : ' hour'); }
    return id ? mins + ' menit' : mins + (mins > 1 ? ' minutes' : ' minute');
  }
  const locale = () => (S.lang === 'id' ? 'id-ID' : 'en-GB');
  const fmtTime = (unix) => new Date(unix * 1000).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const gnowebURL = (path = '') => CFG.gnoweb + RPATH + path;
  function txURL(func, args = {}, send) {
    let u = CFG.gnoweb + RPATH + '$help&func=' + func;
    if (send) u += '&.send=' + encodeURIComponent(send);
    for (const [k, v] of Object.entries(args)) u += '&' + k + '=' + encodeURIComponent(v);
    return u;
  }
  const scanTx = (h) => 'https://gnoscan.io/transactions/details?txhash=' + encodeURIComponent(h) + '&chainId=' + CFG.chainId;
  const scanRealm = () => 'https://gnoscan.io/realms/details?path=' + encodeURIComponent(CFG.pkg) + '&chainId=' + CFG.chainId;

  // ------------------------------------------------------------------ chain reads
  const b64e = (s) => { const b = new TextEncoder().encode(s); let x = ''; for (const c of b) x += String.fromCharCode(c); return btoa(x); };
  const b64d = (s) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
  let rpcId = 0;
  async function rpc(method, params) {
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 20000);
    try {
      // text/plain keeps this a CORS "simple request" (no preflight); the RPC parses the JSON body anyway.
      const r = await fetch(CFG.rpc, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++rpcId, method, params }), signal: ctl.signal });
      if (!r.ok) throw new Error(t('err.rpc') + ' (' + r.status + ')');
      const j = await r.json();
      if (j.error) throw new Error(j.error.message || j.error.data || 'rpc error');
      return j.result;
    } finally { clearTimeout(to); }
  }
  async function abci(path, data) {
    const res = await rpc('abci_query', { path, data: b64e(data) });
    const rb = res.response.ResponseBase;
    if (rb.Error) { const e = new Error(((rb.Log || '').split('\n')[0] || 'query failed').slice(0, 200)); e.chain = true; throw e; }
    return rb.Data ? b64d(rb.Data) : '';
  }
  function goUnquote(q) {
    return JSON.parse(q.replace(/\\x([0-9a-fA-F]{2})/g, '\\u00$1').replace(/\\a/g, '\\u0007').replace(/\\v/g, '\\u000b'));
  }
  async function qeval(expr) {
    const out = (await abci('vm/qeval', CFG.pkg + '.' + expr)).trim();
    const m = out.match(/^\(([\s\S]*) ([\w.*\[\]]+)\)$/);
    if (!m) return out;
    if (m[2] === 'string') return goUnquote(m[1]);
    if (/int|uint/.test(m[2])) return Number(m[1]);
    if (m[2] === 'bool') return m[1] === 'true';
    return m[1];
  }
  const qrender = (path) => abci('vm/qrender', CFG.pkg + ':' + path);

  async function pool(items, n, fn) {
    const out = new Array(items.length); let i = 0;
    await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } }));
    return out;
  }

  function tableAfter(md, heading) {
    const i = md.indexOf(heading); if (i < 0) return [];
    const rows = []; let started = false;
    for (const ln of md.slice(i).split('\n').slice(1)) {
      if (ln.startsWith('|')) { started = true; rows.push(ln); } else if (started) break;
    }
    return rows.slice(2).map((r) => r.split('|').slice(1, -1).map((c) => c.trim()));
  }
  const num = (s) => Number(String(s).replace(/[^0-9.]/g, '')) || 0;
  const gnotToU = (s) => Math.round(num(s) * 1e6);

  async function loadStatus() {
    try { const st = await rpc('status', {}); S.height = Number(st.sync_info.latest_block_height); } catch (e) { /* height is cosmetic */ }
  }
  async function loadAll() {
    try {
      const [count, paid] = await Promise.all([qeval('CircleCount()'), qeval('TotalPaidOut()'), loadStatus()]);
      S.count = count; S.paidOut = paid;
      const ids = Array.from({ length: count }, (_, k) => k + 1);
      const list = await pool(ids, 6, async (id) => { const s = await qeval('CircleJSON(' + id + ')'); return s && s !== 'null' ? JSON.parse(s) : null; });
      for (const c of list) if (c) S.circles.set(c.id, c);
      try { const home = await qrender(''); const m = home.match(/###\s*(\d+)\s*\n\s*rounds decided/); if (m) S.rounds = Number(m[1]); } catch (e) { /* optional */ }
      S.online = true; S.lastSync = Date.now(); S.loaded = true;
    } catch (e) {
      console.warn('loadAll', e); S.online = false;
    }
    renderBanners(); renderNet();
  }
  async function loadDetail(id) {
    try {
      const md = await qrender('circle/' + id);
      const history = tableAfter(md, '### Round history').map((r) => ({
        round: num(r[0]), roll: !r[1].includes('🏆'), winner: r[1].replace('🏆', '').replace(/\s*\(.*of it settled their debts\)/, '').trim(), netted: gnotToU((r[1].match(/\(([\d.]+) GNOT of it settled/) || [])[1] || 0), pot: gnotToU(r[2]), paid: r[3], missed: r[4], block: r[5].replace('#', ''),
      }));
      const debts = tableAfter(md, '### Utang').map((r) => ({
        id: num(r[0]), round: num(r[1]), debtor: r[2], creditor: r[3], amount: gnotToU(r[4]), settled: /settled/.test(r[5]),
      }));
      S.detail.set(id, { history, debts, at: Date.now() });
    } catch (e) { console.warn('detail', e); }
  }
  async function loadTrust(addrs) {
    const need = addrs.filter((a) => { const x = S.trust.get(a); return !x || Date.now() - x.at > 30000; });
    await pool(need, 6, async (a) => { try { S.trust.set(a, { v: await qeval('TrustScore("' + a + '")'), at: Date.now() }); } catch (e) { /* ignore */ } });
  }
  async function loadMember(addr) {
    try {
      const md = await qrender('member/' + addr);
      const g = (re) => { const m = md.match(re); return m ? m : null; };
      const sc = g(/###\s*(\d+)\/100/), otm = g(/###\s*(\d+)\s*\/\s*(\d+)\s*\/\s*(\d+)/), wins = g(/###\s*(\d+)\s*\n\s*pots received/);
      const row = (label) => { const m = md.match(new RegExp('\\|\\s*' + label + '\\s*\\|\\s*([^|]+)\\|')); return m ? m[1].trim() : '0'; };
      const open = tableAfter(md, '### Open debts').map((r) => ({ id: num(r[0]), circle: num((r[1].match(/circle (\d+)/) || [])[1]), amount: gnotToU(r[2]) }));
      S.member.set(addr, {
        score: sc ? Number(sc[1]) : 50, onTime: otm ? +otm[1] : 0, late: otm ? +otm[2] : 0, missed: otm ? +otm[3] : 0, wins: wins ? +wins[1] : 0,
        circles: num(row('Circles joined')), settled: num(row('Debts settled')), contributed: gnotToU(row('Contributed')), received: gnotToU(row('Received')), open, at: Date.now(),
      });
    } catch (e) { console.warn('member', e); }
  }
  async function loadBalance() {
    if (!S.wallet.addr) return;
    try { const out = await abci('bank/balances/' + S.wallet.addr, ''); const m = out.match(/(\d+)ugnot/); S.wallet.balance = m ? Number(m[1]) : 0; } catch (e) { /* ignore */ }
  }

  // ------------------------------------------------------------------ derived
  const memberIdx = (c, a) => (a ? c.members.findIndex((m) => m.address === a) : -1);
  const paidCount = (c) => c.members.filter((m) => m.paid).length;
  const winners = (c) => c.members.filter((m) => m.won_round > 0).length;
  const potOf = (c) => c.contribution_ugnot * c.size;
  const nickOf = (m, i) => m.nick || short(m.address) || '#' + (i + 1);
  function nextTurn(c) {
    if (c.status !== 'running' || c.mode !== 'giliran') return -1;
    return c.members.findIndex((m) => m.won_round === 0 && m.open_debts === 0);
  }
  function canDraw(c) { return c.status === 'running' && (c.members.every((m) => m.paid) || Date.now() / 1000 > c.deadline_unix); }
  const myCircles = () => (S.wallet.addr ? [...S.circles.values()].filter((c) => memberIdx(c, S.wallet.addr) >= 0) : []);

  // ------------------------------------------------------------------ wheel SVG
  function wheel(c, opt = {}) {
    const mini = !!opt.mini, n = c.size, R = 140, cx = 200, cy = 200;
    const seatR = mini ? (n > 8 ? 26 : n > 5 ? 31 : 36) : (n > 8 ? 22 : n > 5 ? 25 : 28);
    const nt = nextTurn(c), me = S.wallet.addr;
    let lines = '', seats = '', labels = '';
    for (let i = 0; i < n; i++) {
      const a = (-90 + (i * 360) / n) * Math.PI / 180, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
      const m = c.members[i];
      let fill = '#3a3330', stroke = '#8c7f77', txt = '#efe6dc', dash = '';
      if (!m) { fill = 'none'; stroke = '#8c7f77'; dash = ' stroke-dasharray="5 5"'; }
      else if (m.open_debts > 0) { fill = '#9e2f3c'; stroke = '#f08a97'; }
      else if (m.won_round > 0) { fill = '#e9a12b'; stroke = '#fff1b8'; txt = '#3a2600'; }
      else if (c.status === 'running' && m.paid) { fill = '#2f8a5b'; stroke = '#7ee2b0'; }
      if (m && c.status === 'running' && m.paid) lines += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#7ee2b0" stroke-opacity=".35" stroke-width="2" stroke-dasharray="3 5"/>`;
      if (i === nt) seats += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${seatR + 9}" fill="#f2b632" opacity=".28"/>`;
      if (m && me && m.address === me) seats += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${seatR + 5}" fill="none" stroke="#9fb6ff" stroke-width="2.5"/>`;
      seats += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${seatR}" fill="${fill}" stroke="${stroke}" stroke-width="3"${dash}/>`;
      const ch = m ? (m.nick ? m.nick[0].toUpperCase() : String(i + 1)) : '+';
      seats += `<text x="${x.toFixed(1)}" y="${(y + 6.5).toFixed(1)}" text-anchor="middle" font-size="${mini ? 22 : 19}" font-weight="800" fill="${m ? txt : '#8c7f77'}">${esc(ch)}</text>`;
      if (m && m.won_round > 0 && !mini) seats += `<text x="${(x + seatR * .72).toFixed(1)}" y="${(y - seatR * .55).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="800" fill="#3a2600" stroke="#fff1b8" stroke-width="3" paint-order="stroke">R${m.won_round}</text>`;
      if (!mini) {
        const lx = cx + (R + seatR + 16) * Math.cos(a), ly = cy + (R + seatR + 16) * Math.sin(a) + 4;
        const anchor = Math.abs(Math.cos(a)) < 0.3 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
        const lab = m ? nickOf(m, i) : '';
        if (lab) labels += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" font-size="13" font-weight="600" fill="#e9dccf">${esc(lab.length > 12 ? lab.slice(0, 11) + '…' : lab)}</text>`;
      }
    }
    const sub = c.status === 'running' ? t('wh.round', { a: c.round, b: c.size }) : c.status === 'open' ? t('wh.open', { a: c.members.length, b: c.size }) : c.status === 'finished' ? t('wh.done') : t('st.' + c.status);
    const pot = gnot(potOf(c)).replace(' GNOT', '');
    const vb = mini ? '12 12 376 376' : '-40 -10 480 420';
    return `<svg viewBox="${vb}" role="img" aria-label="${esc(c.name)}: ${esc(sub)}" font-family="Plus Jakarta Sans, system-ui, sans-serif">
      ${mini ? `<circle cx="200" cy="200" r="188" fill="#2a1d14"/>` : ''}
      <defs><radialGradient id="pot${c.id}${mini ? 'm' : ''}" cx="50%" cy="38%" r="65%"><stop offset="0" stop-color="#fde7a8"/><stop offset="1" stop-color="#c8902a"/></radialGradient></defs>
      <circle cx="200" cy="200" r="${R}" fill="none" stroke="#6b5444" stroke-width="2" stroke-dasharray="4 7"/>
      ${mini ? '' : lines}
      <circle cx="200" cy="200" r="${mini ? 66 : 76}" fill="url(#pot${c.id}${mini ? 'm' : ''})" stroke="#fff1c4" stroke-width="3"/>
      <text x="200" y="${mini ? 212 : 200}" text-anchor="middle" font-size="${mini ? 40 : (pot.length > 6 ? 26 : 32)}" font-weight="800" fill="#3a2600">${esc(pot)}</text>
      ${mini ? '' : `<text x="200" y="222" text-anchor="middle" font-size="13" font-weight="700" fill="#5a3d08">GNOT pot</text><text x="200" y="242" text-anchor="middle" font-size="12" fill="#6b4a10">${esc(sub)}</text>`}
      ${seats}${labels}
    </svg>`;
  }
  function legend() {
    const it = [['#3a3330', 'lg.unpaid'], ['#2f8a5b', 'lg.paid'], ['#e9a12b', 'lg.won'], ['#9e2f3c', 'lg.debt'], ['rgba(242,182,50,.5)', 'lg.next']];
    return `<div class="legend">${it.map(([c, k]) => `<span><i style="background:${c}"></i>${t(k)}</span>`).join('')}</div>`;
  }

  // ------------------------------------------------------------------ views
  const app = () => $('#app');
  function statusChip(c) { return `<span class="status ${c.status}">${t('st.' + c.status)}</span>`; }
  function modeChip(c) { return `<span class="pill ${c.mode === 'kocok' ? 'won' : 'youp'}">${c.mode === 'kocok' ? '🎲 ' : '🔁 '}${t('mode.' + c.mode)}</span>`; }

  function circleCard(c) {
    const mine = memberIdx(c, S.wallet.addr) >= 0;
    let foot = '';
    if (c.status === 'open') foot = `<div class="bar"><i style="width:${(100 * c.members.length / c.size).toFixed(0)}%"></i></div><span class="small">${t('card.seats', { a: c.members.length, b: c.size })}</span>`;
    else if (c.status === 'running') foot = `<div class="bar gold"><i style="width:${(100 * paidCount(c) / c.size).toFixed(0)}%"></i></div><span class="small">${t('card.paid', { a: paidCount(c), b: c.size })}</span>`;
    else if (c.status === 'finished') foot = `<span class="small">✅ ${t('card.done', { n: winners(c) })}</span>`;
    else if (c.status === 'closed') foot = `<span class="small">🔒 ${t('st.closed')} · ${t('card.done', { n: winners(c) })}</span>`;
    return `<a class="card ccard" href="#/c/${c.id}">
      <div class="mini">${wheel(c, { mini: true })}</div>
      <div class="body">
        <div class="title">${esc(c.name)}</div>
        <div class="meta"><span>${statusChip(c)}</span><span><b>${gnot(c.contribution_ugnot)}</b> ${t('card.per')}</span><span>${t('mode.' + c.mode)} · ${periodLabel(c.period_seconds)}</span>${c.status === 'running' ? `<span>${t('card.round', { a: c.round, b: c.size })}</span>` : ''}</div>
        <div class="foot">${foot}${mine ? `<span class="me">${t('card.you')}</span>` : ''}</div>
      </div></a>`;
  }
  function skeletonCards(n = 3) { return `<div class="grid two">${Array.from({ length: n }, () => '<div class="skel" style="height:120px"></div>').join('')}</div>`; }

  const JAR = `<svg viewBox="0 0 320 340" aria-hidden="true">
    <ellipse cx="160" cy="322" rx="112" ry="12" fill="#5a3418" opacity=".18"/>
    <g class="jar-shake">
      <path d="M96 92h128c0 22 44 30 44 86v92c0 30-22 50-54 50H106c-32 0-54-20-54-50v-92c0-56 44-64 44-86z" fill="#fbf0da" stroke="#7a4a22" stroke-width="5"/>
      <g class="jar-slip">
        <rect x="88" y="200" width="56" height="20" rx="10" fill="#fff8ea" stroke="#c2412d" stroke-width="3" transform="rotate(-18 116 210)"/>
        <rect x="150" y="226" width="58" height="20" rx="10" fill="#fff8ea" stroke="#2f8a5b" stroke-width="3" transform="rotate(14 179 236)"/>
        <rect x="120" y="258" width="60" height="20" rx="10" fill="#fff8ea" stroke="#2b3f6b" stroke-width="3" transform="rotate(-6 150 268)"/>
        <rect x="176" y="184" width="54" height="20" rx="10" fill="#fff8ea" stroke="#b9771a" stroke-width="3" transform="rotate(28 203 194)"/>
        <rect x="80" y="246" width="44" height="18" rx="9" fill="#fff8ea" stroke="#8e3b6e" stroke-width="3" transform="rotate(30 102 255)"/>
      </g>
      <circle cx="214" cy="270" r="17" fill="#e9a12b" stroke="#a66d12" stroke-width="3"/><text x="214" y="276" text-anchor="middle" font-size="15" font-weight="800" fill="#5a3a00">G</text>
      <circle cx="196" cy="292" r="14" fill="#f2bf55" stroke="#a66d12" stroke-width="3"/>
      <path d="M70 172c4-30 22-44 36-52" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".55" fill="none"/>
      <rect x="84" y="44" width="152" height="40" rx="12" fill="#e9a12b" stroke="#a66d12" stroke-width="4"/>
      <rect x="96" y="80" width="128" height="16" rx="5" fill="#b9771a"/>
      <rect x="104" y="128" width="112" height="40" rx="10" fill="#5a3418"/>
      <text x="160" y="155" text-anchor="middle" font-size="20" font-weight="800" fill="#f6c766" letter-spacing="2">ARISAN</text>
    </g>
    <g font-family="Fraunces, Georgia, serif" font-weight="800" fill="#c2412d"><text x="236" y="40" font-size="25" transform="rotate(12 236 40)">kocok!</text></g>
  </svg>`;

  function viewHome() {
    const cs = [...S.circles.values()].sort((a, b) => b.id - a.id);
    const members = new Set(); cs.forEach((c) => c.members.forEach((m) => members.add(m.address)));
    const by = (s) => cs.filter((c) => c.status === s);
    const mine = myCircles();
    const stat = (v, k) => `<div class="card stat"><b>${v}</b><span>${t(k)}</span></div>`;
    const sec = (k, list, empty, cls = 'grid') => `<section class="board"><h2>${t(k)} <span class="count">${list.length}</span></h2>${list.length ? `<div class="${cls}">${list.map(circleCard).join('')}</div>` : `<div class="empty">${empty ? t(empty) : '—'}</div>`}</section>`;
    app().innerHTML = `
      <div class="hero">
        <div>
          <span class="kicker"><span class="dot"></span>${t('hero.kicker')} · onyx-1</span>
          <h1>${t('hero.title')}</h1>
          <p class="lead">${t('hero.lead')}</p>
          <div class="cta"><a class="btn btn-primary" href="#/new">＋ ${t('hero.start')}</a><a class="btn btn-ghost" href="#/how">${t('hero.how')}</a></div>
        </div>
        <div class="art">${JAR}</div>
      </div>
      <section class="ksteps">${['k1', 'k2', 'k3'].map((k, i) => `<div class="kstep"><span>${i + 1}</span><div><b>${t(k)}</b><small>${t(k + '.s')}</small></div></div>`).join('')}</section>
      <section class="stats">
        ${S.loaded ? stat(S.count, 'stat.circles') + stat(members.size, 'stat.members') + stat(S.rounds == null ? '—' : S.rounds, 'stat.rounds') + stat(gnot(S.paidOut), 'stat.paid') : Array.from({ length: 4 }, () => '<div class="skel" style="height:78px"></div>').join('')}
      </section>
      ${!S.loaded ? `<section>${skeletonCards(4)}</section>` : `
        ${S.wallet.addr ? sec('sec.mine', mine, 'empty.mine', 'grid two') : ''}
        <div class="boards">
        ${sec('sec.open', by('open'), 'empty.open')}
        ${sec('sec.running', by('running'))}
        ${sec('sec.finished', cs.filter((c) => c.status === 'finished' || c.status === 'closed'))}
        </div>
        ${IS_V1 ? '' : `<section class="card pad v1card"><h3>🗂️ ${t('v1.card')}</h3><p class="muted">${t('v1.card.t')}</p><a class="btn btn-ghost btn-sm" href="?v=1#/">${t('v1.open')} →</a></section>`}`}`;
  }

  function viewCircle(id) {
    const c = S.circles.get(id);
    if (!c) { app().innerHTML = S.loaded ? `<p class="crumbs"><a href="#/">${t('back')}</a></p><div class="empty" style="margin-top:20px">${t('notfound', { id })}</div>` : `<div style="margin-top:20px">${skeletonCards(2)}</div>`; return; }
    const det = S.detail.get(id) || { history: [], debts: [] };
    const me = S.wallet.addr, mi = memberIdx(c, me), m = mi >= 0 ? c.members[mi] : null;
    const nowS = Date.now() / 1000;
    const facts = [
      ['f.iuran', gnot(c.contribution_ugnot), t('f.iuran.s')],
      ['f.pot', gnot(potOf(c)), t('f.pot.s')],
      ['f.members', c.members.length + ' / ' + c.size, ''],
      ['f.mode', t('mode.' + c.mode + '.l'), ''],
      ['f.period', periodLabel(c.period_seconds), ''],
    ];
    if (c.status === 'running') {
      facts.push(['f.round', c.round + ' / ' + c.size, t('card.paid', { a: paidCount(c), b: c.size })]);
      facts.push(['f.deadline', `<span class="countdown" data-deadline="${c.deadline_unix}"></span>`, fmtTime(c.deadline_unix)]);
      facts.push(['f.held', gnot(c.held_ugnot), t('f.held.s')]);
    }
    facts.push(['f.creator', `<a href="#/m/${esc(c.creator)}" class="mono">${esc(short(c.creator))}</a>`, '']);

    // actions
    let act = '';
    const alt = (u) => `<div class="gnoweb-alt">${t('alt')}: <a href="${esc(u)}" target="_blank" rel="noopener">gnoweb ↗</a></div>`;
    const myDebts = det.debts.filter((d) => !d.settled && m && (d.debtor === nickOf(m, mi) || d.debtor === short(m.address)));
    if (c.status === 'open') {
      if (!m) {
        const full = c.members.length >= c.size;
        act += `<div class="field"><label for="nick">${t('a.nick')}</label><input id="nick" type="text" maxlength="16" data-draft="nick" placeholder="${t('a.nick.ph')}" autocomplete="nickname"></div>
          <button class="btn btn-green btn-block" data-act="join" ${full ? 'disabled' : ''}>${full ? t('a.full') : (S.wallet.addr ? '🤝 ' + t('a.join') : '🔌 ' + t('a.joinc'))}</button>${alt(txURL('Join', { circleID: c.id, nickname: '' }))}`;
      } else if (me === c.creator) {
        act += `<div class="hint good">${t('h.openCreator')}</div><div class="row"><button class="btn btn-primary" data-act="start" ${c.members.length < 2 ? 'disabled' : ''}>▶ ${t('a.start')}</button><button class="btn btn-ghost" data-act="cancel">${t('a.cancel')}</button></div>`;
      } else {
        act += `<div class="hint good">${t('h.openMember')}</div><button class="btn btn-ghost" data-act="leave">${t('a.leave')}</button>`;
      }
    } else if (c.status === 'running') {
      const late = nowS > c.deadline_unix;
      if (m) {
        if (m.won_round > 0) act += `<div class="hint">🏆 ${t('h.won', { r: m.won_round })}</div>`;
        if (!m.paid) act += `${late ? `<div class="hint bad">${t('h.late')}</div>` : ''}<button class="btn btn-gold btn-block" data-act="pay">💸 ${t('a.pay', { x: gnot(c.contribution_ugnot) })}</button>${alt(txURL('Pay', { circleID: c.id }, c.contribution_ugnot + 'ugnot'))}`;
        else act += `<div class="hint good">✅ ${t('h.paid')}</div>`;
        if (m.open_debts > 0) act += `<div class="hint bad">${t('h.debt')}</div>` + myDebts.map((d) => `<button class="btn btn-red" data-act="settle" data-debt="${d.id}" data-amount="${d.amount}">${t('a.settle', { x: gnot(d.amount) })} → ${esc(d.creditor)}</button>`).join('');
      }
      const ready = canDraw(c);
      const nt = nextTurn(c);
      if (c.mode === 'giliran' && nt >= 0) act += `<div class="hint">🔁 ${t('h.next', { n: '<b>' + esc(nickOf(c.members[nt], nt)) + '</b>' })}</div>`;
      if (c.mode === 'kocok') act += `<div class="hint">🎲 ${t('h.kocok')}</div>`;
      act += ready
        ? `<div class="hint good">${c.members.every((x) => x.paid) ? t('h.drawAll') : t('h.drawReady')}</div><button class="btn btn-primary btn-block" data-act="draw">${c.mode === 'kocok' ? '🎲 ' + t('a.draw') : '🏆 ' + t('a.drawg')}</button>${alt(txURL('Draw', { circleID: c.id }))}`
        : `<button class="btn btn-primary btn-block" disabled>${c.mode === 'kocok' ? '🎲 ' + t('a.draw') : '🏆 ' + t('a.drawg')}</button><div class="hint">${t('h.drawWait', { d: `<span class="countdown" data-deadline="${c.deadline_unix}"></span>` })}</div>`;
      if (!S.wallet.addr) act += `<div class="gnoweb-alt">${t('readonly')}</div>`;
    } else if (c.status === 'finished') {
      act += `<div class="hint good">🎉 ${t('h.finished')}</div>`;
    } else if (c.status === 'closed') {
      act += `<div class="hint">🔒 ${t('h.closed')}</div>`;
    } else {
      act += `<div class="hint">${t('h.cancelled')}</div>`;
    }

    // members
    const tr = (a) => { const x = S.trust.get(a); return x ? x.v : null; };
    const trustBadge = (a) => { const v = tr(a); if (v == null) return ''; const col = v >= 60 ? '#2f8a5b' : v >= 40 ? '#e9a12b' : '#c2412d'; return `<span class="trust" title="${t('m.trust')}"><i><b style="width:${v}%;background:${col}"></b></i>${v}</span>`; };
    const mlist = c.members.map((x, i) => {
      const tags = [];
      if (me && x.address === me) tags.push(`<span class="pill youp">${t('m.you')}</span>`);
      if (c.status === 'running') tags.push(x.paid ? `<span class="pill paid">✓ ${t('m.paid')}</span>` : `<span class="pill unpaid">⏳ ${t('m.unpaid')}</span>`);
      if (x.won_round > 0) tags.push(`<span class="pill won">🏆 ${t('m.won', { r: x.won_round })}</span>`);
      if (x.open_debts > 0) tags.push(`<span class="pill debt">⚠ ${t('m.debt', { n: x.open_debts })}</span>`);
      return `<div class="mitem"><span class="avatar" style="background:${SEAT_COLORS[i % SEAT_COLORS.length]}">${i + 1}</span>
        <div class="grow mrow"><div><a href="#/m/${esc(x.address)}">${esc(x.nick || short(x.address))}</a><span class="addr">${esc(short(x.address))} · ${trustBadge(x.address) || '…'}</span></div></div>
        <div class="tags">${tags.join('')}</div></div>`;
    }).join('') + (c.status === 'open' ? Array.from({ length: c.size - c.members.length }, (_, k) => `<div class="mitem" style="border-style:dashed;background:transparent"><span class="avatar" style="background:#d9c7aa">${c.members.length + k + 1}</span><div class="grow muted">${t('lg.empty')}</div></div>`).join('') : '');

    const hist = det.history.length ? `<ol class="timeline">${det.history.map((h) => `<li><span class="rbadge ${h.roll ? 'roll' : ''}">R${h.round}</span><div class="txt">${h.roll ? t('hist.roll') : t('hist.won', { n: esc(h.winner), p: gnot(h.pot) })}${h.netted ? ' ' + t('hist.netted', { x: gnot(h.netted) }) : ''}<div class="sub">${t('hist.sub', { paid: esc(h.paid), missed: esc(h.missed), b: esc(h.block) })}</div></div></li>`).join('')}</ol>` : `<div class="empty">${t('hist.none')}</div>`;
    const debts = det.debts.length ? `<ol class="timeline">${det.debts.map((d) => `<li><span class="rbadge" style="background:${d.settled ? 'var(--daun-bg)' : 'var(--cabai-bg)'};color:${d.settled ? 'var(--daun)' : 'var(--cabai)'}">#${d.id}</span><div class="txt">${t('debt.row', { d: esc(d.debtor), x: gnot(d.amount), c: esc(d.creditor), r: d.round })}<div class="sub">${d.settled ? '✅ ' + t('debt.settled') : `<button class="btn btn-sm btn-red" data-act="settle" data-debt="${d.id}" data-amount="${d.amount}">${t('a.settleFor')}</button> <a href="${esc(txURL('PayDebt', { debtID: d.id }, d.amount + 'ugnot'))}" target="_blank" rel="noopener">gnoweb ↗</a>`}</div></div></li>`).join('')}</ol>` : `<div class="empty">${t('debt.none')}</div>`;

    const url = location.origin + location.pathname + location.search + '#/c/' + c.id;
    const msg = t('share.msg', { n: c.name, x: gnot(c.contribution_ugnot), s: c.size, m: t('mode.' + c.mode.toLowerCase()) + ', ' + periodLabel(c.period_seconds), u: url });

    app().innerHTML = `
      <p class="crumbs"><a href="#/">${t('back')}</a></p>
      <div class="chead"><h1>${esc(c.name)}</h1>${statusChip(c)}${modeChip(c)}<span class="muted mono">#${c.id}</span></div>
      <div class="cgrid">
        <div class="card wheelcard">${wheel(c)}${legend()}</div>
        <div class="grid">
          <div class="card actionbox"><h3 style="margin:0">${t('a.title')}</h3>${act}</div>
          <div class="card"><dl class="facts" style="margin:0">${facts.map(([k, v, s]) => `<div><dt>${t(k)}</dt><dd>${v}${s ? `<small>${s}</small>` : ''}</dd></div>`).join('')}</dl></div>
        </div>
      </div>
      <div class="grid two" style="margin-top:16px">
        <section class="card pad" style="margin:0"><h3>${t('s.members')} <span class="muted small">${c.members.length}/${c.size}</span></h3><div class="mlist">${mlist}</div></section>
        <div class="grid">
          <section class="card pad" style="margin:0"><h3>${t('s.history')}</h3>${hist}</section>
          <section class="card pad" style="margin:0"><h3>${t('s.debts')}</h3><p class="small muted" style="margin-top:0">${t('debt.note')}</p>${debts}</section>
        </div>
      </div>
      <div class="grid two" style="margin-top:16px">
        ${c.status === 'open' ? `<section class="card pad" style="margin:0"><h3>${t('s.share')}</h3><div class="share"><a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">💬 ${t('share.wa')}</a><button class="btn btn-ghost" data-act="copy" data-url="${esc(url)}">🔗 ${t('share.copy')}</button></div></section>` : ''}
        <section class="card pad" style="margin:0"><h3>${t('s.data')}</h3><div class="share">
          <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="${esc(gnowebURL(':circle/' + c.id))}">${t('data.gnoweb')} ↗</a>
          <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="${esc(gnowebURL('$help&func=CircleJSON&circleID=' + c.id))}">${t('data.json', { id: c.id })} ↗</a>
          <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="${esc(scanRealm())}">${t('data.scan')} ↗</a></div></section>
      </div>`;
    restoreDrafts(); tick();
  }

  function viewMember(addr) {
    const d = S.member.get(addr);
    const isMe = S.wallet.addr === addr;
    const list = [...S.circles.values()].filter((c) => memberIdx(c, addr) >= 0).sort((a, b) => b.id - a.id);
    const nick = (() => { for (const c of list) { const m = c.members[memberIdx(c, addr)]; if (m.nick) return m.nick; } return short(addr); })();
    let body;
    if (!d) body = '<div class="skel" style="height:160px;margin-top:16px"></div>';
    else {
      const v = d.score, col = v >= 60 ? '#2f8a5b' : v >= 40 ? '#e9a12b' : '#c2412d', C = 2 * Math.PI * 50;
      const g = `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" fill="none" stroke="#f0e2c8" stroke-width="12"/><circle cx="60" cy="60" r="50" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(C * v / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 60 60)"/><text x="60" y="68" text-anchor="middle" font-size="30" font-weight="800" fill="#2a1d14" font-family="Fraunces, Georgia, serif">${v}</text></svg>`;
      const row = (k, val) => `<tr><td>${t(k)}</td><td class="num"><b>${val}</b></td></tr>`;
      body = `<div class="grid two" style="margin-top:16px;align-items:start">
        <div class="card pad"><div class="gauge">${g}<div><b style="font-size:18px;text-transform:capitalize">${t('mem.score')}</b><p class="small muted" style="margin:6px 0 0">${t('mem.rule')}</p></div></div></div>
        <div class="card pad"><table class="tbl">${row('mem.otm', d.onTime + ' / ' + d.late + ' / ' + d.missed)}${row('mem.wins', d.wins)}${row('mem.circles', d.circles)}${row('mem.settled', d.settled)}${row('mem.contrib', gnot(d.contributed))}${row('mem.recv', gnot(d.received))}</table></div>
      </div>
      ${d.open.length ? `<section class="card pad"><h3>${t('mem.open')}</h3>${d.open.map((o) => `<div class="row" style="display:flex;gap:10px;align-items:center;margin-top:8px"><span>#${o.id} · <a href="#/c/${o.circle}">circle ${o.circle}</a> · <b>${gnot(o.amount)}</b></span><button class="btn btn-sm btn-red" data-act="settle" data-debt="${o.id}" data-amount="${o.amount}">${t('a.settleFor')}</button></div>`).join('')}</section>` : ''}`;
    }
    app().innerHTML = `<p class="crumbs"><a href="#/">${t('back')}</a></p>
      <div class="chead"><h1>👤 ${esc(nick)}</h1>${isMe ? `<span class="pill youp">${t('mem.isyou')}</span>` : ''}</div>
      <div class="mono muted small" style="word-break:break-all">${esc(addr)} · <a href="${esc(gnowebURL(':member/' + addr))}" target="_blank" rel="noopener">gnoweb ↗</a></div>
      ${body}
      <section><h2>${t('mem.list')} <span class="count">${list.length}</span></h2>${list.length ? `<div class="grid two">${list.map(circleCard).join('')}</div>` : `<div class="empty">—</div>`}</section>`;
  }

  function viewMe() {
    if (S.wallet.addr) { location.replace('#/m/' + S.wallet.addr); return; }
    app().innerHTML = `<div class="card pad" style="margin-top:22px;text-align:center"><div style="font-size:46px">👛</div><h1 style="font-size:30px;margin:6px 0">${t('me.title')}</h1><p class="muted">${t('me.lead')}</p><button class="btn btn-gold" data-act="connect">${t('w.connect')}</button></div>`;
  }

  // create form
  const TEXT_RE = /^[A-Za-z0-9 \-_.,'&!]*$/;
  function formState() {
    if (!S.form) S.form = { name: '', nick: '', iuran: '0.25', size: 5, period: 10080, custom: '', mode: 'giliran' };
    return S.form;
  }
  function validate(f) {
    const e = {};
    const name = f.name.trim(), nick = f.nick.trim();
    if (name.length < 1 || name.length > 40 || !TEXT_RE.test(name)) e.name = t('v.name');
    if (nick.length > 16 || !TEXT_RE.test(nick)) e.nick = t('v.nick');
    const ok = /^\d+(\.\d{1,6})?$/.test(f.iuran.trim()); const u = ok ? Math.round(Number(f.iuran) * 1e6) : 0;
    if (!ok || u < LIMITS.minC || u > LIMITS.maxC) e.iuran = t('v.iuran');
    if (!(f.size >= 2 && f.size <= 12)) e.size = t('v.size');
    if (!(f.period >= 1 && f.period <= LIMITS.maxP)) e.period = t('v.period');
    return { e, u };
  }
  function viewNew() {
    const f = formState();
    const presets = [5, 60, 1440, 10080, 43200];
    app().innerHTML = `<div class="cgrid" style="margin-top:20px">
      <div class="card wheelcard" id="pv"></div>
      <form class="card pad formgrid" id="newform" novalidate>
        <div><h1 style="font-size:30px">${t('new.title')}</h1><p class="muted" style="margin:6px 0 0">${t('new.lead')}</p></div>
        <div class="field"><label for="f-name">${t('new.name')}</label><input id="f-name" name="name" type="text" maxlength="40" placeholder="${t('new.name.ph')}" value="${esc(f.name)}"><span class="help" id="e-name"></span></div>
        <div class="pair">
          <div class="field"><label for="f-nick">${t('new.nick')}</label><input id="f-nick" name="nick" type="text" maxlength="16" placeholder="${t('a.nick.ph')}" value="${esc(f.nick)}"><span class="help" id="e-nick"></span></div>
          <div class="field"><label for="f-iuran">${t('new.iuran')}</label><input id="f-iuran" name="iuran" type="text" inputmode="decimal" value="${esc(f.iuran)}"><span class="help" id="e-iuran"></span></div>
        </div>
        <div class="field"><label for="f-size">${t('new.size')}: <b id="sizev">${f.size}</b></label><input id="f-size" name="size" type="range" min="2" max="12" value="${f.size}" style="accent-color:#5a3418"></div>
        <div class="field"><label>${t('new.period')}</label><div class="presets">${presets.map((p) => `<button type="button" class="chip" data-period="${p}" aria-pressed="${f.period === p}">${t('p.' + p)}</button>`).join('')}</div>
          <div style="display:flex;gap:8px;align-items:center"><input id="f-custom" type="number" min="1" max="${LIMITS.maxP}" style="max-width:130px" value="${presets.includes(f.period) ? '' : f.period}" placeholder="${f.period}"><span class="help">${t('new.custom')}</span></div><span class="help" id="e-period"></span></div>
        <div class="field"><label>${t('new.mode')}</label><div class="seg">
          <button type="button" data-mode="giliran" aria-pressed="${f.mode === 'giliran'}"><b>🔁 ${t('mode.giliran')}</b><span>${t('new.giliran.d')}</span></button>
          <button type="button" data-mode="kocok" aria-pressed="${f.mode === 'kocok'}"><b>🎲 ${t('mode.kocok')}</b><span>${t('new.kocok.d')}</span></button></div></div>
        <div class="hint summary" id="summary"></div>
        <button class="btn btn-primary btn-block" type="submit">🫙 ${t('new.submit')}</button>
        <div class="gnoweb-alt" id="newalt"></div>
      </form></div>`;
    updateNew();
    const form = $('#newform');
    form.addEventListener('input', (ev) => {
      const el = ev.target;
      if (el.id === 'f-name') f.name = el.value; if (el.id === 'f-nick') f.nick = el.value; if (el.id === 'f-iuran') f.iuran = el.value;
      if (el.id === 'f-size') { f.size = Number(el.value); $('#sizev').textContent = f.size; }
      if (el.id === 'f-custom' && el.value) { f.period = Number(el.value); $$('[data-period]').forEach((b) => b.setAttribute('aria-pressed', 'false')); }
      updateNew();
    });
    form.addEventListener('click', (ev) => {
      const p = ev.target.closest('[data-period]'), md = ev.target.closest('[data-mode]');
      if (p) { f.period = Number(p.dataset.period); $$('[data-period]').forEach((b) => b.setAttribute('aria-pressed', String(b === p))); $('#f-custom').value = ''; updateNew(); }
      if (md) { f.mode = md.dataset.mode; $$('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b === md))); updateNew(); }
    });
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const { e } = validate(f);
      if (Object.keys(e).length) { updateNew(true); return; }
      const before = S.wallet.addr ? new Set([...S.circles.values()].filter((c) => c.creator === S.wallet.addr).map((c) => c.id)) : new Set();
      const ok = await doTx('CreateCircle', [f.name.trim(), f.nick.trim(), f.iuran.trim(), f.size, f.period, f.mode]);
      if (ok) {
        const mine = [...S.circles.values()].filter((c) => c.creator === S.wallet.addr && !before.has(c.id)).sort((a, b) => b.id - a.id);
        S.form = null;
        location.hash = mine.length ? '#/c/' + mine[0].id : '#/';
      }
    });
  }
  function updateNew(showAll) {
    const f = formState(); const { e, u } = validate(f);
    for (const k of ['name', 'nick', 'iuran', 'period']) {
      const el = $('#e-' + k); if (!el) continue;
      const show = e[k] && (showAll || (k === 'name' ? f.name.length > 0 : true));
      el.textContent = show ? e[k] : ''; el.style.color = show ? 'var(--cabai)' : '';
      const inp = $('#f-' + k); if (inp) inp.classList.toggle('invalid', !!show);
    }
    const pv = { id: 0, name: f.name || '…', status: 'open', mode: f.mode, contribution_ugnot: u || 0, size: f.size, period_seconds: f.period * 60, members: [{ address: S.wallet.addr || 'g1you', nick: f.nick || (S.lang === 'id' ? 'Kamu' : 'You'), paid: false, won_round: 0, open_debts: 0 }] };
    $('#pv').innerHTML = `<div class="legend" style="font-weight:700;color:#f6c766">${t('new.preview')} · ${esc(f.name || '…')}</div>${wheel(pv)}`;
    $('#summary').innerHTML = u ? t('new.summary', { x: gnot(u), n: f.size, t: gnot(u * f.size) }) + ` · ${periodLabel(f.period * 60)} / ${S.lang === 'id' ? 'putaran' : 'round'}` : '';
    $('#newalt').innerHTML = `${t('alt')}: <a target="_blank" rel="noopener" href="${esc(txURL('CreateCircle', { name: f.name, nickname: f.nick, contribution: f.iuran, members: f.size, periodMinutes: f.period, mode: f.mode }))}">gnoweb ↗</a>`;
  }

  function viewHow() {
    const rows = ['how.c1', 'how.c2', 'how.c3', 'how.c4', 'how.c5', 'how.c6'].map((k) => t(k).split('|'));
    app().innerHTML = `<div style="margin-top:22px"><h1 style="font-size:clamp(30px,6vw,44px)">${t('how.title')}</h1></div>
      <div class="grid two" style="margin-top:16px">
        <section class="card pad" style="margin:0"><h3>🫙 ${t('how.what')}</h3><p>${t('how.what.p')}</p></section>
        <section class="card pad" style="margin:0"><h3>🏃 ${t('how.problem')}</h3><p>${t('how.problem.p')}</p></section>
      </div>
      <section class="card pad"><h3>${t('how.steps')}</h3><ol class="steps">${['how.s1', 'how.s2', 'how.s3', 'how.s4', 'how.s5'].map((k) => `<li><span>${t(k)}</span></li>`).join('')}</ol></section>
      <section class="card pad"><h3>${t('how.cmp')}</h3><div class="tblwrap"><table class="tbl compare"><thead><tr><th></th><th>${t('how.c.h2')}</th><th>${t('how.c.h3')}</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table></div></section>
      <div class="grid two">
        <section class="card pad" style="margin:0"><h3>⚖️ ${t('how.limits')}</h3><p>${t('how.limits.p')}</p></section>
        <section class="card pad" style="margin:0"><h3>🛠 ${t('how.tech')}</h3><p>${t('how.tech.p')}</p><p class="small"><a href="https://github.com/muhamadrizki025/arisanku" target="_blank" rel="noopener">GitHub ↗</a> · <a href="${esc(gnowebURL('$source'))}" target="_blank" rel="noopener">realm source ↗</a> · <a href="${esc(CFG.gnoweb + CFG.lib.replace('gno.land', ''))}" target="_blank" rel="noopener">p/…/arisan/v0 ↗</a></p></section>
      </div>`;
  }

  // ------------------------------------------------------------------ router
  function route() {
    const h = location.hash.replace(/^#/, '') || '/';
    const parts = h.split('/').filter(Boolean);
    let nav = 'home';
    if (parts[0] === 'c' && parts[1]) { S.view = 'c:' + parts[1]; viewCircle(Number(parts[1])); nav = ''; loadCircleExtras(Number(parts[1])); }
    else if (parts[0] === 'm' && parts[1]) { S.view = 'm:' + parts[1]; viewMember(parts[1]); nav = S.wallet.addr === parts[1] ? 'me' : ''; loadMemberExtras(parts[1]); }
    else if (parts[0] === 'new') { S.view = 'new'; viewNew(); nav = 'new'; }
    else if (parts[0] === 'how') { S.view = 'how'; viewHow(); nav = 'how'; }
    else if (parts[0] === 'me') { S.view = 'me'; viewMe(); nav = 'me'; }
    else { S.view = 'home'; viewHome(); }
    $$('#tabs a').forEach((a) => a.classList.toggle('active', a.dataset.nav === nav));
    document.title = 'ArisanKu — ' + (S.view.startsWith('c:') && S.circles.get(Number(parts[1])) ? S.circles.get(Number(parts[1])).name : t('tagline'));
  }
  async function loadCircleExtras(id) {
    const c = S.circles.get(id);
    await Promise.all([loadDetail(id), c ? loadTrust(c.members.map((m) => m.address)) : null]);
    if (S.view === 'c:' + id && !isTyping()) viewCircle(id);
  }
  async function loadMemberExtras(a) { await loadMember(a); if (S.view === 'm:' + a) viewMember(a); }
  const isTyping = () => { const el = document.activeElement; return el && (el.tagName === 'INPUT' || el.tagName === 'SELECT'); };
  function rerender() { if (S.view === 'new') return; if (isTyping()) return; const y = window.scrollY; route(); window.scrollTo(0, y); }

  function restoreDrafts() { $$('[data-draft]').forEach((el) => { el.value = S.drafts[el.dataset.draft] || ''; el.addEventListener('input', () => { S.drafts[el.dataset.draft] = el.value; }); }); }
  function tick() {
    const now = Date.now() / 1000;
    $$('[data-deadline]').forEach((el) => {
      const d = Number(el.dataset.deadline) - now;
      el.textContent = d >= 0 ? t('cd.left', { d: dur(d) }) : t('cd.passed', { d: dur(-d) });
      el.classList.toggle('late', d < 0);
    });
  }

  // ------------------------------------------------------------------ wallet
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function waitAdena(ms) { const end = Date.now() + ms; while (!window.adena && Date.now() < end) await sleep(100); return !!window.adena; }
  function setAccount(d) { S.wallet.addr = d && d.address || null; S.wallet.chain = d && d.chainId || null; }
  async function refreshAccount() {
    try { const a = await window.adena.GetAccount(); if (a && a.status === 'success') setAccount(a.data); else setAccount(null); } catch (e) { setAccount(null); }
    await loadBalance(); renderWallet(); renderBanners(); rerender();
  }
  async function connect() {
    if (!window.adena) { showInstall(); return false; }
    S.wallet.busy = true; renderWallet();
    try {
      const r = await window.adena.AddEstablish('ArisanKu');
      if (r && r.status === 'failure' && r.type !== 'ALREADY_CONNECTED') throw new Error(r.message || r.type);
      const a = await window.adena.GetAccount();
      if (!a || a.status !== 'success') throw new Error((a && (a.message || a.type)) || 'GetAccount failed');
      setAccount(a.data); localStorage.setItem('ak.connected', '1');
      if (S.wallet.chain && S.wallet.chain !== CFG.chainId) await ensureNetwork();
      await loadBalance();
      return true;
    } catch (e) { toast('err', esc(e.message || String(e))); return false; }
    finally { S.wallet.busy = false; renderWallet(); renderBanners(); rerender(); }
  }
  async function ensureNetwork() {
    let chain = S.wallet.chain;
    try { const a = await window.adena.GetAccount(); if (a && a.data) chain = a.data.chainId; } catch (e) { /* keep */ }
    if (!chain || chain === CFG.chainId) { S.wallet.chain = CFG.chainId; return true; }
    let r = await window.adena.SwitchNetwork(CFG.chainId);
    if (r && r.status !== 'success' && /UNADDED|NOT_INITIALIZED/i.test(String(r.type))) {
      await window.adena.AddNetwork({ chainId: CFG.chainId, chainName: CFG.chainName, rpcUrl: CFG.rpc });
      r = await window.adena.SwitchNetwork(CFG.chainId);
    }
    if (r && (r.status === 'success' || r.type === 'REDUNDANT_CHANGE_REQUEST')) { S.wallet.chain = CFG.chainId; renderBanners(); return true; }
    throw new Error(t('err.network'));
  }
  function chainError(res) {
    if (!res) return 'no response';
    const d = res.data || {};
    const log = (d.deliverTx && (d.deliverTx.log || d.deliverTx.ResponseBase && d.deliverTx.ResponseBase.Log)) || (d.checkTx && (d.checkTx.log || d.checkTx.ResponseBase && d.checkTx.ResponseBase.Log)) || '';
    const m = String(log || res.message || '').match(/panic: ([^\n]+)|msg: ([^\n]+)|"([^"]{6,200})"/);
    return (m ? (m[1] || m[2] || m[3]) : (res.message || res.type || 'error')).slice(0, 220);
  }
  async function doTx(func, args, send) {
    if (!S.wallet.addr) { const ok = await connect(); if (!ok || !S.wallet.addr) return false; }
    let wait;
    try {
      await ensureNetwork();
      wait = toast('wait', t('tx.wait', { f: func }), 0);
      const res = await window.adena.DoContract({
        messages: [{ type: '/vm.m_call', value: { caller: S.wallet.addr, send: send || '', pkg_path: CFG.pkg, func, args: args.map(String) } }],
        gasFee: CFG.gasFee, gasWanted: CFG.gasWanted, memo: 'ArisanKu web',
      });
      wait.remove();
      if (!res || res.status !== 'success') throw new Error(chainError(res));
      const hash = res.data && res.data.hash;
      toast('ok', t('tx.ok', { f: func, h: (res.data && res.data.height) || '—' }) + (hash ? ` <a href="${esc(scanTx(hash))}" target="_blank" rel="noopener">${t('tx.view')} ↗</a>` : ''), 9000);
      await loadAll(); await loadBalance(); renderWallet();
      return true;
    } catch (e) {
      if (wait) wait.remove();
      toast('err', t('tx.fail', { e: esc(e.message || String(e)) }), 12000);
      return false;
    }
  }

  // ------------------------------------------------------------------ actions
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act; const id = Number((S.view.match(/^c:(\d+)/) || [])[1]);
    const c = S.circles.get(id);
    if (act === 'connect') { await connect(); return; }
    if (act === 'copy') { try { await navigator.clipboard.writeText(b.dataset.url); toast('ok', t('share.copied'), 3000); } catch (e) { prompt('URL', b.dataset.url); } return; }
    b.disabled = true;
    try {
      if (act === 'join') await doTx('Join', [id, (S.drafts.nick || '').trim()]);
      else if (act === 'pay') await doTx('Pay', [id], c.contribution_ugnot + 'ugnot');
      else if (act === 'start') await doTx('Start', [id]);
      else if (act === 'cancel') await doTx('Cancel', [id]);
      else if (act === 'leave') await doTx('Leave', [id]);
      else if (act === 'settle') await doTx('PayDebt', [Number(b.dataset.debt)], b.dataset.amount + 'ugnot');
      else if (act === 'draw') {
        const beforeWon = new Map(c.members.map((m) => [m.address, m.won_round])); const round = c.round; const pot = c.held_ugnot;
        const ok = await doTx('Draw', [id]);
        if (ok) {
          const c2 = S.circles.get(id);
          const w = c2 && c2.members.findIndex((m) => m.won_round === round && beforeWon.get(m.address) === 0);
          if (c2 && w >= 0) celebrate(nickOf(c2.members[w], w), pot);
          else toast('ok', t('roll.toast'), 7000);
        }
      }
    } finally {
      b.disabled = false;
      if (id) await loadCircleExtras(id);
      else { const mm = S.view.match(/^m:(.+)$/); if (mm) await loadMemberExtras(mm[1]); else rerender(); }
    }
  });

  // ------------------------------------------------------------------ chrome
  function toast(kind, html, ms = 6000) {
    const el = document.createElement('div'); el.className = 'toast ' + kind;
    el.innerHTML = (kind === 'wait' ? '<span class="spin"></span>' : kind === 'ok' ? '✅' : kind === 'err' ? '⚠️' : '') + `<div>${html}</div><button class="x" aria-label="${t('close')}">×</button>`;
    el.querySelector('.x').onclick = () => el.remove();
    $('#toasts').appendChild(el);
    if (ms) setTimeout(() => el.remove(), ms);
    return el;
  }
  function celebrate(name, pot) {
    const wrap = document.createElement('div'); wrap.className = 'celebrate';
    wrap.innerHTML = `<div class="box" role="dialog" aria-modal="true"><div class="trophy">🏆</div><h3>${t('win.title', { n: esc(name) })}</h3><p>${t('win.body', { p: gnot(pot) })}</p><button class="btn btn-gold">${t('win.ok')}</button></div>`;
    const conf = document.createElement('div'); conf.className = 'confetti';
    const cols = ['#e9a12b', '#c2412d', '#2f8a5b', '#2b3f6b', '#f6c766', '#8e3b6e'];
    for (let i = 0; i < 90; i++) { const p = document.createElement('i'); p.style.left = Math.random() * 100 + 'vw'; p.style.background = cols[i % cols.length]; p.style.animationDuration = 2.2 + Math.random() * 2.2 + 's'; p.style.animationDelay = Math.random() * .8 + 's'; conf.appendChild(p); }
    const close = () => { wrap.remove(); conf.remove(); };
    wrap.querySelector('button').onclick = close; wrap.onclick = (e) => { if (e.target === wrap) close(); };
    document.body.append(wrap, conf); setTimeout(() => conf.remove(), 6000);
  }
  function showInstall() {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="card" role="dialog" aria-modal="true"><div style="font-size:40px">🦊</div><h3>${t('install.title')}</h3><p class="muted">${t('install.body')}</p><div class="share"><a class="btn btn-gold" href="https://www.adena.app" target="_blank" rel="noopener">${t('install.go')} ↗</a><a class="btn btn-ghost" href="https://faucet.gno.land" target="_blank" rel="noopener">${t('install.faucet')} ↗</a><button class="btn btn-ghost" data-close>${t('close')}</button></div></div>`;
    m.onclick = (e) => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); };
    document.body.appendChild(m);
  }
  function renderWallet() {
    const b = $('#walletbtn');
    if (S.wallet.busy) { b.className = 'walletbtn'; b.textContent = t('w.connecting'); return; }
    if (S.wallet.addr) {
      b.className = 'walletbtn connected';
      b.innerHTML = `<span class="dot"></span><span class="mono">${esc(short(S.wallet.addr))}</span>${S.wallet.balance != null ? `<span class="bal">${gnot(S.wallet.balance).replace(/(\.\d{2})\d+/, '$1')}</span>` : ''}`;
      b.onclick = () => { location.hash = '#/m/' + S.wallet.addr; };
      b.title = S.wallet.addr;
    } else {
      b.className = 'walletbtn'; b.innerHTML = '👛 <span class="wl-long">' + t('w.connect') + '</span><span class="wl-short">Adena</span>'; b.onclick = () => connect(); b.title = '';
    }
  }
  function renderNet() {
    $('#netdot').className = 'dot' + (S.online ? '' : ' off');
    $('#nettext').textContent = 'onyx-1' + (S.height ? ' · ' + t('live', { h: S.height.toLocaleString('en-US') }) : '');
  }
  function renderBanners() {
    let h = '';
    if (IS_V1) h += `<div class="banner"><span class="ico">🗂️</span><div><b>${t('v1.banner')}</b> ${t('v1.banner.t')}</div><a class="btn btn-sm btn-gold" href="${location.pathname}#/">${t('v1.go2')} →</a></div>`;
    if (!S.online) h += `<div class="banner err"><span class="ico">📡</span><div><b>${t('b.rpc')}</b>${t('b.rpc.t')}</div></div>`;
    if (!window.adena && localStorage.getItem('ak.hideRO') !== '1') h += `<div class="banner"><span class="ico">👀</span><div><b>${t('b.noadena')}</b>${t(IS_TOUCH ? 'b.noadena.m' : 'b.noadena.t')}</div>${IS_TOUCH ? `<button class="btn btn-sm btn-ghost" data-copy-link>🔗 ${t('b.copy')}</button>` : ''}<a class="btn btn-sm btn-gold" href="https://www.adena.app" target="_blank" rel="noopener">${t('b.install')} ↗</a><button class="x linkish" data-hide-ro aria-label="${t('close')}">×</button></div>`;
    if (S.wallet.addr && S.wallet.chain && S.wallet.chain !== CFG.chainId) h += `<div class="banner warn"><span class="ico">🔀</span><div><b>${t('b.net')}</b>${t('b.net.t')}</div><button class="btn btn-sm btn-gold" data-switch>${t('b.switch')}</button></div>`;
    $('#banners').innerHTML = h;
    const cp = $('[data-copy-link]'); if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(location.href); toast('ok', t('b.copy') + ' ✓'); } catch (e) { toast('err', esc(location.href)); } };
    const hide = $('[data-hide-ro]'); if (hide) hide.onclick = () => { localStorage.setItem('ak.hideRO', '1'); renderBanners(); };
    const sw = $('[data-switch]'); if (sw) sw.onclick = async () => { try { await ensureNetwork(); } catch (e) { toast('err', esc(e.message)); } };
  }
  function applyLang() {
    document.documentElement.lang = S.lang;
    $$('[data-i18n]').forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
    $$('.langtoggle button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === S.lang)));
    renderWallet(); renderBanners(); renderNet();
  }
  $$('.langtoggle button').forEach((b) => b.addEventListener('click', () => { S.lang = b.dataset.lang; localStorage.setItem('ak.lang', S.lang); applyLang(); const y = scrollY; route(); scrollTo(0, y); }));
  $('#lnk-realm').href = gnowebURL(''); $('#lnk-pkg').href = CFG.gnoweb + CFG.lib.replace('gno.land', ''); $('#lnk-scan').href = scanRealm();

  // ------------------------------------------------------------------ boot
  window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });
  applyLang(); route();
  (async () => {
    await loadAll(); rerender();
    const has = await waitAdena(1500);
    if (has) {
      try {
        if (window.adena.On) {
          window.adena.On('changedAccount', () => refreshAccount());
          window.adena.On('changedNetwork', () => refreshAccount());
        }
      } catch (e) { /* older Adena */ }
      if (localStorage.getItem('ak.connected') === '1') await refreshAccount();
    }
    renderWallet(); renderBanners(); rerender();
  })();
  setInterval(tick, 1000);
  setInterval(async () => { if (document.hidden) return; await loadAll(); await loadBalance(); renderWallet(); rerender(); const m = S.view.match(/^c:(\d+)/); if (m) loadCircleExtras(Number(m[1])); }, CFG.refreshMs);
  window.ArisanKu = { CFG, S, qeval, qrender, reload: async () => { await loadAll(); rerender(); } };
})();

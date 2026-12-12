export function GuideSection() {
  const steps = [
    {
      index: '01. Tempel Teks atau Poster',
      body: 'Salin pesan WhatsApp, email undangan, atau cukup tekan Ctrl+V / unggah gambar poster acara. Waktu relatif seperti "besok" atau "Sabtu depan" otomatis dikonversi ke tanggal akurat.',
    },
    {
      index: '02. Periksa & Sunting Preview',
      body: 'Gemini menghasilkan JSON terstruktur (title, start_datetime, end_datetime, location, description) dalam zona waktu Asia/Jakarta (WIB) yang langsung bisa Anda ubah.',
    },
    {
      index: '03. Simpan ke Kalender',
      body: 'Klik Simpan ke Google Calendar untuk membuka draf acara siap simpan di tab baru, atau pilih Download .ics untuk mengimpor ke Apple Calendar dan Outlook.',
    },
  ];

  return (
    <section
      id="cara-pakai"
      aria-labelledby="guide-heading"
      className="border-t border-slate-200 pt-10 space-y-6"
    >
      <div>
        <h2 id="guide-heading" className="text-lg font-semibold text-slate-900">
          Alur Kerja Singkat
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Dari pengumuman acak atau gambar poster ke kalender rapi dalam hitungan detik.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {steps.map((step) => (
          <div
            key={step.index}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-2"
          >
            <h3 className="text-sm font-semibold text-slate-900">{step.index}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{step.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

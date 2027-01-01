// Phần mềm in của Sổ Quầy, chạy nền trên máy tính Windows ở quầy.
// Nó hỏi app xem có gì cần in, nhận hình đã vẽ sẵn rồi đưa thẳng ra máy in, không hiện cửa sổ in.
// Được biên dịch ngay trên máy lúc cài bằng .NET Framework có sẵn trong Windows nên chỉ dùng cú pháp C# 5.
using System;
using System.Collections;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing.Printing;
using System.IO;
using System.Linq;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Sổ Quầy - phần mềm in")]
[assembly: AssemblyProduct("Sổ Quầy")]
[assembly: AssemblyVersion(SoQuayIn.Chinh.BAN + ".0")]

namespace SoQuayIn
{
    static class Chinh
    {
        public const string BAN = "1.0.0";
        const string KHOA_RUN = @"Software\Microsoft\Windows\CurrentVersion\Run", TEN = "SoQuayIn";
        static readonly string thuMuc = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), TEN);
        static readonly string tepCauHinh = Path.Combine(thuMuc, "cau-hinh.dat");
        public static readonly string TepNhatKy = Path.Combine(thuMuc, "nhat-ky.txt");

        [STAThread]
        static int Main(string[] a)
        {
            ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072; // TLS 1.2
            ServicePointManager.Expect100Continue = false;
            ServicePointManager.DefaultConnectionLimit = 16;
            Directory.CreateDirectory(thuMuc);
            if (a.Length == 3 && a[0] == "--ghep") return Ghep(a[1], a[2]);

            bool moi;
            using (var mot = new Mutex(true, @"Local\" + TEN, out moi))
            {
                if (!moi) return 0;
                var c = DocCauHinh();
                if (c == null) { NhatKy("Chưa kết nối với app nào nên không chạy."); return 1; }
                Application.EnableVisualStyles();
                new Khay(new App(c)).Chay();
                GC.KeepAlive(mot);
            }
            return 0;
        }

        /// <summary>Đổi mã cài đặt dùng một lần lấy khóa riêng của máy tính này. Bộ cài đọc câu trả lời qua stdout.</summary>
        static int Ghep(string link, string ma)
        {
            string loi = "";
            try
            {
                var yc = new Dictionary<string, object> { { "viec", "ghep" }, { "ma", ma }, { "ten", Environment.MachineName }, { "ban", BAN } };
                var cu = DocCauHinh();
                if (cu != null && cu["link"] == link) yc["cu"] = new Dictionary<string, object> { { "id", cu["id"] }, { "khoa", cu["khoa"] } };
                var r = Mang.Goi(link, yc, 60000);
                if (!Mang.Dung(r, "ok")) loi = Mang.Chu(r, "loi");
                else
                {
                    var c = new Dictionary<string, string> { { "link", link }, { "id", Mang.Chu(r, "id") }, { "khoa", Mang.Chu(r, "khoa") } };
                    var than = Encoding.UTF8.GetBytes(new JavaScriptSerializer().Serialize(c));
                    File.WriteAllBytes(tepCauHinh, ProtectedData.Protect(than, null, DataProtectionScope.CurrentUser));
                    using (var k = Registry.CurrentUser.CreateSubKey(KHOA_RUN)) k.SetValue(TEN, "\"" + Application.ExecutablePath + "\"");
                    NhatKy("Đã kết nối, bản " + BAN);
                }
            }
            catch (Exception e) { loi = e.Message; NhatKy("Kết nối hỏng: " + e); }
            using (var w = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false))) w.Write(loi);
            return loi == "" ? 0 : 1;
        }

        static Dictionary<string, string> DocCauHinh()
        {
            try
            {
                if (!File.Exists(tepCauHinh)) return null;
                var than = ProtectedData.Unprotect(File.ReadAllBytes(tepCauHinh), null, DataProtectionScope.CurrentUser);
                return new JavaScriptSerializer().Deserialize<Dictionary<string, string>>(Encoding.UTF8.GetString(than));
            }
            catch (Exception e) { NhatKy("Không đọc được cấu hình: " + e.Message); return null; }
        }

        /// <summary>Quản lý bấm gỡ trong app: thôi chạy cùng Windows và quên khóa.</summary>
        public static void GoBo()
        {
            NhatKy("Máy tính này đã được gỡ khỏi app.");
            try { using (var k = Registry.CurrentUser.OpenSubKey(KHOA_RUN, true)) if (k != null) k.DeleteValue(TEN, false); } catch (Exception e) { NhatKy(e.Message); }
            try { File.Delete(tepCauHinh); } catch (Exception e) { NhatKy(e.Message); }
        }

        static readonly object khoaNk = new object();
        public static void NhatKy(string s)
        {
            lock (khoaNk)
                try
                {
                    var f = new FileInfo(TepNhatKy);
                    if (f.Exists && f.Length > 500000) { File.Copy(TepNhatKy, TepNhatKy + ".cu", true); File.Delete(TepNhatKy); }
                    File.AppendAllText(TepNhatKy, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss ") + s + Environment.NewLine, new UTF8Encoding(true));
                }
                catch { /* không ghi được nhật ký thì vẫn phải in */ }
        }
    }

    /// <summary>Biểu tượng cạnh đồng hồ.</summary>
    class Khay : ApplicationContext
    {
        readonly App app;
        readonly NotifyIcon bt;
        readonly SynchronizationContext giaoDien;

        public Khay(App app)
        {
            this.app = app;
            using (new Control()) { } // tạo SynchronizationContext của WinForms cho luồng này
            giaoDien = SynchronizationContext.Current ?? new WindowsFormsSynchronizationContext();
            bt = new NotifyIcon { Icon = VeBieuTuong(), Visible = true, Text = "Sổ Quầy - phần mềm in: đang kết nối" };
            var m = new ContextMenuStrip();
            m.Items.Add(new ToolStripMenuItem("Sổ Quầy - phần mềm in " + Chinh.BAN) { Enabled = false });
            m.Items.Add("Mở nhật ký", null, (s, e) => { try { Process.Start(Chinh.TepNhatKy); } catch (Exception x) { Chinh.NhatKy(x.Message); } });
            m.Items.Add("Tắt phần mềm in", null, (s, e) => ExitThread());
            bt.ContextMenuStrip = m;
            app.DoiTrangThai += duoc => giaoDien.Post(_ => { bt.Text = "Sổ Quầy - phần mềm in: " + (duoc ? "đang chạy" : "mất kết nối"); }, null);
            app.BiGo += () => giaoDien.Post(_ => ExitThread(), null);
        }
        public void Chay() { app.BatDau(); Application.Run(this); }
        protected override void ExitThreadCore() { bt.Visible = false; bt.Dispose(); base.ExitThreadCore(); }

        static Icon VeBieuTuong()
        {
            using (var b = new Bitmap(32, 32))
            {
                using (var g = Graphics.FromImage(b))
                using (var xanh = new SolidBrush(Color.FromArgb(39, 111, 214)))
                {
                    g.SmoothingMode = SmoothingMode.AntiAlias;
                    g.FillRectangle(xanh, 2, 11, 28, 14);
                    g.FillRectangle(Brushes.White, 8, 3, 16, 10); g.DrawRectangle(Pens.SteelBlue, 8, 3, 16, 10);
                    g.FillRectangle(Brushes.White, 8, 18, 16, 11); g.DrawRectangle(Pens.SteelBlue, 8, 18, 16, 11);
                }
                return Icon.FromHandle(b.GetHicon());
            }
        }
    }

    static class Mang
    {
        public static Dictionary<string, object> Goi(string link, Dictionary<string, object> yc, int hanMs)
        {
            var js = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
            var than = Encoding.UTF8.GetBytes(js.Serialize(yc));
            var rq = (HttpWebRequest)WebRequest.Create(link);
            rq.Method = "POST";
            rq.ContentType = "application/json; charset=utf-8";
            rq.UserAgent = "SoQuayIn/" + Chinh.BAN;
            rq.Timeout = rq.ReadWriteTimeout = hanMs;
            rq.ContentLength = than.Length;
            using (var s = rq.GetRequestStream()) s.Write(than, 0, than.Length);
            string t;
            using (var tl = rq.GetResponse())
            using (var d = new StreamReader(tl.GetResponseStream(), Encoding.UTF8)) t = d.ReadToEnd();
            if (!t.TrimStart().StartsWith("{")) throw new Exception("App trả lời không đúng. Kiểm tra lại link app có mở được khi chưa đăng nhập Google không.");
            return js.Deserialize<Dictionary<string, object>>(t);
        }
        public static string Chu(Dictionary<string, object> d, string k) { object v; return d.TryGetValue(k, out v) && v != null ? Convert.ToString(v) : ""; }
        public static bool Dung(Dictionary<string, object> d, string k) { object v; return d.TryGetValue(k, out v) && v is bool && (bool)v; }
        public static int So(Dictionary<string, object> d, string k) { object v; return d.TryGetValue(k, out v) && v != null ? Convert.ToInt32(v) : 0; }
    }

    class ViecIn
    {
        public string Id, Ten, Loai, May, Kieu;
        public int Rong, Cao;                 // khổ trang, mm
        public List<List<string>> Trang = new List<List<string>>(); // mỗi trang gồm nhiều mảnh ảnh PNG xếp từ trên xuống
        public DateTime Nhan = DateTime.UtcNow;

        public ViecIn(Dictionary<string, object> d)
        {
            Id = Mang.Chu(d, "id"); Ten = Mang.Chu(d, "ten"); Loai = Mang.Chu(d, "loai"); May = Mang.Chu(d, "in"); Kieu = Mang.Chu(d, "kieu");
            Rong = Mang.So(d, "rong"); Cao = Mang.So(d, "cao");
            foreach (IEnumerable t in (IEnumerable)d["trang"]) Trang.Add(t.Cast<object>().Select(x => (string)x).ToList());
        }
        public IEnumerable<Bitmap> DocTrang()
        {
            foreach (var manh in Trang)
            {
                var ds = manh.Select(s => { using (var m = new MemoryStream(Convert.FromBase64String(s))) using (var b = new Bitmap(m)) return new Bitmap(b); }).ToList();
                var ca = new Bitmap(ds.Max(b => b.Width), ds.Sum(b => b.Height), PixelFormat.Format24bppRgb);
                using (var g = Graphics.FromImage(ca))
                {
                    g.Clear(Color.White);
                    int y = 0;
                    foreach (var b in ds) { g.DrawImage(b, new Rectangle(0, y, b.Width, b.Height)); y += b.Height; b.Dispose(); }
                }
                yield return ca;
            }
        }
    }

    /// <summary>Hỏi app liên tục để nhận việc. Mỗi máy in có một hàng riêng, máy này kẹt thì máy kia vẫn in.</summary>
    class App
    {
        public event Action<bool> DoiTrangThai = delegate { };
        public event Action BiGo = delegate { };
        readonly string link, id, khoa;
        readonly ConcurrentDictionary<string, BlockingCollection<ViecIn>> tho = new ConcurrentDictionary<string, BlockingCollection<ViecIn>>();
        readonly ManualResetEvent coMayIn = new ManualResetEvent(false);
        volatile List<TinhTrang> mayIn = new List<TinhTrang>();

        public App(Dictionary<string, string> c) { link = c["link"]; id = c["id"]; khoa = c["khoa"]; }

        public void BatDau()
        {
            Chinh.NhatKy("Bắt đầu chạy, bản " + Chinh.BAN);
            Luong(XemMayIn); Luong(HoiViec);
        }
        static void Luong(ThreadStart f) { new Thread(f) { IsBackground = true }.Start(); }

        Dictionary<string, object> YeuCau(string viec) { return new Dictionary<string, object> { { "viec", viec }, { "id", id }, { "khoa", khoa }, { "ban", Chinh.BAN } }; }

        /// <summary>Máy in mạng đang tắt có thể làm Windows trả lời chậm, nên xem tình trạng ở luồng riêng.</summary>
        void XemMayIn()
        {
            for (;;)
            {
                try { mayIn = TinhTrang.TatCa(); } catch (Exception e) { Chinh.NhatKy("Không đọc được danh sách máy in: " + e.Message); }
                coMayIn.Set();
                Thread.Sleep(10000);
            }
        }

        void HoiViec()
        {
            coMayIn.WaitOne(15000);
            int loi = 0;
            for (;;)
            {
                try
                {
                    var yc = YeuCau("cho");
                    yc["ten"] = Environment.MachineName;
                    yc["in"] = mayIn.Select(m => new Dictionary<string, object> { { "t", m.Ten }, { "l", m.Loi }, { "ao", m.Ao } }).ToList();
                    var r = Mang.Goi(link, yc, 90000);
                    if (Mang.Dung(r, "go")) { Chinh.GoBo(); BiGo(); return; }
                    if (!Mang.Dung(r, "ok")) throw new Exception(Mang.Chu(r, "loi"));
                    if (loi > 0) Chinh.NhatKy("Đã kết nối lại");
                    loi = 0; DoiTrangThai(true);
                    foreach (Dictionary<string, object> d in (IEnumerable)r["viec"]) Giao(new ViecIn(d));
                }
                catch (Exception e)
                {
                    if (++loi == 1) Chinh.NhatKy("Mất kết nối: " + e.Message);
                    DoiTrangThai(false);
                    Thread.Sleep(Math.Min(30, 2 * loi) * 1000);
                }
            }
        }

        void Giao(ViecIn v)
        {
            tho.GetOrAdd(v.May, ten =>
            {
                var hang = new BlockingCollection<ViecIn>();
                Luong(() => { foreach (var x in hang.GetConsumingEnumerable()) Lam(x); });
                return hang;
            }).Add(v);
        }

        void Lam(ViecIn v)
        {
            string loi;
            try
            {
                // app chờ 30 giây là báo chưa in được và mời bấm In lại, nên việc kẹt quá lâu thì bỏ, không để in hai lần
                loi = (DateTime.UtcNow - v.Nhan).TotalSeconds > 10 ? TenGoi(v.May) + " đang bận in tờ khác." : MayIn.In(v, () => BaoKq(v, ""));
            }
            catch (Exception e) { loi = TenGoi(v.May) + " báo lỗi: " + e.Message; Chinh.NhatKy(e.ToString()); }
            Chinh.NhatKy((loi == "" ? "Đã in " : "Chưa in được ") + v.Ten + " ra " + v.May + (loi == "" ? "" : ": " + loi));
            BaoKq(v, loi);
        }

        /// <summary>"Máy in XP-80C", nhưng máy in đặt tên sẵn là "Máy tem" thì giữ nguyên.</summary>
        public static string TenGoi(string may) { return may.StartsWith("Máy ", StringComparison.CurrentCultureIgnoreCase) ? may : "Máy in " + may; }

        void BaoKq(ViecIn v, string loi)
        {
            if (v.Id == "") return; // đã báo rồi
            var yc = YeuCau("kq"); yc["ma"] = v.Id; yc["loi"] = loi;
            v.Id = "";
            for (int k = 0; k < 3; k++)
                try { Mang.Goi(link, yc, 30000); return; }
                catch (Exception e) { Chinh.NhatKy("Chưa báo được kết quả: " + e.Message); Thread.Sleep(1000); }
        }
    }

    /// <summary>Một máy in cài trong Windows và tình trạng hiện tại. Loi rỗng là sẵn sàng.</summary>
    class TinhTrang
    {
        public string Ten, Loi;
        public bool Ao, Nhiet;
        static readonly ConcurrentDictionary<string, bool> nhoNhiet = new ConcurrentDictionary<string, bool>();

        public static List<TinhTrang> TatCa()
        {
            return PrinterSettings.InstalledPrinters.Cast<string>().Select(Doc).Where(x => x != null).ToList();
        }

        public static TinhTrang Doc(string ten)
        {
            IntPtr h;
            if (!Spool.OpenPrinter(ten, out h, IntPtr.Zero)) return null;
            try
            {
                int can;
                Spool.GetPrinter(h, 2, IntPtr.Zero, 0, out can);
                if (can <= 0) return null;
                var o = Marshal.AllocHGlobal(can);
                try
                {
                    if (!Spool.GetPrinter(h, 2, o, can, out can)) return null;
                    var p = (Spool.PRINTER_INFO_2)Marshal.PtrToStructure(o, typeof(Spool.PRINTER_INFO_2));
                    string cong = p.pPortName ?? "", driver = p.pDriverName ?? "";
                    return new TinhTrang
                    {
                        Ten = ten, Loi = ChuLoi(p.Status, p.Attributes),
                        Ao = Regex.IsMatch(cong, @"^(PORTPROMPT|NUL|SHRFAX|XPSPORT|FILE):", RegexOptions.IgnoreCase) || Regex.IsMatch(ten + "|" + driver, @"OneNote|Print to PDF|XPS Document|\bFax\b|PDF (Writer|Printer|Creator)", RegexOptions.IgnoreCase),
                        Nhiet = nhoNhiet.GetOrAdd(ten + "|" + driver, _ => LaMayNhiet(ten, driver))
                    };
                }
                finally { Marshal.FreeHGlobal(o); }
            }
            finally { Spool.ClosePrinter(h); }
        }

        static string ChuLoi(uint s, uint thuocTinh)
        {
            if ((thuocTinh & 0x400) != 0 || (s & 0x80) != 0 || (s & 0x1000) != 0) return "Đang tắt hoặc chưa cắm dây";
            if ((s & 0x10) != 0) return "Hết giấy";
            if ((s & 0x8) != 0) return "Kẹt giấy";
            if ((s & 0x400000) != 0) return "Nắp máy đang mở";
            if ((s & 0x1) != 0) return "Đang tạm dừng trong Windows";
            if ((s & (0x2 | 0x40 | 0x100000)) != 0) return "Đang báo lỗi";
            return "";
        }

        /// <summary>Máy in bill dùng giấy cuộn hẹp thì nhận lệnh ESC/POS. Máy in văn phòng khổ A4 mà nhận lệnh này sẽ in ra chữ rác.</summary>
        static bool LaMayNhiet(string ten, string driver)
        {
            if (Regex.IsMatch(ten + "|" + driver, @"\bPOS|XP-|xprinter|receipt|thermal|EPSON TM|Generic / Text|bixolon|\bbill\b", RegexOptions.IgnoreCase)) return true;
            try { var s = new PrinterSettings { PrinterName = ten }; int r = s.DefaultPageSettings.PaperSize.Width; return r > 0 && r <= 472; } // 120 mm
            catch { return false; }
        }
    }

    static class MayIn
    {
        /// <summary>In một việc. Trả về "" nếu xong, hoặc câu báo lỗi cho người ở quầy đọc.</summary>
        public static string In(ViecIn v, Action daGui)
        {
            var tt = TinhTrang.Doc(v.May);
            if (tt == null) return "Máy tính không còn thấy " + App.TenGoi(v.May).ToLower()[0] + App.TenGoi(v.May).Substring(1) + ".";
            if (tt.Loi != "") return App.TenGoi(v.May) + ": " + char.ToLower(tt.Loi[0]) + tt.Loi.Substring(1) + ".";
            if (v.Kieu == "tho" || (v.Kieu == "" && v.Loai != "tem" && tt.Nhiet && !tt.Ao)) return InTho(v);
            // máy in ảo (PDF, OneNote) còn hỏi chỗ lưu trên máy tính, không chờ được
            if (tt.Ao) daGui();
            return InDriver(v, tt.Ao);
        }

        static string TenLenh(ViecIn v) { return "Sổ Quầy " + v.Ten + " " + Guid.NewGuid().ToString("N").Substring(0, 6); }

        // ---------- gửi thẳng lệnh ESC/POS: đúng từng chấm, tự cắt giấy, không phụ thuộc cài đặt driver ----------
        static string InTho(ViecIn v)
        {
            var lenh = new MemoryStream();
            foreach (var b in v.DocTrang()) using (b) LenhEscPos(b, lenh);
            var than = lenh.ToArray();
            IntPtr h;
            if (!Spool.OpenPrinter(v.May, out h, IntPtr.Zero)) return LoiWindows("mở máy in " + v.May);
            try
            {
                var d = new Spool.DOC_INFO_1 { pDocName = TenLenh(v), pDatatype = "RAW" };
                int so = Spool.StartDocPrinter(h, 1, d);
                // driver kiểu mới (v4) không nhận RAW
                if (so == 0) { d.pDatatype = "XPS_PASS"; so = Spool.StartDocPrinter(h, 1, d); }
                if (so == 0) return LoiWindows("gửi lệnh tới " + v.May);
                bool duoc = Spool.StartPagePrinter(h);
                for (int i = 0; duoc && i < than.Length; )
                {
                    int ghi, n = Math.Min(65536, than.Length - i);
                    var manh = new byte[n]; Buffer.BlockCopy(than, i, manh, 0, n);
                    duoc = Spool.WritePrinter(h, manh, n, out ghi) && ghi > 0;
                    i += ghi;
                }
                Spool.EndPagePrinter(h);
                if (!duoc) { string loi = LoiWindows("gửi dữ liệu tới " + v.May); Spool.SetJob(h, so, 0, IntPtr.Zero, 5); Spool.EndDocPrinter(h); return loi; }
                Spool.EndDocPrinter(h);
                return ChoXong(h, so, v.May);
            }
            finally { Spool.ClosePrinter(h); }
        }

        public static void LenhEscPos(Bitmap b, Stream ra)
        {
            const int DAI = 200; // chia từng dải cho máy in bộ nhớ nhỏ
            int rongByte = (b.Width + 7) / 8;
            var k = b.LockBits(new Rectangle(0, 0, b.Width, b.Height), ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
            try
            {
                Ghi(ra, 0x1B, 0x40); // khởi động lại máy in
                var dong = new byte[b.Width * 3];
                for (int y0 = 0; y0 < b.Height; y0 += DAI)
                {
                    int cao = Math.Min(DAI, b.Height - y0);
                    Ghi(ra, 0x1D, 0x76, 0x30, 0, rongByte & 255, rongByte >> 8, cao & 255, cao >> 8);
                    for (int y = y0; y < y0 + cao; y++)
                    {
                        Marshal.Copy(IntPtr.Add(k.Scan0, y * k.Stride), dong, 0, dong.Length);
                        var bit = new byte[rongByte];
                        for (int x = 0; x < b.Width; x++)
                            if (dong[x * 3] + dong[x * 3 + 1] + dong[x * 3 + 2] < 384) bit[x >> 3] |= (byte)(0x80 >> (x & 7));
                        ra.Write(bit, 0, rongByte);
                    }
                }
                Ghi(ra, 0x1D, 0x56, 0x42, 0); // kéo giấy tới dao rồi cắt
            }
            finally { b.UnlockBits(k); }
        }
        static void Ghi(Stream s, params int[] b) { foreach (int x in b) s.WriteByte((byte)x); }

        // ---------- in qua driver Windows: máy in tem, máy in văn phòng, máy in ảo ----------
        static string InDriver(ViecIn v, bool ao)
        {
            var trang = v.DocTrang().ToList();
            string ten = TenLenh(v);
            try
            {
                using (var d = new PrintDocument { DocumentName = ten, PrintController = new StandardPrintController(), OriginAtMargins = false })
                {
                    d.PrinterSettings.PrinterName = v.May;
                    if (!d.PrinterSettings.IsValid) return "Máy tính không còn thấy " + App.TenGoi(v.May).ToLower()[0] + App.TenGoi(v.May).Substring(1) + ".";
                    d.DefaultPageSettings.Margins = new Margins(0, 0, 0, 0);
                    d.DefaultPageSettings.Landscape = false;
                    d.DefaultPageSettings.PaperSize = ChonKho(d.PrinterSettings, v.Rong, v.Cao);
                    int i = 0, daIn = 0; // trang đang in và số chấm đã in của trang đó
                    d.PrintPage += (s, e) =>
                    {
                        var b = trang[i];
                        var g = e.Graphics;
                        float dx = g.DpiX, dy = g.DpiY;
                        g.PageUnit = GraphicsUnit.Pixel;
                        g.InterpolationMode = InterpolationMode.NearestNeighbor;
                        g.PixelOffsetMode = PixelOffsetMode.Half;
                        // ảnh vẽ 8 chấm mỗi mm, đặt giữa bề rộng giấy; gốc tọa độ của máy in nằm ở mép vùng in được
                        float tl = 1 / 8f / 25.4f, lech = (v.Rong - b.Width / 8f) / 2 / 25.4f;
                        float x = lech * dx - e.PageSettings.HardMarginX * dx / 100, y = -e.PageSettings.HardMarginY * dy / 100;
                        int vua = Math.Max(8, (int)(e.PageBounds.Height / 100f * 25.4f * 8 + 4)), cao = Math.Min(b.Height - daIn, vua);
                        g.DrawImage(b, new RectangleF((float)Math.Round(x), (float)Math.Round(y), (float)Math.Round(b.Width * tl * dx), (float)Math.Round(cao * tl * dy)), new RectangleF(0, daIn, b.Width, cao), GraphicsUnit.Pixel);
                        daIn += cao;
                        if (daIn >= b.Height) { i++; daIn = 0; }
                        e.HasMorePages = i < trang.Count;
                    };
                    d.Print();
                }
                if (ao) return "";
                IntPtr h;
                if (!Spool.OpenPrinter(v.May, out h, IntPtr.Zero)) return "";
                try { int so = TimLenh(h, ten); return so == 0 ? "" : ChoXong(h, so, v.May); }
                finally { Spool.ClosePrinter(h); }
            }
            finally { trang.ForEach(b => b.Dispose()); }
        }

        /// <summary>Ưu tiên khổ có sẵn trong driver (lệch dưới 1,5 mm), không có mới dùng khổ tự đặt.</summary>
        static PaperSize ChonKho(PrinterSettings s, int rong, int cao)
        {
            int r = (int)Math.Round(rong / 0.254), c = (int)Math.Round(cao / 0.254);
            foreach (PaperSize p in s.PaperSizes) if (Math.Abs(p.Width - r) <= 6 && Math.Abs(p.Height - c) <= 6) return p;
            return new PaperSize("SoQuay " + rong + "x" + cao, r, c);
        }

        static int TimLenh(IntPtr h, string ten)
        {
            int can, n;
            Spool.EnumJobs(h, 0, 200, 1, IntPtr.Zero, 0, out can, out n);
            if (can <= 0) return 0;
            var o = Marshal.AllocHGlobal(can);
            try
            {
                if (!Spool.EnumJobs(h, 0, 200, 1, o, can, out can, out n)) return 0;
                int co = Marshal.SizeOf(typeof(Spool.JOB_INFO_1));
                for (int i = 0; i < n; i++)
                {
                    var j = (Spool.JOB_INFO_1)Marshal.PtrToStructure(IntPtr.Add(o, i * co), typeof(Spool.JOB_INFO_1));
                    if (j.pDocument == ten) return (int)j.JobId;
                }
                return 0;
            }
            finally { Marshal.FreeHGlobal(o); }
        }

        /// <summary>Đợi lệnh in ra khỏi hàng chờ của Windows. Kẹt thì hủy luôn, để lát nữa máy in bật lại không tự in tờ cũ.</summary>
        static string ChoXong(IntPtr h, int so, string may)
        {
            var bd = Stopwatch.StartNew();
            while (bd.Elapsed.TotalSeconds < 18)
            {
                int can;
                Spool.GetJob(h, so, 1, IntPtr.Zero, 0, out can);
                if (can <= 0) return ""; // không còn trong hàng chờ: đã in xong
                var o = Marshal.AllocHGlobal(can);
                uint t;
                try
                {
                    if (!Spool.GetJob(h, so, 1, o, can, out can)) return "";
                    t = ((Spool.JOB_INFO_1)Marshal.PtrToStructure(o, typeof(Spool.JOB_INFO_1))).Status;
                }
                finally { Marshal.FreeHGlobal(o); }
                if ((t & (0x80 | 0x1000)) != 0) return ""; // đã in
                string loi = (t & 0x40) != 0 ? "hết giấy" : (t & 0x20) != 0 ? "đang tắt hoặc chưa cắm dây" : (t & (0x2 | 0x200 | 0x400)) != 0 ? "đang báo lỗi" : (t & 0x1) != 0 ? "đang tạm dừng trong Windows" : "";
                if (loi != "" && bd.Elapsed.TotalSeconds > 2) { Spool.SetJob(h, so, 0, IntPtr.Zero, 5); Chinh.NhatKy("Lệnh in " + so + " ở " + may + " bị Windows báo mã 0x" + t.ToString("X")); return App.TenGoi(may) + " " + loi + "."; }
                Thread.Sleep(200);
            }
            Spool.SetJob(h, so, 0, IntPtr.Zero, 5);
            return App.TenGoi(may) + " không in xong sau 18 giây nên lệnh đã được hủy. Xem máy in có bật, cắm dây và còn giấy không.";
        }

        static string LoiWindows(string viec) { return "Không " + viec + " được: " + new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error()).Message; }
    }

    static class Spool
    {
        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        public class DOC_INFO_1 { public string pDocName; public string pOutputFile; public string pDatatype; }

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        public struct PRINTER_INFO_2
        {
            public string pServerName, pPrinterName, pShareName, pPortName, pDriverName, pComment, pLocation;
            public IntPtr pDevMode;
            public string pSepFile, pPrintProcessor, pDatatype, pParameters;
            public IntPtr pSecurityDescriptor;
            public uint Attributes, Priority, DefaultPriority, StartTime, UntilTime, Status, cJobs, AveragePPM;
        }

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        public struct JOB_INFO_1
        {
            public uint JobId;
            public string pPrinterName, pMachineName, pUserName, pDocument, pDatatype, pStatus;
            public uint Status, Priority, Position, TotalPages, PagesPrinted;
            public long luc1, luc2; // SYSTEMTIME, 16 byte
        }

        const string DLL = "winspool.drv";
        [DllImport(DLL, EntryPoint = "OpenPrinterW", CharSet = CharSet.Unicode, SetLastError = true)] public static extern bool OpenPrinter(string ten, out IntPtr h, IntPtr md);
        [DllImport(DLL, SetLastError = true)] public static extern bool ClosePrinter(IntPtr h);
        [DllImport(DLL, EntryPoint = "GetPrinterW", SetLastError = true)] public static extern bool GetPrinter(IntPtr h, int muc, IntPtr o, int co, out int can);
        [DllImport(DLL, EntryPoint = "StartDocPrinterW", CharSet = CharSet.Unicode, SetLastError = true)] public static extern int StartDocPrinter(IntPtr h, int muc, [In] DOC_INFO_1 d);
        [DllImport(DLL, SetLastError = true)] public static extern bool EndDocPrinter(IntPtr h);
        [DllImport(DLL, SetLastError = true)] public static extern bool StartPagePrinter(IntPtr h);
        [DllImport(DLL, SetLastError = true)] public static extern bool EndPagePrinter(IntPtr h);
        [DllImport(DLL, SetLastError = true)] public static extern bool WritePrinter(IntPtr h, byte[] b, int n, out int ghi);
        [DllImport(DLL, EntryPoint = "GetJobW", SetLastError = true)] public static extern bool GetJob(IntPtr h, int so, int muc, IntPtr o, int co, out int can);
        [DllImport(DLL, EntryPoint = "SetJobW", SetLastError = true)] public static extern bool SetJob(IntPtr h, int so, int muc, IntPtr o, int lenh);
        [DllImport(DLL, EntryPoint = "EnumJobsW", SetLastError = true)] public static extern bool EnumJobs(IntPtr h, int tu, int n, int muc, IntPtr o, int co, out int can, out int so);
    }
}
